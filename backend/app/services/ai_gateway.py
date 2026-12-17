"""Provider-independent local-first AI gateway, specialized agents, and tool guardrails."""

from __future__ import annotations

import json
import uuid
from dataclasses import dataclass
from typing import Any

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.base import utc_now
from app.models.ai import AiMemoryItem, AiToolRun
from app.models.productivity import Goal, Project, Task
from app.services.productivity import local_today


@dataclass(frozen=True)
class AgentConfig:
    key: str
    name: str
    purpose: str
    max_permission: str
    supported_tools: tuple[str, ...]


AGENT_CATALOG: tuple[AgentConfig, ...] = (
    AgentConfig("life", "Life Agent", "Cross-domain daily orchestration and priorities.", "CONFIRM", ("summarize_tasks", "plan_day", "create_task")),
    AgentConfig("daily_planning", "Daily Planning Agent", "Structures today's tasks and calendar blocks.", "CONFIRM", ("plan_day", "create_task")),
    AgentConfig("task", "Task Agent", "Organizes, prioritizes, and proposes tasks.", "CONFIRM", ("summarize_tasks", "create_task")),
    AgentConfig("goal", "Goal Agent", "Tracks milestones and breaks goals into steps.", "SUGGEST", ("summarize_goals", "suggest_milestones")),
    AgentConfig("finance", "Finance Agent", "Summarizes workspace income, expenses, and budgets.", "READ", ("summarize_finance",)),
    AgentConfig("ai_cfo", "AI CFO Agent", "Analyzes cashflow, savings rate, and budget alerts (advisory only).", "SUGGEST", ("summarize_finance", "cfo_advisory")),
    AgentConfig("project", "Project Agent", "Reviews project milestones, deadlines, and progress.", "CONFIRM", ("summarize_projects", "create_task")),
    AgentConfig("business", "Business Agent", "Supports business workspace operations and projects.", "CONFIRM", ("summarize_projects", "summarize_finance")),
    AgentConfig("knowledge", "Knowledge Agent", "Assists with notes, tags, and knowledge organization.", "CONFIRM", ("search_notes", "create_note")),
    AgentConfig("learning", "Learning Agent", "Organizes study plans and learning milestones.", "SUGGEST", ("summarize_goals",)),
    AgentConfig("research", "Research Agent", "Structures research comparisons and citations.", "SUGGEST", ("search_notes",)),
    AgentConfig("creator", "Creator Agent", "Outlines content drafts and editorial plans.", "CONFIRM", ("create_note",)),
    AgentConfig("automation", "Automation Agent", "Recommends safe n8n workflow triggers.", "SUGGEST", ("list_automation_templates",)),
    AgentConfig("analytics", "Analytics Agent", "Explains productivity and finance trends honestly.", "READ", ("summarize_tasks", "summarize_finance")),
)

TOOL_PERMISSIONS: dict[str, str] = {
    "summarize_tasks": "READ",
    "plan_day": "READ",
    "summarize_goals": "READ",
    "summarize_projects": "READ",
    "summarize_finance": "READ",
    "search_notes": "READ",
    "cfo_advisory": "SUGGEST",
    "suggest_milestones": "SUGGEST",
    "list_automation_templates": "SUGGEST",
    "create_task": "CONFIRM",
    "create_note": "CONFIRM",
    "execute_payment": "PROHIBITED",
    "transfer_money": "PROHIBITED",
    "trade_investment": "PROHIBITED",
    "run_sql": "PROHIBITED",
    "run_shell": "PROHIBITED",
}


def check_ollama_status() -> tuple[bool, list[str]]:
    """Query local Ollama /api/tags with short timeout; return (online, model_names)."""
    settings = get_settings()
    try:
        with httpx.Client(timeout=1.5) as client:
            resp = client.get(f"{settings.ollama_base_url.rstrip('/')}/api/tags")
            if resp.status_code == 200:
                models = [
                    str(m.get("name"))
                    for m in resp.json().get("models", [])
                    if m.get("name")
                ]
                return True, models
    except Exception:
        pass
    return False, []


def _build_authorized_context(
    db: Session, *, workspace_id: uuid.UUID, use_memory: bool
) -> tuple[str, dict[str, Any]]:
    """Retrieve authorized workspace summary ONLY (never reads private journal_entries)."""
    today = local_today()
    pending_tasks = db.scalars(
        select(Task).where(
            Task.workspace_id == workspace_id,
            Task.archived_at.is_(None),
            Task.status.notin_(["completed", "cancelled"]),
        )
    ).all()
    active_goals = db.scalars(
        select(Goal).where(
            Goal.workspace_id == workspace_id,
            Goal.archived_at.is_(None),
            Goal.status.in_(["planned", "active"]),
        )
    ).all()
    active_projects = db.scalars(
        select(Project).where(
            Project.workspace_id == workspace_id,
            Project.archived_at.is_(None),
            Project.status.in_(["planning", "active"]),
        )
    ).all()

    memories: list[AiMemoryItem] = []
    if use_memory:
        memories = list(
            db.scalars(
                select(AiMemoryItem).where(
                    AiMemoryItem.workspace_id == workspace_id,
                    AiMemoryItem.is_enabled.is_(True),
                )
            )
        )

    context_dict = {
        "today": today.isoformat(),
        "pending_tasks": [t.title for t in pending_tasks[:8]],
        "pending_task_count": len(pending_tasks),
        "active_goals": [f"{g.title} ({g.progress}%)" for g in active_goals[:5]],
        "active_projects": [f"{p.title} ({p.progress}%)" for p in active_projects[:5]],
        "enabled_memories": [f"{m.title}: {m.content}" for m in memories[:5]],
    }
    text = (
        f"Workspace context ({today}): {len(pending_tasks)} pending tasks, "
        f"{len(active_projects)} active projects, {len(active_goals)} active goals."
    )
    return text, context_dict


def _detect_proposed_task(prompt: str) -> dict[str, Any] | None:
    lower = prompt.strip().lower()
    prefixes = ("create task ", "add task ", "create a task ", "remind me to ")
    for prefix in prefixes:
        if lower.startswith(prefix):
            title = prompt.strip()[len(prefix) :].strip(" .:")
            if title:
                return {"title": title[:240], "priority": "medium"}
    return None


def generate_gateway_reply(
    db: Session,
    *,
    workspace_id: uuid.UUID,
    user_id: uuid.UUID,
    conversation_id: uuid.UUID,
    agent_key: str,
    model_name: str,
    prompt: str,
    use_memory: bool,
) -> tuple[str, str, str, AiToolRun | None]:
    """Generate reply via local Ollama if online, otherwise safe deterministic gateway fallback."""
    context_summary, ctx = _build_authorized_context(
        db, workspace_id=workspace_id, use_memory=use_memory
    )
    proposed_task = _detect_proposed_task(prompt)
    tool_run: AiToolRun | None = None

    if proposed_task:
        tool_run = AiToolRun(
            workspace_id=workspace_id,
            user_id=user_id,
            conversation_id=conversation_id,
            agent_key=agent_key,
            tool_name="create_task",
            permission_level="CONFIRM",
            status="pending_approval",
            input_json=json.dumps(proposed_task),
        )
        db.add(tool_run)
        db.flush()

    settings = get_settings()
    ollama_online, available = check_ollama_status()
    chosen_model = model_name or settings.ollama_model

    if ollama_online and (not available or chosen_model in available):
        try:
            system_msg = (
                "You are THOMU Life OS local assistant. Be concise, accurate, and privacy-first. "
                f"{context_summary} Pending tasks: {ctx['pending_tasks']}. "
                f"Active goals: {ctx['active_goals']}. Active projects: {ctx['active_projects']}."
            )
            with httpx.Client(timeout=20.0) as client:
                r = client.post(
                    f"{settings.ollama_base_url.rstrip('/')}/api/chat",
                    json={
                        "model": chosen_model,
                        "stream": False,
                        "messages": [
                            {"role": "system", "content": system_msg},
                            {"role": "user", "content": prompt},
                        ],
                    },
                )
                if r.status_code == 200:
                    msg_content = r.json().get("message", {}).get("content", "").strip()
                    if msg_content:
                        if tool_run:
                            msg_content += (
                                f"\n\n[Approval Required] Proposed task '{proposed_task['title']}' "
                                "is awaiting your confirmation."
                            )
                        return msg_content, "ollama", chosen_model, tool_run
        except Exception:
            pass

    # Deterministic local gateway fallback when Ollama daemon is not running
    parts = [
        f"[Local AI Gateway • Ollama offline — deterministic workspace summary]",
        context_summary,
    ]
    if ctx["pending_tasks"]:
        parts.append("Pending tasks: " + "; ".join(ctx["pending_tasks"][:5]))
    if ctx["active_goals"]:
        parts.append("Active goals: " + "; ".join(ctx["active_goals"][:4]))
    if ctx["active_projects"]:
        parts.append("Active projects: " + "; ".join(ctx["active_projects"][:4]))
    if ctx["enabled_memories"]:
        parts.append(f"Loaded {len(ctx['enabled_memories'])} approved memory item(s).")
    if proposed_task and tool_run:
        parts.append(
            f"Approval required: I prepared task '{proposed_task['title']}'. "
            "Approve it in the Tool Approval queue to save it to your tasks."
        )
    return "\n".join(parts), "gateway_fallback", "deterministic-local", tool_run


def execute_tool_run(
    db: Session, *, run: AiToolRun, user_id: uuid.UUID
) -> dict[str, Any]:
    """Execute an approved CONFIRM/READ tool safely inside the authorized workspace."""
    perm = TOOL_PERMISSIONS.get(run.tool_name, "PROHIBITED")
    if perm == "PROHIBITED":
        run.status = "blocked_prohibited"
        run.executed_at = utc_now()
        raise PermissionError(f"Tool '{run.tool_name}' is strictly PROHIBITED.")

    payload = json.loads(run.input_json or "{}")
    if run.tool_name == "create_task":
        title = str(payload.get("title", "")).strip()
        if not title:
            raise ValueError("Task title is required.")
        task = Task(
            workspace_id=run.workspace_id,
            created_by_id=user_id,
            assigned_user_id=user_id,
            title=title[:240],
            priority=str(payload.get("priority", "medium")),
            status="not_started",
        )
        db.add(task)
        db.flush()
        out = {"created_task_id": str(task.id), "title": task.title}
    elif run.tool_name == "summarize_tasks":
        count = len(
            db.scalars(
                select(Task).where(
                    Task.workspace_id == run.workspace_id, Task.archived_at.is_(None)
                )
            ).all()
        )
        out = {"total_active_tasks": count}
    else:
        out = {"status": "acknowledged", "tool": run.tool_name}

    run.status = "approved_executed" if perm == "CONFIRM" else "completed"
    run.output_json = json.dumps(out)
    run.executed_at = utc_now()
    return out
