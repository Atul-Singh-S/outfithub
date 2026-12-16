import os
from datetime import datetime, timezone
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException


def now() -> datetime:
    return datetime.now(timezone.utc)


def to_oid(value: str) -> ObjectId:
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(status_code=404, detail="Not found")


def clean(doc: dict | None) -> dict | None:
    """Turn a Mongo document into a JSON-friendly dict (_id -> id)."""
    if doc is None:
        return None
    doc = dict(doc)
    doc["id"] = str(doc.pop("_id"))
    return doc


def public_url() -> str:
    """The site's public address (used in reset-email links and CORS)."""
    explicit = os.getenv("FRONTEND_URL")
    if explicit:
        return explicit.rstrip("/")
    prod = os.getenv("VERCEL_PROJECT_PRODUCTION_URL")  # set automatically by Vercel
    if prod:
        return f"https://{prod}"
    return "http://localhost:5173"
