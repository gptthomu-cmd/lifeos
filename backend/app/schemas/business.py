"""Stage 8 Pydantic schemas for Business OS, Assets, Properties, and Operations."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, EmailStr, Field

AssetCategory = Literal[
    "equipment",
    "computers",
    "vehicles",
    "buildings",
    "properties",
    "ev_charging",
    "furniture",
    "digital",
    "custom",
]


class BusinessProfileUpsert(BaseModel):
    company_name: str = Field(min_length=1, max_length=180)
    industry: str | None = Field(default=None, max_length=120)
    gstin: str | None = Field(default=None, max_length=32)
    notes: str | None = None


class BusinessProfileOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    company_name: str
    industry: str | None
    gstin: str | None
    base_currency: str
    notes: str | None


class VendorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(default="General", max_length=80)
    contact_email: str | None = Field(default=None, max_length=180)
    phone: str | None = Field(default=None, max_length=48)
    notes: str | None = None


class CustomerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    email: str | None = Field(default=None, max_length=180)
    company: str | None = Field(default=None, max_length=160)
    notes: str | None = None


class AssetCreate(BaseModel):
    name: str = Field(min_length=1, max_length=180)
    asset_category: AssetCategory = "equipment"
    ownership: str = Field(default="Workspace Owned", max_length=120)
    purchase_date: date | None = None
    purchase_price: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    estimated_value: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    warranty_until: date | None = None
    next_maintenance_date: date | None = None
    location: str | None = Field(default=None, max_length=160)
    status: Literal["active", "maintenance", "retired"] = "active"
    notes: str | None = None


class AssetOut(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    asset_category: str
    ownership: str
    purchase_date: date | None
    purchase_price: Decimal
    estimated_value: Decimal
    warranty_until: date | None
    next_maintenance_date: date | None
    location: str | None
    status: str
    notes: str | None
    created_at: datetime


class PropertyCreate(BaseModel):
    name: str = Field(min_length=1, max_length=180)
    address: str | None = Field(default=None, max_length=280)
    property_type: str = Field(default="commercial", max_length=48)
    units_count: int = Field(default=1, ge=1, le=5000)
    notes: str | None = None


class LeaseCreate(BaseModel):
    property_id: uuid.UUID
    unit_label: str = Field(min_length=1, max_length=80)
    tenant_name: str = Field(min_length=1, max_length=160)
    monthly_rent_inr: Decimal = Field(ge=Decimal("0"))
    lease_start: date
    lease_end: date | None = None


class WorkOrderCreate(BaseModel):
    asset_id: uuid.UUID | None = None
    vendor_id: uuid.UUID | None = None
    title: str = Field(min_length=1, max_length=200)
    record_type: Literal["maintenance", "work_order", "incident"] = "maintenance"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: date | None = None
    estimated_cost_inr: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    notes: str | None = None


class WorkOrderUpdate(BaseModel):
    status: Literal["open", "in_progress", "resolved"] | None = None
    priority: Literal["low", "medium", "high", "urgent"] | None = None
    notes: str | None = None


class InviteMemberRequest(BaseModel):
    email: EmailStr
    role: Literal["admin", "member", "viewer"] = "member"


class BusinessDashboardOut(BaseModel):
    workspace_id: uuid.UUID
    profile: BusinessProfileOut | None
    revenue_inr: Decimal
    expenses_inr: Decimal
    cash_flow_inr: Decimal
    active_projects_count: int
    pending_tasks_count: int
    assets_count: int
    total_asset_value_inr: Decimal
    open_work_orders_count: int
    maintenance_alerts: list[str]
    gst_foundation_note: str
