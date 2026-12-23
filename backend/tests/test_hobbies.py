"""Tests for Gaming, Hardware, 3D Printing & Hobbies module and workspace isolation."""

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


def test_hobbies_crud_and_workspace_isolation(client: TestClient) -> None:
    r = client.post(
        "/api/v1/auth/register",
        json={"email": "hobby@example.com", "full_name": "Hobby User", "password": "StrongPassword123!"},
    )
    assert r.status_code == 201
    token = r.json()["access_token"]
    ws_p = next(w["id"] for w in r.json()["workspaces"] if w["workspace_type"] == "personal")
    ws_b = next(w["id"] for w in r.json()["workspaces"] if w["workspace_type"] == "business")
    h_p = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_p}
    h_b = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_b}

    created = client.post(
        "/api/v1/hobbies",
        headers=h_p,
        json={
            "title": "Bambu Lab A1 Mini Enclosure",
            "category": "3d_printing",
            "platform_or_spec": "PETG Filament",
            "status": "active",
            "hours_or_count": 4,
        },
    )
    assert created.status_code == 201
    item_id = created.json()["id"]

    assert len(client.get("/api/v1/hobbies?category=3d_printing", headers=h_p).json()) == 1
    assert len(client.get("/api/v1/hobbies", headers=h_b).json()) == 0

    upd = client.patch(
        f"/api/v1/hobbies/{item_id}",
        headers=h_p,
        json={"status": "completed", "hours_or_count": 6},
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "completed"
    assert client.delete(f"/api/v1/hobbies/{item_id}", headers=h_p).status_code == 200
