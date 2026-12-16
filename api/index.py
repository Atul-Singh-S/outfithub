"""FastAPI entrypoint. Local: uvicorn api.index:app --reload --port 8000"""
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from api.db import get_db  # noqa: E402
from api.utils import public_url  # noqa: E402
from api.routes import ai, auth, cart, health, orders, products  # noqa: E402

# On Vercel production the interactive API docs are switched off.
IS_PROD = os.getenv("VERCEL_ENV") == "production"


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        db = get_db()
        await db.users.create_index("email", unique=True)
        await db.carts.create_index("user_id", unique=True)
        await db.products.create_index("category")
        await db.orders.create_index([("user_id", 1), ("created_at", -1)])
        await db.chat_messages.create_index([("user_id", 1), ("created_at", 1)])
        await db.password_resets.create_index("expires_at", expireAfterSeconds=0)  # auto-delete expired tokens
        await db.password_resets.create_index("token_hash")
        await db.rate_limits.create_index("expires_at", expireAfterSeconds=0)
    except Exception as exc:  # don't crash the server if Atlas is unreachable
        print("Index setup skipped:", exc)
    yield


app = FastAPI(
    title="OutfitHub API", version="1.0.0", lifespan=lifespan,
    docs_url=None if IS_PROD else "/docs", redoc_url=None, openapi_url=None if IS_PROD else "/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("CORS_ORIGINS", public_url()).split(",") if o.strip()],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Cache-Control"] = "no-store"
    if IS_PROD:
        response.headers["Strict-Transport-Security"] = "max-age=63072000; includeSubDomains"
    return response


for r in (health.router, auth.router, products.router, cart.router, orders.router, ai.router):
    app.include_router(r)
