"""
Read-only tools for the chat agent.
All tools are scoped to the logged-in user by closure.
"""
import logging
from typing import Optional

from langchain_core.tools import tool
from sqlalchemy.orm import Session

from app.db import Thread, User
from ai_pipeline.preprocess import clean_email, wrap_email

logger = logging.getLogger(__name__)


def create_agent_tools(user: User, db: Session):
    """
    Create all agent tools scoped to a specific user.
    
    Args:
        user: User running the agent
        db: Database session
        
    Returns:
        List of tool functions
    """
    
    @tool
    def list_threads(query: str = "", needs_reply: Optional[bool] = None, category: str = None) -> str:
        """
        Search and list threads.
        
        Args:
            query: Search text (matches subject/sender/snippet with ilike)
            needs_reply: Filter by needs_reply flag (True/False/None for all)
            category: Filter by category (e.g., "Internship")
            
        Returns:
            Formatted list of up to 15 threads as untrusted text
        """
        try:
            # Build query
            q = db.query(Thread).filter(Thread.user_id == user.id)
            
            # Filter by needs_reply if specified
            if needs_reply is not None:
                q = q.filter(Thread.needs_reply == needs_reply)
            
            # Filter by category if specified
            if category:
                q = q.filter(Thread.category == category)
            
            # Text search with ilike (escape % and _)
            if query:
                # Escape special chars: \ becomes \\, % becomes \%, _ becomes \_
                escaped_query = query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
                search_term = f"%{escaped_query}%"
                q = q.filter(
                    (Thread.subject.ilike(search_term, escape="\\")) |
                    (Thread.sender.ilike(search_term, escape="\\")) |
                    (Thread.snippet.ilike(search_term, escape="\\"))
                )
            
            # Order by priority desc, then newest
            threads = q.order_by(
                Thread.priority.desc() if category else Thread.last_message_at.desc()
            ).limit(15).all()
            
            # Format output
            if not threads:
                return "No threads found matching your criteria."
            
            lines = []
            for t in threads:
                status = "pending"
                if t.classified_message_id == t.last_message_id:
                    status = "classified"
                elif t.classified_message_id is None and t.tries >= 3:
                    status = "failed"
                
                lines.append(
                    f"• {t.subject[:50]}\n"
                    f"  ID: {t.id}\n"
                    f"  From: {t.sender}\n"
                    f"  Summary: {t.summary or '(not classified yet)'}\n"
                    f"  Category: {t.category}\n"
                    f"  Needs reply: {t.needs_reply}\n"
                    f"  Priority: {t.priority}\n"
                    f"  Deadline: {t.deadline}\n"
                )
            
            result = "\n".join(lines)
            # Wrap as untrusted external content
            return wrap_email(result)
        
        except Exception as e:
            logger.error(f"list_threads error: {type(e).__name__}: {str(e)}")
            return f"Error searching threads: {str(e)}"
    
    
    @tool
    def get_email(thread_id: str) -> str:
        """
        Get live email content from a thread.
        
        Args:
            thread_id: Thread ID to fetch
            
        Returns:
            Email text as untrusted content (capped and wrapped)
        """
        try:
            # Fetch thread from DB
            thread = db.query(Thread).filter(
                Thread.id == thread_id,
                Thread.user_id == user.id
            ).first()
            
            if not thread:
                return "Thread not found or access denied."
            
            # Fetch live messages from Gmail
            from app.gmail import get_mailbox
            mailbox = get_mailbox(user)
            full_thread = mailbox.get_thread(thread.gmail_thread_id, user_email=user.email)
            
            # Compile text
            lines = []
            lines.append(f"Subject: {thread.subject}")
            lines.append(f"From: {thread.sender}")
            lines.append("")
            
            for msg in full_thread.get("messages", []):
                body = msg.get("body", "")
                sender = msg.get("sender", "")
                cleaned = clean_email(body, max_chars=500)  # Cap each message
                lines.append(f"From: {sender}")
                lines.append(cleaned)
                lines.append("---")
            
            result = "\n".join(lines)
            
            # Cap total length and wrap as untrusted
            if len(result) > 2000:
                result = result[:2000] + "\n[truncated]"
            
            return wrap_email(result)
        
        except Exception as e:
            logger.error(f"get_email error: {type(e).__name__}: {str(e)}")
            return f"Error fetching email: {str(e)}"
    
    
    @tool
    def propose_action(
        action: str,
        thread_id: Optional[str] = None,
        instruction: str = ""
    ) -> str:
        """
        Propose an action for the user to confirm and execute.
        
        This tool does NOT execute the action - it only records a proposal.
        The frontend shows a Confirm button and calls the actual endpoint.
        
        Args:
            action: Action to propose ('fetch', 'classify', or 'draft')
            thread_id: Thread ID if action is 'draft'
            instruction: Optional instruction for the action
            
        Returns:
            Confirmation message
        """
        # Store proposal in a dict (will be returned to frontend)
        # In the agent.invoke call, we store this in the closure
        proposal["action"] = action
        proposal["thread_id"] = thread_id
        proposal["instruction"] = instruction
        
        action_desc = {
            "fetch": "Fetch new emails from Gmail",
            "classify": "Classify pending threads with AI",
            "draft": f"Generate a draft reply for thread {thread_id}",
        }.get(action, "Unknown action")
        
        if instruction:
            action_desc += f" (instruction: {instruction})"
        
        return f"Proposal recorded: {action_desc}"
    
    return [list_threads, get_email, propose_action]


# Global proposal dict (filled during agent.invoke)
proposal: dict = {}
