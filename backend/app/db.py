import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, DateTime, ForeignKey, UniqueConstraint, Text, create_engine, JSON, Integer, Boolean, Date
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import settings

database_url = settings.database_url
if database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+psycopg://")

connect_args = {}
if "-pooler" in database_url:
    connect_args["prepare_threshold"] = None

engine = create_engine(
    database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)

Base = declarative_base()


def utcnow():
    return datetime.now(timezone.utc)


def get_session():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    google_sub = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)
    refresh_token_enc = Column(Text, nullable=True)
    last_fetch_at = Column(DateTime(timezone=True), nullable=True)
    signature = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)



class Thread(Base):
    __tablename__ = "threads"

    # Identity group
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    gmail_thread_id = Column(String, nullable=False)

    # Written by fetch
    subject = Column(String, nullable=True)
    sender = Column(String, nullable=True)
    snippet = Column(String, nullable=True)
    last_message_id = Column(String, nullable=True)
    last_message_at = Column(DateTime(timezone=True), nullable=True)
    from_me = Column(Boolean, default=False)
    skip_ai = Column(Boolean, default=False)
    no_reply = Column(Boolean, default=False)

    # Written by classify
    classified_message_id = Column(String, nullable=True)
    tries = Column(Integer, default=0)
    category = Column(String, nullable=True)
    tags = Column(JSON, default=list)
    summary = Column(String, nullable=True)
    needs_reply = Column(Boolean, nullable=True)
    priority = Column(Integer, nullable=True)
    deadline = Column(Date, nullable=True)

    # Drafts group
    draft_body = Column(Text, nullable=True)
    draft_status = Column(String, nullable=True)  # 'draft', 'discarded', 'saved'
    draft_message_id = Column(String, nullable=True)
    draft_edited = Column(Boolean, default=False)
    gmail_draft_id = Column(String, nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint("user_id", "gmail_thread_id", name="uq_thread_user_gmail_id"),
    )


class Draft(Base):
    __tablename__ = "drafts"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    thread_id = Column(String, ForeignKey("threads.id"), nullable=False)
    to_addr = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    body = Column(Text, nullable=False)
    instruction = Column(Text, nullable=True)
    warnings = Column(Text, nullable=True)
    status = Column(String, default="draft")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    sent_at = Column(DateTime(timezone=True), nullable=True)
