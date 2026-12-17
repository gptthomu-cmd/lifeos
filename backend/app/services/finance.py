"""Exact-decimal financial calculations, CSV parsing, and AI CFO heuristics."""

from __future__ import annotations

import csv
import io
import uuid
from collections import defaultdict
from datetime import date
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.finance import Budget, FinancialAccount, FinancialTransaction
from app.schemas.finance import CsvPreviewRow
from app.services.productivity import local_today

TWO_PLACES = Decimal("0.01")


def quantize_money(value: Decimal | str | int) -> Decimal:
    """Round monetary amount using exact Decimal ROUND_HALF_UP."""
    return Decimal(value).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def calculate_account_balance(db: Session, account: FinancialAccount) -> Decimal:
    """Compute exact account balance from opening_balance + non-reversed ledger transactions."""
    balance = quantize_money(account.opening_balance)
    txs = db.scalars(
        select(FinancialTransaction).where(
            FinancialTransaction.workspace_id == account.workspace_id,
            FinancialTransaction.is_reversed.is_(False),
            (FinancialTransaction.account_id == account.id)
            | (FinancialTransaction.transfer_account_id == account.id),
        )
    ).all()

    for tx in txs:
        amt = quantize_money(tx.amount)
        if tx.account_id == account.id:
            if tx.transaction_type in {"income", "refund", "adjustment"}:
                balance += amt
            elif tx.transaction_type in {"expense", "transfer"}:
                balance -= amt
        elif tx.transfer_account_id == account.id and tx.transaction_type == "transfer":
            balance += amt

    return quantize_money(balance)


def detect_duplicate_transaction(
    db: Session,
    *,
    workspace_id: uuid.UUID,
    tx_date: date,
    amount: Decimal,
    description: str,
) -> bool:
    """Return True if a matching active transaction exists on the same date, amount, and description."""
    existing = db.scalars(
        select(FinancialTransaction).where(
            FinancialTransaction.workspace_id == workspace_id,
            FinancialTransaction.tx_date == tx_date,
            FinancialTransaction.amount == quantize_money(amount),
            FinancialTransaction.is_reversed.is_(False),
        )
    ).all()
    norm = description.strip().lower()
    return any(t.description.strip().lower() == norm for t in existing)


def parse_csv_preview(
    db: Session, *, workspace_id: uuid.UUID, csv_text: str
) -> list[CsvPreviewRow]:
    """Parse CSV rows (date,type,amount,category,description,merchant) with validation & duplicate check."""
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    rows: list[CsvPreviewRow] = []
    for idx, raw in enumerate(reader, start=1):
        norm = {str(k or "").strip().lower(): str(v or "").strip() for k, v in raw.items()}
        date_str = norm.get("date") or norm.get("tx_date") or ""
        tx_type = (norm.get("type") or norm.get("transaction_type") or "expense").lower()
        amt_str = norm.get("amount") or ""
        category = norm.get("category") or "General"
        description = norm.get("description") or ""
        merchant = norm.get("merchant") or None

        error: str | None = None
        parsed_date: date | None = None
        parsed_amount: Decimal | None = None

        try:
            parsed_date = date.fromisoformat(date_str)
        except ValueError:
            error = f"Invalid date '{date_str}' (expected YYYY-MM-DD)."

        if tx_type not in {"income", "expense", "refund", "adjustment"}:
            error = error or f"Unsupported CSV transaction type '{tx_type}'."

        try:
            parsed_amount = quantize_money(Decimal(amt_str))
            if parsed_amount <= 0:
                error = error or "Amount must be positive."
        except (InvalidOperation, ValueError):
            error = error or f"Invalid amount '{amt_str}'."

        if not description:
            error = error or "Description is required."

        is_dup = False
        if not error and parsed_date and parsed_amount:
            is_dup = detect_duplicate_transaction(
                db,
                workspace_id=workspace_id,
                tx_date=parsed_date,
                amount=parsed_amount,
                description=description,
            )

        rows.append(
            CsvPreviewRow(
                row_number=idx,
                tx_date=parsed_date,
                transaction_type=tx_type,
                amount=parsed_amount,
                category=category,
                description=description,
                merchant=merchant,
                is_duplicate=is_dup,
                error=error,
            )
        )
    return rows


def compute_budget_spent(db: Session, budget: Budget) -> Decimal:
    """Compute exact total expenses matching budget category and date range."""
    txs = db.scalars(
        select(FinancialTransaction).where(
            FinancialTransaction.workspace_id == budget.workspace_id,
            FinancialTransaction.transaction_type == "expense",
            FinancialTransaction.is_reversed.is_(False),
            FinancialTransaction.tx_date >= budget.start_date,
            FinancialTransaction.tx_date <= budget.end_date,
        )
    ).all()
    cat_lower = budget.category.strip().lower()
    total = sum(
        (quantize_money(t.amount) for t in txs if t.category.strip().lower() == cat_lower),
        Decimal("0.00"),
    )
    return quantize_money(total)


def build_monthly_series(
    txs: list[FinancialTransaction],
) -> tuple[list[dict[str, object]], list[dict[str, object]]]:
    """Build exact-decimal category breakdown and monthly income/expense trend."""
    by_category: dict[str, Decimal] = defaultdict(lambda: Decimal("0.00"))
    by_month: dict[str, dict[str, Decimal]] = defaultdict(
        lambda: {"income": Decimal("0.00"), "expenses": Decimal("0.00")}
    )

    today = local_today()
    for tx in txs:
        if tx.is_reversed:
            continue
        amt = quantize_money(tx.amount)
        ym = tx.tx_date.strftime("%Y-%m")
        if tx.transaction_type in {"income", "refund"}:
            by_month[ym]["income"] += amt
        elif tx.transaction_type == "expense":
            by_month[ym]["expenses"] += amt
            if tx.tx_date.year == today.year and tx.tx_date.month == today.month:
                by_category[tx.category] += amt

    category_breakdown = [
        {"category": cat, "amount": float(val)}
        for cat, val in sorted(by_category.items(), key=lambda kv: kv[1], reverse=True)
    ]
    monthly_trend = [
        {
            "month": month,
            "income": float(vals["income"]),
            "expenses": float(vals["expenses"]),
        }
        for month, vals in sorted(by_month.items())[-6:]
    ]
    return category_breakdown, monthly_trend
