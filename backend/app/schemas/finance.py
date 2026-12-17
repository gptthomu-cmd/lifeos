"""Stage 5 Pydantic schemas for exact-decimal financial intelligence."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field

AccountType = Literal["cash", "savings", "current", "digital_wallet", "investment", "custom"]
TransactionType = Literal["income", "expense", "transfer", "refund", "adjustment"]


class AccountCreate(BaseModel):
    name: str = Field(min_length=1, max_length=140)
    account_type: AccountType = "savings"
    institution: str | None = Field(default=None, max_length=140)
    currency: str = Field(default="INR", max_length=8)
    opening_balance: Decimal = Field(default=Decimal("0.00"))


class AccountUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=140)
    account_type: AccountType | None = None
    institution: str | None = Field(default=None, max_length=140)
    status: Literal["active", "archived"] | None = None


class AccountOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    account_type: str
    institution: str | None
    currency: str
    opening_balance: Decimal
    current_balance: Decimal
    status: str
    created_at: datetime


class TransactionCreate(BaseModel):
    account_id: uuid.UUID
    transfer_account_id: uuid.UUID | None = None
    transaction_type: TransactionType
    amount: Decimal = Field(gt=Decimal("0"))
    currency: str = Field(default="INR", max_length=8)
    tx_date: date | None = None
    category: str = Field(default="General", min_length=1, max_length=80)
    subcategory: str | None = Field(default=None, max_length=80)
    description: str = Field(min_length=1, max_length=240)
    merchant: str | None = Field(default=None, max_length=140)
    notes: str | None = None
    tags: list[str] = Field(default_factory=list)
    recurrence_rule: str | None = Field(default=None, max_length=64)


class TransactionUpdate(BaseModel):
    category: str | None = Field(default=None, min_length=1, max_length=80)
    subcategory: str | None = Field(default=None, max_length=80)
    description: str | None = Field(default=None, min_length=1, max_length=240)
    merchant: str | None = Field(default=None, max_length=140)
    notes: str | None = None
    tags: list[str] | None = None


class TransactionOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    account_id: uuid.UUID
    transfer_account_id: uuid.UUID | None
    transaction_type: str
    amount: Decimal
    currency: str
    tx_date: date
    category: str
    subcategory: str | None
    description: str
    merchant: str | None
    notes: str | None
    tags: list[str]
    is_reversed: bool
    duplicate_warning: str | None = None
    created_at: datetime


class CsvImportPreviewRequest(BaseModel):
    account_id: uuid.UUID
    csv_text: str = Field(min_length=1, max_length=200000)


class CsvPreviewRow(BaseModel):
    row_number: int
    tx_date: date | None = None
    transaction_type: str
    amount: Decimal | None = None
    category: str
    description: str
    merchant: str | None = None
    is_duplicate: bool = False
    error: str | None = None


class CsvPreviewResponse(BaseModel):
    valid_count: int
    error_count: int
    duplicate_count: int
    rows: list[CsvPreviewRow]


class CsvConfirmRequest(BaseModel):
    account_id: uuid.UUID
    rows: list[CsvPreviewRow]


class BudgetCreate(BaseModel):
    name: str = Field(min_length=1, max_length=140)
    period_type: Literal["monthly", "annual", "custom"] = "monthly"
    category: str = Field(min_length=1, max_length=80)
    limit_amount: Decimal = Field(gt=Decimal("0"))
    start_date: date
    end_date: date
    alert_threshold_pct: int = Field(default=80, ge=1, le=100)


class BudgetOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    period_type: str
    category: str
    limit_amount: Decimal
    spent_amount: Decimal
    remaining_amount: Decimal
    utilization_pct: int
    alert_triggered: bool
    start_date: date
    end_date: date
    alert_threshold_pct: int
    is_active: bool


class SavingsGoalCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    goal_type: Literal[
        "emergency_fund", "gear", "vehicle", "education", "business_capital", "custom"
    ] = "emergency_fund"
    target_amount: Decimal = Field(gt=Decimal("0"))
    current_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    deadline: date | None = None
    notes: str | None = None


class SavingsContributionCreate(BaseModel):
    account_id: uuid.UUID | None = None
    amount: Decimal = Field(gt=Decimal("0"))
    contribution_date: date | None = None
    notes: str | None = Field(default=None, max_length=240)


class SavingsGoalOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    goal_type: str
    target_amount: Decimal
    current_amount: Decimal
    progress_pct: int
    deadline: date | None
    notes: str | None


class WealthAssetCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    asset_class: Literal[
        "cash_reserve", "equity", "mutual_fund", "fixed_income", "property", "gold", "other"
    ] = "equity"
    valuation_source: Literal["manual", "external"] = "manual"
    current_value: Decimal = Field(ge=Decimal("0"))
    cost_basis: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    as_of_date: date | None = None
    notes: str | None = None


class WealthLiabilityCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    liability_type: Literal["loan", "credit_card", "mortgage", "payable", "other"] = "loan"
    balance_owed: Decimal = Field(ge=Decimal("0"))
    interest_rate: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    as_of_date: date | None = None
    notes: str | None = None


class WealthSummaryOut(BaseModel):
    workspace_id: uuid.UUID
    total_account_cash: Decimal
    total_assets: Decimal
    total_liabilities: Decimal
    net_worth: Decimal
    valuation_disclaimer: str
    assets: list[dict[str, object]]
    liabilities: list[dict[str, object]]


class FinanceSummaryOut(BaseModel):
    workspace_id: uuid.UUID
    workspace_type: str
    currency: str
    total_balance: Decimal
    monthly_income: Decimal
    monthly_expenses: Decimal
    net_cash_flow: Decimal
    monthly_savings: Decimal
    savings_rate_pct: int
    budget_utilization_pct: int
    emergency_fund_progress_pct: int
    accounts_count: int
    budgets_count: int
    savings_goals_count: int
    category_breakdown: list[dict[str, object]]
    monthly_trend: list[dict[str, object]]
    recent_transactions: list[TransactionOut]


class AiCfoInsightsOut(BaseModel):
    workspace_id: uuid.UUID
    savings_rate_pct: int
    top_spending_category: str | None
    budget_alerts: list[str]
    unusual_transactions: list[str]
    suggestions: list[str]
    disclaimer: str
