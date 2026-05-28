from __future__ import annotations

import json
import uuid
from pathlib import Path
from typing import Any, Optional

from fastapi import BackgroundTasks, Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse
from sqlmodel import Session, select

from app.chat import chat_stream
from app.config import settings
from app.ingest import ingest_file
from app.models import ChatSession, Driver, IngestJob, Message, get_session, init_db
from app.opensearch_client import os_client

app = FastAPI(title="Underwriting RAG API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    settings.data_uploads_dir.mkdir(parents=True, exist_ok=True)
    settings.data_processed_dir.mkdir(parents=True, exist_ok=True)
    init_db()


# ---------------------------------------------------------------------------
# Upload
# ---------------------------------------------------------------------------

class UploadStatus(BaseModel):
    job_id: str
    status: str
    chunk_count: int = 0
    error: Optional[str] = None


async def _run_ingest(job_id: str, file_path: Path, db_session: Session) -> None:
    job = db_session.exec(select(IngestJob).where(IngestJob.job_id == job_id)).one()
    job.status = "processing"
    db_session.add(job)
    db_session.commit()
    try:
        count = await ingest_file(file_path)
        job.chunk_count = count
        job.status = "done"
    except Exception as exc:
        job.status = "error"
        job.error = str(exc)
    db_session.add(job)
    db_session.commit()


@app.post("/upload", response_model=UploadStatus)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_session),
) -> UploadStatus:
    job_id = str(uuid.uuid4())
    dest = settings.data_uploads_dir / file.filename
    data = await file.read()
    dest.write_bytes(data)

    job = IngestJob(job_id=job_id, filename=file.filename)
    db.add(job)
    db.commit()
    db.refresh(job)

    background_tasks.add_task(_run_ingest, job_id, dest, db)
    return UploadStatus(job_id=job_id, status="pending")


@app.get("/upload/{job_id}", response_model=UploadStatus)
def get_upload_status(job_id: str, db: Session = Depends(get_session)) -> UploadStatus:
    job = db.exec(select(IngestJob).where(IngestJob.job_id == job_id)).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return UploadStatus(
        job_id=job.job_id,
        status=job.status,
        chunk_count=job.chunk_count,
        error=job.error,
    )


# ---------------------------------------------------------------------------
# Documents
# ---------------------------------------------------------------------------

@app.get("/documents")
def list_documents() -> list[dict[str, Any]]:
    try:
        resp = os_client.search(
            index=settings.opensearch_index,
            body={
                "size": 0,
                "aggs": {
                    "docs": {
                        "terms": {"field": "doc", "size": 500}
                    }
                },
            },
        )
        return [
            {"doc": b["key"], "chunk_count": b["doc_count"]}
            for b in resp["aggregations"]["docs"]["buckets"]
        ]
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.delete("/documents/{doc_slug}")
def delete_document(doc_slug: str) -> dict[str, Any]:
    resp = os_client.delete_by_query(
        index=settings.opensearch_index,
        body={"query": {"term": {"doc": doc_slug}}},
        params={"conflicts": "proceed"},
    )
    return {"deleted": resp.get("deleted", 0)}


# ---------------------------------------------------------------------------
# Driver
# ---------------------------------------------------------------------------

class DriverCreate(BaseModel):
    name: str
    dob: str
    license_state: str
    license_issue_date: str
    zip: str
    vehicle_year: int
    vehicle_make: str
    vehicle_model: str
    vin: Optional[str] = None
    annual_mileage: int
    prior_accidents_count: int = 0
    prior_accidents_dates: Optional[str] = None
    prior_violations_count: int = 0
    prior_violations_dates: Optional[str] = None
    coverage_requested: list[str] = []


@app.post("/driver")
def create_driver(payload: DriverCreate, db: Session = Depends(get_session)) -> dict[str, Any]:
    driver = Driver(
        **{**payload.model_dump(exclude={"coverage_requested"}),
           "coverage_requested": json.dumps(payload.coverage_requested)}
    )
    db.add(driver)
    db.commit()
    db.refresh(driver)
    return {"driver_id": driver.id}


@app.get("/driver/{driver_id}")
def get_driver(driver_id: int, db: Session = Depends(get_session)) -> dict[str, Any]:
    driver = db.get(Driver, driver_id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    data = driver.model_dump()
    data["coverage_requested"] = json.loads(driver.coverage_requested)
    return data


# ---------------------------------------------------------------------------
# Chat (SSE)
# ---------------------------------------------------------------------------

class ChatRequest(BaseModel):
    message: str
    driver_id: Optional[int] = None
    session_id: str
    history: list[dict[str, str]] = []


@app.post("/chat")
async def chat_endpoint(payload: ChatRequest, db: Session = Depends(get_session)):
    driver_json: Optional[str] = None
    if payload.driver_id:
        driver = db.get(Driver, payload.driver_id)
        if driver:
            d = driver.model_dump()
            d["coverage_requested"] = json.loads(driver.coverage_requested)
            driver_json = json.dumps(d, default=str)

    # Persist user message
    db.add(Message(session_id=payload.session_id, role="user", content=payload.message))
    db.commit()

    async def _generator():
        full_text = ""
        final_citations = ""
        async for event_type, data in chat_stream(
            message=payload.message,
            history=payload.history,
            driver_json=driver_json,
        ):
            if event_type == "token":
                full_text += data
                yield {"event": "token", "data": data}
            elif event_type == "citations":
                final_citations = data
                yield {"event": "citations", "data": data}

        # Persist assistant message
        db.add(
            Message(
                session_id=payload.session_id,
                role="assistant",
                content=full_text,
                citations=final_citations or None,
            )
        )
        db.commit()

    return EventSourceResponse(_generator())


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------

@app.get("/health")
async def health() -> dict[str, str]:
    from app.ollama_client import ollama
    ollama_ok = await ollama.health_check()
    try:
        cluster = os_client.cluster.health()
        os_status = cluster.get("status", "unknown")
    except Exception:
        os_status = "unreachable"
    return {"ollama": "ok" if ollama_ok else "unreachable", "opensearch": os_status}
