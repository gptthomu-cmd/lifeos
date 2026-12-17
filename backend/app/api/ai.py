"""Stage 6 AI Gateway, Conversations, Specialized Agents, Memory, and Tool Approval API."""

from __future__ import annotations

import json
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.core.config import get_settings
from app.database.base import utc_now
from app.database.session import get_db
from app.models.ai import AiConversation, AiMemoryItem, AiMessage, AiToolRun
from app.schemas.ai import (
    AgentDefinitionOut,
    AiGatewayStatusOut,
    AiMessageOut,
    ChatMessageCreate,
    ChatTurnResponse,
    ConversationCreate,
    ConversationOut,
    ConversationUpdate,
    MemoryCreate,
    MemoryOut,
    MemoryUpdate,
    ToolExecutionRequest,
    ToolRunOut,
)
from app.services.ai_gateway import (
    AGENT_CATALOG,
    TOOL_PERMISSIONS,
    check_ollama_status,
    execute_tool_run,
    generate_gateway_reply,
)

router = APIRouter(prefix="/ai", tags=["ai"])


def _serialize_tool_run(run: AiToolRun) -> ToolRunOut:
    return ToolRunOut(
        id=run.id,
        workspace_id=run.workspace_id,
        conversation_id=run.conversation_id,
        agent_key=run.agent_key,
        tool_name=run.tool_name,
        permission_level=run.permission_level,
        status=run.status,
        input_payload=json.loads(run.input_json or "{}"),
        output_payload=json.loads(run.output_json) if run.output_json else None,
        created_at=run.created_at,
        executed_at=run.executed_at,
    )


@router.get("/gateway/status", response_model=AiGatewayStatusOut)
def get_gateway_status() -> AiGatewayStatusOut:
    settings = get_settings()
    online, models = check_ollama_status()
    return AiGatewayStatusOut(
        local_provider="ollama",
        ollama_base_url=settings.ollama_base_url,
        ollama_online=online,
        configured_model=settings.ollama_model,
        available_models=models,
        cloud_provider_enabled=False,
        privacy_notice=(
            "Local-first AI gateway. Private journal entries are never sent to AI tools. "
            "Cloud providers are disabled unless explicitly configured."
        ),
    )


@router.get("/agents", response_model=list[AgentDefinitionOut])
def list_agents() -> list[AgentDefinitionOut]:
    return [
        AgentDefinitionOut(
            key=a.key,
            name=a.name,
            purpose=a.purpose,
            max_permission=a.max_permission,
            supported_tools=list(a.supported_tools),
        )
        for a in AGENT_CATALOG
    ]


@router.get("/conversations", response_model=list[ConversationOut])
def list_conversations(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[ConversationOut]:
    rows = db.scalars(
        select(AiConversation)
        .where(
            AiConversation.workspace_id == ctx.workspace.id,
            AiConversation.user_id == ctx.user.id,
            AiConversation.archived_at.is_(None),
        )
        .order_by(AiConversation.updated_at.desc())
    ).all()
    return [
        ConversationOut(
            id=c.id,
            workspace_id=c.workspace_id,
            title=c.title,
            agent_key=c.agent_key,
            provider=c.provider,
            model_name=c.model_name,
            archived_at=c.archived_at,
            created_at=c.created_at,
            updated_at=c.updated_at,
        )
        for c in rows
    ]


@router.post("/conversations", response_model=ConversationOut, status_code=201)
def create_conversation(
    payload: ConversationCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ConversationOut:
    conv = AiConversation(
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        title=payload.title.strip(),
        agent_key=payload.agent_key,
        model_name=payload.model_name,
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return ConversationOut(
        id=conv.id,
        workspace_id=conv.workspace_id,
        title=conv.title,
        agent_key=conv.agent_key,
        provider=conv.provider,
        model_name=conv.model_name,
        archived_at=conv.archived_at,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
    )


@router.patch("/conversations/{conversation_id}", response_model=ConversationOut)
def update_conversation(
    conversation_id: uuid.UUID,
    payload: ConversationUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ConversationOut:
    conv = db.scalar(
        select(AiConversation).where(
            AiConversation.id == conversation_id,
            AiConversation.workspace_id == ctx.workspace.id,
            AiConversation.user_id == ctx.user.id,
        )
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if payload.title is not None:
        conv.title = payload.title.strip()
    if payload.archived is True:
        conv.archived_at = utc_now()
    elif payload.archived is False:
        conv.archived_at = None
    db.commit()
    db.refresh(conv)
    return ConversationOut(
        id=conv.id,
        workspace_id=conv.workspace_id,
        title=conv.title,
        agent_key=conv.agent_key,
        provider=conv.provider,
        model_name=conv.model_name,
        archived_at=conv.archived_at,
        created_at=conv.created_at,
        updated_at=conv.updated_at,
    )


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    conv = db.scalar(
        select(AiConversation).where(
            AiConversation.id == conversation_id,
            AiConversation.workspace_id == ctx.workspace.id,
            AiConversation.user_id == ctx.user.id,
        )
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
    return {"status": "deleted"}


@router.get("/conversations/{conversation_id}/messages", response_model=list[AiMessageOut])
def list_messages(
    conversation_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[AiMessageOut]:
    conv = db.scalar(
        select(AiConversation).where(
            AiConversation.id == conversation_id,
            AiConversation.workspace_id == ctx.workspace.id,
            AiConversation.user_id == ctx.user.id,
        )
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    rows = db.scalars(
        select(AiMessage)
        .where(AiMessage.conversation_id == conv.id)
        .order_by(AiMessage.created_at.asc())
    ).all()
    return [
        AiMessageOut(
            id=m.id,
            conversation_id=m.conversation_id,
            role=m.role,
            content=m.content,
            provider_used=m.provider_used,
            model_used=m.model_used,
            created_at=m.created_at,
        )
        for m in rows
    ]


@router.post("/conversations/{conversation_id}/messages", response_model=ChatTurnResponse)
def send_message(
    conversation_id: uuid.UUID,
    payload: ChatMessageCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ChatTurnResponse:
    conv = db.scalar(
        select(AiConversation).where(
            AiConversation.id == conversation_id,
            AiConversation.workspace_id == ctx.workspace.id,
            AiConversation.user_id == ctx.user.id,
        )
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    user_msg = AiMessage(
        workspace_id=ctx.workspace.id,
        conversation_id=conv.id,
        role="user",
        content=payload.content.strip(),
    )
    db.add(user_msg)
    db.flush()

    reply_text, provider_used, model_used, tool_run = generate_gateway_reply(
        db,
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        conversation_id=conv.id,
        agent_key=conv.agent_key,
        model_name=conv.model_name,
        prompt=payload.content.strip(),
        use_memory=payload.use_memory,
    )

    assistant_msg = AiMessage(
        workspace_id=ctx.workspace.id,
        conversation_id=conv.id,
        role="assistant",
        content=reply_text,
        provider_used=provider_used,
        model_used=model_used,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    if tool_run:
        db.refresh(tool_run)

    return ChatTurnResponse(
        user_message=AiMessageOut(
            id=user_msg.id,
            conversation_id=user_msg.conversation_id,
            role=user_msg.role,
            content=user_msg.content,
            provider_used=None,
            model_used=None,
            created_at=user_msg.created_at,
        ),
        assistant_message=AiMessageOut(
            id=assistant_msg.id,
            conversation_id=assistant_msg.conversation_id,
            role=assistant_msg.role,
            content=assistant_msg.content,
            provider_used=assistant_msg.provider_used,
            model_used=assistant_msg.model_used,
            created_at=assistant_msg.created_at,
        ),
        proposed_tool_run=_serialize_tool_run(tool_run) if tool_run else None,
    )


@router.get("/tool-runs", response_model=list[ToolRunOut])
def list_tool_runs(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[ToolRunOut]:
    rows = db.scalars(
        select(AiToolRun)
        .where(AiToolRun.workspace_id == ctx.workspace.id)
        .order_by(AiToolRun.created_at.desc())
        .limit(50)
    ).all()
    return [_serialize_tool_run(r) for r in rows]


@router.post("/tool-runs/execute", response_model=ToolRunOut)
def request_tool_execution(
    payload: ToolExecutionRequest,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ToolRunOut:
    """Enforce READ/SUGGEST/CONFIRM/PROHIBITED permission boundary."""
    perm = TOOL_PERMISSIONS.get(payload.tool_name, "PROHIBITED")
    run = AiToolRun(
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        agent_key=payload.agent_key,
        tool_name=payload.tool_name,
        permission_level=perm,
        status="pending_approval" if perm in {"CONFIRM", "RESTRICTED"} else "completed",
        input_json=json.dumps(payload.input_payload),
    )
    db.add(run)
    db.flush()

    if perm == "PROHIBITED":
        run.status = "blocked_prohibited"
        record_audit_log(
            db,
            action="ai.tool_blocked",
            resource_type="ai_tool_run",
            resource_id=str(run.id),
            user_id=ctx.user.id,
            workspace_id=ctx.workspace.id,
            detail=f"Blocked PROHIBITED tool '{payload.tool_name}'.",
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Tool '{payload.tool_name}' is prohibited for AI execution.",
        )

    if perm == "READ":
        execute_tool_run(db, run=run, user_id=ctx.user.id)

    db.commit()
    db.refresh(run)
    return _serialize_tool_run(run)


@router.post("/tool-runs/{run_id}/approve", response_model=ToolRunOut)
def approve_tool_run(
    run_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ToolRunOut:
    run = db.scalar(
        select(AiToolRun).where(
            AiToolRun.id == run_id, AiToolRun.workspace_id == ctx.workspace.id
        )
    )
    if not run:
        raise HTTPException(status_code=404, detail="Tool run not found.")
    if run.status != "pending_approval":
        raise HTTPException(status_code=409, detail="Tool run is not pending approval.")
    try:
        execute_tool_run(db, run=run, user_id=ctx.user.id)
    except PermissionError as exc:
        db.commit()
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    record_audit_log(
        db,
        action="ai.tool_approved",
        resource_type="ai_tool_run",
        resource_id=str(run.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Approved and executed '{run.tool_name}'.",
    )
    db.commit()
    db.refresh(run)
    return _serialize_tool_run(run)


@router.post("/tool-runs/{run_id}/reject", response_model=ToolRunOut)
def reject_tool_run(
    run_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ToolRunOut:
    run = db.scalar(
        select(AiToolRun).where(
            AiToolRun.id == run_id, AiToolRun.workspace_id == ctx.workspace.id
        )
    )
    if not run:
        raise HTTPException(status_code=404, detail="Tool run not found.")
    run.status = "rejected"
    db.commit()
    db.refresh(run)
    return _serialize_tool_run(run)


@router.get("/memory", response_model=list[MemoryOut])
def list_memory(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[MemoryOut]:
    rows = db.scalars(
        select(AiMemoryItem)
        .where(AiMemoryItem.workspace_id == ctx.workspace.id)
        .order_by(AiMemoryItem.updated_at.desc())
    ).all()
    return [
        MemoryOut(
            id=m.id,
            workspace_id=m.workspace_id,
            category=m.category,
            title=m.title,
            content=m.content,
            is_enabled=m.is_enabled,
            source=m.source,
            created_at=m.created_at,
            updated_at=m.updated_at,
        )
        for m in rows
    ]


@router.post("/memory", response_model=MemoryOut, status_code=201)
def create_memory(
    payload: MemoryCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> MemoryOut:
    item = AiMemoryItem(
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        category=payload.category,
        title=payload.title.strip(),
        content=payload.content.strip(),
        is_enabled=payload.is_enabled,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return MemoryOut(
        id=item.id,
        workspace_id=item.workspace_id,
        category=item.category,
        title=item.title,
        content=item.content,
        is_enabled=item.is_enabled,
        source=item.source,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.patch("/memory/{memory_id}", response_model=MemoryOut)
def update_memory(
    memory_id: uuid.UUID,
    payload: MemoryUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> MemoryOut:
    item = db.scalar(
        select(AiMemoryItem).where(
            AiMemoryItem.id == memory_id,
            AiMemoryItem.workspace_id == ctx.workspace.id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail="Memory item not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return MemoryOut(
        id=item.id,
        workspace_id=item.workspace_id,
        category=item.category,
        title=item.title,
        content=item.content,
        is_enabled=item.is_enabled,
        source=item.source,
        created_at=item.created_at,
        updated_at=item.updated_at,
    )


@router.delete("/memory/{memory_id}")
def delete_memory(
    memory_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    item = db.scalar(
        select(AiMemoryItem).where(
            AiMemoryItem.id == memory_id,
            AiMemoryItem.workspace_id == ctx.workspace.id,
        )
    )
    if not item:
        raise HTTPException(status_code=404, detail="Memory item not found.")
    db.delete(item)
    db.commit()
    return {"status": "deleted"}
