"""Stage 7 tests: automation workflows, webhook secrets, duplicate prevention, and integrations."""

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


def test_workflows_webhook_security_and_idempotency(client: TestClient):
    r = client.post(
        "/api/v1/auth/register",
        json={"email": "auto@example.com", "full_name": "Auto", "password": "Password123!"},
    )
    assert r.status_code == 201
    token = r.json()["access_token"]
    ws_id = r.json()["workspaces"][0]["id"]
    h = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_id}

    # Create webhook workflow -> generates secret once
    wf = client.post(
        "/api/v1/automations/workflows",
        headers=h,
        json={"name": "Daily Digest", "category": "personal", "trigger_type": "webhook"},
    )
    assert wf.status_code == 201
    wf_id = wf.json()["id"]
    secret = wf.json()["generated_webhook_secret"]
    assert secret

    # Wrong webhook secret rejected
    assert (
        client.post(
            f"/api/v1/automations/webhooks/{wf_id}",
            headers={"X-Webhook-Secret": "bad-secret"},
        ).status_code
        == 401
    )

    # Valid secret + idempotency key succeeds once, blocks duplicate
    ok = client.post(
        f"/api/v1/automations/webhooks/{wf_id}",
        headers={"X-Webhook-Secret": secret, "X-Idempotency-Key": "evt-001"},
    )
    assert ok.status_code == 200
    assert ok.json()["status"] == "succeeded"

    dup = client.post(
        f"/api/v1/automations/webhooks/{wf_id}",
        headers={"X-Webhook-Secret": secret, "X-Idempotency-Key": "evt-001"},
    )
    assert dup.status_code == 409

    # Pause workflow -> manual run rejected
    assert (
        client.patch(
            f"/api/v1/automations/workflows/{wf_id}",
            headers=h,
            json={"is_enabled": False},
        ).status_code
        == 200
    )
    assert client.post(f"/api/v1/automations/workflows/{wf_id}/run", headers=h).status_code == 409

    # Integrations list shows honest not_configured defaults
    conns = client.get("/api/v1/automations/integrations", headers=h)
    assert conns.status_code == 200
    assert any(c["provider"] == "google_calendar" and c["status"] == "not_configured" for c in conns.json())
