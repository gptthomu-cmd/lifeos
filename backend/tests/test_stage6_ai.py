"""Stage 6 tests: AI Gateway, Conversations, Memory permissions, and Tool guardrails."""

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
        json={"email": email, "full_name": "AI User", "password": "Password123!"},
    )
    assert r.status_code == 201
    d = r.json()
    personal = next(w["id"] for w in d["workspaces"] if w["workspace_type"] == "personal")
    business = next(w["id"] for w in d["workspaces"] if w["workspace_type"] == "business")
    return d["access_token"], personal, business


def test_ai_gateway_conversations_memory_and_tool_permissions(client: TestClient):
    token, ws_personal, ws_business = _register(client, "ai@example.com")
    h_p = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_personal}
    h_b = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_business}

    # Gateway status + 14 specialized agents
    gw = client.get("/api/v1/ai/gateway/status")
    assert gw.status_code == 200
    assert gw.json()["cloud_provider_enabled"] is False
    agents = client.get("/api/v1/ai/agents")
    assert agents.status_code == 200
    assert len(agents.json()) == 14

    # Create inspectable memory in Personal Workspace (isolated from Business)
    mem = client.post(
        "/api/v1/ai/memory",
        headers=h_p,
        json={"category": "preferences", "title": "Work hours", "content": "9am-6pm IST"},
    )
    assert mem.status_code == 201
    assert client.get("/api/v1/ai/memory", headers=h_b).json() == []

    # Create conversation and send task-proposal prompt -> requires explicit approval
    conv = client.post(
        "/api/v1/ai/conversations",
        headers=h_p,
        json={"title": "Daily Planning", "agent_key": "daily_planning"},
    )
    assert conv.status_code == 201
    conv_id = conv.json()["id"]

    turn = client.post(
        f"/api/v1/ai/conversations/{conv_id}/messages",
        headers=h_p,
        json={"content": "create task Review Stage 6 permissions", "use_memory": True},
    )
    assert turn.status_code == 200
    proposed = turn.json()["proposed_tool_run"]
    assert proposed is not None
    assert proposed["status"] == "pending_approval"

    # Task is NOT created until explicitly approved
    assert client.get("/api/v1/tasks", headers=h_p).json() == []

    # Approve tool run -> task created cleanly
    approved = client.post(
        f"/api/v1/ai/tool-runs/{proposed['id']}/approve", headers=h_p
    )
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved_executed"
    tasks = client.get("/api/v1/tasks", headers=h_p).json()
    assert len(tasks) == 1
    assert tasks[0]["title"] == "Review Stage 6 permissions"

    # PROHIBITED tools (payments / shell / SQL) strictly blocked with 403
    blocked = client.post(
        "/api/v1/ai/tool-runs/execute",
        headers=h_p,
        json={"agent_key": "finance", "tool_name": "execute_payment", "input_payload": {"amount": 500}},
    )
    assert blocked.status_code == 403
