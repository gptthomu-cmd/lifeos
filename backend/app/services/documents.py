"""Safe file validation, isolated local storage, text extraction, and chunking."""

from __future__ import annotations

import hashlib
import re
import uuid
from pathlib import Path

ALLOWED_EXTENSIONS = {".txt", ".md", ".csv", ".json", ".pdf", ".docx"}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB
STORAGE_ROOT = Path(__file__).resolve().parents[2] / "storage"


def sanitize_filename(name: str) -> str:
    """Strip path traversal and unsafe characters from an uploaded filename."""
    base = Path(name or "document.txt").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return cleaned or "document.txt"


def validate_and_store_file(
    *, workspace_id: uuid.UUID, filename: str, raw_bytes: bytes
) -> tuple[str, str, str, str | None, str]:
    """
    Validate extension & size, store privately under backend/storage/<ws_id>/,
    extract text where supported, and return (safe_name, rel_path, sha256, error, text).
    """
    safe_name = sanitize_filename(filename)
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported or unsafe file extension '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}."
        )
    if len(raw_bytes) == 0:
        raise ValueError("Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise ValueError(f"File exceeds {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.")

    sha256_hex = hashlib.sha256(raw_bytes).hexdigest()
    ws_dir = STORAGE_ROOT / str(workspace_id)
    ws_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}_{safe_name}"
    dest = ws_dir / stored_name
    dest.write_bytes(raw_bytes)
    rel_path = f"{workspace_id}/{stored_name}"

    if ext in {".txt", ".md", ".csv", ".json"}:
        extracted = raw_bytes.decode("utf-8", errors="replace")
        return safe_name, rel_path, sha256_hex, None, extracted

    # Binary PDF/DOCX stored safely; report honest extraction notice without external parser dependencies
    return (
        safe_name,
        rel_path,
        sha256_hex,
        f"Binary {ext} stored safely; install optional PDF/DOCX extractor for full text parsing.",
        "",
    )


def chunk_text(text: str, *, chunk_size: int = 600, overlap: int = 80) -> list[str]:
    """Split extracted text into overlapping chunks for cited retrieval."""
    cleaned = text.strip()
    if not cleaned:
        return []
    chunks: list[str] = []
    start = 0
    step = max(1, chunk_size - overlap)
    while start < len(cleaned):
        piece = cleaned[start : start + chunk_size].strip()
        if piece:
            chunks.append(piece)
        start += step
    return chunks
