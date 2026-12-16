from datetime import datetime
from typing import Literal
from pydantic import BaseModel, Field

OrderStatus = Literal["placed", "shipped", "delivered", "cancelled"]


class CheckoutIn(BaseModel):
    shipping_address: str = Field(min_length=10, max_length=300)


class StatusUpdate(BaseModel):
    status: OrderStatus


class OrderItem(BaseModel):
    product_id: str
    name: str
    price: float
    size: str
    color: str
    quantity: int


class OrderOut(BaseModel):
    id: str
    user_id: str
    items: list[OrderItem]
    total: float
    status: OrderStatus
    shipping_address: str
    created_at: datetime
