"""
Classification logic - run email through LLM for triage.
"""
import logging
from datetime import date

from langchain_groq import ChatGroq

from app.db import Thread, User
from app.config import settings
from ai_pipeline.config import CLASSIFY_MODEL
from ai_pipeline.schemas import Triage
from ai_pipeline.preprocess import extract_message_text
from app.gmail import get_mailbox

logger = logging.getLogger(__name__)


def classify_thread(thread: Thread, user: User, db) -> Triage | None:
    """
    Classify a single thread using LLM.
    
    Args:
        thread: Thread to classify
        user: User who owns the thread
        db: Database session
        
    Returns:
        Triage object if successful, None on error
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
        
        # Create LLM classifier
        llm = ChatGroq(
            model=CLASSIFY_MODEL,
            temperature=0,
            reasoning_effort="low",
            max_retries=1,
            timeout=30,
            api_key=settings.groq_api_key.get_secret_value()
        )
        classifier = llm.with_structured_output(Triage, method="json_schema", strict=True)
        
        # Call LLM
        result = classifier.invoke(email_text)
        
        # Process result
        triage = Triage(
            category=result.category,
            tags=result.tags[:3],  # Limit to 3 tags
            summary=result.summary[:200] if result.summary else "",  # Limit to 200 chars
            needs_reply=result.needs_reply,
            priority=result.priority,
            deadline=result.deadline,  # Will validate below
        )
        
        # Validate deadline - only save if it parses
        if triage.deadline:
            try:
                date.fromisoformat(triage.deadline)
            except (ValueError, TypeError):
                triage.deadline = None
        
        return triage
    
    except Exception as e:
        logger.error(f"Classification error for thread {thread.id}: {type(e).__name__}")
        raise


def save_classification(thread: Thread, triage: Triage):
    """
    Save classification results to thread.
    
    Args:
        thread: Thread to update
        triage: Classification result
    """
    thread.category = triage.category
    thread.tags = triage.tags
    thread.summary = triage.summary
    thread.needs_reply = triage.needs_reply
    thread.priority = triage.priority
    
    if triage.deadline:
        try:
            thread.deadline = date.fromisoformat(triage.deadline)
        except (ValueError, TypeError):
            thread.deadline = None
    else:
        thread.deadline = None
