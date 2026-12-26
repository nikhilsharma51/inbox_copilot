"""
Sync endpoint - fetch new and updated threads from Gmail.
Writes only fetch-related columns, never clears classify or draft fields.
"""
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.db import Thread, User, engine
from app.gmail import get_mailbox


def sync_threads(user: User, db: Session) -> dict:
    """
    Fetch recent threads from Gmail and sync to database.
    
    Returns:
        {found, new, changed, unchanged, capped}
    """
    start = datetime.now(timezone.utc)
    
    # Determine fetch window: at most 72 hours back, but respect last_fetch_at
    if user.last_fetch_at:
        # Ensure last_fetch_at is timezone-aware
        last_fetch = user.last_fetch_at
        if last_fetch.tzinfo is None:
            last_fetch = last_fetch.replace(tzinfo=timezone.utc)
        since = max(last_fetch, start - timedelta(hours=72))
    else:
        since = start - timedelta(hours=24)
    
    # Fetch from Gmail
    mailbox = get_mailbox(user)
    gmail_threads = mailbox.list_threads(since=since, limit=100)
    found = len(gmail_threads)
    
    # Build a map of gmail_thread_id -> gmail data
    gmail_map = {t["thread_id"]: t for t in gmail_threads}
    gmail_ids = set(gmail_map.keys())
    
    # Load existing rows from database (one query)
    existing = {}
    for row in db.query(Thread).filter(
        Thread.user_id == user.id,
        Thread.gmail_thread_id.in_(gmail_ids)
    ).all():
        existing[row.gmail_thread_id] = row
    
    new = 0
    changed = 0
    unchanged = 0
    capped = 0
    
    # Insert or update each thread
    for gmail_id, gmail_data in gmail_map.items():
        if gmail_id in existing:
            # Update existing thread
            thread = existing[gmail_id]
            
            # Check if fetch data changed
            old_last_message_id = thread.last_message_id
            
            thread.subject = gmail_data["subject"]
            thread.sender = gmail_data["sender"]
            thread.snippet = gmail_data["snippet"]
            thread.last_message_id = gmail_data["last_message_id"]
            thread.last_message_at = gmail_data["last_message_at"]
            thread.from_me = gmail_data["from_me"]
            
            # If last_message_id changed, reset tries (new message in thread)
            if old_last_message_id != gmail_data["last_message_id"]:
                thread.tries = 0
                changed += 1
            else:
                unchanged += 1
        else:
            # Insert new thread
            thread = Thread(
                user_id=user.id,
                gmail_thread_id=gmail_id,
                subject=gmail_data["subject"],
                sender=gmail_data["sender"],
                snippet=gmail_data["snippet"],
                last_message_id=gmail_data["last_message_id"],
                last_message_at=gmail_data["last_message_at"],
                from_me=gmail_data["from_me"],
            )
            db.add(thread)
            new += 1
    
    # Commit all changes
    db.commit()
    
    # Update last_fetch_at only on success
    user.last_fetch_at = start
    db.commit()
    
    return {
        "found": found,
        "new": new,
        "changed": changed,
        "unchanged": unchanged,
        "capped": 0 if found < 100 else 1,  # 1 if hit limit, 0 otherwise
    }
