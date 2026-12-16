"""Simple database-backed rate limiting (works on serverless, where memory isn't shared)."""
from datetime import timedelta

from fastapi import HTTPException, Request
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from api.db import get_db
from api.utils import now


def client_ip(request: Request) -> str:
    # On Vercel the platform sets x-forwarded-for to the real client address.
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


async def rate_limit(key: str, limit: int, window_seconds: int) -> None:
    """Allow `limit` calls per `window_seconds` for this key; otherwise answer 429."""
    coll = get_db().rate_limits
    t = now()
    doc = await coll.find_one_and_update(
        {"_id": key, "expires_at": {"$gt": t}}, {"$inc": {"count": 1}}, return_document=ReturnDocument.AFTER
    )
    if doc is None:  # first hit, or the previous window has ended
        try:
            await coll.replace_one(
                {"_id": key}, {"count": 1, "expires_at": t + timedelta(seconds=window_seconds)}, upsert=True
            )
        except DuplicateKeyError:
            pass
        return
    if doc["count"] > limit:
        raise HTTPException(status_code=429, detail="Too many attempts. Please wait a while and try again.")
