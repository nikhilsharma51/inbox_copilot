"""
Pydantic schemas for AI pipeline structured outputs.
"""
from typing import Literal
from pydantic import BaseModel, ConfigDict


class Triage(BaseModel):
    """
    Classification output for email triage.
    """
    model_config = ConfigDict(extra="forbid")
    
    category: Literal["Internship", "Placement", "Newsletter", "Hackathon", "Other"]
    tags: list[Literal["deadline", "invoice", "meeting", "interview", "receipt"]]
    summary: str
    needs_reply: bool
    priority: Literal[1, 2, 3, 4]
    deadline: str | None


class DraftSchema(BaseModel):
    """
    Draft generation output for email replies.
    """
    model_config = ConfigDict(extra="forbid")
    
    body: str
