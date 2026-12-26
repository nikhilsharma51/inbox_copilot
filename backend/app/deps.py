import threading

from fastapi import HTTPException, Request, Depends
from sqlalchemy.orm import Session

from app.db import SessionLocal, User


# User locks for fetch, classify, draft - one per user
_user_locks: dict[str, threading.Lock] = {}
_locks_mutex = threading.Lock()


def get_user_lock(user_id: str) -> threading.Lock:
    """Get or create a lock for a user."""
    with _locks_mutex:
        if user_id not in _user_locks:
            _user_locks[user_id] = threading.Lock()
        return _user_locks[user_id]


def acquire_user_lock(user_id: str, timeout: float = 0) -> bool:
    """
    Try to acquire user lock without blocking.
    
    Args:
        user_id: User ID
        timeout: Timeout in seconds (0 = non-blocking)
        
    Returns:
        True if acquired, False if busy
    """
    lock = get_user_lock(user_id)
    return lock.acquire(blocking=False)


def release_user_lock(user_id: str):
    """Release user lock."""
    lock = get_user_lock(user_id)
    lock.release()


def get_session():
    """Database session dependency."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _verify_session_cookie(token: str) -> str:
    """Verify and decode session cookie, returns user_id."""
    # This will be implemented in the crypto module
    # For now, placeholder - implementation moved from app/routes/auth.py
    from app.crypto import decrypt_token, TokenDecryptError
    
    try:
        user_id = decrypt_token(token)
        return user_id
    except TokenDecryptError:
        raise HTTPException(status_code=401, detail="Invalid session token")


def current_user(request: Request, db: Session = Depends(get_session)) -> User:
    """
    Dependency to get the current authenticated user.
    
    - Checks X-Requested-With header for non-GET requests
    - Verifies session cookie
    - Returns User object
    """
    # Check X-Requested-With header for non-GET requests
    if request.method != "GET" and request.headers.get("x-requested-with", "").lower() != "fetch":
        raise HTTPException(status_code=403, detail="Missing X-Requested-With header")
    
    # Get session token from cookies
    token = request.cookies.get("session")
    if not token:
        raise HTTPException(status_code=401, detail="Not logged in")
    
    # Verify token and get user_id
    user_id = _verify_session_cookie(token)
    
    # Fetch user from database
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    
    return user
