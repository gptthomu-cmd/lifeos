"""Stage 8 tests: Business OS dashboard, assets, maintenance, work orders, and team roles."""

from __future__ import annotations

import os
import tempfile
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.session import get_db
from app.main import app


@pytest.fixture()
def client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    test_url = f"sqlite:///{Path(db_path).as_posix()}"
    eng = create_engine(test_url, connect_args={"check_same_thread": False})

    @event.listens_for(eng, "connect")
    def _fk_on(dbapi_conn, _rec):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    Base.metadata.create_all(bind=eng)
    TestingSession = sessionmaker(bind=eng, autoflush=False, autocommit=False)

    def _override_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_db
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()
    eng.dispose()
    try:
        os.remove(db_path)
    except OSError:
        pass


def test_business_os_assets_operations_and_team_permissions(client: TestClient):
    r1 = client.post(
        "/api/v1/auth/register",
        json={"email": "owner@example.com", "full_name": "Biz Owner", "password": "Password123!"},
    )
    assert r1.status_code == 201
    owner_token = r1.json()["access_token"]
    ws_personal = next(w["id"] for w in r1.json()["workspaces"] if w["workspace_type"] == "personal")
    ws_business = next(w["id"] for w in r1.json()["workspaces"] if w["workspace_type"] == "business")
    h_biz = {"Authorization": f"Bearer {owner_token}", "X-Workspace-Id": ws_business}
    h_pers = {"Authorization": f"Bearer {owner_token}", "X-Workspace-Id": ws_personal}

    # Register second user
    r2 = client.post(
        "/api/v1/auth/register",
        json={"email": "member@example.com", "full_name": "Team Member", "password": "Password123!"},
    )
    member_token = r2.json()["access_token"]

    # Upsert business profile
    prof = client.put(
        "/api/v1/business/profile",
        headers=h_biz,
        json={"company_name": "Thomu Ventures", "industry": "Technology"},
    )
    assert prof.status_code == 200
    assert prof.json()["company_name"] == "Thomu Ventures"

    # Create asset with upcoming maintenance -> shows maintenance alert on Business dashboard
    asset = client.post(
        "/api/v1/business/assets",
        headers=h_biz,
        json={
            "name": "EV Charger Unit A",
            "asset_category": "ev_charging",
            "estimated_value": "120000.00",
            "next_maintenance_date": date.today().isoformat(),
        },
    )
    assert asset.status_code == 201

    # Create work order
    wo = client.post(
        "/api/v1/business/work-orders",
        headers=h_biz,
        json={"title": "Inspect charger cabling", "priority": "high", "estimated_cost_inr": "1500.00"},
    )
    assert wo.status_code == 201

    dash = client.get("/api/v1/business/dashboard", headers=h_biz).json()
    assert dash["assets_count"] == 1
    assert dash["total_asset_value_inr"] == "120000.00"
    assert dash["open_work_orders_count"] == 1
    assert len(dash["maintenance_alerts"]) == 1

    # Personal workspace stays strictly separated
    assert client.get("/api/v1/business/assets", headers=h_pers).json() == []

    # Add team member as viewer -> viewer cannot update business profile (403)
    inv = client.post(
        f"/api/v1/workspaces/{ws_business}/members",
        headers=h_biz,
        json={"email": "member@example.com", "role": "viewer"},
    )
    assert inv.status_code == 201
    viewer_prof = client.put(
        "/api/v1/business/profile",
        headers={"Authorization": f"Bearer {member_token}", "X-Workspace-Id": ws_business},
        json={"company_name": "Hijacked Name"},
    )
    assert viewer_prof.status_code == 403
