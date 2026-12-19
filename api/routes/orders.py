from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument

from api.auth import get_current_user, require_admin
from api.db import get_db
from api.models.order import CheckoutIn, OrderOut, StatusUpdate
from api.utils import clean, now, to_oid

router = APIRouter(prefix="/api/orders", tags=["orders"])


async def _restore_stock(items: list[dict]) -> None:
    db = get_db()
    for i in items:
        await db.products.update_one({"_id": to_oid(i["product_id"])}, {"$inc": {"stock": i["quantity"]}})


@router.post("", response_model=OrderOut, status_code=201)
async def checkout(body: CheckoutIn, user: dict = Depends(get_current_user)):
    db = get_db()
    # Claim the cart atomically (empties it), so two simultaneous checkouts can't both use it.
    cart = await db.carts.find_one_and_update(
        {"user_id": user["id"], "items.0": {"$exists": True}},
        {"$set": {"items": [], "updated_at": now()}},
        return_document=ReturnDocument.BEFORE,
    )
    if not cart:
        raise HTTPException(status_code=400, detail="Your cart is empty")
    items = cart["items"]

    reserved, order_items, total = [], [], 0.0
    try:
        for i in items:
            oid = to_oid(i["product_id"])
            product = await db.products.find_one({"_id": oid})
            # Atomic stock decrement: only succeeds if enough stock remains.
            result = await db.products.update_one(
                {"_id": oid, "stock": {"$gte": i["quantity"]}},
                {"$inc": {"stock": -i["quantity"]}},
            ) if product else None
            if not result or result.modified_count == 0:
                name = product["name"] if product else "An item"
                raise HTTPException(status_code=409, detail=f"{name} is out of stock or unavailable")
            reserved.append(i)
            total += product["price"] * i["quantity"]  # price always comes from the database
            order_items.append({
                "product_id": i["product_id"], "name": product["name"], "price": product["price"],
                "size": i["size"], "color": i["color"], "quantity": i["quantity"],
            })

        doc = {
            "user_id": user["id"], "items": order_items, "total": round(total, 2),
            "status": "placed", "shipping_address": body.shipping_address.strip(), "created_at": now(),
        }
        doc["_id"] = (await db.orders.insert_one(doc)).inserted_id
    except Exception:
        await _restore_stock(reserved)  # undo, and give the customer their cart back
        await db.carts.update_one({"user_id": user["id"]}, {"$set": {"items": items, "updated_at": now()}})
        raise
    return clean(doc)


@router.get("", response_model=list[OrderOut])
async def my_orders(user: dict = Depends(get_current_user)):
    cursor = get_db().orders.find({"user_id": user["id"]}).sort("created_at", -1)
    return [clean(o) async for o in cursor]


@router.get("/{order_id}", response_model=OrderOut)
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    order = await get_db().orders.find_one({"_id": to_oid(order_id)})
    if not order or (order["user_id"] != user["id"] and user["role"] != "admin"):
        raise HTTPException(status_code=404, detail="Order not found")
    return clean(order)


@router.put("/{order_id}/cancel", response_model=OrderOut)
async def cancel_order(order_id: str, user: dict = Depends(get_current_user)):
    db = get_db()
    oid = to_oid(order_id)
    # Atomic: only one request can move the order from "placed" to "cancelled", so stock is restored once.
    order = await db.orders.find_one_and_update(
        {"_id": oid, "user_id": user["id"], "status": "placed"},
        {"$set": {"status": "cancelled"}},
        return_document=ReturnDocument.AFTER,
    )
    if not order:
        exists = await db.orders.find_one({"_id": oid, "user_id": user["id"]}, {"_id": 1})
        if not exists:
            raise HTTPException(status_code=404, detail="Order not found")
        raise HTTPException(status_code=409, detail="Only orders that are still 'placed' can be cancelled")
    await _restore_stock(order["items"])
    return clean(order)


@router.put("/{order_id}/status", response_model=OrderOut)
async def update_status(order_id: str, body: StatusUpdate, _: dict = Depends(require_admin)):
    db = get_db()
    oid = to_oid(order_id)
    # A cancelled order is final. The status change and the stock restore each happen only once.
    order = await db.orders.find_one_and_update(
        {"_id": oid, "status": {"$ne": "cancelled"}},
        {"$set": {"status": body.status}},
        return_document=ReturnDocument.AFTER,
    )
    if order:
        if body.status == "cancelled":
            await _restore_stock(order["items"])
        return clean(order)
    current = await db.orders.find_one({"_id": oid})
    if not current:
        raise HTTPException(status_code=404, detail="Order not found")
    if body.status == "cancelled":
        return clean(current)  # already cancelled: nothing to do
    raise HTTPException(status_code=409, detail="Cancelled orders can't be changed")
