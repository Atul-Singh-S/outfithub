import hashlib
import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request

from api.auth import create_token, get_current_user, hash_password, verify_password
from api.db import get_db
from api.models.user import ForgotIn, LoginIn, ResetIn, SignupIn, TokenOut, UserOut
from api.ratelimit import client_ip, rate_limit
from api.services.email_service import send_reset_email
from api.utils import now, public_url, to_oid

router = APIRouter(prefix="/api/auth", tags=["auth"])

RESET_MINUTES = 30
# Compared against when the email is unknown, so "no such user" takes as long as "wrong password".
_DUMMY_HASH = hash_password("not-a-real-password")


def _user_out(doc: dict) -> UserOut:
    return UserOut(id=str(doc["_id"]), name=doc["name"], email=doc["email"], role=doc["role"])


@router.post("/signup", response_model=TokenOut, status_code=201)
async def signup(body: SignupIn, request: Request):
    await rate_limit(f"signup:{client_ip(request)}", 10, 3600)
    db = get_db()
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Email already registered")
    doc = {
        "name": body.name.strip(),
        "email": email,
        "password_hash": hash_password(body.password),
        "role": "customer",  # admins are promoted with scripts/make_admin.py, never by signing up
        "created_at": now(),
    }
    doc["_id"] = (await db.users.insert_one(doc)).inserted_id
    return TokenOut(access_token=create_token(str(doc["_id"])), user=_user_out(doc))


@router.post("/login", response_model=TokenOut)
async def login(body: LoginIn, request: Request):
    ip, email = client_ip(request), body.email.lower()
    await rate_limit(f"login:{ip}:{email}", 10, 900)  # 10 tries per 15 min per person+email
    await rate_limit(f"login-ip:{ip}", 60, 900)
    user = await get_db().users.find_one({"email": email})
    ok = verify_password(body.password, user["password_hash"] if user else _DUMMY_HASH)
    if not user or not ok:
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return TokenOut(access_token=create_token(str(user["_id"])), user=_user_out(user))


@router.get("/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return user


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


@router.post("/forgot-password")
async def forgot_password(body: ForgotIn, request: Request):
    """Always answers the same way, so nobody can use this to find out who has an account."""
    await rate_limit(f"forgot:{client_ip(request)}", 5, 3600)
    reply = {"message": "If that email has an account, we've sent a reset link. Check your inbox."}
    db = get_db()
    user = await db.users.find_one({"email": body.email.lower()})
    if not user:
        return reply

    uid = str(user["_id"])
    if await db.password_resets.find_one({"user_id": uid, "created_at": {"$gt": now() - timedelta(seconds=60)}}):
        return reply  # at most one reset email per minute per account

    token = secrets.token_urlsafe(32)
    await db.password_resets.insert_one({
        "user_id": uid,
        "token_hash": _hash_token(token),  # only the hash is stored
        "created_at": now(),
        "expires_at": now() + timedelta(minutes=RESET_MINUTES),
    })
    base = public_url()
    try:
        await send_reset_email(user["email"], user["name"], f"{base}/reset-password?token={token}")
    except Exception as exc:  # never reveal failures to the caller
        print("Reset email failed:", exc)
    return reply


@router.post("/reset-password")
async def reset_password(body: ResetIn, request: Request):
    await rate_limit(f"reset:{client_ip(request)}", 10, 3600)
    db = get_db()
    # One-time use: the token is deleted the moment it is found.
    doc = await db.password_resets.find_one_and_delete(
        {"token_hash": _hash_token(body.token), "expires_at": {"$gt": now()}}
    )
    if not doc:
        raise HTTPException(status_code=400, detail="This reset link is invalid or has expired")
    await db.users.update_one(
        {"_id": to_oid(doc["user_id"])},
        {"$set": {"password_hash": hash_password(body.password), "password_changed_at": now()}},
    )
    await db.password_resets.delete_many({"user_id": doc["user_id"]})
    return {"message": "Password updated. You can now sign in."}
