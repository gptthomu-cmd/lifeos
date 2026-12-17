"""Stage 9 tests: safe file validation, chunking, cited RAG search, isolation & learning."""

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


def test_document_upload_validation_rag_isolation_and_learning(client: TestClient):
    r = client.post(
        "/api/v1/auth/register",
        json={"email": "kb@example.com", "full_name": "KB User", "password": "Password123!"},
    )
    assert r.status_code == 201
    token = r.json()["access_token"]
    ws_personal = next(w["id"] for w in r.json()["workspaces"] if w["workspace_type"] == "personal")
    ws_business = next(w["id"] for w in r.json()["workspaces"] if w["workspace_type"] == "business")
    h_p = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_personal}
    h_b = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_business}

    # Unsafe extension blocked
    bad_upload = client.post(
        "/api/v1/knowledge/documents/upload",
        headers=h_p,
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_upload.status_code == 400

    # Valid markdown document uploaded -> extracted & chunked
    good_upload = client.post(
        "/api/v1/knowledge/documents/upload",
        headers=h_p,
        files={"file": ("tailscale_guide.md", b"# Tailscale Setup\nConnect Ubuntu server privately.", "text/markdown")},
        data={"title": "Tailscale Guide", "category": "Infrastructure"},
    )
    assert good_upload.status_code == 201
    assert good_upload.json()["chunks_count"] >= 1

    # Search returns cited excerpt in Personal workspace, ZERO in Business workspace
    hits_p = client.get("/api/v1/knowledge/search?q=Tailscale", headers=h_p)
    assert hits_p.status_code == 200
    assert len(hits_p.json()["citations"]) == 1
    assert hits_p.json()["citations"][0]["title"] == "Tailscale Guide"

    hits_b = client.get("/api/v1/knowledge/search?q=Tailscale", headers=h_b)
    assert hits_b.status_code == 200
    assert hits_b.json()["citations"] == []

    # Learning course + lesson progress
    course = client.post(
        "/api/v1/knowledge/courses",
        headers=h_p,
        json={"title": "FastAPI Mastery"},
    )
    assert course.status_code == 201
    cid = course.json()["id"]
    lesson = client.post(
        f"/api/v1/knowledge/courses/{cid}/lessons",
        headers=h_p,
        json={"title": "Lesson 1: Dependencies"},
    )
    assert lesson.status_code == 201
    lid = lesson.json()["id"]
    toggled = client.patch(f"/api/v1/knowledge/courses/{cid}/lessons/{lid}", headers=h_p)
    assert toggled.status_code == 200
    assert toggled.json()["progress_pct"] == 100
