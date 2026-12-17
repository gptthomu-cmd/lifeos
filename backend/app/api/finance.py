"""Stage 5 financial intelligence REST endpoints with workspace isolation & exact decimals."""

from __future__ import annotations

import uuid
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.database.session import get_db
from app.models.finance import (
    Budget,
    FinancialAccount,
    FinancialTransaction,
    SavingsContribution,
    SavingsGoal,
    WealthAsset,
    WealthLiability,
)
from app.schemas.finance import (
    AccountCreate,
    AccountOut,
    AccountUpdate,
    AiCfoInsightsOut,
    BudgetCreate,
    BudgetOut,
    CsvConfirmRequest,
    CsvImportPreviewRequest,
    CsvPreviewResponse,
    FinanceSummaryOut,
    SavingsContributionCreate,
    SavingsGoalCreate,
    SavingsGoalOut,
    TransactionCreate,
    TransactionOut,
    TransactionUpdate,
    WealthAssetCreate,
    WealthLiabilityCreate,
    WealthSummaryOut,
)
from app.services.finance import (
    build_monthly_series,
    calculate_account_balance,
    compute_budget_spent,
    detect_duplicate_transaction,
    parse_csv_preview,
    quantize_money,
)
from app.services.productivity import local_today

router = APIRouter(prefix="/finance", tags=["finance"])


def _serialize_account(db: Session, acc: FinancialAccount) -> AccountOut:
    return AccountOut(
        id=acc.id,
        workspace_id=acc.workspace_id,
        name=acc.name,
        account_type=acc.account_type,
        institution=acc.institution,
        currency=acc.currency,
        opening_balance=quantize_money(acc.opening_balance),
        current_balance=calculate_account_balance(db, acc),
        status=acc.status,
        created_at=acc.created_at,
    )


def _serialize_tx(tx: FinancialTransaction, *, dup_warning: str | None = None) -> TransactionOut:
    tags = [t.strip() for t in (tx.tags_csv or "").split(",") if t.strip()]
    return TransactionOut(
        id=tx.id,
        workspace_id=tx.workspace_id,
        account_id=tx.account_id,
        transfer_account_id=tx.transfer_account_id,
        transaction_type=tx.transaction_type,
        amount=quantize_money(tx.amount),
        currency=tx.currency,
        tx_date=tx.tx_date,
        category=tx.category,
        subcategory=tx.subcategory,
        description=tx.description,
        merchant=tx.merchant,
        notes=tx.notes,
        tags=tags,
        is_reversed=tx.is_reversed,
        duplicate_warning=dup_warning,
        created_at=tx.created_at,
    )


def _serialize_budget(db: Session, b: Budget) -> BudgetOut:
    limit_amt = quantize_money(b.limit_amount)
    spent = compute_budget_spent(db, b)
    remaining = quantize_money(limit_amt - spent)
    pct = round((float(spent) / float(limit_amt)) * 100) if limit_amt > 0 else 0
    return BudgetOut(
        id=b.id,
        workspace_id=b.workspace_id,
        name=b.name,
        period_type=b.period_type,
        category=b.category,
        limit_amount=limit_amt,
        spent_amount=spent,
        remaining_amount=remaining,
        utilization_pct=pct,
        alert_triggered=pct >= b.alert_threshold_pct,
        start_date=b.start_date,
        end_date=b.end_date,
        alert_threshold_pct=b.alert_threshold_pct,
        is_active=b.is_active,
    )


def _serialize_savings(goal: SavingsGoal) -> SavingsGoalOut:
    pct = (
        min(100, round((float(goal.current_amount) / float(goal.target_amount)) * 100))
        if goal.target_amount > 0
        else 0
    )
    return SavingsGoalOut(
        id=goal.id,
        workspace_id=goal.workspace_id,
        name=goal.name,
        goal_type=goal.goal_type,
        target_amount=quantize_money(goal.target_amount),
        current_amount=quantize_money(goal.current_amount),
        progress_pct=pct,
        deadline=goal.deadline,
        notes=goal.notes,
    )


@router.get("/accounts", response_model=list[AccountOut])
def list_accounts(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[AccountOut]:
    rows = db.scalars(
        select(FinancialAccount)
        .where(FinancialAccount.workspace_id == ctx.workspace.id)
        .order_by(FinancialAccount.created_at.asc())
    ).all()
    return [_serialize_account(db, r) for r in rows]


@router.post("/accounts", response_model=AccountOut, status_code=status.HTTP_201_CREATED)
def create_account(
    payload: AccountCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> AccountOut:
    acc = FinancialAccount(
        workspace_id=ctx.workspace.id,
        owner_id=ctx.user.id,
        name=payload.name.strip(),
        account_type=payload.account_type,
        institution=payload.institution,
        currency=(payload.currency or "INR").upper(),
        opening_balance=quantize_money(payload.opening_balance),
    )
    db.add(acc)
    db.flush()
    record_audit_log(
        db,
        action="finance.account_create",
        resource_type="financial_account",
        resource_id=str(acc.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created account '{acc.name}' ({acc.currency}).",
    )
    db.commit()
    db.refresh(acc)
    return _serialize_account(db, acc)


@router.patch("/accounts/{account_id}", response_model=AccountOut)
def update_account(
    account_id: uuid.UUID,
    payload: AccountUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> AccountOut:
    acc = db.scalar(
        select(FinancialAccount).where(
            FinancialAccount.id == account_id,
            FinancialAccount.workspace_id == ctx.workspace.id,
        )
    )
    if not acc:
        raise HTTPException(status_code=404, detail="Financial account not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        if k == "name" and isinstance(v, str):
            v = v.strip()
        setattr(acc, k, v)
    db.commit()
    db.refresh(acc)
    return _serialize_account(db, acc)


@router.get("/transactions", response_model=list[TransactionOut])
def list_transactions(
    transaction_type: str | None = Query(default=None),
    category: str | None = Query(default=None),
    account_id: uuid.UUID | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=300),
    offset: int = Query(default=0, ge=0),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[TransactionOut]:
    stmt = select(FinancialTransaction).where(
        FinancialTransaction.workspace_id == ctx.workspace.id
    )
    if transaction_type:
        stmt = stmt.where(FinancialTransaction.transaction_type == transaction_type)
    if category:
        stmt = stmt.where(FinancialTransaction.category == category)
    if account_id:
        stmt = stmt.where(FinancialTransaction.account_id == account_id)
    if search and search.strip():
        pat = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                FinancialTransaction.description.ilike(pat),
                FinancialTransaction.merchant.ilike(pat),
                FinancialTransaction.category.ilike(pat),
            )
        )
    rows = db.scalars(
        stmt.order_by(
            FinancialTransaction.tx_date.desc(), FinancialTransaction.created_at.desc()
        )
        .offset(offset)
        .limit(limit)
    ).all()
    return [_serialize_tx(r) for r in rows]


@router.post("/transactions", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TransactionOut:
    acc = db.scalar(
        select(FinancialAccount).where(
            FinancialAccount.id == payload.account_id,
            FinancialAccount.workspace_id == ctx.workspace.id,
        )
    )
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found in workspace.")

    if payload.transaction_type == "transfer":
        if not payload.transfer_account_id or payload.transfer_account_id == payload.account_id:
            raise HTTPException(
                status_code=400, detail="Transfer requires a different destination account."
            )
        dest = db.scalar(
            select(FinancialAccount).where(
                FinancialAccount.id == payload.transfer_account_id,
                FinancialAccount.workspace_id == ctx.workspace.id,
            )
        )
        if not dest:
            raise HTTPException(status_code=404, detail="Destination account not found in workspace.")

    tx_date = payload.tx_date or local_today()
    amt = quantize_money(payload.amount)
    is_dup = detect_duplicate_transaction(
        db,
        workspace_id=ctx.workspace.id,
        tx_date=tx_date,
        amount=amt,
        description=payload.description,
    )

    tx = FinancialTransaction(
        workspace_id=ctx.workspace.id,
        created_by_id=ctx.user.id,
        account_id=payload.account_id,
        transfer_account_id=payload.transfer_account_id,
        transaction_type=payload.transaction_type,
        amount=amt,
        currency=(payload.currency or "INR").upper(),
        tx_date=tx_date,
        category=payload.category.strip(),
        subcategory=payload.subcategory,
        description=payload.description.strip(),
        merchant=payload.merchant,
        notes=payload.notes,
        tags_csv=",".join(sorted({t.strip() for t in payload.tags if t.strip()})) or None,
        recurrence_rule=payload.recurrence_rule,
    )
    db.add(tx)
    db.flush()
    record_audit_log(
        db,
        action="finance.transaction_create",
        resource_type="transaction",
        resource_id=str(tx.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Recorded {tx.transaction_type} of {tx.currency} {tx.amount}.",
    )
    db.commit()
    db.refresh(tx)
    return _serialize_tx(
        tx,
        dup_warning="Potential duplicate transaction detected for this date and amount."
        if is_dup
        else None,
    )


@router.patch("/transactions/{tx_id}", response_model=TransactionOut)
def update_transaction(
    tx_id: uuid.UUID,
    payload: TransactionUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TransactionOut:
    tx = db.scalar(
        select(FinancialTransaction).where(
            FinancialTransaction.id == tx_id,
            FinancialTransaction.workspace_id == ctx.workspace.id,
        )
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found.")
    updates = payload.model_dump(exclude_unset=True)
    tags = updates.pop("tags", None)
    for k, v in updates.items():
        setattr(tx, k, v)
    if tags is not None:
        tx.tags_csv = ",".join(sorted({t.strip() for t in tags if t.strip()})) or None
    record_audit_log(
        db,
        action="finance.transaction_update",
        resource_type="transaction",
        resource_id=str(tx.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
    )
    db.commit()
    db.refresh(tx)
    return _serialize_tx(tx)


@router.post("/transactions/{tx_id}/reverse", response_model=TransactionOut)
def reverse_transaction(
    tx_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> TransactionOut:
    """Safely reverse a transaction instead of silently deleting financial history."""
    tx = db.scalar(
        select(FinancialTransaction).where(
            FinancialTransaction.id == tx_id,
            FinancialTransaction.workspace_id == ctx.workspace.id,
        )
    )
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found.")
    if tx.is_reversed:
        raise HTTPException(status_code=409, detail="Transaction is already reversed.")
    tx.is_reversed = True
    record_audit_log(
        db,
        action="finance.transaction_reverse",
        resource_type="transaction",
        resource_id=str(tx.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Reversed transaction '{tx.description}' ({tx.amount}).",
    )
    db.commit()
    db.refresh(tx)
    return _serialize_tx(tx)


@router.post("/transactions/import-preview", response_model=CsvPreviewResponse)
def preview_csv_import(
    payload: CsvImportPreviewRequest,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> CsvPreviewResponse:
    """Validate CSV rows and flag duplicates without altering ledger data."""
    acc = db.scalar(
        select(FinancialAccount).where(
            FinancialAccount.id == payload.account_id,
            FinancialAccount.workspace_id == ctx.workspace.id,
        )
    )
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found in workspace.")
    rows = parse_csv_preview(
        db, workspace_id=ctx.workspace.id, csv_text=payload.csv_text
    )
    return CsvPreviewResponse(
        valid_count=sum(1 for r in rows if not r.error),
        error_count=sum(1 for r in rows if r.error),
        duplicate_count=sum(1 for r in rows if r.is_duplicate),
        rows=rows,
    )


@router.post("/transactions/import-confirm", response_model=list[TransactionOut], status_code=201)
def confirm_csv_import(
    payload: CsvConfirmRequest,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[TransactionOut]:
    """Persist explicitly approved valid CSV rows into the workspace ledger."""
    acc = db.scalar(
        select(FinancialAccount).where(
            FinancialAccount.id == payload.account_id,
            FinancialAccount.workspace_id == ctx.workspace.id,
        )
    )
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found in workspace.")

    created: list[FinancialTransaction] = []
    for row in payload.rows:
        if row.error or row.tx_date is None or row.amount is None:
            continue
        tx = FinancialTransaction(
            workspace_id=ctx.workspace.id,
            created_by_id=ctx.user.id,
            account_id=acc.id,
            transaction_type=row.transaction_type,
            amount=quantize_money(row.amount),
            currency=acc.currency,
            tx_date=row.tx_date,
            category=row.category,
            description=row.description,
            merchant=row.merchant,
        )
        db.add(tx)
        created.append(tx)
    record_audit_log(
        db,
        action="finance.csv_import",
        resource_type="financial_account",
        resource_id=str(acc.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Imported {len(created)} validated CSV transactions.",
    )
    db.commit()
    for tx in created:
        db.refresh(tx)
    return [_serialize_tx(tx) for tx in created]


@router.get("/budgets", response_model=list[BudgetOut])
def list_budgets(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[BudgetOut]:
    rows = db.scalars(
        select(Budget)
        .where(Budget.workspace_id == ctx.workspace.id)
        .order_by(Budget.created_at.desc())
    ).all()
    return [_serialize_budget(db, r) for r in rows]


@router.post("/budgets", response_model=BudgetOut, status_code=status.HTTP_201_CREATED)
def create_budget(
    payload: BudgetCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> BudgetOut:
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="Budget end_date must follow start_date.")
    b = Budget(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        period_type=payload.period_type,
        category=payload.category.strip(),
        limit_amount=quantize_money(payload.limit_amount),
        start_date=payload.start_date,
        end_date=payload.end_date,
        alert_threshold_pct=payload.alert_threshold_pct,
    )
    db.add(b)
    db.commit()
    db.refresh(b)
    return _serialize_budget(db, b)


@router.get("/savings-goals", response_model=list[SavingsGoalOut])
def list_savings_goals(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[SavingsGoalOut]:
    rows = db.scalars(
        select(SavingsGoal)
        .where(SavingsGoal.workspace_id == ctx.workspace.id)
        .order_by(SavingsGoal.created_at.desc())
    ).all()
    return [_serialize_savings(r) for r in rows]


@router.post("/savings-goals", response_model=SavingsGoalOut, status_code=201)
def create_savings_goal(
    payload: SavingsGoalCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> SavingsGoalOut:
    goal = SavingsGoal(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        goal_type=payload.goal_type,
        target_amount=quantize_money(payload.target_amount),
        current_amount=quantize_money(payload.current_amount),
        deadline=payload.deadline,
        notes=payload.notes,
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return _serialize_savings(goal)


@router.post("/savings-goals/{goal_id}/contributions", response_model=SavingsGoalOut, status_code=201)
def add_savings_contribution(
    goal_id: uuid.UUID,
    payload: SavingsContributionCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> SavingsGoalOut:
    goal = db.scalar(
        select(SavingsGoal).where(
            SavingsGoal.id == goal_id, SavingsGoal.workspace_id == ctx.workspace.id
        )
    )
    if not goal:
        raise HTTPException(status_code=404, detail="Savings goal not found.")
    amt = quantize_money(payload.amount)
    db.add(
        SavingsContribution(
            workspace_id=ctx.workspace.id,
            savings_goal_id=goal.id,
            account_id=payload.account_id,
            amount=amt,
            contribution_date=payload.contribution_date or local_today(),
            notes=payload.notes,
        )
    )
    goal.current_amount = quantize_money(goal.current_amount + amt)
    db.commit()
    db.refresh(goal)
    return _serialize_savings(goal)


@router.post("/wealth/assets", status_code=201)
def create_wealth_asset(
    payload: WealthAssetCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    asset = WealthAsset(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        asset_class=payload.asset_class,
        valuation_source=payload.valuation_source,
        current_value=quantize_money(payload.current_value),
        cost_basis=quantize_money(payload.cost_basis),
        as_of_date=payload.as_of_date or local_today(),
        notes=payload.notes,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return {
        "id": str(asset.id),
        "name": asset.name,
        "asset_class": asset.asset_class,
        "valuation_source": asset.valuation_source,
        "current_value": str(quantize_money(asset.current_value)),
        "as_of_date": asset.as_of_date.isoformat(),
    }


@router.post("/wealth/liabilities", status_code=201)
def create_wealth_liability(
    payload: WealthLiabilityCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    liab = WealthLiability(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        liability_type=payload.liability_type,
        balance_owed=quantize_money(payload.balance_owed),
        interest_rate=payload.interest_rate,
        as_of_date=payload.as_of_date or local_today(),
        notes=payload.notes,
    )
    db.add(liab)
    db.commit()
    db.refresh(liab)
    return {
        "id": str(liab.id),
        "name": liab.name,
        "liability_type": liab.liability_type,
        "balance_owed": str(quantize_money(liab.balance_owed)),
        "as_of_date": liab.as_of_date.isoformat(),
    }


@router.get("/wealth/summary", response_model=WealthSummaryOut)
def get_wealth_summary(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> WealthSummaryOut:
    accounts = db.scalars(
        select(FinancialAccount).where(
            FinancialAccount.workspace_id == ctx.workspace.id,
            FinancialAccount.status == "active",
        )
    ).all()
    cash_total = sum(
        (calculate_account_balance(db, a) for a in accounts), Decimal("0.00")
    )
    assets = db.scalars(
        select(WealthAsset).where(WealthAsset.workspace_id == ctx.workspace.id)
    ).all()
    liabilities = db.scalars(
        select(WealthLiability).where(WealthLiability.workspace_id == ctx.workspace.id)
    ).all()

    total_assets = quantize_money(
        cash_total + sum((quantize_money(a.current_value) for a in assets), Decimal("0.00"))
    )
    total_liabilities = quantize_money(
        sum((quantize_money(l.balance_owed) for l in liabilities), Decimal("0.00"))
    )
    return WealthSummaryOut(
        workspace_id=ctx.workspace.id,
        total_account_cash=quantize_money(cash_total),
        total_assets=total_assets,
        total_liabilities=total_liabilities,
        net_worth=quantize_money(total_assets - total_liabilities),
        valuation_disclaimer=(
            "Valuations reflect manually entered figures and account ledger balances only; "
            "live market feeds are not connected."
        ),
        assets=[
            {
                "id": str(a.id),
                "name": a.name,
                "asset_class": a.asset_class,
                "valuation_source": a.valuation_source,
                "current_value": str(quantize_money(a.current_value)),
                "as_of_date": a.as_of_date.isoformat(),
            }
            for a in assets
        ],
        liabilities=[
            {
                "id": str(l.id),
                "name": l.name,
                "liability_type": l.liability_type,
                "balance_owed": str(quantize_money(l.balance_owed)),
                "interest_rate": str(l.interest_rate),
                "as_of_date": l.as_of_date.isoformat(),
            }
            for l in liabilities
        ],
    )


@router.get("/summary", response_model=FinanceSummaryOut)
def get_finance_summary(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> FinanceSummaryOut:
    """Return workspace-isolated exact-decimal financial dashboard summary."""
    ws_id = ctx.workspace.id
    today = local_today()

    accounts = db.scalars(
        select(FinancialAccount).where(
            FinancialAccount.workspace_id == ws_id,
            FinancialAccount.status == "active",
        )
    ).all()
    total_balance = quantize_money(
        sum((calculate_account_balance(db, a) for a in accounts), Decimal("0.00"))
    )

    txs = db.scalars(
        select(FinancialTransaction)
        .where(FinancialTransaction.workspace_id == ws_id)
        .order_by(FinancialTransaction.tx_date.desc(), FinancialTransaction.created_at.desc())
    ).all()

    month_txs = [
        t
        for t in txs
        if not t.is_reversed
        and t.tx_date.year == today.year
        and t.tx_date.month == today.month
    ]
    monthly_income = quantize_money(
        sum(
            (quantize_money(t.amount) for t in month_txs if t.transaction_type in {"income", "refund"}),
            Decimal("0.00"),
        )
    )
    monthly_expenses = quantize_money(
        sum(
            (quantize_money(t.amount) for t in month_txs if t.transaction_type == "expense"),
            Decimal("0.00"),
        )
    )
    net_cash_flow = quantize_money(monthly_income - monthly_expenses)
    savings_rate_pct = (
        max(0, round((float(net_cash_flow) / float(monthly_income)) * 100))
        if monthly_income > 0
        else 0
    )

    budgets = db.scalars(
        select(Budget).where(Budget.workspace_id == ws_id, Budget.is_active.is_(True))
    ).all()
    total_limit = sum((quantize_money(b.limit_amount) for b in budgets), Decimal("0.00"))
    total_spent = sum((compute_budget_spent(db, b) for b in budgets), Decimal("0.00"))
    budget_util = (
        round((float(total_spent) / float(total_limit)) * 100) if total_limit > 0 else 0
    )

    savings_goals = db.scalars(
        select(SavingsGoal).where(SavingsGoal.workspace_id == ws_id)
    ).all()
    emergency_goals = [g for g in savings_goals if g.goal_type == "emergency_fund"]
    ef_target = sum((quantize_money(g.target_amount) for g in emergency_goals), Decimal("0.00"))
    ef_current = sum((quantize_money(g.current_amount) for g in emergency_goals), Decimal("0.00"))
    ef_pct = min(100, round((float(ef_current) / float(ef_target)) * 100)) if ef_target > 0 else 0

    category_breakdown, monthly_trend = build_monthly_series(txs)

    return FinanceSummaryOut(
        workspace_id=ws_id,
        workspace_type=ctx.workspace.workspace_type,
        currency="INR",
        total_balance=total_balance,
        monthly_income=monthly_income,
        monthly_expenses=monthly_expenses,
        net_cash_flow=net_cash_flow,
        monthly_savings=net_cash_flow,
        savings_rate_pct=savings_rate_pct,
        budget_utilization_pct=budget_util,
        emergency_fund_progress_pct=ef_pct,
        accounts_count=len(accounts),
        budgets_count=len(budgets),
        savings_goals_count=len(savings_goals),
        category_breakdown=category_breakdown,
        monthly_trend=monthly_trend,
        recent_transactions=[_serialize_tx(t) for t in txs[:10]],
    )


@router.get("/ai-cfo/insights", response_model=AiCfoInsightsOut)
def get_ai_cfo_insights(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> AiCfoInsightsOut:
    """Deterministic AI CFO analysis using authorized workspace data only."""
    summary = get_finance_summary(ctx=ctx, db=db)
    budgets = list_budgets(ctx=ctx, db=db)

    alerts = [
        f"Budget '{b.name}' ({b.category}) is at {b.utilization_pct}% ({b.spent_amount} / {b.limit_amount} INR)."
        for b in budgets
        if b.alert_triggered
    ]

    top_cat = (
        str(summary.category_breakdown[0]["category"])
        if summary.category_breakdown
        else None
    )

    expense_txs = [
        t for t in summary.recent_transactions if t.transaction_type == "expense" and not t.is_reversed
    ]
    unusual: list[str] = []
    if len(expense_txs) >= 3:
        avg = sum(t.amount for t in expense_txs) / Decimal(len(expense_txs))
        for t in expense_txs:
            if t.amount > avg * Decimal("2"):
                unusual.append(
                    f"'{t.description}' (₹{t.amount}) is more than 2x your recent average expense."
                )

    suggestions: list[str] = []
    if summary.accounts_count == 0:
        suggestions.append("Add your first manual account (e.g. Savings or Cash) to track balances accurately.")
    if summary.monthly_income > 0 and summary.savings_rate_pct < 20:
        suggestions.append("Current monthly savings rate is below 20%; review top spending categories or discretionary budgets.")
    elif summary.monthly_income > 0:
        suggestions.append(f"Healthy savings rate of {summary.savings_rate_pct}% this month.")
    if summary.emergency_fund_progress_pct < 100 and summary.savings_goals_count == 0:
        suggestions.append("Consider creating an Emergency Fund savings goal to track financial runway.")

    return AiCfoInsightsOut(
        workspace_id=ctx.workspace.id,
        savings_rate_pct=summary.savings_rate_pct,
        top_spending_category=top_cat,
        budget_alerts=alerts,
        unusual_transactions=unusual,
        suggestions=suggestions,
        disclaimer=(
            "AI CFO insights are informational suggestions only. THOMU Life OS never executes "
            "payments, transfers, or investment trades automatically."
        ),
    )
