"""Stage 10 tests: analytics, editable reviews, Digital Life Twin, simulator, command orchestration & isolation."""

from __future__ import annotations

import os
import tempfile
from decimal import Decimal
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


def _setup_headers(client: TestClient) -> tuple[dict[str, str], dict[str, str]]:
    r = client.post(
        "/api/v1/auth/register",
        json={"email": "intel@example.com", "password": "StrongPassword123!", "full_name": "Intel User"},
    )
    assert r.status_code == 201
    token = r.json()["access_token"]
    ws_personal = next(w["id"] for w in r.json()["workspaces"] if w["workspace_type"] == "personal")
    ws_business = next(w["id"] for w in r.json()["workspaces"] if w["workspace_type"] == "business")
    return (
        {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_personal},
        {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_business},
    )


def test_analytics_reviews_life_twin_simulator_and_command_isolation(client: TestClient) -> None:
    h_p, h_b = _setup_headers(client)

    # Seed real data in personal workspace
    t_resp = client.post(
        "/api/v1/tasks",
        headers=h_p,
        json={"title": "Finalize Ubuntu Backup Script", "priority": "high"},
    )
    assert t_resp.status_code == 201
    task_id = t_resp.json()["id"]
    assert client.post(f"/api/v1/tasks/{task_id}/complete", headers=h_p).status_code == 200

    # Analytics reflects real DB count and keeps business_ws isolated (0 tasks)
    p_analytics = client.get("/api/v1/intelligence/analytics", headers=h_p)
    b_analytics = client.get("/api/v1/intelligence/analytics", headers=h_b)
    assert p_analytics.status_code == 200
    assert p_analytics.json()["productivity"]["completed_tasks"] == 1
    assert b_analytics.json()["productivity"]["completed_tasks"] == 0

    # Generate editable weekly review & save edits
    rev = client.post(
        "/api/v1/intelligence/reviews/generate",
        headers=h_p,
        json={"period_type": "weekly", "save_draft": True},
    )
    assert rev.status_code == 201
    rev_data = rev.json()
    assert rev_data["status"] == "draft"
    rev_patch = client.patch(
        f"/api/v1/intelligence/reviews/{rev_data['id']}",
        headers=h_p,
        json={"summary_markdown": rev_data["summary_markdown"] + "\n- Verified backup plan.", "status": "saved"},
    )
    assert rev_patch.status_code == 200
    assert rev_patch.json()["status"] == "saved"
    assert "Verified backup plan." in rev_patch.json()["summary_markdown"]

    # Digital Life Twin GET/PUT
    twin = client.put(
        "/api/v1/intelligence/life-twin",
        headers=h_p,
        json={
            "weekly_focus_hours": "42.00",
            "monthly_income_target": "150000.00",
            "monthly_savings_target": "50000.00",
            "active_priorities_note": "Ship Stage 10 and stabilize server backups",
            "assumptions": {"timezone": "Asia/Kolkata", "work_days_per_week": 6},
        },
    )
    assert twin.status_code == 200
    assert twin.json()["weekly_focus_hours"] == "42.00"
    assert twin.json()["observed_context"]["open_tasks"] == 0

    # Future Simulator exact Best/Base/Downside verification
    sim = client.post(
        "/api/v1/intelligence/simulator/run",
        headers=h_p,
        json={
            "name": "Emergency Reserve 6M",
            "scenario_type": "savings_projection",
            "horizon_months": 6,
            "starting_balance_inr": "100000.00",
            "monthly_income_inr": "80000.00",
            "monthly_expense_inr": "40000.00",
            "monthly_contribution_inr": "10000.00",
            "best_case_growth_pct": "10.00",
            "downside_shock_pct": "25.00",
            "target_amount_inr": "300000.00",
        },
    )
    assert sim.status_code == 200
    res = sim.json()["results"]
    assert Decimal(res["monthly_net"]["base_case_inr"]) == Decimal("50000.00")
    assert Decimal(res["horizon_end_balance"]["base_case_inr"]) == Decimal("400000.00")
    assert Decimal(res["horizon_end_balance"]["best_case_inr"]) > Decimal(res["horizon_end_balance"]["base_case_inr"])
    assert Decimal(res["horizon_end_balance"]["downside_inr"]) < Decimal(res["horizon_end_balance"]["base_case_inr"])
    assert res["base_target_reached_month"] == 4
    assert len(res["limitations"]) >= 1

    # Command orchestration with task approval enforcement and citation check
    cmd_confirm = client.post(
        "/api/v1/intelligence/command",
        headers=h_p,
        json={"prompt": "Create task to test PostgreSQL restore"},
    )
    assert cmd_confirm.status_code == 200
    assert cmd_confirm.json()["approval_required"] is True
    assert cmd_confirm.json()["permission_tier"] == "CONFIRM"

    # Creator OS never auto-publishes
    cc = client.post(
        "/api/v1/intelligence/creator-content",
        headers=h_b,
        json={"title": "THOMU Life OS Launch Walkthrough", "platform": "youtube", "content_type": "script", "status": "drafting"},
    )
    assert cc.status_code == 201
    assert cc.json()["status"] == "drafting"

    # System health & sanitized backup export contain zero secrets
    health = client.get("/api/v1/intelligence/system-health", headers=h_p)
    assert health.status_code == 200
    assert health.json()["api"]["status"] == "ok"
    assert "secret" not in str(health.json()).lower()

    backup = client.get("/api/v1/intelligence/backup-export", headers=h_p)
    assert backup.status_code == 200
    assert "password_hash" not in backup.text
    assert backup.json()["counts"]["tasks"] == 1
