"""Password hashing + JWT helpers and auth dependencies."""
import os
from datetime import timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from api.db import get_db
from api.utils import clean, now, to_oid

bearer = HTTPBearer(auto_error=False)
ALGORITHM = "HS256"


def _secret() -> str:
    secret = os.getenv("JWT_SECRET", "")
    if len(secret) < 32 or secret.startswith("replace-with"):
        raise RuntimeError(
            "JWT_SECRET must be at least 32 characters. Generate one with: "
            'python -c "import secrets; print(secrets.token_hex(32))"'
        )
    return secret


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    raw = password.encode()
    if len(raw) > 72:  # bcrypt's limit; such a password can never be correct
        return False
    return bcrypt.checkpw(raw, hashed.encode())


def create_token(user_id: str) -> str:
    days = int(os.getenv("JWT_EXPIRE_DAYS", "30"))
    t = now()
    return jwt.encode({"sub": user_id, "iat": t, "exp": t + timedelta(days=days)}, _secret(), algorithm=ALGORITHM)


async def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer),
) -> dict:
    if creds is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(creds.credentials, _secret(), algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = await get_db().users.find_one({"_id": to_oid(payload["sub"])})
    if not user:
        raise HTTPException(status_code=401, detail="User no longer exists")
    # A password reset signs out every session that was started before it.
    changed = user.get("password_changed_at")
    if changed is not None and payload.get("iat", 0) < int(changed.replace(tzinfo=changed.tzinfo or timezone.utc).timestamp()):
        raise HTTPException(status_code=401, detail="Session expired. Please sign in again.")
    user = clean(user)
    user.pop("password_hash", None)
    return user


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admins only")
    return user
