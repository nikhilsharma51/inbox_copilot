"""LangSmith tracing integration for Inbox Copilot agent."""

import os
from functools import wraps
from typing import Any, Callable

from langsmith import traceable
from langsmith.client import Client


def setup_langsmith():
    """Initialize LangSmith client with environment variables."""
    endpoint = os.getenv("LANGSMITH_ENDPOINT", "https://api.smith.langchain.com")
    agent_id = os.getenv("LANGSMITH_AGENT_ID", "inbox-copilot")
    environment = os.getenv("LANGSMITH_AGENT_ENVIRONMENT", "local")
    api_key = os.getenv("LANGSMITH_API_KEY")
    
    if not api_key:
        return None
    
    client = Client(
        api_url=endpoint,
        api_key=api_key,
    )
    
    return client


def trace_agent_run(func: Callable) -> Callable:
    """Decorator to trace agent.run_agent calls with LangSmith."""
    
    @traceable(
        name="run_agent",
        project_name="inbox-copilot",
        tags=["agent", "email"],
    )
    @wraps(func)
    def wrapper(*args, **kwargs) -> Any:
        # Extract meaningful context from arguments
        # Typically: (db, user, mail, message, llm=None)
        agent_id = os.getenv("LANGSMITH_AGENT_ID", "inbox-copilot")
        environment = os.getenv("LANGSMITH_AGENT_ENVIRONMENT", "local")
        
        # Pass metadata to the traced function
        result = func(*args, **kwargs)
        return result
    
    return wrapper


def trace_classify(func: Callable) -> Callable:
    """Decorator to trace classification calls with LangSmith."""
    
    @traceable(
        name="classify_thread",
        project_name="inbox-copilot",
        tags=["classification", "llm"],
    )
    @wraps(func)
    def wrapper(*args, **kwargs) -> Any:
        result = func(*args, **kwargs)
        return result
    
    return wrapper


def trace_draft(func: Callable) -> Callable:
    """Decorator to trace draft generation calls with LangSmith."""
    
    @traceable(
        name="write_draft",
        project_name="inbox-copilot",
        tags=["draft", "llm"],
    )
    @wraps(func)
    def wrapper(*args, **kwargs) -> Any:
        result = func(*args, **kwargs)
        return result
    
    return wrapper
