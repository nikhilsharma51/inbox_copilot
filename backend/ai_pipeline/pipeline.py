"""
Classification pipeline - POST /api/classify endpoint.
Runs classification on pending threads with rule-based skipping.
"""
import logging

from fastapi import APIRouter, HTTPException, Depends, status
from sqlalchemy.orm import Session
from groq import RateLimitError, APIConnectionError

from app.db import Thread, User, get_session
from app.deps import current_user
from app.gmail import ReconnectNeeded
from ai_pipeline.config import MAX_THREADS_PER_RUN
from ai_pipeline.classify import classify_thread, save_classification
from ai_pipeline.rules import should_skip_ai, is_no_reply

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["classify"])


def get_pending_threads(user_id: str, db: Session, limit: int = 100) -> list[Thread]:
    """Get threads that need classification, newest first."""
    return db.query(Thread).filter(
        Thread.user_id == user_id,
        Thread.classified_message_id.is_(None),  # Not yet classified
    ).order_by(
        Thread.last_message_at.desc()
    ).limit(limit).all()


def auto_draft_threads(user: User, db: Session) -> int:
    """
    Auto-draft eligible threads after classification.
    
    Eligible threads:
    - classified, needs_reply=True, not from_me, not no_reply
    - draft_status is empty OR (draft_message_id != last_message_id AND not draft_edited)
    
    Returns:
        Count of threads drafted
    """
    from ai_pipeline.draft import generate_draft
    from ai_pipeline.rules import is_no_reply
    from ai_pipeline.config import MAX_DRAFTS_PER_RUN
    
    drafted = 0
    
    # Get eligible threads, ordered by priority (desc) then newest
    eligible = db.query(Thread).filter(
        Thread.user_id == user.id,
        Thread.classified_message_id.isnot(None),  # Classified
        Thread.needs_reply == True,  # Needs reply
        Thread.from_me == False,  # Not from me
    ).order_by(
        Thread.priority.desc(),
        Thread.last_message_at.desc()
    ).limit(MAX_DRAFTS_PER_RUN).all()
    
    for thread in eligible:
        # Check no_reply rule
        if is_no_reply(thread.from_me, thread.sender, {}):
            continue
        
        # Check draft eligibility
        needs_draft = False
        if not thread.draft_status:  # Empty status = no draft yet
            needs_draft = True
        elif thread.draft_message_id != thread.last_message_id and not thread.draft_edited:
            # Draft is stale and not edited = can regenerate
            needs_draft = True
        
        if not needs_draft:
            continue
        
        # Generate draft
        try:
            body = generate_draft(thread, user, db)
            if body:
                thread.draft_body = body
                thread.draft_status = "draft"
                thread.draft_edited = False
                thread.draft_message_id = thread.last_message_id
                thread.gmail_draft_id = None
                db.commit()
                drafted += 1
        except Exception as e:
            # Log and continue - don't fail the whole run
            logger.warning(f"Auto-draft failed for thread {thread.id}: {type(e).__name__}")
            continue
    
    return drafted


@router.post("/classify")
def classify(user: User = Depends(current_user), db: Session = Depends(get_session)) -> dict:
    """
    Run classification on pending threads.
    
    Rules:
    1. skip_ai: set category Newsletter, summary=snippet, needs_reply=False, priority=4
    2. from_me + already categorized: set needs_reply=False
    3. Send rest to AI, up to MAX_THREADS_PER_RUN
    4. Set classified_message_id = last_message_id for all handled threads
    
    Returns:
        {classified, skipped_by_rules, drafted, failed, remaining, rate_limited}
    """
    classified = 0
    skipped_by_rules = 0
    failed = 0
    remaining = 0
    rate_limited = False
    
    try:
        # Get pending threads
        pending = get_pending_threads(user.id, db, limit=MAX_THREADS_PER_RUN + 10)
        
        if not pending:
            return {
                "classified": 0,
                "skipped_by_rules": 0,
                "drafted": 0,
                "failed": 0,
                "remaining": 0,
                "rate_limited": False,
            }
        
        threads_to_process = []
        
        for thread in pending:
            # Rule 1: skip_ai check
            if should_skip_ai([], thread.__dict__.get("labels", [])):
                thread.category = "Newsletter"
                thread.summary = thread.snippet
                thread.needs_reply = False
                thread.priority = 4
                thread.classified_message_id = thread.last_message_id
                db.add(thread)
                db.commit()
                skipped_by_rules += 1
                continue
            
            # Rule 2: from_me + already categorized
            if thread.from_me and thread.category:
                thread.needs_reply = False
                thread.classified_message_id = thread.last_message_id
                db.add(thread)
                db.commit()
                skipped_by_rules += 1
                continue
            
            # Collect for AI processing
            if len(threads_to_process) < MAX_THREADS_PER_RUN:
                threads_to_process.append(thread)
        
        # Count remaining after selection
        all_pending = get_pending_threads(user.id, db)
        remaining = len(all_pending) - len(threads_to_process)
        
        # Process with AI
        for thread in threads_to_process:
            try:
                # Classify
                triage = classify_thread(thread, user, db)
                
                if triage:
                    # Rule 3: if no_reply, force needs_reply=False
                    if is_no_reply(thread.from_me, thread.sender, {}):
                        triage.needs_reply = False
                    
                    # Save results
                    save_classification(thread, triage)
                    thread.classified_message_id = thread.last_message_id
                    db.add(thread)
                    db.commit()
                    classified += 1
                else:
                    # Classification returned None (shouldn't happen, but handle)
                    thread.tries += 1
                    db.add(thread)
                    db.commit()
                    failed += 1
            
            except (RateLimitError, APIConnectionError) as e:
                logger.warning(f"Rate limit or connection error: {type(e).__name__}")
                rate_limited = True
                break  # Stop processing, don't increase tries
            
            except ReconnectNeeded as e:
                logger.error(f"Reconnect needed: {e}")
                raise HTTPException(status_code=401, detail="reconnect_needed")
            
            except Exception as e:
                # Any other error: roll back, increment tries, continue
                db.rollback()
                thread.tries += 1
                db.add(thread)
                db.commit()
                logger.error(f"Classification failed for thread {thread.id}: {type(e).__name__}")
                failed += 1
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Pipeline error: {type(e).__name__}: {str(e)}")
        raise HTTPException(status_code=500, detail="Classification failed")
    
    # Auto-draft after classification (Phase 5)
    drafted = 0
    if not rate_limited:
        drafted = auto_draft_threads(user, db)
    
    return {
        "classified": classified,
        "skipped_by_rules": skipped_by_rules,
        "drafted": drafted,
        "failed": failed,
        "remaining": remaining,
        "rate_limited": rate_limited,
    }
