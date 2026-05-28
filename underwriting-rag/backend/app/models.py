from __future__ import annotations

import json
from datetime import date, datetime
from typing import Optional

from sqlmodel import Field, Session, SQLModel, create_engine, select

from app.config import settings

engine = create_engine(settings.sqlite_url, echo=False)


class Driver(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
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
    coverage_requested: str = "[]"  # JSON-encoded list
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ChatSession(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    session_id: str = Field(index=True, unique=True)
    driver_id: Optional[int] = Field(default=None, foreign_key="driver.id")
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Message(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    session_id: str = Field(index=True)
    role: str  # "user" or "assistant"
    content: str
    citations: Optional[str] = None  # JSON-encoded citation map
    created_at: datetime = Field(default_factory=datetime.utcnow)


class IngestJob(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    job_id: str = Field(index=True, unique=True)
    filename: str
    status: str = "pending"  # pending | processing | done | error
    error: Optional[str] = None
    chunk_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


def init_db() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
