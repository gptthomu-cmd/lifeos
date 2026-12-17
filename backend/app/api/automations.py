"""Stage 7 automation workflows, secured webhooks, templates, and connector registry."""

from __future__ import annotations

import hmac
import secrets
import uuid

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.core.security import hash_token
from app.database.base import utc_now
from app.database.session import get_db
from app.models.automation import (
    AutomationExecution,
    AutomationWorkflow,
    IntegrationConnection,
)
from app.schemas.automation import (
    AutomationSummaryOut,
    ExecutionOut,
    IntegrationConfigure,
    IntegrationOut,
    WorkflowCreate,
    WorkflowCreateWithSecretOut,
    WorkflowOut,
    WorkflowUpdate,
)

router = APIRouter(prefix="/automations", tags=["automations"])

AUTOMATION_TEMPLATES = [
    {"key": "daily_planning", "category": "personal", "name": "Daily Planning Summary", "trigger_type": "schedule", "schedule_cron": "0 8 * * *", "description": "Compiles today's pending tasks and calendar agenda."},
    {"key": "task_reminder", "category": "personal", "name": "Upcoming Task Reminder", "trigger_type": "schedule", "schedule_cron": "0 9 * * *", "description": "Creates in-app alerts for tasks due within 24 hours."},
    {"key": "monthly_finance", "category": "personal", "name": "Monthly Personal Finance Summary", "trigger_type": "schedule", "schedule_cron": "0 18 28 * *", "description": "Summarizes INR income, expenses, and savings rate."},
    {"key": "project_deadline", "category": "business", "name": "Project Deadline Reminder", "trigger_type": "schedule", "schedule_cron": "0 9 * * 1-5", "description": "Flags active business projects approaching deadline."},
    {"key": "asset_maintenance", "category": "business", "name": "Asset Maintenance Reminder", "trigger_type": "schedule", "schedule_cron": "0 10 * * 1", "description": "Checks upcoming business asset maintenance schedules."},
    {"key": "doc_ingestion", "category": "knowledge", "name": "Document Ingestion Pipeline", "trigger_type": "webhook", "schedule_cron": None, "description": "Queues newly uploaded documents for text extraction."},
    {"key": "ai_doc_summary", "category": "ai", "name": "Summarize Authorized Documents", "trigger_type": "manual", "schedule_cron": None, "description": "Runs local AI summarization over workspace-approved notes."},
]

DEFAULT_CONNECTORS = [
    ("google_calendar", "Google Calendar"),
    ("google_drive", "Google Drive"),
    ("gmail", "Gmail"),
    ("github", "GitHub"),
    ("notion", "Notion"),
    ("telegram", "Telegram"),
    ("discord", "Discord"),
    ("n8n", "Self-Hosted n8n"),
]


def _serialize_wf(wf: AutomationWorkflow) -> WorkflowOut:
    return WorkflowOut(
        id=wf.id,
        workspace_id=wf.workspace_id,
        name=wf.name,
        description=wf.description,
        category=wf.category,
        trigger_type=wf.trigger_type,
        schedule_cron=wf.schedule_cron,
        n8n_workflow_id=wf.n8n_workflow_id,
        is_enabled=wf.is_enabled,
        has_webhook_secret=bool(wf.webhook_secret_hash),
        last_run_at=wf.last_run_at,
        created_at=wf.created_at,
    )


def _serialize_exec(ex: AutomationExecution) -> ExecutionOut:
    return ExecutionOut(
        id=ex.id,
        workflow_id=ex.workflow_id,
        trigger_source=ex.trigger_source,
        status=ex.status,
        idempotency_key=ex.idempotency_key,
        output_summary=ex.output_summary,
        error_message=ex.error_message,
        started_at=ex.started_at,
        finished_at=ex.finished_at,
    )


@router.get("/templates")
def list_templates():
    return AUTOMATION_TEMPLATES


@router.get("/summary", response_model=AutomationSummaryOut)
def get_automation_summary(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> AutomationSummaryOut:
    workflows = db.scalars(
        select(AutomationWorkflow).where(
            AutomationWorkflow.workspace_id == ctx.workspace.id
        )
    ).all()
    execs = db.scalars(
        select(AutomationExecution)
        .where(AutomationExecution.workspace_id == ctx.workspace.id)
        .order_by(AutomationExecution.started_at.desc())
        .limit(20)
    ).all()
    return AutomationSummaryOut(
        workspace_id=ctx.workspace.id,
        active_workflows=sum(1 for w in workflows if w.is_enabled),
        paused_workflows=sum(1 for w in workflows if not w.is_enabled),
        failed_executions=sum(1 for e in execs if e.status == "failed"),
        recent_executions=[_serialize_exec(e) for e in execs[:10]],
        n8n_status="not_configured (ready for self-hosted n8n webhook/API)",
    )


@router.get("/workflows", response_model=list[WorkflowOut])
def list_workflows(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[WorkflowOut]:
    rows = db.scalars(
        select(AutomationWorkflow)
        .where(AutomationWorkflow.workspace_id == ctx.workspace.id)
        .order_by(AutomationWorkflow.created_at.desc())
    ).all()
    return [_serialize_wf(r) for r in rows]


@router.post("/workflows", response_model=WorkflowCreateWithSecretOut, status_code=201)
def create_workflow(
    payload: WorkflowCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> WorkflowCreateWithSecretOut:
    raw_secret: str | None = None
    secret_hash: str | None = None
    if payload.trigger_type == "webhook":
        raw_secret = secrets.token_urlsafe(24)
        secret_hash = hash_token(raw_secret)

    wf = AutomationWorkflow(
        workspace_id=ctx.workspace.id,
        created_by_id=ctx.user.id,
        name=payload.name.strip(),
        description=payload.description,
        category=payload.category,
        trigger_type=payload.trigger_type,
        schedule_cron=payload.schedule_cron,
        n8n_workflow_id=payload.n8n_workflow_id,
        webhook_secret_hash=secret_hash,
        is_enabled=payload.is_enabled,
    )
    db.add(wf)
    db.flush()
    record_audit_log(
        db,
        action="automation.workflow_create",
        resource_type="automation_workflow",
        resource_id=str(wf.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created workflow '{wf.name}'.",
    )
    db.commit()
    db.refresh(wf)
    base = _serialize_wf(wf)
    return WorkflowCreateWithSecretOut(
        **base.model_dump(), generated_webhook_secret=raw_secret
    )


@router.patch("/workflows/{workflow_id}", response_model=WorkflowOut)
def update_workflow(
    workflow_id: uuid.UUID,
    payload: WorkflowUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> WorkflowOut:
    wf = db.scalar(
        select(AutomationWorkflow).where(
            AutomationWorkflow.id == workflow_id,
            AutomationWorkflow.workspace_id == ctx.workspace.id,
        )
    )
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "name" and isinstance(v, str):
            v = v.strip()
        setattr(wf, k, v)
    db.commit()
    db.refresh(wf)
    return _serialize_wf(wf)


@router.post("/workflows/{workflow_id}/run", response_model=ExecutionOut)
def run_workflow_manually(
    workflow_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> ExecutionOut:
    wf = db.scalar(
        select(AutomationWorkflow).where(
            AutomationWorkflow.id == workflow_id,
            AutomationWorkflow.workspace_id == ctx.workspace.id,
        )
    )
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found.")
    if not wf.is_enabled:
        raise HTTPException(status_code=409, detail="Workflow is paused. Enable it before running.")

    now = utc_now()
    ex = AutomationExecution(
        workspace_id=ctx.workspace.id,
        workflow_id=wf.id,
        trigger_source="manual",
        status="succeeded",
        output_summary=f"Executed workflow '{wf.name}' ({wf.category}).",
        started_at=now,
        finished_at=now,
    )
    wf.last_run_at = now
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return _serialize_exec(ex)


@router.post("/webhooks/{workflow_id}", response_model=ExecutionOut)
def trigger_webhook(
    workflow_id: uuid.UUID,
    x_webhook_secret: str | None = Header(default=None, alias="X-Webhook-Secret"),
    x_idempotency_key: str | None = Header(default=None, alias="X-Idempotency-Key"),
    db: Session = Depends(get_db),
) -> ExecutionOut:
    """Secure webhook receiver validating shared secret hash and idempotency key."""
    wf = db.scalar(select(AutomationWorkflow).where(AutomationWorkflow.id == workflow_id))
    if not wf or not wf.webhook_secret_hash:
        raise HTTPException(status_code=404, detail="Webhook endpoint not found.")
    if not x_webhook_secret or not hmac.compare_digest(
        hash_token(x_webhook_secret), wf.webhook_secret_hash
    ):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid webhook secret.")
    if not wf.is_enabled:
        raise HTTPException(status_code=409, detail="Workflow is paused.")

    if x_idempotency_key:
        dup = db.scalar(
            select(AutomationExecution).where(
                AutomationExecution.workflow_id == wf.id,
                AutomationExecution.idempotency_key == x_idempotency_key,
            )
        )
        if dup:
            raise HTTPException(status_code=409, detail="Duplicate webhook idempotency key.")

    now = utc_now()
    ex = AutomationExecution(
        workspace_id=wf.workspace_id,
        workflow_id=wf.id,
        trigger_source="webhook",
        status="succeeded",
        idempotency_key=x_idempotency_key,
        output_summary=f"Webhook execution accepted for '{wf.name}'.",
        started_at=now,
        finished_at=now,
    )
    wf.last_run_at = now
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return _serialize_exec(ex)


@router.get("/integrations", response_model=list[IntegrationOut])
def list_integrations(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[IntegrationOut]:
    existing = {
        c.provider: c
        for c in db.scalars(
            select(IntegrationConnection).where(
                IntegrationConnection.workspace_id == ctx.workspace.id
            )
        ).all()
    }
    out: list[IntegrationOut] = []
    for provider, label in DEFAULT_CONNECTORS:
        conn = existing.get(provider)
        if conn:
            out.append(
                IntegrationOut(
                    id=conn.id,
                    provider=conn.provider,
                    display_name=conn.display_name,
                    status=conn.status,
                    scopes=conn.scopes,
                    last_checked_at=conn.last_checked_at,
                )
            )
        else:
            out.append(
                IntegrationOut(
                    provider=provider,
                    display_name=label,
                    status="not_configured",
                )
            )
    return out


@router.post("/integrations", response_model=IntegrationOut)
def register_integration(
    payload: IntegrationConfigure,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> IntegrationOut:
    conn = db.scalar(
        select(IntegrationConnection).where(
            IntegrationConnection.workspace_id == ctx.workspace.id,
            IntegrationConnection.provider == payload.provider,
        )
    )
    if not conn:
        conn = IntegrationConnection(
            workspace_id=ctx.workspace.id,
            provider=payload.provider,
            display_name=payload.display_name.strip(),
            status="configured",
            scopes=payload.scopes,
            last_checked_at=utc_now(),
        )
        db.add(conn)
    else:
        conn.display_name = payload.display_name.strip()
        conn.scopes = payload.scopes
        conn.status = "configured"
        conn.last_checked_at = utc_now()
    db.commit()
    db.refresh(conn)
    return IntegrationOut(
        id=conn.id,
        provider=conn.provider,
        display_name=conn.display_name,
        status=conn.status,
        scopes=conn.scopes,
        last_checked_at=conn.last_checked_at,
    )
