"""Stage 4 tests: Tasks, Goals, Habits, Calendar, Notes, Journal, Projects & Dashboard."""

from __future__ import annotations

import os
import tempfile
from datetime import date, timedelta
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


def _register(client: TestClient, email: str, name: str):
    resp = client.post(
        "/api/v1/auth/register",
        json={"email": email, "full_name": name, "password": "Password123!"},
    )
    assert resp.status_code == 201
    data = resp.json()
    personal_ws = next(w for w in data["workspaces"] if w["workspace_type"] == "personal")
    business_ws = next(w for w in data["workspaces"] if w["workspace_type"] == "business")
    return data["access_token"], personal_ws["id"], business_ws["id"]


def test_projects_tasks_goals_and_dashboard_integration(client: TestClient):
    token_a, ws_personal, ws_business = _register(client, "alice@example.com", "Alice")
    token_b, ws_b_personal, _ = _register(client, "bob@example.com", "Bob")
    headers_a = {"Authorization": f"Bearer {token_a}", "X-Workspace-Id": ws_personal}
    headers_b = {"Authorization": f"Bearer {token_b}", "X-Workspace-Id": ws_personal}

    # Cross-workspace authorization blocked
    assert client.get("/api/v1/tasks", headers=headers_b).status_code == 403

    # Create project
    proj_resp = client.post(
        "/api/v1/projects",
        headers=headers_a,
        json={
            "title": "Launch Life OS v0.4",
            "priority": "high",
            "category": "Technology",
            "tags": ["mvp", "core"],
        },
    )
    assert proj_resp.status_code == 201
    project_id = proj_resp.json()["id"]

    # Create goal + milestone
    goal_resp = client.post(
        "/api/v1/goals",
        headers=headers_a,
        json={
            "title": "Complete 10 deep work blocks",
            "category": "personal",
            "measurement_type": "numeric",
            "target_value": "10.00",
            "current_value": "0.00",
            "unit": "blocks",
        },
    )
    assert goal_resp.status_code == 201
    goal_id = goal_resp.json()["id"]

    ms_resp = client.post(
        f"/api/v1/goals/{goal_id}/milestones",
        headers=headers_a,
        json={"title": "First 5 blocks"},
    )
    assert ms_resp.status_code == 201

    # Update numeric goal value -> progress updates without auto-completing goal
    goal_patch = client.patch(
        f"/api/v1/goals/{goal_id}",
        headers=headers_a,
        json={"current_value": "10.00"},
    )
    assert goal_patch.status_code == 200
    assert goal_patch.json()["progress"] == 100
    assert goal_patch.json()["status"] == "active"

    # Create 2 tasks linked to project and goal (second depends on first)
    t1 = client.post(
        "/api/v1/tasks",
        headers=headers_a,
        json={
            "title": "Design schema",
            "priority": "urgent",
            "project_id": project_id,
            "goal_id": goal_id,
            "due_date": date.today().isoformat(),
            "tags": ["backend", "db"],
        },
    )
    assert t1.status_code == 201
    t1_id = t1.json()["id"]

    t2 = client.post(
        "/api/v1/tasks",
        headers=headers_a,
        json={
            "title": "Build UI",
            "priority": "high",
            "project_id": project_id,
            "depends_on_task_ids": [t1_id],
        },
    )
    assert t2.status_code == 201
    assert t2.json()["depends_on_task_ids"] == [t1_id]

    # Complete task 1 -> project progress becomes 50%
    comp = client.post(f"/api/v1/tasks/{t1_id}/complete", headers=headers_a)
    assert comp.status_code == 200
    assert comp.json()["status"] == "completed"

    proj_after = client.get(f"/api/v1/projects/{project_id}", headers=headers_a)
    assert proj_after.status_code == 200
    assert proj_after.json()["progress"] == 50
    assert proj_after.json()["total_tasks"] == 2
    assert proj_after.json()["completed_tasks"] == 1

    # Reopen task 1 -> project progress returns to 0%
    reopen = client.post(f"/api/v1/tasks/{t1_id}/reopen", headers=headers_a)
    assert reopen.status_code == 200
    assert client.get(f"/api/v1/projects/{project_id}", headers=headers_a).json()["progress"] == 0

    # Business workspace remains isolated from Personal workspace tasks
    biz_headers = {"Authorization": f"Bearer {token_a}", "X-Workspace-Id": ws_business}
    assert client.get("/api/v1/tasks", headers=biz_headers).json() == []

    # Dashboard summary reflects real DB records
    summary = client.get("/api/v1/dashboard/summary", headers=headers_a)
    assert summary.status_code == 200
    s = summary.json()
    assert s["active_projects_count"] == 1
    assert s["active_goals_count"] == 1


def test_habits_duplicate_prevention_streaks_and_calendar_conflicts(client: TestClient):
    token, ws_personal, _ = _register(client, "habituser@example.com", "Habit User")
    headers = {"Authorization": f"Bearer {token}", "X-Workspace-Id": ws_personal}

    h_resp = client.post(
        "/api/v1/habits",
        headers=headers,
        json={"name": "Morning Walk", "category": "fitness", "frequency": "daily"},
    )
    assert h_resp.status_code == 201
    habit_id = h_resp.json()["id"]

    today = date.today()
    yesterday = today - timedelta(days=1)

    assert (
        client.post(
            f"/api/v1/habits/{habit_id}/check-ins",
            headers=headers,
            json={"log_date": yesterday.isoformat(), "completed": True},
        ).status_code
        == 201
    )
    assert (
        client.post(
            f"/api/v1/habits/{habit_id}/check-ins",
            headers=headers,
            json={"log_date": today.isoformat(), "completed": True},
        ).status_code
        == 201
    )

    # Duplicate check-in without allow_update must return 409
    dup = client.post(
        f"/api/v1/habits/{habit_id}/check-ins",
        headers=headers,
        json={"log_date": today.isoformat(), "completed": True},
    )
    assert dup.status_code == 409

    # Audited correction allowed
    fix = client.post(
        f"/api/v1/habits/{habit_id}/check-ins",
        headers=headers,
        json={
            "log_date": today.isoformat(),
            "completed": True,
            "allow_update": True,
            "corrected_reason": "Added note",
            "notes": "30 mins brisk",
        },
    )
    assert fix.status_code == 201

    hist = client.get(f"/api/v1/habits/{habit_id}/history", headers=headers)
    assert hist.status_code == 200
    assert hist.json()["habit"]["current_streak"] == 2
    assert len(hist.json()["heatmap_30d"]) == 30

    # Calendar UTC storage + conflict detection
    ev1 = client.post(
        "/api/v1/calendar/events",
        headers=headers,
        json={
            "title": "Deep Work",
            "start_at": "2026-12-20T04:30:00Z",
            "end_at": "2026-12-20T06:00:00Z",
            "timezone": "Asia/Kolkata",
        },
    )
    assert ev1.status_code == 201
    assert ev1.json()["conflicts"] == []

    ev2 = client.post(
        "/api/v1/calendar/events",
        headers=headers,
        json={
            "title": "Overlapping Call",
            "start_at": "2026-12-20T05:00:00Z",
            "end_at": "2026-12-20T05:30:00Z",
        },
    )
    assert ev2.status_code == 201
    assert len(ev2.json()["conflicts"]) == 1


def test_notes_and_private_journal(client: TestClient):
    token_a, ws_personal, _ = _register(client, "notes@example.com", "Notes User")
    token_b, _, _ = _register(client, "other@example.com", "Other User")
    headers_a = {"Authorization": f"Bearer {token_a}", "X-Workspace-Id": ws_personal}

    n_resp = client.post(
        "/api/v1/notes",
        headers=headers_a,
        json={
            "title": "Architecture Decision",
            "content": "# Modular Monolith\nKeep FastAPI clean.",
            "note_type": "reference",
            "is_pinned": True,
            "tags": ["arch", "fastapi"],
        },
    )
    assert n_resp.status_code == 201
    assert n_resp.json()["tags"] == ["arch", "fastapi"]

    search_resp = client.get("/api/v1/notes?search=Monolith&tag=arch", headers=headers_a)
    assert search_resp.status_code == 200
    assert len(search_resp.json()) == 1

    j_resp = client.post(
        "/api/v1/journal",
        headers=headers_a,
        json={"title": "Evening check-in", "content": "Focused progress today.", "mood": "calm"},
    )
    assert j_resp.status_code == 201
    entry_id = j_resp.json()["id"]

    # Unauthorized user cannot read journal entry
    assert (
        client.get(
            f"/api/v1/journal/{entry_id}",
            headers={"Authorization": f"Bearer {token_b}", "X-Workspace-Id": ws_personal},
        ).status_code
        == 403
    )
