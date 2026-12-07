import asyncio
import json
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.ai.orchestrator import AgentCancelled, AgentOrchestrator
from app.ai.schemas import (
    AgentResponse,
    AIRequest,
    ConversationCreate,
    ConversationRead,
    ConversationSummary,
    ProviderStatus,
)
from app.core.config import settings
from app.core.database import get_db
from app.dependencies import identity
from app.models import Conversation

router = APIRouter(tags=["agentic intelligence"])
orchestrator = AgentOrchestrator()
_runs: dict[str, tuple[asyncio.Event, asyncio.Task, tuple[UUID | None, str | None]]] = {}


def _scope(query, owner):
    user_id, guest_id = owner
    return query.where(Conversation.user_id == user_id) if user_id else query.where(Conversation.guest_id == guest_id)


async def _conversation_or_404(conversation_id: UUID, owner, db: AsyncSession) -> Conversation:
    query = select(Conversation).options(selectinload(Conversation.messages)).where(Conversation.id == conversation_id)
    conversation = await db.scalar(_scope(query, owner))
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.get("/ai/status", response_model=ProviderStatus)
async def ai_status() -> ProviderStatus:
    adapter = orchestrator.gateway.primary
    return ProviderStatus(
        enabled=adapter is not None,
        provider=adapter.name if adapter else "disabled",
        model=adapter.model if adapter else None,
        streaming=True,
        provider_token_streaming=bool(adapter and adapter.capabilities.streaming),
        tool_calling=bool(adapter and adapter.capabilities.tool_calling),
        structured_outputs=bool(adapter and adapter.capabilities.structured_outputs),
        fallback_configured=orchestrator.gateway.fallback is not None,
        disclosure=(
            "Requests may be sent to the configured model provider; an explicitly configured fallback provider may receive them after a primary failure."
            if adapter
            else "No model credentials are configured. SkySense is using deterministic weather intelligence only."
        ),
    )


@router.post("/conversations", response_model=ConversationRead, status_code=201)
async def create_conversation(payload: ConversationCreate, owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> Conversation:
    conversation = Conversation(user_id=owner[0], guest_id=owner[1], title=payload.title, recent_context={}, messages=[])
    db.add(conversation)
    await db.commit()
    return await db.scalar(
        select(Conversation)
        .options(selectinload(Conversation.messages))
        .where(Conversation.id == conversation.id)
    )


@router.get("/conversations", response_model=list[ConversationSummary])
async def list_conversations(owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> list[Conversation]:
    cutoff = datetime.now(timezone.utc) - timedelta(days=settings.ai_retention_days)
    await db.execute(_scope(delete(Conversation).where(Conversation.updated_at < cutoff), owner))
    await db.commit()
    return list((await db.scalars(_scope(select(Conversation).order_by(Conversation.updated_at.desc()).limit(50), owner))).all())


@router.get("/conversations/{conversation_id}", response_model=ConversationRead)
async def get_conversation(conversation_id: UUID, owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> Conversation:
    return await _conversation_or_404(conversation_id, owner, db)


@router.delete("/conversations/{conversation_id}", status_code=204)
async def delete_conversation(conversation_id: UUID, owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> None:
    conversation = await _conversation_or_404(conversation_id, owner, db)
    await db.delete(conversation)
    await db.commit()


@router.post("/ai/respond", response_model=AgentResponse)
async def respond(payload: AIRequest, owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> AgentResponse:
    try:
        return await orchestrator.run(payload, owner, db)
    except PermissionError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except TimeoutError as exc:
        raise HTTPException(status_code=504, detail="Agent execution deadline exceeded") from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.post("/ai/stream")
async def stream(payload: AIRequest, owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> StreamingResponse:
    request_id = str(uuid4())
    queue: asyncio.Queue[tuple[str, dict] | None] = asyncio.Queue(maxsize=64)
    cancelled = asyncio.Event()

    async def emit(event: str, data: dict) -> None:
        await queue.put((event, data))

    async def worker() -> None:
        try:
            response = await orchestrator.run(payload, owner, db, request_id, emit, cancelled)
            words = response.answer.split(" ")
            for index in range(0, len(words), 12):
                await emit("partial", {"text": " ".join(words[index : index + 12]) + (" " if index + 12 < len(words) else "")})
            await emit("complete", response.model_dump(mode="json"))
        except AgentCancelled:
            await emit("cancelled", {"request_id": request_id})
        except asyncio.CancelledError:
            await emit("cancelled", {"request_id": request_id})
        except Exception as exc:
            await emit("error", {"request_id": request_id, "detail": str(exc)[:240]})
        finally:
            await queue.put(None)
            _runs.pop(request_id, None)

    task = asyncio.create_task(worker())
    _runs[request_id] = (cancelled, task, owner)

    async def events():
        try:
            while True:
                item = await queue.get()
                if item is None:
                    break
                event, data = item
                yield f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False, default=str)}\n\n"
        finally:
            if not task.done():
                cancelled.set()
                task.cancel()

    return StreamingResponse(events(), media_type="text/event-stream", headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no", "X-Request-ID": request_id})


@router.delete("/ai/runs/{request_id}", status_code=202)
async def cancel_run(request_id: str, owner=Depends(identity)) -> dict[str, str]:
    active = _runs.get(request_id)
    if not active:
        raise HTTPException(status_code=404, detail="Active generation not found")
    cancelled, task, run_owner = active
    if run_owner != owner:
        raise HTTPException(status_code=404, detail="Active generation not found")
    cancelled.set()
    task.cancel()
    return {"status": "cancellation_requested", "request_id": request_id}
