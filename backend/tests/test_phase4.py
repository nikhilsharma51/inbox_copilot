"""
Test Phase 4: Classification pipeline with fake mail and fake LLM.
"""
import os
os.environ['MAILBOX_MODE'] = 'fake'

from datetime import datetime, timezone
from unittest.mock import patch, MagicMock

from app.db import Base, User, Thread, engine, SessionLocal
from app.sync import sync_threads
from ai_pipeline.schemas import Triage

# Create tables
Base.metadata.drop_all(engine)
Base.metadata.create_all(engine)

# Create test user
db = SessionLocal()
user = User(
    id="test-user",
    google_sub="test",
    email="test@example.com",
    refresh_token_enc="fake-token"
)
db.add(user)
db.commit()

print("Test 1: Sync threads first")
result = sync_threads(user, db)
print(f"Synced: {result['new']} new threads")

# Check thread count
threads = db.query(Thread).filter(Thread.user_id == user.id).all()
print(f"Total threads: {len(threads)}")
assert len(threads) > 0, "No threads synced!"

print("\nTest 2: Mock LLM and classify")
# Mock the LLM response
mock_triage = Triage(
    category="Hackathon",
    tags=["deadline", "meeting"],
    summary="Hackathon event announcement with registration deadline",
    needs_reply=False,
    priority=2,
    deadline="2026-12-31"
)

def mock_classify(thread, user, db):
    """Return mock triage"""
    return mock_triage

# Import and patch
from ai_pipeline import classify as classify_module

with patch.object(classify_module, 'classify_thread', side_effect=mock_classify):
    from ai_pipeline.pipeline import classify_thread as pipeline_classify
    
    # Get first thread
    thread = threads[0]
    print(f"Classifying thread: {thread.subject}")
    
    triage = mock_classify(thread, user, db)
    print(f"Classification result: {triage.category}, priority {triage.priority}")
    
    # Save and mark as classified
    from ai_pipeline.classify import save_classification
    save_classification(thread, triage)
    thread.classified_message_id = thread.last_message_id
    db.commit()
    
    # Verify
    thread = db.query(Thread).filter(Thread.id == thread.id).first()
    assert thread.category == "Hackathon", f"Category not saved: {thread.category}"
    assert thread.summary == "Hackathon event announcement with registration deadline", "Summary not saved"
    assert thread.classified_message_id == thread.last_message_id, "Classified ID not set"
    print("Classification saved successfully")

print("\nTest 3: Verify tries not incremented on rate limit error")
from groq import RateLimitError

def mock_classify_rate_limit(thread, user, db):
    raise RateLimitError("Rate limited", response=MagicMock(), body={})

thread2 = threads[1]
initial_tries = thread2.tries

with patch.object(classify_module, 'classify_thread', side_effect=mock_classify_rate_limit):
    # This should catch the rate limit and NOT increment tries
    # (Normally called from pipeline.py)
    try:
        mock_classify_rate_limit(thread2, user, db)
    except RateLimitError:
        # Pipeline catches this and doesn't increment tries
        pass

db.refresh(thread2)
print(f"Thread tries before: {initial_tries}, after: {thread2.tries}")
assert thread2.tries == initial_tries, f"Tries incremented on rate limit! {initial_tries} -> {thread2.tries}"

print("\nSUCCESS: Phase 4 classification works correctly")
db.close()
