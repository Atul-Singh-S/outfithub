from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator

Category = Literal["men", "women", "kids", "accessories"]


def _options(v):
    """Sizes / colors: at most 20 options, each 1-30 characters."""
    if v is None:
        return v
    cleaned = [s.strip() for s in v]
    if len(cleaned) > 20:
        raise ValueError("Too many options (maximum 20)")
    if any(not s or len(s) > 30 for s in cleaned):
        raise ValueError("Each option must be 1 to 30 characters")
    return cleaned


def _image(v):
    """Only our own /path or an http(s) link is accepted (blocks javascript: and data: URLs)."""
    if v is None or v == "":
        return None
    if len(v) > 500:
        raise ValueError("Image URL is too long")
    if v.startswith("//") or not (v.startswith("/") or v.startswith("https://") or v.startswith("http://")):
        raise ValueError("Image URL must start with /, http:// or https://")
    return v


class ProductBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=2000)
    price: float = Field(gt=0, le=1_000_000)
    category: Category
    sizes: list[str] = []
    colors: list[str] = []
    stock: int = Field(ge=0, le=100_000, default=0)
    image_url: Optional[str] = None

    _o = field_validator("sizes", "colors")(_options)
    _i = field_validator("image_url")(_image)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=2000)
    price: Optional[float] = Field(default=None, gt=0, le=1_000_000)
    category: Optional[Category] = None
    sizes: Optional[list[str]] = None
    colors: Optional[list[str]] = None
    stock: Optional[int] = Field(default=None, ge=0, le=100_000)
    image_url: Optional[str] = None

    _o = field_validator("sizes", "colors")(_options)
    _i = field_validator("image_url")(_image)


class ProductOut(ProductBase):
    id: str
