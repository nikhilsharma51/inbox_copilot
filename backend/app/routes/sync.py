"""
Sync endpoint - POST /api/sync
Fetches threads from Gmail and syncs to database.
"""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session

from app.db import get_session, User
from app.deps import current_user
from app.gmail import ReconnectNeeded
from app.sync import sync_threads

router = APIRouter(prefix="/api", tags=["sync"])


@router.post("/sync")
def sync(user: User = Depends(current_user), db: Session = Depends(get_session)):
    """
    Sync threads from Gmail.
    
    Returns:
        {found, new, changed, unchanged, capped}
    """
    try:
        result = sync_threads(user, db)
        return result
    except ReconnectNeeded as e:
        raise HTTPException(
            status_code=401,
            detail="reconnect_needed"
        )
