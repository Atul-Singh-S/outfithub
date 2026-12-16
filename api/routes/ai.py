from fastapi import APIRouter, Depends

from api.auth import get_current_user
from api.db import get_db
from api.models.ai import ChatIn, ChatMessageOut, ChatOut
from api.ratelimit import rate_limit
from api.services.ai_service import generate_reply
from api.utils import clean, now

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/chat", response_model=ChatOut)
async def chat(body: ChatIn, user: dict = Depends(get_current_user)):
    await rate_limit(f"chat:{user['id']}", 30, 3600)  # protects your free Gemini quota
    db = get_db()
    recent = [m async for m in db.chat_messages.find({"user_id": user["id"]}).sort("created_at", -1).limit(10)]
    history = [{"role": m["role"], "content": m["content"]} for m in reversed(recent)]

    reply = await generate_reply(user, body.message.strip(), history)

    await db.chat_messages.insert_many([
        {"user_id": user["id"], "role": "user", "content": body.message.strip(), "created_at": now()},
        {"user_id": user["id"], "role": "assistant", "content": reply, "created_at": now()},
    ])
    return ChatOut(reply=reply)


@router.get("/history", response_model=list[ChatMessageOut])
async def history(user: dict = Depends(get_current_user)):
    cursor = get_db().chat_messages.find({"user_id": user["id"]}).sort("created_at", 1).limit(100)
    return [clean(m) async for m in cursor]


@router.delete("/history", status_code=204)
async def clear_history(user: dict = Depends(get_current_user)):
    await get_db().chat_messages.delete_many({"user_id": user["id"]})
