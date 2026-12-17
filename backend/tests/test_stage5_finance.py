"""Stage 5 tests: exact-decimal finance calculations, CSV validation, and workspace isolation."""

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


def _register(client: TestClient, email: str):
    r = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": "Finance User", "password": "Password123!"},
    )
    assert r.status_code == 201
    d = r.json()
    personal = next(w["id"] for w in d["workspaces"] if w["workspace_type"] == "personal")
    business = next(w["id"] for w in d["workspaces"] if w["workspace_type"] == "business")
    return d["access_token"], personal, business


def test_exact_decimals_accounts_budgets_savings_and_isolation(client: TestClient):
    token, ws_personal, ws_business = _register(client, "fin@example.com")
    h_p = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_personal}
    h_b = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_business}

    # Create savings account with 10000.50 opening balance
    acc = client.post(
        "/api/v1/finance/accounts",
        headers=h_p,
        json={"name": "Primary Bank", "account_type": "savings", "opening_balance": "10000.50"},
    )
    assert acc.status_code == 201
    acc_id = acc.json()["id"]
    assert acc.json()["current_balance"] == "10000.50"

    # Exact decimal precision check (0.10 + 0.20 == 0.30, not float 0.30000000000000004)
    today_iso = date.today().isoformat()
    tx1 = client.post(
        "/api/v1/finance/transactions",
        headers=h_p,
        json={
            "account_id": acc_id,
            "transaction_type": "expense",
            "amount": "0.10",
            "tx_date": today_iso,
            "category": "Food",
            "description": "Snack A",
        },
    )
    assert tx1.status_code == 201
    tx2 = client.post(
        "/api/v1/finance/transactions",
        headers=h_p,
        json={
            "account_id": acc_id,
            "transaction_type": "expense",
            "amount": "0.20",
            "tx_date": today_iso,
            "category": "Food",
            "description": "Snack B",
        },
    )
    assert tx2.status_code == 201

    acc_after = client.get("/api/v1/finance/accounts", headers=h_p).json()[0]
    assert acc_after["current_balance"] == "10000.20"

    # Reversing tx2 restores exact balance
    rev = client.post(f"/api/v1/finance/transactions/{tx2.json()['id']}/reverse", headers=h_p)
    assert rev.status_code == 200
    assert rev.json()["is_reversed"] is True
    assert client.get("/api/v1/finance/accounts", headers=h_p).json()[0]["current_balance"] == "10000.40"

    # Business workspace remains strictly isolated (0 accounts, 0 balance)
    biz_summary = client.get("/api/v1/finance/summary", headers=h_b)
    assert biz_summary.status_code == 200
    assert biz_summary.json()["accounts_count"] == 0
    assert biz_summary.json()["total_balance"] == "0.00"

    # Budget alert check
    b = client.post(
        "/api/v1/finance/budgets",
        headers=h_p,
        json={
            "name": "Food Cap",
            "period_type": "monthly",
            "category": "Food",
            "limit_amount": "0.10",
            "start_date": today_iso,
            "end_date": today_iso,
            "alert_threshold_pct": 80,
        },
    )
    assert b.status_code == 201
    assert b.json()["utilization_pct"] == 100
    assert b.json()["alert_triggered"] is True

    # Savings goal + contribution
    sg = client.post(
        "/api/v1/finance/savings-goals",
        headers=h_p,
        json={"name": "Emergency Fund", "goal_type": "emergency_fund", "target_amount": "1000.00"},
    )
    assert sg.status_code == 201
    sg_id = sg.json()["id"]
    contrib = client.post(
        f"/api/v1/finance/savings-goals/{sg_id}/contributions",
        headers=h_p,
        json={"amount": "250.00"},
    )
    assert contrib.status_code == 201
    assert contrib.json()["progress_pct"] == 25

    # Wealth asset + liability net worth
    assert (
        client.post(
            "/api/v1/finance/wealth/assets",
            headers=h_p,
            json={"name": "Index Fund", "asset_class": "mutual_fund", "current_value": "5000.00"},
        ).status_code
        == 201
    )
    assert (
        client.post(
            "/api/v1/finance/wealth/liabilities",
            headers=h_p,
            json={"name": "Card Balance", "liability_type": "credit_card", "balance_owed": "1000.00"},
        ).status_code
        == 201
    )
    wealth = client.get("/api/v1/finance/wealth/summary", headers=h_p).json()
    assert wealth["net_worth"] == "14000.40"


def test_csv_import_preview_validation_and_confirm(client: TestClient):
    token, ws_personal, _ = _register(client, "csv@example.com")
    h = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_personal}
    acc_id = client.post(
        "/api/v1/finance/accounts", headers=h, json={"name": "Wallet", "account_type": "cash"}
    ).json()["id"]

    csv_data = (
        "date,type,amount,category,description,merchant\n"
        "2026-12-10,income,2500.00,Salary,Consulting payout,Client X\n"
        "bad-date,expense,100.00,Food,Invalid row,Cafe\n"
    )
    prev = client.post(
        "/api/v1/finance/transactions/import-preview",
        headers=h,
        json={"account_id": acc_id, "csv_text": csv_data},
    )
    assert prev.status_code == 200
    body = prev.json()
    assert body["valid_count"] == 1
    assert body["error_count"] == 1

    # Confirm valid row only
    conf = client.post(
        "/api/v1/finance/transactions/import-confirm",
        headers=h,
        json={"account_id": acc_id, "rows": body["rows"]},
    )
    assert conf.status_code == 201
    assert len(conf.json()) == 1
    assert conf.json()[0]["amount"] == "2500.00"
