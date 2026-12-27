"""
Draft endpoints for creating, editing, and approving email drafts.
"""
import logging

from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db import Thread, User, get_session
from app.deps import current_user, acquire_user_lock, release_user_lock
from app.gmail import get_mailbox, ReconnectNeeded
from ai_pipeline.draft import (
    generate_draft,
    compute_subject,
    compute_reply_to_and_references,
    pick_recipients,
)
from ai_pipeline.preprocess import extract_message_text

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/threads", tags=["drafts"])


class DraftCreateRequest(BaseModel):
    instruction: str = None


class DraftEditRequest(BaseModel):
    body: str


@router.post("/{thread_id}/draft")
def create_draft(
    thread_id: str,
    request: DraftCreateRequest = None,
    user: User = Depends(current_user),
    db: Session = Depends(get_session),
) -> dict:
    """
    Generate or regenerate a draft for a thread.
    
    Sets draft_edited=False, clears gmail_draft_id.
    """
    # Get thread
    thread = db.query(Thread).filter(
        Thread.id == thread_id,
        Thread.user_id == user.id
    ).first()
    
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    
    if not thread.classified_message_id:
        raise HTTPException(
            status_code=400,
            detail="Thread must be classified before drafting"
        )
    
    try:
        instruction = request.instruction if request else None
        body = generate_draft(thread, user, db, instruction=instruction)
        
        if not body:
            raise HTTPException(status_code=502, detail="Failed to generate draft")
        
        # Save draft
        thread.draft_body = body
        thread.draft_status = "draft"
        thread.draft_edited = False
        thread.gmail_draft_id = None
        db.commit()
        
        return {
            "body": body,
            "status": "draft",
            "edited": False,
        }
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Draft creation error: {type(e).__name__}: {str(e)}")
        raise HTTPException(status_code=502, detail="Failed to generate draft")


@router.patch("/{thread_id}/draft")
def edit_draft(
    thread_id: str,
    request: DraftEditRequest,
    user: User = Depends(current_user),
    db: Session = Depends(get_session),
) -> dict:
    """
    Save an edit to a draft.
    
    Sets draft_edited=True. 409 unless status is 'draft'.
    """
    thread = db.query(Thread).filter(
        Thread.id == thread_id,
        Thread.user_id == user.id
    ).first()
    
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    
    if thread.draft_status != "draft":
        raise HTTPException(
            status_code=409,
            detail=f"Cannot edit draft with status {thread.draft_status}"
        )
    
    thread.draft_body = request.body
    thread.draft_edited = True
    db.commit()
    
    return {
        "body": thread.draft_body,
        "status": thread.draft_status,
        "edited": True,
    }


@router.post("/{thread_id}/draft/discard")
def discard_draft(
    thread_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_session),
) -> dict:
    """
    Discard a draft.
    
    Sets status to 'discarded'. 409 if already 'saved'.
    """
    thread = db.query(Thread).filter(
        Thread.id == thread_id,
        Thread.user_id == user.id
    ).first()
    
    if not thread:
        raise HTTPException(status_code=404, detail="Thread not found")
    
    if thread.draft_status == "saved":
        raise HTTPException(
            status_code=409,
            detail="Cannot discard a saved draft"
        )
    
    thread.draft_status = "discarded"
    db.commit()
    
    return {"status": "discarded"}


@router.post("/{thread_id}/draft/approve")
def approve_draft(
    thread_id: str,
    user: User = Depends(current_user),
    db: Session = Depends(get_session),
) -> dict:
    """
    Approve and save draft to Gmail Drafts.
    
    Takes user lock. If already saved, returns stored ID.
    Returns 409 if newer message exists or placeholder remains.
    """
    # Acquire user lock
    if not acquire_user_lock(user.id):
        raise HTTPException(status_code=409, detail="User is busy")
    
    try:
        thread = db.query(Thread).filter(
            Thread.id == thread_id,
            Thread.user_id == user.id
        ).first()
        
        if not thread:
            raise HTTPException(status_code=404, detail="Thread not found")
        
        # If already saved, return stored ID
        if thread.draft_status == "saved":
            return {"draft_id": thread.gmail_draft_id}
        
        # Read live thread to check for newer messages
        mailbox = get_mailbox(user)
        full_thread = mailbox.get_thread(thread.gmail_thread_id, user_email=user.email)
        messages = full_thread.get("messages", [])
        
        if messages:
            latest_msg_id = messages[-1].get("message_id", "")
            if latest_msg_id != thread.last_message_id:
                raise HTTPException(status_code=409, detail="Thread has newer messages")
        
        # Check for placeholder placeholders
        if thread.draft_body and "[[" in thread.draft_body:
            raise HTTPException(
                status_code=409,
                detail="Draft contains unresolved placeholders"
            )
        
        # Save draft to Gmail
        to = pick_recipients(messages) if messages else ""
        subject = compute_subject(thread)
        body = thread.draft_body or ""
        in_reply_to, references = compute_reply_to_and_references(messages) if messages else ("", "")
        
        draft_id = mailbox.save_draft(
            thread.gmail_thread_id,
            to,
            subject,
            body,
            in_reply_to=in_reply_to,
            references=references,
        )
        
        # Update thread
        thread.draft_status = "saved"
        thread.gmail_draft_id = draft_id
        thread.draft_message_id = latest_msg_id if messages else ""
        db.commit()
        
        return {"draft_id": draft_id}
    
    except HTTPException:
        raise
    except ReconnectNeeded:
        raise HTTPException(status_code=401, detail="reconnect_needed")
    except Exception as e:
        logger.error(f"Draft approve error: {type(e).__name__}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to approve draft")
    
    finally:
        release_user_lock(user.id)
