"""
Test Phase 3: Verify fetching twice creates no duplicates and AI fields unchanged
"""
import os
os.environ['MAILBOX_MODE'] = 'fake'

from datetime import datetime, timezone
from app.db import Base, User, Thread, engine, SessionLocal
from app.sync import sync_threads

# Create tables
Base.metadata.drop_all(engine)
Base.metadata.create_all(engine)

# Create test user with fake refresh token (required by get_mailbox)
db = SessionLocal()
user = User(
    id="test-user",
    google_sub="test",
    email="test@example.com",
    refresh_token_enc="fake-token"  # Required for mailbox mode check
)
db.add(user)
db.commit()

print("Test 1: First sync - should create new threads")
result1 = sync_threads(user, db)
print(f"Result: {result1}")
print(f"Threads found: {result1['found']}, New: {result1['new']}")

# Check that threads exist
threads = db.query(Thread).filter(Thread.user_id == user.id).all()
print(f"Total threads in DB: {len(threads)}")

if threads:
    # Store initial state for comparison
    thread_ids = {t.gmail_thread_id for t in threads}
    initial_states = {
        t.gmail_thread_id: {
            'summary': t.summary,
            'tries': t.tries,
            'classified_message_id': t.classified_message_id,
        }
        for t in threads
    }

    print("\nTest 2: Second sync - should not duplicate")
    result2 = sync_threads(user, db)
    print(f"Result: {result2}")
    print(f"New threads: {result2['new']} (should be 0)")
    print(f"Unchanged: {result2['unchanged']}")

    # Verify no new threads
    threads = db.query(Thread).filter(Thread.user_id == user.id).all()
    print(f"Total threads in DB: {len(threads)} (should still be {len(thread_ids)})")
    assert len(threads) == len(thread_ids), "Duplicate threads created!"
    assert result2['new'] == 0, "New threads created on second sync!"

    # Verify AI fields unchanged
    for thread in threads:
        initial = initial_states[thread.gmail_thread_id]
        assert thread.summary == initial['summary'], f"Summary changed for {thread.gmail_thread_id}"
        assert thread.tries == initial['tries'], f"Tries changed for {thread.gmail_thread_id}"
        assert thread.classified_message_id == initial['classified_message_id'], f"Classified ID changed"

    print("\nSUCCESS: Fetching twice creates no duplicates and AI fields unchanged")
else:
    print("WARNING: No threads fetched (empty fake mailbox?)")

db.close()
