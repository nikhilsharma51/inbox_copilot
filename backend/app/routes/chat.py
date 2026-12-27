"""
Chat endpoint for the agent.
"""
import logging

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from groq import RateLimitError

from app.db import get_session, User
from app.deps import current_user
from ai_pipeline.agent import create_chat_agent, run_agent

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["chat"])


class ChatRequest(BaseModel):
    message: str
    history: list[dict] = None


class ChatResponse(BaseModel):
    answer: str
    proposal: dict = None


SYSTEM_PROMPT = """You are a helpful email assistant. You have access to the user's email threads.

Your tools allow you to:
1. list_threads - Search and filter threads by text, needs_reply status, or category
2. get_email - Read the full content of a thread
3. propose_action - Suggest actions for the user to confirm and execute

You can propose three actions:
- 'fetch': Fetch new emails from Gmail
- 'classify': Classify pending threads with AI
- 'draft': Generate a draft reply for a specific thread

Important: You are READ-ONLY. You cannot send emails, modify threads, or execute actions.
Only the user can confirm actions, which are then executed on the backend.

When answering questions about threads:
- Unclassified threads have no summary yet
- Use the needs_reply flag to filter urgent emails
- If you're unsure, ask the user for clarification

Be concise and helpful."""


@router.post("/chat")
def chat(
    request: ChatRequest,
    user: User = Depends(current_user),
    db: Session = Depends(get_session),
) -> ChatResponse:
    """
    Chat with the email agent.
    
    Request:
        {message: str, history: list[{role, content}]}
    
    Response:
        {answer: str, proposal: {action, thread_id?, instruction?}}
    """
    try:
        # Prepare message history
        history = request.history or []
        
        # Keep last 6 messages (max 3 exchanges)
        if len(history) > 6:
            history = history[-6:]
        
        # Trim each message to 2000 chars
        trimmed_history = []
        for msg in history:
            trimmed_msg = msg.copy()
            if "content" in trimmed_msg:
                trimmed_msg["content"] = trimmed_msg["content"][:2000]
            trimmed_history.append(trimmed_msg)
        
        # Add new message
        messages = trimmed_history + [{"role": "user", "content": request.message}]
        
        # Create and run agent
        agent = create_chat_agent(user, db, SYSTEM_PROMPT)
        result = run_agent(agent, messages)
        
        return ChatResponse(
            answer=result["answer"],
            proposal=result.get("proposal")
        )
    
    except RateLimitError:
        raise HTTPException(status_code=503, detail="Rate limit exceeded")
    except Exception as e:
        logger.error(f"Chat error: {type(e).__name__}: {str(e)}")
        raise HTTPException(status_code=500, detail="Chat failed")
