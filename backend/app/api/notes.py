"""Notes and strictly private Journal endpoints."""

from __future__ import annotations

import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.database.base import utc_now
from app.database.session import get_db
from app.models.knowledge import JournalEntry, Note, NoteTag
from app.models.productivity import Goal, Project
from app.schemas.productivity import (
    JournalCreate,
    JournalOut,
    JournalUpdate,
    NoteCreate,
    NoteOut,
    NoteUpdate,
)
from app.services.productivity import local_today

notes_router = APIRouter(prefix="/notes", tags=["notes"])
journal_router = APIRouter(prefix="/journal", tags=["journal"])


def _serialize_note(db: Session, note: Note) -> NoteOut:
    tags = list(
        db.scalars(select(NoteTag.tag).where(NoteTag.note_id == note.id).order_by(NoteTag.tag))
    )
    return NoteOut(
        id=note.id,
        workspace_id=note.workspace_id,
        author_id=note.author_id,
        title=note.title,
        content=note.content,
        note_type=note.note_type,
        is_pinned=note.is_pinned,
        related_project_id=note.related_project_id,
        related_goal_id=note.related_goal_id,
        tags=tags,
        archived_at=note.archived_at,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )


def _sync_note_tags(
    db: Session, *, workspace_id: uuid.UUID, note_id: uuid.UUID, tags: list[str] | None
) -> None:
    if tags is None:
        return
    db.execute(delete(NoteTag).where(NoteTag.note_id == note_id))
    for tag in sorted({t.strip().lower() for t in tags if t.strip()}):
        db.add(NoteTag(workspace_id=workspace_id, note_id=note_id, tag=tag))


@notes_router.get("", response_model=list[NoteOut])
def list_notes(
    search: str | None = Query(default=None),
    tag: str | None = Query(default=None),
    note_type: str | None = Query(default=None),
    project_id: uuid.UUID | None = Query(default=None),
    goal_id: uuid.UUID | None = Query(default=None),
    include_archived: bool = Query(default=False),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[NoteOut]:
    stmt = select(Note).where(Note.workspace_id == ctx.workspace.id)
    if not include_archived:
        stmt = stmt.where(Note.archived_at.is_(None))
    if note_type:
        stmt = stmt.where(Note.note_type == note_type)
    if project_id:
        stmt = stmt.where(Note.related_project_id == project_id)
    if goal_id:
        stmt = stmt.where(Note.related_goal_id == goal_id)
    if search and search.strip():
        pat = f"%{search.strip()}%"
        stmt = stmt.where(or_(Note.title.ilike(pat), Note.content.ilike(pat)))
    if tag and tag.strip():
        subq = select(NoteTag.note_id).where(
            NoteTag.workspace_id == ctx.workspace.id,
            NoteTag.tag == tag.strip().lower(),
        )
        stmt = stmt.where(Note.id.in_(subq))

    rows = db.scalars(
        stmt.order_by(Note.is_pinned.desc(), Note.updated_at.desc())
        .offset(offset)
        .limit(limit)
    ).all()
    return [_serialize_note(db, row) for row in rows]


@notes_router.post("", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(
    payload: NoteCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> NoteOut:
    if payload.related_project_id:
        if not db.scalar(
            select(Project).where(
                Project.id == payload.related_project_id,
                Project.workspace_id == ctx.workspace.id,
            )
        ):
            raise HTTPException(status_code=404, detail="Related project not found.")
    if payload.related_goal_id:
        if not db.scalar(
            select(Goal).where(
                Goal.id == payload.related_goal_id,
                Goal.workspace_id == ctx.workspace.id,
            )
        ):
            raise HTTPException(status_code=404, detail="Related goal not found.")

    note = Note(
        workspace_id=ctx.workspace.id,
        author_id=ctx.user.id,
        title=payload.title.strip(),
        content=payload.content,
        note_type=payload.note_type,
        is_pinned=payload.is_pinned,
        related_project_id=payload.related_project_id,
        related_goal_id=payload.related_goal_id,
    )
    db.add(note)
    db.flush()
    _sync_note_tags(db, workspace_id=ctx.workspace.id, note_id=note.id, tags=payload.tags)
    record_audit_log(
        db,
        action="note.create",
        resource_type="note",
        resource_id=str(note.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Created note '{note.title}'.",
    )
    db.commit()
    db.refresh(note)
    return _serialize_note(db, note)


@notes_router.get("/{note_id}", response_model=NoteOut)
def get_note(
    note_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> NoteOut:
    note = db.scalar(
        select(Note).where(Note.id == note_id, Note.workspace_id == ctx.workspace.id)
    )
    if not note:
        raise HTTPException(status_code=404, detail="Note not found.")
    return _serialize_note(db, note)


@notes_router.patch("/{note_id}", response_model=NoteOut)
def update_note(
    note_id: uuid.UUID,
    payload: NoteUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> NoteOut:
    note = db.scalar(
        select(Note).where(Note.id == note_id, Note.workspace_id == ctx.workspace.id)
    )
    if not note:
        raise HTTPException(status_code=404, detail="Note not found.")
    updates = payload.model_dump(exclude_unset=True)
    tags = updates.pop("tags", None)
    archived = updates.pop("archived", None)
    for k, v in updates.items():
        if k == "title" and isinstance(v, str):
            v = v.strip()
        setattr(note, k, v)
    if archived is True:
        note.archived_at = utc_now()
    elif archived is False:
        note.archived_at = None
    _sync_note_tags(db, workspace_id=ctx.workspace.id, note_id=note.id, tags=tags)
    db.commit()
    db.refresh(note)
    return _serialize_note(db, note)


@notes_router.delete("/{note_id}", response_model=NoteOut)
def archive_note(
    note_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> NoteOut:
    note = db.scalar(
        select(Note).where(Note.id == note_id, Note.workspace_id == ctx.workspace.id)
    )
    if not note:
        raise HTTPException(status_code=404, detail="Note not found.")
    note.archived_at = utc_now()
    db.commit()
    db.refresh(note)
    return _serialize_note(db, note)


def _serialize_journal(entry: JournalEntry) -> JournalOut:
    return JournalOut(
        id=entry.id,
        workspace_id=entry.workspace_id,
        user_id=entry.user_id,
        entry_date=entry.entry_date,
        title=entry.title,
        content=entry.content,
        mood=entry.mood,
        is_private=entry.is_private,
        archived_at=entry.archived_at,
        created_at=entry.created_at,
        updated_at=entry.updated_at,
    )


@journal_router.get("", response_model=list[JournalOut])
def list_journal_entries(
    entry_date: date | None = Query(default=None),
    search: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> list[JournalOut]:
    """List ONLY the authenticated user's own private journal entries."""
    stmt = select(JournalEntry).where(
        JournalEntry.workspace_id == ctx.workspace.id,
        JournalEntry.user_id == ctx.user.id,
        JournalEntry.archived_at.is_(None),
    )
    if entry_date:
        stmt = stmt.where(JournalEntry.entry_date == entry_date)
    if search and search.strip():
        pat = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(JournalEntry.title.ilike(pat), JournalEntry.content.ilike(pat))
        )
    rows = db.scalars(
        stmt.order_by(JournalEntry.entry_date.desc(), JournalEntry.created_at.desc())
        .offset(offset)
        .limit(limit)
    ).all()
    return [_serialize_journal(r) for r in rows]


@journal_router.post("", response_model=JournalOut, status_code=status.HTTP_201_CREATED)
def create_journal_entry(
    payload: JournalCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> JournalOut:
    entry = JournalEntry(
        workspace_id=ctx.workspace.id,
        user_id=ctx.user.id,
        entry_date=payload.entry_date or local_today(),
        title=payload.title.strip() if payload.title else None,
        content=payload.content,
        mood=payload.mood,
        is_private=True,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return _serialize_journal(entry)


@journal_router.get("/{entry_id}", response_model=JournalOut)
def get_journal_entry(
    entry_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> JournalOut:
    entry = db.scalar(
        select(JournalEntry).where(
            JournalEntry.id == entry_id,
            JournalEntry.workspace_id == ctx.workspace.id,
            JournalEntry.user_id == ctx.user.id,
        )
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
    return _serialize_journal(entry)


@journal_router.patch("/{entry_id}", response_model=JournalOut)
def update_journal_entry(
    entry_id: uuid.UUID,
    payload: JournalUpdate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> JournalOut:
    entry = db.scalar(
        select(JournalEntry).where(
            JournalEntry.id == entry_id,
            JournalEntry.workspace_id == ctx.workspace.id,
            JournalEntry.user_id == ctx.user.id,
        )
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
    updates = payload.model_dump(exclude_unset=True)
    archived = updates.pop("archived", None)
    for k, v in updates.items():
        setattr(entry, k, v)
    if archived is True:
        entry.archived_at = utc_now()
    elif archived is False:
        entry.archived_at = None
    db.commit()
    db.refresh(entry)
    return _serialize_journal(entry)


@journal_router.delete("/{entry_id}", response_model=JournalOut)
def archive_journal_entry(
    entry_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
) -> JournalOut:
    entry = db.scalar(
        select(JournalEntry).where(
            JournalEntry.id == entry_id,
            JournalEntry.workspace_id == ctx.workspace.id,
            JournalEntry.user_id == ctx.user.id,
        )
    )
    if not entry:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
    entry.archived_at = utc_now()
    db.commit()
    db.refresh(entry)
    return _serialize_journal(entry)
