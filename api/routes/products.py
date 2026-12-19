import re
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo import ReturnDocument

from api.auth import require_admin
from api.db import get_db
from api.models.product import Category, ProductCreate, ProductOut, ProductUpdate
from api.utils import clean, now, to_oid

router = APIRouter(prefix="/api/products", tags=["products"])

LOW_STOCK = 5  # "low stock" means 1 to 5 items left


@router.get("", response_model=list[ProductOut])
async def list_products(
    category: Optional[Category] = None,
    search: Optional[str] = Query(default=None, max_length=60),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    max_stock: Optional[int] = Query(default=None, ge=0, description="Only products with stock <= this"),
    sort: Literal["newest", "stock_asc"] = "newest",
    limit: int = Query(default=50, ge=1, le=100),
    skip: int = Query(default=0, ge=0),
):
    query: dict = {}
    if category:
        query["category"] = category
    search = search.strip() if search else None
    if search:
        query["name"] = {"$regex": re.escape(search), "$options": "i"}
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price is not None:
            query["price"]["$gte"] = min_price
        if max_price is not None:
            query["price"]["$lte"] = max_price
    if max_stock is not None:
        query["stock"] = {"$lte": max_stock}
    order = [("stock", 1), ("created_at", -1)] if sort == "stock_asc" else [("created_at", -1)]
    cursor = get_db().products.find(query).sort(order).skip(skip).limit(limit)
    return [clean(p) async for p in cursor]


# Must be declared before "/{product_id}" so "stats" isn't treated as an id.
@router.get("/stats")
async def stock_stats(_: dict = Depends(require_admin)):
    products = get_db().products
    return {
        "total": await products.count_documents({}),
        "out_of_stock": await products.count_documents({"stock": 0}),
        "low_stock": await products.count_documents({"stock": {"$gt": 0, "$lte": LOW_STOCK}}),
        "low_stock_threshold": LOW_STOCK,
    }


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(product_id: str):
    product = await get_db().products.find_one({"_id": to_oid(product_id)})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return clean(product)


@router.post("", response_model=ProductOut, status_code=201)
async def create_product(body: ProductCreate, _: dict = Depends(require_admin)):
    doc = {**body.model_dump(), "created_at": now()}
    doc["_id"] = (await get_db().products.insert_one(doc)).inserted_id
    return clean(doc)


@router.put("/{product_id}", response_model=ProductOut)
async def update_product(product_id: str, body: ProductUpdate, _: dict = Depends(require_admin)):
    changes = body.model_dump(exclude_unset=True)
    if not changes:
        raise HTTPException(status_code=400, detail="No fields to update")
    product = await get_db().products.find_one_and_update(
        {"_id": to_oid(product_id)}, {"$set": changes}, return_document=ReturnDocument.AFTER
    )
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return clean(product)


@router.delete("/{product_id}", status_code=204)
async def delete_product(product_id: str, _: dict = Depends(require_admin)):
    result = await get_db().products.delete_one({"_id": to_oid(product_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
