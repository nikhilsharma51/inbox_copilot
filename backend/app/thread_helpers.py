"""
Helpers for thread serialization and read endpoints.
"""
from datetime import datetime, timezone, timedelta
from app.db import Thread


def compute_thread_status(thread: Thread) -> str:
    """
    Compute thread status (derived, not stored).
    
    - 'classified': classified_message_id == last_message_id
    - 'failed': not classified AND tries >= 3
    - 'pending': everything else
    """
    if thread.classified_message_id == thread.last_message_id:
        return "classified"
    elif thread.classified_message_id is None and thread.tries >= 3:
        return "failed"
    else:
        return "pending"


def compute_draft_warnings(thread: Thread) -> list[str]:
    """
    Compute draft warnings (computed when read, not stored).
    
    - Placeholder: `[[...]]` in draft body
    - Stale: draft_message_id != last_message_id
    """
    warnings = []
    
    if thread.draft_body:
        if "[[" in thread.draft_body:
            warnings.append("placeholder")
    
    if thread.draft_message_id and thread.draft_message_id != thread.last_message_id:
        warnings.append("stale")
    
    return warnings


def serialize_draft(thread: Thread) -> dict | None:
    """
    Serialize draft info or return None if no draft.
    
    Returns:
        {body, status, stale, edited, warnings} or None
    """
    if not thread.draft_body or not thread.draft_status:
        return None
    
    warnings = compute_draft_warnings(thread)
    stale = thread.draft_message_id != thread.last_message_id if thread.draft_message_id else False
    
    return {
        "body": thread.draft_body,
        "status": thread.draft_status,
        "stale": stale,
        "edited": thread.draft_edited,
        "warnings": warnings,
    }


def serialize_thread(thread: Thread) -> dict:
    """
    Serialize a thread for the read endpoint.
    
    Returns basic thread info for list view.
    """
    status = compute_thread_status(thread)
    draft = serialize_draft(thread)
    
    return {
        "id": thread.id,
        "gmail_thread_id": thread.gmail_thread_id,
        "subject": thread.subject,
        "sender": thread.sender,
        "snippet": thread.snippet,
        "summary": thread.summary,
        "category": thread.category,
        "tags": thread.tags or [],
        "needs_reply": thread.needs_reply,
        "priority": thread.priority,
        "deadline": thread.deadline.isoformat() if thread.deadline else None,
        "status": status,
        "last_message_at": thread.last_message_at.isoformat() if thread.last_message_at else None,
        "draft": draft,
    }


def serialize_thread_full(thread: Thread, messages: list[dict]) -> dict:
    """
    Serialize a thread with live messages (for GET /api/threads/{id}).
    
    Args:
        thread: Thread object
        messages: List of messages from mailbox.get_thread()
        
    Returns:
        Thread dict with messages list
    """
    base = serialize_thread(thread)
    
    # Add live messages
    base["messages"] = []
    for msg in messages:
        base["messages"].append({
            "id": msg.get("id", ""),
            "message_id": msg.get("message_id", ""),
            "sender": msg.get("sender", ""),
            "to": msg.get("to", ""),
            "date": msg.get("date").isoformat() if msg.get("date") else None,
            "body": msg.get("body", ""),
            "from_me": msg.get("from_me", False),
            "references": msg.get("references", ""),
            "reply_to": msg.get("reply_to", ""),
        })
    
    return base


def is_recent_thread(thread: Thread) -> bool:
    """
    Check if thread is within last 72 hours.
    
    Args:
        thread: Thread to check
        
    Returns:
        True if thread last_message_at is within 72 hours
    """
    if not thread.last_message_at:
        return False
    
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(hours=72)
    
    # Ensure timezone-aware comparison
    last_msg = thread.last_message_at
    if last_msg.tzinfo is None:
        last_msg = last_msg.replace(tzinfo=timezone.utc)
    
    return last_msg >= cutoff
