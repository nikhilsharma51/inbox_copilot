"""
Sync and read endpoints for threads.
"""
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.db import get_session, User, Thread
from app.deps import current_user
from app.gmail import ReconnectNeeded
from app.sync import sync_threads
from app.thread_helpers import serialize_thread, serialize_thread_full, is_recent_thread

router = APIRouter(prefix="/api", tags=["threads"])


@router.post("/sync")
def sync(user: User = Depends(current_user), db: Session = Depends(get_session)):
    """
    Sync threads from Gmail.
    
    Returns:
        {found, new, changed, unchanged, capped}
    """
    try:
        result = sync_threads(user, db)
        return result
    except ReconnectNeeded as e:
        raise HTTPException(
            status_code=401,
            detail="reconnect_needed"
        )


@router.get("/threads")
def list_threads(
    user: User = Depends(current_user),
    db: Session = Depends(get_session),
) -> list[dict]:
    """
    List threads from last 72 hours, newest first.
    
    Returns list of threads with:
    - id, gmail_thread_id, subject, sender, snippet
    - summary, category, tags, needs_reply, priority, deadline
    - status (derived), last_message_at
    - draft: {body, status, stale, edited, warnings} or null
    """
    # Get threads in last 72 hours
    threads = db.query(Thread).filter(
        Thread.user_id == user.id,
        Thread.last_message_at.isnot(None),  # Must have a date
    ).order_by(
        Thread.last_message_at.desc()
    ).limit(100).all()
    
    # Filter to recent (72h) and serialize
    result = []
    for thread in threads:
        if is_recent_thread(thread):
            result.append(serialize_thread(thread))
    
    return result


@router.get("/threads/{thread_id}")
def get_thread(
    thread_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_session),
) -> dict:
    """
    Get a single thread with live messages.
    
    Returns thread with:
    - All thread fields (id, subject, sender, etc.)
    - messages: list of live message objects
    - draft: {body, status, stale, edited, warnings} or null
    
    Returns 404 if thread not found or belongs to different user.
    """
    # Fetch thread from DB
    thread = db.query(Thread).filter(
        Thread.id == thread_id,
        Thread.user_id == user.id
    ).first()
    
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    
    # Fetch live messages from Gmail
    try:
        from app.gmail import get_mailbox
        mailbox = get_mailbox(user)
        full_thread = mailbox.get_thread(thread.gmail_thread_id, user_email=user.email)
        messages = full_thread.get("messages", [])
    except Exception as e:
        # If we can't fetch messages, return thread without them
        messages = []
    
    # Serialize with messages
    return serialize_thread_full(thread, messages)
