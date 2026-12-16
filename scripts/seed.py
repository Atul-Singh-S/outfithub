"""Insert sample products. Run from the project root:  python scripts/seed.py"""
import asyncio, os, sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from api.db import get_db  # noqa: E402

S = ["S", "M", "L", "XL"]
PRODUCTS = [
    ("Classic White Oxford Shirt", "Crisp cotton shirt for office or weekend wear.", 1499, "men", S, ["White", "Sky Blue"], 25),
    ("Slim Fit Denim Jeans", "Stretch denim with a modern slim cut.", 2299, "men", ["30", "32", "34", "36"], ["Indigo", "Black"], 30),
    ("Casual Linen Blazer", "Lightweight linen blazer, perfect for summer evenings.", 3999, "men", S, ["Beige", "Navy"], 12),
    ("Graphic Cotton T-Shirt", "Soft everyday tee with a relaxed fit.", 799, "men", S, ["Black", "White", "Olive"], 60),
    ("Floral Wrap Dress", "Flowy midi dress with a flattering wrap waist.", 2799, "women", ["XS", "S", "M", "L"], ["Rose", "Teal"], 20),
    ("High-Waist Palazzo Pants", "Wide-leg pants that are comfortable all day.", 1699, "women", ["XS", "S", "M", "L"], ["Black", "Cream"], 28),
    ("Cotton Kurti with Embroidery", "Straight-cut kurti with hand-style embroidery.", 1299, "women", ["S", "M", "L", "XL"], ["Mustard", "Maroon"], 35),
    ("Oversized Knit Sweater", "Warm chunky knit for cool Bengaluru evenings.", 2499, "women", ["S", "M", "L"], ["Grey", "Ivory"], 18),
    ("Kids Dino Print Hoodie", "Cosy fleece hoodie with a fun dino print.", 1199, "kids", ["4-5Y", "6-7Y", "8-9Y"], ["Green", "Blue"], 22),
    ("Kids Striped Pyjama Set", "Breathable cotton night set.", 899, "kids", ["4-5Y", "6-7Y", "8-9Y"], ["Red", "Navy"], 40),
    ("Leather Belt", "Genuine leather belt with a brushed metal buckle.", 999, "accessories", ["M", "L"], ["Brown", "Black"], 45),
    ("Canvas Tote Bag", "Roomy everyday tote with an inner zip pocket.", 699, "accessories", ["One Size"], ["Natural", "Black"], 50),
]


async def main():
    db = get_db()
    if await db.products.count_documents({}) > 0:
        print("Products already exist; skipping seed.")
        return
    now = datetime.now(timezone.utc)
    docs = [
        {"name": n, "description": d, "price": p, "category": c, "sizes": s, "colors": col,
         "stock": st, "image_url": None, "created_at": now}
        for n, d, p, c, s, col, st in PRODUCTS
    ]
    await db.products.insert_many(docs)
    print(f"Inserted {len(docs)} products.")


asyncio.run(main())
