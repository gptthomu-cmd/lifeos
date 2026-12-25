"""Tests for Netflix-style secondary profiles under a primary account."""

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


def test_netflix_style_secondary_profiles_and_pin_lock(client: TestClient) -> None:
    r = client.post(
        "/api/v1/auth/register",
        json={"email": "family@example.com", "full_name": "Thomu Main", "password": "StrongPassword123!"},
    )
    assert r.status_code == 201
    headers = {"Authorization": f"Bearer {r.json()['access_token']}"}

    # Auto-provisions Primary profile
    listed = client.get("/api/v1/profiles", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()["profiles"]) == 1
    primary_id = listed.json()["profiles"][0]["id"]
    assert listed.json()["profiles"][0]["is_primary"] is True

    # Cannot delete primary
    assert client.delete(f"/api/v1/profiles/{primary_id}", headers=headers).status_code == 400

    # Create PIN-protected secondary profile
    sec = client.post(
        "/api/v1/profiles",
        headers=headers,
        json={
            "display_name": "Partner",
            "avatar_color": "#D6B56D",
            "profile_role": "secondary",
            "pin": "4321",
        },
    )
    assert sec.status_code == 201
    assert sec.json()["has_pin"] is True
    sec_id = sec.json()["id"]

    # Wrong PIN rejected; correct PIN switches active_profile_id
    assert (
        client.post(f"/api/v1/profiles/{sec_id}/select", headers=headers, json={"pin": "0000"}).status_code
        == 401
    )
    ok = client.post(f"/api/v1/profiles/{sec_id}/select", headers=headers, json={"pin": "4321"})
    assert ok.status_code == 200

    after = client.get("/api/v1/profiles", headers=headers)
    assert after.json()["active_profile_id"] == sec_id

    # Delete secondary reverts active_profile_id back to primary
    assert client.delete(f"/api/v1/profiles/{sec_id}", headers=headers).status_code == 200
    reverted = client.get("/api/v1/profiles", headers=headers)
    assert reverted.json()["active_profile_id"] == primary_id
