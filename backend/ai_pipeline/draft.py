"""
Draft generation logic - generate reply drafts using LLM.
"""
import logging
from typing import Optional

from langchain_groq import ChatGroq

from app.db import Thread, User
from app.config import settings
from ai_pipeline.config import DRAFT_MODEL
from ai_pipeline.schemas import DraftSchema
from ai_pipeline.preprocess import extract_message_text
from app.gmail import get_mailbox

logger = logging.getLogger(__name__)


def generate_draft(
    thread: Thread,
    user: User,
    db,
    instruction: str = None
) -> Optional[str]:
    """
    Generate a reply draft for a thread.
    
    Args:
        thread: Thread to draft reply for
        user: User who owns the thread
        db: Database session
        instruction: Optional user instruction for the draft
        
    Returns:
        Draft body text if successful, None on error
    """
    try:
        # Fetch full thread content from Gmail
        mailbox = get_mailbox(user)
        full_thread = mailbox.get_thread(thread.gmail_thread_id, user_email=user.email)
        
        if not full_thread.get("messages"):
            logger.warning(f"Thread {thread.id} has no messages")
            return None
        
        # Extract and prepare text
        email_text = extract_message_text(full_thread["messages"], user_email=user.email)
        
        # Build prompt
        prompt = f"""You are helping draft a professional email reply.

{email_text}

Write a concise, professional reply to the latest message. Keep it brief and to the point."""
        
        if instruction:
            prompt += f"\n\nSpecific instruction from the user: {instruction}"
        
        if user.signature:
            prompt += f"\n\nAppend this signature (without additional signoff): {user.signature}"
        
        # Create LLM drafter
        llm = ChatGroq(
            model=DRAFT_MODEL,
            temperature=0,
            reasoning_effort="low",
            max_retries=1,
            timeout=30,
            api_key=settings.groq_api_key.get_secret_value()
        )
        drafter = llm.with_structured_output(DraftSchema, method="json_schema", strict=True)
        
        # Call LLM
        result = drafter.invoke(prompt)
        
        # Return body
        draft_body = result.body if result else None
        return draft_body
    
    except Exception as e:
        logger.error(f"Draft generation error for thread {thread.id}: {type(e).__name__}")
        raise


def compute_reply_to_and_references(messages: list[dict]) -> tuple[str, str]:
    """
    Compute In-Reply-To and References headers for drafting.
    
    Args:
        messages: List of message dicts from get_thread
        
    Returns:
        (in_reply_to, references) tuple
    """
    if not messages:
        return "", ""
    
    # Latest message
    latest = messages[-1]
    latest_id = latest.get("message_id", "")
    
    # Collect all message IDs for References
    all_ids = [m.get("message_id", "") for m in messages if m.get("message_id", "")]
    
    return latest_id, " ".join(all_ids)


def compute_subject(thread: Thread) -> str:
    """
    Compute reply subject line.
    
    Ensures no double "Re:" prefix.
    
    Args:
        thread: Thread to compute subject for
        
    Returns:
        Subject line for reply
    """
    subject = thread.subject or ""
    
    # Remove any existing Re: prefix
    while subject.lower().startswith("re:"):
        subject = subject[3:].strip()
    
    return f"Re: {subject}"


def pick_recipients(messages: list[dict]) -> str:
    """
    Pick recipient for reply from latest message.
    
    Args:
        messages: List of message dicts from get_thread
        
    Returns:
        Recipient email address
    """
    if not messages:
        return ""
    
    latest = messages[-1]
    reply_to = latest.get("reply_to", "").strip()
    
    if reply_to:
        return reply_to
    
    return latest.get("sender", "")
