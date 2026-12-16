from typing import Optional
from pydantic import BaseModel, Field


class CartItemIn(BaseModel):
    product_id: str
    size: str
    color: str
    quantity: int = Field(default=1, ge=1, le=20)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1, le=20)


class CartItemOut(BaseModel):
    item_id: str
    product_id: str
    name: str
    price: float
    image_url: Optional[str] = None
    size: str
    color: str
    quantity: int
    line_total: float


class CartOut(BaseModel):
    items: list[CartItemOut]
    total: float
