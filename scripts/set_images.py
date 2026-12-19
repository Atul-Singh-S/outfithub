"""Link your product photos to the products in the database.

1. Put photos in frontend/public/products/ named after the product, e.g.
   classic-white-oxford-shirt.jpg   (see frontend/public/IMAGES.md for the full list)
2. From the project root, with the venv active, run:  python scripts/set_images.py
"""
import asyncio
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from api.db import get_db  # noqa: E402

EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


async def main():
    folder = os.path.join(ROOT, "frontend", "public", "products")
    files = {}
    for f in os.listdir(folder):
        base, ext = os.path.splitext(f)
        if ext.lower() in EXTS:
            files[base.lower()] = f

    db = get_db()
    linked, missing = 0, []
    async for p in db.products.find({}):
        f = files.get(slug(p["name"]))
        if f:
            await db.products.update_one({"_id": p["_id"]}, {"$set": {"image_url": f"/products/{f}"}})
            linked += 1
        else:
            missing.append(slug(p["name"]) + ".jpg")
    print(f"Linked {linked} product(s).")
    if missing:
        print("No photo found yet for:")
        for m in missing:
            print("  -", m)


asyncio.run(main())
