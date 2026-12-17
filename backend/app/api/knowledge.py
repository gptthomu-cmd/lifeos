"""Stage 9 Second Brain endpoints: document upload, cited RAG search, learning & research."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.api.deps import WorkspaceContext, get_workspace_context, record_audit_log
from app.database.base import utc_now
from app.database.session import get_db
from app.models.knowledge import Note
from app.models.second_brain import (
    DocumentChunk,
    KnowledgeDocument,
    LearningCourse,
    LearningLesson,
    ResearchProject,
    ResearchSource,
)
from app.services.documents import chunk_text, validate_and_store_file

router = APIRouter(prefix="/knowledge", tags=["knowledge"])


class DocumentTextCreate(BaseModel):
    title: str = Field(min_length=1, max_length=220)
    filename: str = Field(default="note.md", max_length=240)
    content: str = Field(min_length=1)
    category: str = Field(default="General", max_length=64)
    tags: list[str] = Field(default_factory=list)


class CourseCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    provider_or_source: str | None = None
    resource_url: str | None = None
    notes: str | None = None


class LessonCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class ResearchCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    question: str | None = None
    findings: str | None = None


class ResearchSourceCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    url_or_ref: str | None = None
    excerpt: str | None = None


@router.get("/documents")
def list_documents(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    rows = db.scalars(
        select(KnowledgeDocument)
        .where(
            KnowledgeDocument.workspace_id == ctx.workspace.id,
            KnowledgeDocument.archived_at.is_(None),
        )
        .order_by(KnowledgeDocument.created_at.desc())
    ).all()
    return [
        {
            "id": str(d.id),
            "title": d.title,
            "filename": d.filename,
            "content_type": d.content_type,
            "size_bytes": d.size_bytes,
            "category": d.category,
            "processing_status": d.processing_status,
            "error_message": d.error_message,
            "created_at": d.created_at.isoformat(),
        }
        for d in rows
    ]


@router.post("/documents/upload", status_code=201)
async def upload_document(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    category: str = Form(default="General"),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    raw = await file.read()
    try:
        safe_name, rel_path, sha256_hex, warn, extracted = validate_and_store_file(
            workspace_id=ctx.workspace.id,
            filename=file.filename or "upload.txt",
            raw_bytes=raw,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    doc = KnowledgeDocument(
        workspace_id=ctx.workspace.id,
        uploaded_by_id=ctx.user.id,
        title=(title or safe_name).strip()[:220],
        filename=safe_name,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=len(raw),
        sha256_hash=sha256_hex,
        storage_rel_path=rel_path,
        category=category,
        processing_status="processed" if extracted else "stored_no_text",
        error_message=warn,
        extracted_text=extracted,
    )
    db.add(doc)
    db.flush()

    chunks = chunk_text(extracted)
    for idx, text in enumerate(chunks):
        db.add(
            DocumentChunk(
                workspace_id=ctx.workspace.id,
                document_id=doc.id,
                chunk_index=idx,
                content=text,
                token_estimate=max(1, len(text) // 4),
            )
        )

    record_audit_log(
        db,
        action="knowledge.document_upload",
        resource_type="document",
        resource_id=str(doc.id),
        user_id=ctx.user.id,
        workspace_id=ctx.workspace.id,
        detail=f"Stored document '{doc.filename}' ({len(chunks)} chunks).",
    )
    db.commit()
    return {
        "id": str(doc.id),
        "title": doc.title,
        "filename": doc.filename,
        "chunks_count": len(chunks),
        "processing_status": doc.processing_status,
        "error_message": doc.error_message,
    }


@router.post("/documents/ingest-text", status_code=201)
def ingest_text_document(
    payload: DocumentTextCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    raw = payload.content.encode("utf-8")
    try:
        safe_name, rel_path, sha256_hex, warn, extracted = validate_and_store_file(
            workspace_id=ctx.workspace.id,
            filename=payload.filename,
            raw_bytes=raw,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    doc = KnowledgeDocument(
        workspace_id=ctx.workspace.id,
        uploaded_by_id=ctx.user.id,
        title=payload.title.strip(),
        filename=safe_name,
        content_type="text/markdown",
        size_bytes=len(raw),
        sha256_hash=sha256_hex,
        storage_rel_path=rel_path,
        category=payload.category,
        tags_csv=",".join(payload.tags) or None,
        processing_status="processed",
        error_message=warn,
        extracted_text=extracted,
    )
    db.add(doc)
    db.flush()
    chunks = chunk_text(extracted)
    for idx, text in enumerate(chunks):
        db.add(
            DocumentChunk(
                workspace_id=ctx.workspace.id,
                document_id=doc.id,
                chunk_index=idx,
                content=text,
                token_estimate=max(1, len(text) // 4),
            )
        )
    db.commit()
    return {"id": str(doc.id), "title": doc.title, "chunks_count": len(chunks)}


@router.delete("/documents/{doc_id}")
def archive_document(
    doc_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    doc = db.scalar(
        select(KnowledgeDocument).where(
            KnowledgeDocument.id == doc_id,
            KnowledgeDocument.workspace_id == ctx.workspace.id,
        )
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    doc.archived_at = utc_now()
    db.commit()
    return {"status": "archived"}


@router.get("/search")
def search_second_brain(
    q: str = Query(min_length=1, max_length=200),
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    """Workspace-isolated RAG/keyword search returning real cited excerpts only."""
    pat = f"%{q.strip()}%"
    chunk_rows = db.execute(
        select(DocumentChunk, KnowledgeDocument)
        .join(KnowledgeDocument, KnowledgeDocument.id == DocumentChunk.document_id)
        .where(
            DocumentChunk.workspace_id == ctx.workspace.id,
            KnowledgeDocument.archived_at.is_(None),
            DocumentChunk.content.ilike(pat),
        )
        .limit(15)
    ).all()

    note_rows = db.scalars(
        select(Note)
        .where(
            Note.workspace_id == ctx.workspace.id,
            Note.archived_at.is_(None),
            or_(Note.title.ilike(pat), Note.content.ilike(pat)),
        )
        .limit(10)
    ).all()

    citations = [
        {
            "source_type": "document_chunk",
            "source_id": str(doc.id),
            "title": doc.title,
            "chunk_index": chunk.chunk_index,
            "excerpt": chunk.content[:300],
        }
        for chunk, doc in chunk_rows
    ] + [
        {
            "source_type": "note",
            "source_id": str(note.id),
            "title": note.title,
            "chunk_index": None,
            "excerpt": note.content[:300],
        }
        for note in note_rows
    ]
    return {"query": q.strip(), "workspace_id": str(ctx.workspace.id), "citations": citations}


@router.get("/courses")
def list_courses(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    courses = db.scalars(
        select(LearningCourse)
        .where(LearningCourse.workspace_id == ctx.workspace.id)
        .order_by(LearningCourse.created_at.desc())
    ).all()
    out = []
    for c in courses:
        lessons = db.scalars(
            select(LearningLesson)
            .where(LearningLesson.course_id == c.id)
            .order_by(LearningLesson.position.asc(), LearningLesson.created_at.asc())
        ).all()
        out.append(
            {
                "id": str(c.id),
                "title": c.title,
                "provider_or_source": c.provider_or_source,
                "resource_url": c.resource_url,
                "status": c.status,
                "progress_pct": c.progress_pct,
                "lessons": [
                    {"id": str(l.id), "title": l.title, "is_completed": l.is_completed}
                    for l in lessons
                ],
            }
        )
    return out


@router.post("/courses", status_code=201)
def create_course(
    payload: CourseCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    c = LearningCourse(
        workspace_id=ctx.workspace.id,
        title=payload.title.strip(),
        provider_or_source=payload.provider_or_source,
        resource_url=payload.resource_url,
        notes=payload.notes,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return {"id": str(c.id), "title": c.title, "progress_pct": c.progress_pct}


@router.post("/courses/{course_id}/lessons", status_code=201)
def add_lesson(
    course_id: uuid.UUID,
    payload: LessonCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    course = db.scalar(
        select(LearningCourse).where(
            LearningCourse.id == course_id, LearningCourse.workspace_id == ctx.workspace.id
        )
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    lesson = LearningLesson(
        workspace_id=ctx.workspace.id,
        course_id=course.id,
        title=payload.title.strip(),
    )
    db.add(lesson)
    db.flush()
    all_lessons = db.scalars(
        select(LearningLesson).where(LearningLesson.course_id == course.id)
    ).all()
    course.progress_pct = round(
        (sum(1 for l in all_lessons if l.is_completed) / len(all_lessons)) * 100
    )
    db.commit()
    return {"id": str(lesson.id), "title": lesson.title, "course_progress_pct": course.progress_pct}


@router.patch("/courses/{course_id}/lessons/{lesson_id}")
def toggle_lesson(
    course_id: uuid.UUID,
    lesson_id: uuid.UUID,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    course = db.scalar(
        select(LearningCourse).where(
            LearningCourse.id == course_id, LearningCourse.workspace_id == ctx.workspace.id
        )
    )
    lesson = db.scalar(
        select(LearningLesson).where(
            LearningLesson.id == lesson_id,
            LearningLesson.course_id == course_id,
            LearningLesson.workspace_id == ctx.workspace.id,
        )
    )
    if not course or not lesson:
        raise HTTPException(status_code=404, detail="Course or lesson not found.")
    lesson.is_completed = not lesson.is_completed
    all_lessons = db.scalars(
        select(LearningLesson).where(LearningLesson.course_id == course.id)
    ).all()
    course.progress_pct = round(
        (sum(1 for l in all_lessons if l.is_completed) / len(all_lessons)) * 100
    )
    if course.progress_pct == 100:
        course.status = "completed"
    else:
        course.status = "in_progress"
    db.commit()
    return {"id": str(lesson.id), "is_completed": lesson.is_completed, "progress_pct": course.progress_pct}


@router.get("/research")
def list_research(
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    projects = db.scalars(
        select(ResearchProject)
        .where(ResearchProject.workspace_id == ctx.workspace.id)
        .order_by(ResearchProject.created_at.desc())
    ).all()
    out = []
    for rp in projects:
        sources = db.scalars(
            select(ResearchSource).where(ResearchSource.research_project_id == rp.id)
        ).all()
        out.append(
            {
                "id": str(rp.id),
                "title": rp.title,
                "question": rp.question,
                "findings": rp.findings,
                "status": rp.status,
                "sources": [
                    {"id": str(s.id), "title": s.title, "url_or_ref": s.url_or_ref, "excerpt": s.excerpt}
                    for s in sources
                ],
            }
        )
    return out


@router.post("/research", status_code=201)
def create_research(
    payload: ResearchCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    rp = ResearchProject(
        workspace_id=ctx.workspace.id,
        title=payload.title.strip(),
        question=payload.question,
        findings=payload.findings,
    )
    db.add(rp)
    db.commit()
    db.refresh(rp)
    return {"id": str(rp.id), "title": rp.title}


@router.post("/research/{research_id}/sources", status_code=201)
def add_research_source(
    research_id: uuid.UUID,
    payload: ResearchSourceCreate,
    ctx: WorkspaceContext = Depends(get_workspace_context),
    db: Session = Depends(get_db),
):
    rp = db.scalar(
        select(ResearchProject).where(
            ResearchProject.id == research_id,
            ResearchProject.workspace_id == ctx.workspace.id,
        )
    )
    if not rp:
        raise HTTPException(status_code=404, detail="Research project not found.")
    src = ResearchSource(
        workspace_id=ctx.workspace.id,
        research_project_id=rp.id,
        title=payload.title.strip(),
        url_or_ref=payload.url_or_ref,
        excerpt=payload.excerpt,
    )
    db.add(src)
    db.commit()
    db.refresh(src)
    return {"id": str(src.id), "title": src.title}
