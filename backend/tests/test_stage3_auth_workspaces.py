"""Stage 3 tests: authentication, sessions, workspace isolation, and audit logging."""

from __future__ import annotations

import os
import tempfile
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
    """Create an isolated temporary database and FastAPI TestClient per test."""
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


def test_health_endpoint_reports_ok(client: TestClient):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["service"] == "THOMU Life OS API"


def test_register_login_logout_and_workspace_isolation(client: TestClient):
    # Register User A -> auto-creates isolated Personal + Business workspaces
    reg_a = client.post(
        "/api/v1/auth/register",
        json={
            "email": "usera@example.com",
            "full_name": "User Alpha",
            "password": "StrongPassword123!",
        },
    )
    assert reg_a.status_code == 201
    data_a = reg_a.json()
    token_a = data_a["access_token"]
    assert token_a
    assert len(data_a["workspaces"]) == 2
    ws_types = {w["workspace_type"] for w in data_a["workspaces"]}
    assert ws_types == {"personal", "business"}
    ws_a_id = data_a["workspaces"][0]["id"]

    # Wrong password rejected
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "usera@example.com", "password": "WrongPassword"},
    )
    assert bad_login.status_code == 401

    # Valid login works
    good_login = client.post(
        "/api/v1/auth/login",
        json={"email": "usera@example.com", "password": "StrongPassword123!"},
    )
    assert good_login.status_code == 200
    login_token = good_login.json()["access_token"]

    # Register User B
    reg_b = client.post(
        "/api/v1/auth/register",
        json={
            "email": "userb@example.com",
            "full_name": "User Beta",
            "password": "AnotherPassword123!",
        },
    )
    assert reg_b.status_code == 201
    token_b = reg_b.json()["access_token"]

    # User B cannot access User A's workspace members or notifications
    forbidden_members = client.get(
        f"/api/v1/workspaces/{ws_a_id}/members",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert forbidden_members.status_code == 403

    forbidden_notifs = client.get(
        f"/api/v1/notifications?workspace_id={ws_a_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert forbidden_notifs.status_code == 403

    # User A can access own workspace audit logs and notifications
    audit_resp = client.get(
        f"/api/v1/workspaces/current/audit-logs?workspace_id={ws_a_id}",
        headers={"Authorization": f"Bearer {login_token}"},
    )
    assert audit_resp.status_code == 200

    # Logout revokes session so token can no longer be reused
    logout_resp = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {login_token}"},
    )
    assert logout_resp.status_code == 200

    me_after_logout = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {login_token}"},
    )
    assert me_after_logout.status_code == 401
