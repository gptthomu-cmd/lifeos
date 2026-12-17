"""Stage 8 Business OS endpoints: dashboard, profile, vendors, assets, properties, work orders."""

from __future__ import annotations

import uuid
from datetime import timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import (
    WorkspaceContext,
    get_workspace_context,
    record_audit_log,
    require_roles,
)
from app.database.session import get_db
from app.models.business import (
    BusinessAsset,
    BusinessProfile,
    Customer,
    PropertyLease,
    PropertyRecord,
    Vendor,
    WorkOrder,
)
from app.models.finance import FinancialTransaction
from app.models.productivity import Project, Task
from app.schemas.business import (
    AssetCreate,
    AssetOut,
    BusinessDashboardOut,
    BusinessProfileOut,
    BusinessProfileUpsert,
    CustomerCreate,
    LeaseCreate,
    PropertyCreate,
    VendorCreate,
    WorkOrderCreate,
    WorkOrderUpdate,
)
from app.services.finance import quantize_money
from app.services.productivity import local_today

router = APIRouter(prefix="/business", tags=["business"])


def _serialize_asset(a: BusinessAsset) -> AssetOut:
    return AssetOut(
        id=a.id,
        workspace_id=a.workspace_id,
        name=a.name,
        asset_category=a.asset_category,
        ownership=a.ownership,
        purchase_date=a.purchase_date,
        purchase_price=quantize_money(a.purchase_price),
        estimated_value=quantize_money(a.estimated_value),
        warranty_until=a.warranty_until,
        next_maintenance_date=a.next_maintenance_date,
        location=a.location,
        status=a.status,
        notes=a.notes,
        created_at=a.created_at,
    )


@router.get("/dashboard", response_model=BusinessDashboardOut)
def get_business_dashboard(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> BusinessDashboardOut:
    ws_id = ctx.workspace.id
    today = local_today()
    soon = today + timedelta(days=14)

    profile = db.scalar(
        select(BusinessProfile).where(BusinessProfile.workspace_id == ws_id)
    )
    txs = db.scalars(
        select(FinancialTransaction).where(
            FinancialTransaction.workspace_id == ws_id,
            FinancialTransaction.is_reversed.is_(False),
        )
    ).all()
    revenue = quantize_money(
        sum(
            (quantize_money(t.amount) for t in txs if t.transaction_type in {"income", "refund"}),
            Decimal("0.00"),
        )
    )
    expenses = quantize_money(
        sum(
            (quantize_money(t.amount) for t in txs if t.transaction_type == "expense"),
            Decimal("0.00"),
        )
    )

    active_projects = db.scalars(
        select(Project).where(
            Project.workspace_id == ws_id,
            Project.archived_at.is_(None),
            Project.status.in_(["planning", "active"]),
        )
    ).all()
    pending_tasks = db.scalars(
        select(Task).where(
            Task.workspace_id == ws_id,
            Task.archived_at.is_(None),
            Task.status.notin_(["completed", "cancelled"]),
        )
    ).all()
    assets = db.scalars(
        select(BusinessAsset).where(BusinessAsset.workspace_id == ws_id)
    ).all()
    open_orders = db.scalars(
        select(WorkOrder).where(
            WorkOrder.workspace_id == ws_id,
            WorkOrder.status != "resolved",
        )
    ).all()

    alerts = [
        f"Asset '{a.name}' maintenance due by {a.next_maintenance_date}."
        for a in assets
        if a.next_maintenance_date and a.next_maintenance_date <= soon
    ]

    return BusinessDashboardOut(
        workspace_id=ws_id,
        profile=BusinessProfileOut(
            id=profile.id,
            workspace_id=profile.workspace_id,
            company_name=profile.company_name,
            industry=profile.industry,
            gstin=profile.gstin,
            base_currency=profile.base_currency,
            notes=profile.notes,
        )
        if profile
        else None,
        revenue_inr=revenue,
        expenses_inr=expenses,
        cash_flow_inr=quantize_money(revenue - expenses),
        active_projects_count=len(active_projects),
        pending_tasks_count=len(pending_tasks),
        assets_count=len(assets),
        total_asset_value_inr=quantize_money(
            sum((quantize_money(a.estimated_value) for a in assets), Decimal("0.00"))
        ),
        open_work_orders_count=len(open_orders),
        maintenance_alerts=alerts,
        gst_foundation_note=(
            "Indian GST & tax summaries are informational ledger totals only; "
            "verify filings with a qualified Chartered Accountant."
        ),
    )


@router.get("/profile", response_model=BusinessProfileOut | None)
def get_profile(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> BusinessProfileOut | None:
    p = db.scalar(
        select(BusinessProfile).where(BusinessProfile.workspace_id == ctx.workspace.id)
    )
    if not p:
        return None
    return BusinessProfileOut(
        id=p.id,
        workspace_id=p.workspace_id,
        company_name=p.company_name,
        industry=p.industry,
        gstin=p.gstin,
        base_currency=p.base_currency,
        notes=p.notes,
    )


@router.put("/profile", response_model=BusinessProfileOut)
def upsert_profile(
    payload: BusinessProfileUpsert,
    ctx: WorkspaceContext = Depends(require_roles("owner", "admin")),
    db: Session = Depends(get_db),
) -> BusinessProfileOut:
    p = db.scalar(
        select(BusinessProfile).where(BusinessProfile.workspace_id == ctx.workspace.id)
    )
    if not p:
        p = BusinessProfile(
            workspace_id=ctx.workspace.id,
            company_name=payload.company_name.strip(),
            industry=payload.industry,
            gstin=payload.gstin,
            notes=payload.notes,
        )
        db.add(p)
    else:
        p.company_name = payload.company_name.strip()
        p.industry = payload.industry
        p.gstin = payload.gstin
        p.notes = payload.notes
    db.commit()
    db.refresh(p)
    return BusinessProfileOut(
        id=p.id,
        workspace_id=p.workspace_id,
        company_name=p.company_name,
        industry=p.industry,
        gstin=p.gstin,
        base_currency=p.base_currency,
        notes=p.notes,
    )


@router.get("/vendors")
def list_vendors(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(Vendor).where(Vendor.workspace_id == ctx.workspace.id).order_by(Vendor.name)
    ).all()
    return [
        {
            "id": str(v.id),
            "name": v.name,
            "category": v.category,
            "contact_email": v.contact_email,
            "phone": v.phone,
        }
        for v in rows
    ]


@router.post("/vendors", status_code=201)
def create_vendor(
    payload: VendorCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    v = Vendor(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        category=payload.category,
        contact_email=payload.contact_email,
        phone=payload.phone,
        notes=payload.notes,
    )
    db.add(v)
    db.commit()
    db.refresh(v)
    return {"id": str(v.id), "name": v.name, "category": v.category}


@router.get("/customers")
def list_customers(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(Customer).where(Customer.workspace_id == ctx.workspace.id).order_by(Customer.name)
    ).all()
    return [
        {"id": str(c.id), "name": c.name, "email": c.email, "company": c.company}
        for c in rows
    ]


@router.post("/customers", status_code=201)
def create_customer(
    payload: CustomerCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    c = Customer(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        email=payload.email,
        company=payload.company,
        notes=payload.notes,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": str(c.id), "name": c.name, "company": c.company}


@router.get("/assets", response_model=list[AssetOut])
def list_assets(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[AssetOut]:
    rows = db.scalars(
        select(BusinessAsset)
        .where(BusinessAsset.workspace_id == ctx.workspace.id)
        .order_by(BusinessAsset.created_at.desc())
    ).all()
    return [_serialize_asset(r) for r in rows]


@router.post("/assets", response_model=AssetOut, status_code=201)
def create_asset(
    payload: AssetCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> AssetOut:
    a = BusinessAsset(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        asset_category=payload.asset_category,
        ownership=payload.ownership,
        purchase_date=payload.purchase_date,
        purchase_price=quantize_money(payload.purchase_price),
        estimated_value=quantize_money(payload.estimated_value),
        warranty_until=payload.warranty_until,
        next_maintenance_date=payload.next_maintenance_date,
        location=payload.location,
        status=payload.status,
        notes=payload.notes,
    )
    db.add(a)
    db.flush()
    record_audit_log(
        db,
        action="business.asset_create",
        resource_type="business_asset",
        resource_id=str(a.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
    )
    db.commit()
    db.refresh(a)
    return _serialize_asset(a)


@router.get("/properties")
def list_properties(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    props = db.scalars(
        select(PropertyRecord).where(PropertyRecord.workspace_id == ctx.workspace.id)
    ).all()
    leases = db.scalars(
        select(PropertyLease).where(PropertyLease.workspace_id == ctx.workspace.id)
    ).all()
    return {
        "properties": [
            {
                "id": str(p.id),
                "name": p.name,
                "address": p.address,
                "property_type": p.property_type,
                "units_count": p.units_count,
            }
            for p in props
        ],
        "leases": [
            {
                "id": str(l.id),
                "property_id": str(l.property_id),
                "unit_label": l.unit_label,
                "tenant_name": l.tenant_name,
                "monthly_rent_inr": str(quantize_money(l.monthly_rent_inr)),
                "status": l.status,
            }
            for l in leases
        ],
    }


@router.post("/properties", status_code=201)
def create_property(
    payload: PropertyCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    p = PropertyRecord(
        workspace_id=ctx.workspace.id,
        name=payload.name.strip(),
        address=payload.address,
        property_type=payload.property_type,
        units_count=payload.units_count,
        notes=payload.notes,
    )
    db.add(p)
    db.commit()
    db.refresh(p)
    return {"id": str(p.id), "name": p.name}


@router.post("/leases", status_code=201)
def create_lease(
    payload: LeaseCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    prop = db.scalar(
        select(PropertyRecord).where(
            PropertyRecord.id == payload.property_id,
            PropertyRecord.workspace_id == ctx.workspace.id,
        )
    )
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found in workspace.")
    lease = PropertyLease(
        workspace_id=ctx.workspace.id,
        property_id=prop.id,
        unit_label=payload.unit_label.strip(),
        tenant_name=payload.tenant_name.strip(),
        monthly_rent_inr=quantize_money(payload.monthly_rent_inr),
        lease_start=payload.lease_start,
        lease_end=payload.lease_end,
    )
    db.add(lease)
    db.commit()
    db.refresh(lease)
    return {"id": str(lease.id), "tenant_name": lease.tenant_name}


@router.get("/work-orders")
def list_work_orders(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(WorkOrder)
        .where(WorkOrder.workspace_id == ctx.workspace.id)
        .order_by(WorkOrder.created_at.desc())
    ).all()
    return [
        {
            "id": str(w.id),
            "title": w.title,
            "record_type": w.record_type,
            "priority": w.priority,
            "status": w.status,
            "due_date": w.due_date.isoformat() if w.due_date else None,
            "estimated_cost_inr": str(quantize_money(w.estimated_cost_inr)),
        }
        for w in rows
    ]


@router.post("/work-orders", status_code=201)
def create_work_order(
    payload: WorkOrderCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    wo = WorkOrder(
        workspace_id=ctx.workspace.id,
        asset_id=payload.asset_id,
        vendor_id=payload.vendor_id,
        title=payload.title.strip(),
        record_type=payload.record_type,
        priority=payload.priority,
        due_date=payload.due_date,
        estimated_cost_inr=quantize_money(payload.estimated_cost_inr),
        notes=payload.notes,
    )
    db.add(wo)
    db.commit()
    db.refresh(wo)
    return {"id": str(wo.id), "title": wo.title, "status": wo.status}


@router.patch("/work-orders/{order_id}")
def update_work_order(
    order_id: uuid.UUID,
    payload: WorkOrderUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    wo = db.scalar(
        select(WorkOrder).where(
            WorkOrder.id == order_id, WorkOrder.workspace_id == ctx.workspace.id
        )
    )
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found.")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(wo, k, v)
    db.commit()
    db.refresh(wo)
    return {"id": str(wo.id), "status": wo.status, "priority": wo.priority}
