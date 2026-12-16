import uuid
from fastapi import APIRouter, Depends, HTTPException

from api.auth import get_current_user
from api.db import get_db
from api.models.cart import CartItemIn, CartItemOut, CartItemUpdate, CartOut
from api.utils import now, to_oid

router = APIRouter(prefix="/api/cart", tags=["cart"])


async def _items(user_id: str) -> list[dict]:
    cart = await get_db().carts.find_one({"user_id": user_id})
    return (cart or {}).get("items", [])


async def _save(user_id: str, items: list[dict]) -> None:
    await get_db().carts.update_one(
        {"user_id": user_id}, {"$set": {"items": items, "updated_at": now()}}, upsert=True
    )


async def _render(items: list[dict]) -> CartOut:
    ids = [to_oid(i["product_id"]) for i in items]
    products = {str(p["_id"]): p async for p in get_db().products.find({"_id": {"$in": ids}})}
    out, total = [], 0.0
    for i in items:
        p = products.get(i["product_id"])
        if not p:
            continue  # product was deleted
        line = round(p["price"] * i["quantity"], 2)
        total += line
        out.append(CartItemOut(
            item_id=i["item_id"], product_id=i["product_id"], name=p["name"], price=p["price"],
            image_url=p.get("image_url"), size=i["size"], color=i["color"],
            quantity=i["quantity"], line_total=line,
        ))
    return CartOut(items=out, total=round(total, 2))


@router.get("", response_model=CartOut)
async def get_cart(user: dict = Depends(get_current_user)):
    return await _render(await _items(user["id"]))


@router.post("/items", response_model=CartOut, status_code=201)
async def add_item(body: CartItemIn, user: dict = Depends(get_current_user)):
    product = await get_db().products.find_one({"_id": to_oid(body.product_id)})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if product["sizes"] and body.size not in product["sizes"]:
        raise HTTPException(status_code=422, detail="Invalid size for this product")
    if product["colors"] and body.color not in product["colors"]:
        raise HTTPException(status_code=422, detail="Invalid color for this product")

    items = await _items(user["id"])
    existing = next((i for i in items if i["product_id"] == body.product_id
                     and i["size"] == body.size and i["color"] == body.color), None)
    new_qty = body.quantity + (existing["quantity"] if existing else 0)
    if new_qty > product["stock"]:
        raise HTTPException(status_code=409, detail=f"Only {product['stock']} left in stock")
    if existing:
        existing["quantity"] = new_qty
    else:
        items.append({"item_id": uuid.uuid4().hex, **body.model_dump()})
    await _save(user["id"], items)
    return await _render(items)


@router.put("/items/{item_id}", response_model=CartOut)
async def update_item(item_id: str, body: CartItemUpdate, user: dict = Depends(get_current_user)):
    items = await _items(user["id"])
    item = next((i for i in items if i["item_id"] == item_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")
    product = await get_db().products.find_one({"_id": to_oid(item["product_id"])})
    if not product or body.quantity > product["stock"]:
        raise HTTPException(status_code=409, detail="Not enough stock")
    item["quantity"] = body.quantity
    await _save(user["id"], items)
    return await _render(items)


@router.delete("/items/{item_id}", response_model=CartOut)
async def remove_item(item_id: str, user: dict = Depends(get_current_user)):
    items = await _items(user["id"])
    remaining = [i for i in items if i["item_id"] != item_id]
    if len(remaining) == len(items):
        raise HTTPException(status_code=404, detail="Cart item not found")
    await _save(user["id"], remaining)
    return await _render(remaining)


@router.delete("", status_code=204)
async def clear_cart(user: dict = Depends(get_current_user)):
    await _save(user["id"], [])
