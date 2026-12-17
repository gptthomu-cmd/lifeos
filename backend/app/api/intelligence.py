"""Stage 10 API: Central Intelligence, Analytics, Reviews, Life Twin, Simulator, Command, Creator OS & Health."""

from __future__ import annotations

import json
import uuid
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log, require_roles
from app.core.config import get_settings
from app.database.base import utc_now
from app.database.session import check_database_connection, get_db
from app.models.ai import AiConversation, AiMemoryItem, AiToolRun
from app.models.automation import AutomationExecution, AutomationWorkflow, IntegrationConnection
from app.models.business import BusinessAsset, WorkOrder
from app.models.finance import (
    FinancialAccount,
    FinancialTransaction,
    SavingsGoal,
    WealthAsset,
    WealthLiability,
)
from app.models.intelligence import (
    CreatorContent,
    DigitalLifeTwin,
    ReviewReport,
    ScenarioSimulation,
)
from app.models.knowledge import Note
from app.models.productivity import Goal, Habit, HabitLog, Project, Task
from app.models.second_brain import DocumentChunk, KnowledgeDocument, LearningCourse, ResearchProject
from app.schemas.intelligence import (
    CommandRequest,
    CommandResponse,
    CreatorContentCreateRequest,
    CreatorContentResponse,
    CreatorContentUpdateRequest,
    LifeTwinResponse,
    LifeTwinUpdateRequest,
    ReviewGenerateRequest,
    ReviewReportResponse,
    ReviewUpdateRequest,
    ScenarioResponse,
    SimulatorRunRequest,
)
from app.services.ai_gateway import AGENT_CATALOG, check_ollama_status
from app.services.documents import STORAGE_ROOT
from app.services.finance import calculate_account_balance, quantize_money
from app.services.productivity import local_today

router = APIRouter(prefix="/intelligence", tags=["intelligence"])


def _safe_json_loads(raw: str | None, fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return fallback


def _collect_workspace_analytics(db: Session, workspace_id: uuid.UUID) -> dict[str, Any]:
    """Compute real, workspace-isolated analytics across all modules without fabricated numbers."""
    today = local_today()
    month_start = today.replace(day=1)
    week_start = today - timedelta(days=today.weekday())

    tasks = db.scalars(
        select(Task).where(Task.workspace_id == workspace_id, Task.archived_at.is_(None))
    ).all()
    completed_tasks = sum(1 for t in tasks if t.status == "completed")
    overdue_tasks = sum(
        1
        for t in tasks
        if t.due_date and t.due_date < today and t.status not in {"completed", "cancelled"}
    )
    open_tasks = sum(1 for t in tasks if t.status not in {"completed", "cancelled"})

    goals = db.scalars(
        select(Goal).where(Goal.workspace_id == workspace_id, Goal.archived_at.is_(None))
    ).all()
    active_goals = [g for g in goals if g.status == "active"]
    avg_goal_progress = (
        round(sum(g.progress for g in active_goals) / len(active_goals)) if active_goals else 0
    )

    projects = db.scalars(
        select(Project).where(Project.workspace_id == workspace_id, Project.archived_at.is_(None))
    ).all()
    active_projects = [p for p in projects if p.status in {"planning", "active"}]

    habits = db.scalars(
        select(Habit).where(Habit.workspace_id == workspace_id, Habit.archived_at.is_(None))
    ).all()
    habit_logs_7d = db.scalar(
        select(func.count())
        .select_from(HabitLog)
        .where(
            HabitLog.workspace_id == workspace_id,
            HabitLog.log_date >= today - timedelta(days=6),
            HabitLog.completed.is_(True),
        )
    ) or 0

    accounts = db.scalars(
        select(FinancialAccount).where(FinancialAccount.workspace_id == workspace_id)
    ).all()
    total_balance = sum((calculate_account_balance(db, a) for a in accounts), Decimal("0.00"))

    month_txs = db.scalars(
        select(FinancialTransaction).where(
            FinancialTransaction.workspace_id == workspace_id,
            FinancialTransaction.is_reversed.is_(False),
            FinancialTransaction.tx_date >= month_start,
        )
    ).all()
    monthly_income = sum(
        (quantize_money(t.amount) for t in month_txs if t.transaction_type == "income"),
        Decimal("0.00"),
    )
    monthly_expenses = sum(
        (quantize_money(t.amount) for t in month_txs if t.transaction_type == "expense"),
        Decimal("0.00"),
    )
    monthly_cashflow = quantize_money(monthly_income - monthly_expenses)
    savings_rate_pct = (
        float((monthly_cashflow / monthly_income) * Decimal("100"))
        if monthly_income > Decimal("0.00")
        else 0.0
    )

    savings_goals = db.scalars(
        select(SavingsGoal).where(SavingsGoal.workspace_id == workspace_id)
    ).all()
    savings_target_total = sum((quantize_money(s.target_amount) for s in savings_goals), Decimal("0.00"))
    savings_current_total = sum((quantize_money(s.current_amount) for s in savings_goals), Decimal("0.00"))

    notes_count = db.scalar(
        select(func.count())
        .select_from(Note)
        .where(Note.workspace_id == workspace_id, Note.archived_at.is_(None))
    ) or 0
    docs_count = db.scalar(
        select(func.count())
        .select_from(KnowledgeDocument)
        .where(KnowledgeDocument.workspace_id == workspace_id, KnowledgeDocument.archived_at.is_(None))
    ) or 0
    courses = db.scalars(
        select(LearningCourse).where(LearningCourse.workspace_id == workspace_id)
    ).all()
    avg_learning_pct = (
        round(sum(c.progress_pct for c in courses) / len(courses)) if courses else 0
    )
    research_count = db.scalar(
        select(func.count()).select_from(ResearchProject).where(ResearchProject.workspace_id == workspace_id)
    ) or 0

    workflows_active = db.scalar(
        select(func.count())
        .select_from(AutomationWorkflow)
        .where(AutomationWorkflow.workspace_id == workspace_id, AutomationWorkflow.is_enabled.is_(True))
    ) or 0
    executions_total = db.scalar(
        select(func.count())
        .select_from(AutomationExecution)
        .where(AutomationExecution.workspace_id == workspace_id)
    ) or 0
    ai_runs_total = db.scalar(
        select(func.count()).select_from(AiToolRun).where(AiToolRun.workspace_id == workspace_id)
    ) or 0

    assets_count = db.scalar(
        select(func.count()).select_from(BusinessAsset).where(BusinessAsset.workspace_id == workspace_id)
    ) or 0
    open_work_orders = db.scalar(
        select(func.count())
        .select_from(WorkOrder)
        .where(WorkOrder.workspace_id == workspace_id, WorkOrder.status != "completed")
    ) or 0

    missing_warnings: list[str] = []
    if len(tasks) < 3:
        missing_warnings.append("Low task volume (< 3 tasks): completion ratios may look extreme.")
    if len(month_txs) == 0:
        missing_warnings.append("No transactions recorded in the current month yet.")
    if len(habits) == 0:
        missing_warnings.append("No habits configured yet for 7-day consistency telemetry.")
    if len(courses) == 0 and docs_count == 0:
        missing_warnings.append("No Second Brain documents or learning courses tracked in this workspace.")

    return {
        "workspace_id": str(workspace_id),
        "generated_on": str(today),
        "week_start": str(week_start),
        "productivity": {
            "total_tasks": len(tasks),
            "open_tasks": open_tasks,
            "completed_tasks": completed_tasks,
            "overdue_tasks": overdue_tasks,
            "completion_rate_pct": round((completed_tasks / len(tasks)) * 100) if tasks else 0,
            "active_goals": len(active_goals),
            "avg_goal_progress_pct": avg_goal_progress,
            "active_projects": len(active_projects),
            "habits_count": len(habits),
            "habit_checkins_7d": int(habit_logs_7d),
        },
        "finance": {
            "total_balance_inr": str(quantize_money(total_balance)),
            "monthly_income_inr": str(quantize_money(monthly_income)),
            "monthly_expenses_inr": str(quantize_money(monthly_expenses)),
            "monthly_cashflow_inr": str(monthly_cashflow),
            "savings_rate_pct": round(savings_rate_pct, 1),
            "savings_target_inr": str(quantize_money(savings_target_total)),
            "savings_current_inr": str(quantize_money(savings_current_total)),
        },
        "knowledge": {
            "notes_count": int(notes_count),
            "documents_count": int(docs_count),
            "courses_count": len(courses),
            "avg_learning_progress_pct": avg_learning_pct,
            "research_projects_count": int(research_count),
        },
        "operations_and_ai": {
            "active_workflows": int(workflows_active),
            "automation_executions": int(executions_total),
            "ai_tool_runs": int(ai_runs_total),
            "tracked_assets": int(assets_count),
            "open_work_orders": int(open_work_orders),
        },
        "data_coverage": {
            "has_sufficient_data": len(missing_warnings) == 0,
            "warnings": missing_warnings,
        },
    }


def _review_to_response(row: ReviewReport) -> ReviewReportResponse:
    return ReviewReportResponse(
        id=row.id,
        workspace_id=row.workspace_id,
        period_type=row.period_type,
        period_start=row.period_start,
        period_end=row.period_end,
        title=row.title,
        summary_markdown=row.summary_markdown,
        metrics=_safe_json_loads(row.metrics_json, {}),
        status=row.status,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _creator_to_response(row: CreatorContent) -> CreatorContentResponse:
    tags = [t.strip() for t in (row.tags_csv or "").split(",") if t.strip()]
    return CreatorContentResponse(
        id=row.id,
        workspace_id=row.workspace_id,
        title=row.title,
        platform=row.platform,
        content_type=row.content_type,
        status=row.status,
        scheduled_for=row.scheduled_for,
        body_markdown=row.body_markdown,
        tags=tags,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


@router.get("/overview", summary="Unified Stage 10 intelligence overview")
@router.get("/analytics", summary="Workspace life & business analytics backed strictly by DB rows")
def get_analytics(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return _collect_workspace_analytics(db, ctx.workspace.id)


@router.get("/reviews", response_model=list[ReviewReportResponse], summary="List saved/draft weekly & monthly reviews")
def list_reviews(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[ReviewReportResponse]:
    rows = db.scalars(
        select(ReviewReport)
        .where(ReviewReport.workspace_id == ctx.workspace.id)
        .order_by(ReviewReport.created_at.desc())
    ).all()
    return [_review_to_response(r) for r in rows]


@router.post("/reviews/generate", response_model=ReviewReportResponse, status_code=status.HTTP_201_CREATED)
def generate_review(
    payload: ReviewGenerateRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> ReviewReportResponse:
    """Generate an editable weekly or monthly review draft strictly from current workspace DB metrics."""
    today = local_today()
    if payload.period_type == "weekly":
        p_start = today - timedelta(days=today.weekday())
        p_end = p_start + timedelta(days=6)
        label = f"Weekly Review ({p_start.isoformat()} to {p_end.isoformat()})"
    else:
        p_start = today.replace(day=1)
        p_end = today
        label = f"Monthly Review ({today.strftime('%B %Y')})"

    metrics = _collect_workspace_analytics(db, ctx.workspace.id)
    prod = metrics["productivity"]
    fin = metrics["finance"]
    know = metrics["knowledge"]
    warnings = metrics["data_coverage"]["warnings"]

    md_lines = [
        f"# {label}",
        f"**Workspace:** {ctx.workspace.name} ({ctx.workspace.workspace_type})",
        "",
        "## Productivity & Goals",
        f"- Completed tasks: {prod['completed_tasks']} / {prod['total_tasks']} ({prod['completion_rate_pct']}%)",
        f"- Overdue tasks: {prod['overdue_tasks']}",
        f"- Active goals: {prod['active_goals']} (avg progress {prod['avg_goal_progress_pct']}%)",
        f"- Active projects: {prod['active_projects']}",
        f"- Habit check-ins (last 7 days): {prod['habit_checkins_7d']}",
        "",
        "## Financial Summary (INR)",
        f"- Account balance total: ₹{fin['total_balance_inr']}",
        f"- Month income: ₹{fin['monthly_income_inr']} | Expenses: ₹{fin['monthly_expenses_inr']}",
        f"- Net monthly cashflow: ₹{fin['monthly_cashflow_inr']} (savings rate {fin['savings_rate_pct']}%)",
        "",
        "## Second Brain & Learning",
        f"- Notes: {know['notes_count']} | Documents: {know['documents_count']}",
        f"- Learning courses: {know['courses_count']} (avg {know['avg_learning_progress_pct']}%)",
        "",
        "## Next Priorities (Editable Draft)",
        "- Review overdue tasks and confirm next week's top 3 deliverables.",
    ]
    if warnings:
        md_lines.extend(["", "## Data Coverage Notes", *[f"- {w}" for w in warnings]])

    row = ReviewReport(
        workspace_id=ctx.workspace.id,
        author_id=ctx.user.id,
        period_type=payload.period_type,
        period_start=p_start,
        period_end=p_end,
        title=label,
        summary_markdown="\n".join(md_lines),
        metrics_json=json.dumps(metrics),
        status="draft" if payload.save_draft else "saved",
    )
    db.add(row)
    record_audit_log(
        db,
        action="intelligence.review.generated",
        resource_type="review_report",
        resource_id=str(row.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Generated {payload.period_type} review draft",
    )
    db.commit()
    db.refresh(row)
    return _review_to_response(row)


@router.patch("/reviews/{review_id}", response_model=ReviewReportResponse)
def update_review(
    review_id: uuid.UUID,
    payload: ReviewUpdateRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> ReviewReportResponse:
    row = db.scalar(
        select(ReviewReport).where(
            ReviewReport.id == review_id, ReviewReport.workspace_id == ctx.workspace.id
        )
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Review report not found.")
    if payload.title is not None:
        row.title = payload.title.strip()
    if payload.summary_markdown is not None:
        row.summary_markdown = payload.summary_markdown
    if payload.status is not None:
        row.status = payload.status
    db.commit()
    db.refresh(row)
    return _review_to_response(row)


def _get_or_init_life_twin(db: Session, workspace_id: uuid.UUID, user_id: uuid.UUID) -> DigitalLifeTwin:
    row = db.scalar(select(DigitalLifeTwin).where(DigitalLifeTwin.workspace_id == workspace_id))
    if row is None:
        row = DigitalLifeTwin(
            workspace_id=workspace_id,
            updated_by_id=user_id,
            assumptions_json=json.dumps(
                {
                    "currency": "INR",
                    "timezone": "Asia/Kolkata",
                    "note": "User-controlled analytical model. Edit values explicitly.",
                }
            ),
        )
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


@router.get("/life-twin", response_model=LifeTwinResponse, summary="Get transparent Digital Life Twin model")
def get_life_twin(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> LifeTwinResponse:
    row = _get_or_init_life_twin(db, ctx.workspace.id, ctx.user.id)
    analytics = _collect_workspace_analytics(db, ctx.workspace.id)
    return LifeTwinResponse(
        id=row.id,
        workspace_id=row.workspace_id,
        weekly_focus_hours=str(quantize_money(row.weekly_focus_hours)),
        monthly_income_target=str(quantize_money(row.monthly_income_target)),
        monthly_savings_target=str(quantize_money(row.monthly_savings_target)),
        active_priorities_note=row.active_priorities_note,
        time_commitments_note=row.time_commitments_note,
        learning_plan_note=row.learning_plan_note,
        assumptions=_safe_json_loads(row.assumptions_json, {}),
        observed_context={
            "open_tasks": analytics["productivity"]["open_tasks"],
            "active_goals": analytics["productivity"]["active_goals"],
            "active_projects": analytics["productivity"]["active_projects"],
            "monthly_cashflow_inr": analytics["finance"]["monthly_cashflow_inr"],
        },
        updated_at=row.updated_at,
    )


@router.put("/life-twin", response_model=LifeTwinResponse, summary="Update Digital Life Twin assumptions")
def update_life_twin(
    payload: LifeTwinUpdateRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> LifeTwinResponse:
    row = _get_or_init_life_twin(db, ctx.workspace.id, ctx.user.id)
    row.updated_by_id = ctx.user.id
    row.weekly_focus_hours = quantize_money(payload.weekly_focus_hours)
    row.monthly_income_target = quantize_money(payload.monthly_income_target)
    row.monthly_savings_target = quantize_money(payload.monthly_savings_target)
    row.active_priorities_note = payload.active_priorities_note
    row.time_commitments_note = payload.time_commitments_note
    row.learning_plan_note = payload.learning_plan_note
    if payload.assumptions:
        row.assumptions_json = json.dumps(payload.assumptions)
    record_audit_log(
        db,
        action="intelligence.life_twin.updated",
        resource_type="digital_life_twin",
        resource_id=str(row.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail="Updated Digital Life Twin parameters and explicit assumptions",
    )
    db.commit()
    db.refresh(row)
    return get_life_twin(ctx=ctx, db=db)


@router.get("/scenarios", response_model=list[ScenarioResponse], summary="List saved Future Simulator scenarios")
def list_scenarios(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[ScenarioResponse]:
    rows = db.scalars(
        select(ScenarioSimulation)
        .where(ScenarioSimulation.workspace_id == ctx.workspace.id)
        .order_by(ScenarioSimulation.created_at.desc())
        .limit(30)
    ).all()
    return [
        ScenarioResponse(
            id=r.id,
            workspace_id=r.workspace_id,
            name=r.name,
            scenario_type=r.scenario_type,
            horizon_months=r.horizon_months,
            assumptions=_safe_json_loads(r.assumptions_json, {}),
            results=_safe_json_loads(r.results_json, {}),
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.post("/simulator/run", response_model=ScenarioResponse, summary="Run transparent Best/Base/Downside simulation")
def run_simulator(
    payload: SimulatorRunRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> ScenarioResponse:
    """Compute transparent Best, Base, and Downside monthly scenarios using exact Decimal math."""
    base_net = quantize_money(
        payload.monthly_income_inr - payload.monthly_expense_inr + payload.monthly_contribution_inr
    )
    best_factor = Decimal("1.00") + (payload.best_case_growth_pct / Decimal("100"))
    downside_factor = Decimal("1.00") - (payload.downside_shock_pct / Decimal("100"))

    best_monthly = quantize_money(
        (payload.monthly_income_inr * best_factor)
        - payload.monthly_expense_inr
        + payload.monthly_contribution_inr
    )
    downside_monthly = quantize_money(
        (payload.monthly_income_inr * downside_factor)
        - payload.monthly_expense_inr
        + payload.monthly_contribution_inr
    )

    series: list[dict[str, Any]] = []
    b_best = quantize_money(payload.starting_balance_inr)
    b_base = quantize_money(payload.starting_balance_inr)
    b_down = quantize_money(payload.starting_balance_inr)
    base_target_month: int | None = None

    for m in range(1, payload.horizon_months + 1):
        b_best = quantize_money(b_best + best_monthly)
        b_base = quantize_money(b_base + base_net)
        b_down = quantize_money(b_down + downside_monthly)
        if payload.target_amount_inr is not None and base_target_month is None and b_base >= payload.target_amount_inr:
            base_target_month = m
        series.append(
            {
                "month": m,
                "best_case_inr": str(b_best),
                "base_case_inr": str(b_base),
                "downside_inr": str(b_down),
            }
        )

    assumptions = {
        "starting_balance_inr": str(quantize_money(payload.starting_balance_inr)),
        "monthly_income_inr": str(quantize_money(payload.monthly_income_inr)),
        "monthly_expense_inr": str(quantize_money(payload.monthly_expense_inr)),
        "monthly_contribution_inr": str(quantize_money(payload.monthly_contribution_inr)),
        "best_case_income_growth_pct": str(payload.best_case_growth_pct),
        "downside_income_shock_pct": str(payload.downside_shock_pct),
        "target_amount_inr": str(quantize_money(payload.target_amount_inr))
        if payload.target_amount_inr is not None
        else None,
    }
    results = {
        "formula_summary": (
            "Base Monthly Net = Income - Expenses + Monthly Contribution; "
            "Best adjusts Income by +(growth %); Downside reduces Income by -(shock %). "
            "Linear monthly accumulation without compounding assumptions."
        ),
        "monthly_net": {
            "best_case_inr": str(best_monthly),
            "base_case_inr": str(base_net),
            "downside_inr": str(downside_monthly),
        },
        "horizon_end_balance": {
            "best_case_inr": str(b_best),
            "base_case_inr": str(b_base),
            "downside_inr": str(b_down),
        },
        "base_target_reached_month": base_target_month,
        "monthly_series": series,
        "limitations": [
            "Projections are deterministic mathematical illustrations, NOT guaranteed financial outcomes.",
            "Does not model taxes, inflation, variable market returns, or unexpected emergencies.",
        ],
    }

    saved_id: uuid.UUID | None = None
    created_at = None
    if payload.save_scenario:
        row = ScenarioSimulation(
            workspace_id=ctx.workspace.id,
            created_by_id=ctx.user.id,
            name=payload.name.strip(),
            scenario_type=payload.scenario_type,
            horizon_months=payload.horizon_months,
            assumptions_json=json.dumps(assumptions),
            results_json=json.dumps(results),
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        saved_id = row.id
        created_at = row.created_at

    return ScenarioResponse(
        id=saved_id,
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        scenario_type=payload.scenario_type,
        horizon_months=payload.horizon_months,
        assumptions=assumptions,
        results=results,
        created_at=created_at,
    )


@router.post("/command", response_model=CommandResponse, summary="AI Command Centre orchestrator with citations")
def run_ai_command(
    payload: CommandRequest,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> CommandResponse:
    """Route a command across authorized workspace modules (never accesses private journal entries)."""
    prompt_lower = payload.prompt.lower()
    today = local_today()
    citations: list[dict[str, Any]] = []
    answer_parts: list[str] = []

    if any(k in prompt_lower for k in ("spend", "budget", "cashflow", "money", "finance", "income")):
        intent = "finance_analysis"
        agent = "ai_cfo"
        tier = "READ"
        approval_required = False
        analytics = _collect_workspace_analytics(db, ctx.workspace.id)
        fin = analytics["finance"]
        answer_parts.append(
            f"**AI CFO Summary ({ctx.workspace.name})**\n"
            f"- Total Balance: ₹{fin['total_balance_inr']}\n"
            f"- This Month Income: ₹{fin['monthly_income_inr']} | Expenses: ₹{fin['monthly_expenses_inr']}\n"
            f"- Net Cashflow: ₹{fin['monthly_cashflow_inr']} (Savings rate {fin['savings_rate_pct']}%)"
        )
        citations.append(
            {"source_type": "finance_summary", "label": "Workspace Ledger Summary", "detail": f"Balance ₹{fin['total_balance_inr']}"}
        )
    elif any(k in prompt_lower for k in ("document", "second brain", "knowledge", "note", "research")):
        intent = "knowledge_retrieval"
        agent = "knowledge"
        tier = "READ"
        approval_required = False
        terms = [w.strip("?!.,") for w in prompt_lower.split() if len(w.strip("?!.,")) > 3]
        docs = db.scalars(
            select(KnowledgeDocument)
            .where(KnowledgeDocument.workspace_id == ctx.workspace.id, KnowledgeDocument.archived_at.is_(None))
            .order_by(KnowledgeDocument.created_at.desc())
            .limit(20)
        ).all()
        notes = db.scalars(
            select(Note)
            .where(Note.workspace_id == ctx.workspace.id, Note.archived_at.is_(None))
            .order_by(Note.updated_at.desc())
            .limit(20)
        ).all()
        matched_docs = [
            d for d in docs if not terms or any(t in (d.title + " " + d.extracted_text[:400]).lower() for t in terms)
        ][:3]
        matched_notes = [
            n for n in notes if not terms or any(t in (n.title + " " + n.content[:300]).lower() for t in terms)
        ][:3]
        for d in matched_docs:
            citations.append(
                {
                    "source_type": "document",
                    "id": str(d.id),
                    "label": d.title,
                    "excerpt": d.extracted_text[:140].strip(),
                }
            )
        for n in matched_notes:
            citations.append(
                {
                    "source_type": "note",
                    "id": str(n.id),
                    "label": n.title,
                    "excerpt": n.content[:140].strip(),
                }
            )
        answer_parts.append(
            f"**Knowledge Retrieval ({len(citations)} cited records in {ctx.workspace.name})**\n"
            + (
                "\n".join(f"- [{c['source_type']}] **{c['label']}**: {c['excerpt']}" for c in citations)
                if citations
                else "No matching documents or workspace notes found for that query."
            )
        )
    elif any(k in prompt_lower for k in ("create task", "add task", "new task", "schedule")):
        intent = "task_proposal"
        agent = "task"
        tier = "CONFIRM"
        approval_required = True
        answer_parts.append(
            f"**Action Proposal Requires Approval**\n"
            f"Drafted task intent from prompt: `{payload.prompt.strip()}`.\n"
            f"Confirm in the Tasks module or AI Assistant approval queue before writing a record."
        )
    else:
        intent = "daily_briefing"
        agent = "life"
        tier = "READ"
        approval_required = False
        open_tasks = db.scalars(
            select(Task)
            .where(
                Task.workspace_id == ctx.workspace.id,
                Task.archived_at.is_(None),
                Task.status.notin_(["completed", "cancelled"]),
            )
            .order_by(Task.due_date.asc().nullslast())
            .limit(5)
        ).all()
        active_goals = db.scalars(
            select(Goal)
            .where(Goal.workspace_id == ctx.workspace.id, Goal.status == "active", Goal.archived_at.is_(None))
            .limit(4)
        ).all()
        active_projects = db.scalars(
            select(Project)
            .where(Project.workspace_id == ctx.workspace.id, Project.status == "active", Project.archived_at.is_(None))
            .limit(4)
        ).all()
        for t in open_tasks:
            due_str = str(t.due_date) if t.due_date else "no due date"
            overdue_tag = " [OVERDUE]" if (t.due_date and t.due_date < today) else ""
            citations.append({"source_type": "task", "id": str(t.id), "label": t.title, "detail": f"{t.priority} | {due_str}{overdue_tag}"})
        for g in active_goals:
            citations.append({"source_type": "goal", "id": str(g.id), "label": g.title, "detail": f"{g.progress}% progress"})
        for p in active_projects:
            citations.append({"source_type": "project", "id": str(p.id), "label": p.title, "detail": f"{p.progress}% progress"})

        answer_parts.append(
            f"**Command Centre Briefing ({ctx.workspace.name})**\n"
            f"- Open tasks inspected: {len(open_tasks)}\n"
            f"- Active goals: {len(active_goals)} | Active projects: {len(active_projects)}"
        )

    tool_run = AiToolRun(
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        agent_key=agent,
        tool_name=intent,
        permission_level=tier,
        status="pending_approval" if approval_required else "executed",
        input_json=json.dumps({"prompt": payload.prompt[:500]}),
        output_json=json.dumps({"summary": answer_parts[0][:280], "citations_count": len(citations)}),
        executed_at=None if approval_required else utc_now(),
    )
    db.add(tool_run)
    db.flush()
    record_audit_log(
        db,
        action="intelligence.command.executed",
        resource_type="ai_tool_run",
        resource_id=str(tool_run.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Agent={agent} intent={intent} tier={tier}",
    )
    db.commit()

    return CommandResponse(
        intent=intent,
        selected_agent=agent,
        permission_tier=tier,
        approval_required=approval_required,
        answer_markdown="\n\n".join(answer_parts),
        citations=citations,
        audit_logged=True,
    )


@router.get("/creator-content", response_model=list[CreatorContentResponse])
def list_creator_content(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[CreatorContentResponse]:
    rows = db.scalars(
        select(CreatorContent)
        .where(CreatorContent.workspace_id == ctx.workspace.id)
        .order_by(CreatorContent.updated_at.desc())
    ).all()
    return [_creator_to_response(r) for r in rows]


@router.post("/creator-content", response_model=CreatorContentResponse, status_code=status.HTTP_201_CREATED)
def create_creator_content(
    payload: CreatorContentCreateRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> CreatorContentResponse:
    row = CreatorContent(
        workspace_id=ctx.workspace.id,
        author_id=ctx.user.id,
        title=payload.title.strip(),
        platform=payload.platform.strip(),
        content_type=payload.content_type,
        status=payload.status,
        scheduled_for=payload.scheduled_for,
        body_markdown=payload.body_markdown,
        tags_csv=", ".join(t.strip() for t in payload.tags if t.strip()),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _creator_to_response(row)


@router.patch("/creator-content/{item_id}", response_model=CreatorContentResponse)
def update_creator_content(
    item_id: uuid.UUID,
    payload: CreatorContentUpdateRequest,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> CreatorContentResponse:
    row = db.scalar(
        select(CreatorContent).where(
            CreatorContent.id == item_id, CreatorContent.workspace_id == ctx.workspace.id
        )
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Content item not found.")
    for field in ("title", "platform", "content_type", "status", "scheduled_for", "body_markdown"):
        val = getattr(payload, field)
        if val is not None:
            setattr(row, field, val.strip() if isinstance(val, str) and field in {"title", "platform"} else val)
    db.commit()
    db.refresh(row)
    return _creator_to_response(row)


@router.delete("/creator-content/{item_id}")
def delete_creator_content(
    item_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin", "member")),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    row = db.scalar(
        select(CreatorContent).where(
            CreatorContent.id == item_id, CreatorContent.workspace_id == ctx.workspace.id
        )
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Content item not found.")
    db.delete(row)
    db.commit()
    return {"status": "deleted"}


@router.get("/system-health", summary="Sanitized system, AI, automation, storage & backup readiness")
def get_system_health(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return operational status without exposing secrets, keys, paths, or private credentials."""
    settings = get_settings()
    db_detail = check_database_connection()
    db_ok = db_detail.startswith("connected")
    ollama_online, ollama_models = check_ollama_status()
    n8n_configured = bool(getattr(settings, "n8n_base_url", ""))

    ws_storage_dir = Path(STORAGE_ROOT) / str(ctx.workspace.id)
    storage_bytes = 0
    file_count = 0
    if ws_storage_dir.exists():
        for p in ws_storage_dir.rglob("*"):
            if p.is_file():
                file_count += 1
                storage_bytes += p.stat().st_size

    integrations = db.scalars(
        select(IntegrationConnection).where(IntegrationConnection.workspace_id == ctx.workspace.id)
    ).all()
    db_engine = "sqlite" if str(settings.database_url).startswith("sqlite") else "postgresql"

    return {
        "api": {"status": "ok", "version": settings.app_version},
        "database": {"status": "connected" if db_ok else "error", "engine": db_engine, "detail": db_detail},
        "local_ai": {
            "provider": "ollama",
            "status": "online" if ollama_online else "offline",
            "models_detected": ollama_models,
            "agents_registered": len(AGENT_CATALOG),
        },
        "automation": {
            "n8n_status": "configured" if n8n_configured else "not_configured",
        },
        "storage": {
            "workspace_files": file_count,
            "workspace_bytes": storage_bytes,
        },
        "integrations_count": len(integrations),
        "backup": {
            "recommended_schedule": "Daily automated snapshot + weekly restore verification",
            "export_available": True,
            "encryption_note": "Encrypt backup archives off-host (age/gpg) before cloud or remote storage.",
        },
    }


@router.get("/backup-export", summary="Download sanitized workspace JSON export (no secrets or password hashes)")
def export_workspace_backup(
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin")),
    db: Session = Depends(get_db),
) -> Response:
    """Export authorized workspace metadata & productivity/finance summaries safely without credentials."""
    ws_id = ctx.workspace.id
    tasks = db.scalars(select(Task).where(Task.workspace_id == ws_id)).all()
    goals = db.scalars(select(Goal).where(Goal.workspace_id == ws_id)).all()
    projects = db.scalars(select(Project).where(Project.workspace_id == ws_id)).all()
    notes = db.scalars(select(Note).where(Note.workspace_id == ws_id)).all()
    reviews = db.scalars(select(ReviewReport).where(ReviewReport.workspace_id == ws_id)).all()
    scenarios = db.scalars(select(ScenarioSimulation).where(ScenarioSimulation.workspace_id == ws_id)).all()
    creator_items = db.scalars(select(CreatorContent).where(CreatorContent.workspace_id == ws_id)).all()

    payload = {
        "exported_at": str(local_today()),
        "workspace": {
            "id": str(ctx.workspace.id),
            "name": ctx.workspace.name,
            "type": ctx.workspace.workspace_type,
        },
        "analytics": _collect_workspace_analytics(db, ws_id),
        "counts": {
            "tasks": len(tasks),
            "goals": len(goals),
            "projects": len(projects),
            "notes": len(notes),
            "reviews": len(reviews),
            "scenarios": len(scenarios),
            "creator_content": len(creator_items),
        },
        "records": {
            "tasks": [{"id": str(t.id), "title": t.title, "status": t.status, "priority": t.priority} for t in tasks],
            "goals": [{"id": str(g.id), "title": g.title, "status": g.status, "progress": g.progress} for g in goals],
            "projects": [{"id": str(p.id), "title": p.title, "status": p.status, "progress": p.progress} for p in projects],
            "notes": [{"id": str(n.id), "title": n.title, "note_type": n.note_type} for n in notes],
            "reviews": [{"id": str(r.id), "title": r.title, "status": r.status} for r in reviews],
            "scenarios": [{"id": str(s.id), "name": s.name, "scenario_type": s.scenario_type} for s in scenarios],
            "creator_content": [{"id": str(c.id), "title": c.title, "platform": c.platform, "status": c.status} for c in creator_items],
        },
    }
    record_audit_log(
        db,
        action="system.backup.exported",
        resource_type="workspace",
        resource_id=str(ws_id),
        user_id=ctx.user.id,
        workspace_id=ws_id,
        detail="Exported sanitized workspace JSON snapshot",
    )
    db.commit()
    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="thomu-backup-{ctx.workspace.slug}.json"'},
    )
