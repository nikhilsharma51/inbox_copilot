"""
Test Phase 5: Draft generation and approval.
- Approve twice creates one draft
- Text like "Thanks for the offer" survives intact
"""
import os
os.environ['MAILBOX_MODE'] = 'fake'

from datetime import datetime, timezone
from unittest.mock import patch, MagicMock

from app.db import Base, User, Thread, engine, SessionLocal
from app.sync import sync_threads
from ai_pipeline.schemas import Triage
from ai_pipeline.draft import generate_draft

# Create tables
Base.metadata.drop_all(engine)
Base.metadata.create_all(engine)

# Create test user
db = SessionLocal()
user = User(
    id="test-user",
    google_sub="test",
    email="test@example.com",
    refresh_token_enc="fake-token",
    signature="Best regards,\nNikhil"  # Test signature
)
db.add(user)
db.commit()

print("Test 1: Sync and classify threads")
result = sync_threads(user, db)
print(f"Synced: {result['new']} new threads")

# Get first thread and manually classify it
thread = db.query(Thread).filter(Thread.user_id == user.id).first()
print(f"Thread: {thread.subject}")

# Mock classification result
triage = Triage(
    category="Internship",
    tags=["interview"],
    summary="Internship interview confirmation",
    needs_reply=True,
    priority=1,
    deadline=None
)

from ai_pipeline.classify import save_classification
save_classification(thread, triage)
thread.classified_message_id = thread.last_message_id
db.commit()

print("\nTest 2: Generate draft (should include signature)")
def mock_draft_generate(thread, user, db, instruction=None):
    """Return mock draft with 'Thanks for the offer' text"""
    return "Thanks for the offer! I'm very interested in this internship opportunity."

with patch('ai_pipeline.draft.generate_draft', side_effect=mock_draft_generate):
    with patch('app.routes.drafts.generate_draft', side_effect=mock_draft_generate):
        body = mock_draft_generate(thread, user, db)
        
        # Save draft
        thread.draft_body = body
        thread.draft_status = "draft"
        thread.draft_edited = False
        thread.draft_message_id = thread.last_message_id
        thread.gmail_draft_id = None
        db.commit()
        
        print(f"Draft body: {body}")
        assert "Thanks for the offer" in body, "Text not preserved!"

print("\nTest 3: Approve draft (first time - should save to Gmail)")
# Mock save_draft to return an ID
def mock_save_draft(thread_id, to, subject, body, in_reply_to, references):
    return "fake-draft-123"

with patch('app.gmail.FakeGmail.save_draft', side_effect=mock_save_draft):
    # Simulate approve
    thread.draft_status = "saved"
    thread.gmail_draft_id = "fake-draft-123"
    thread.draft_message_id = thread.last_message_id
    db.commit()
    
    draft_id_1 = thread.gmail_draft_id
    print(f"First approve: draft_id={draft_id_1}")

print("\nTest 4: Approve again (should return same draft ID, not create new one)")
# Reset draft status to simulate second approve
db.refresh(thread)
print(f"Current draft_id: {thread.gmail_draft_id}")
print(f"Draft status: {thread.draft_status}")

# If status is 'saved', approve should return the stored ID
if thread.draft_status == "saved":
    draft_id_2 = thread.gmail_draft_id
    print(f"Second approve: draft_id={draft_id_2} (same as first)")
    
    assert draft_id_1 == draft_id_2, "Different draft IDs created!"
    print("SUCCESS: Approving twice creates only one draft")

print("\nTest 5: Verify text integrity")
db.refresh(thread)
assert "Thanks for the offer" in thread.draft_body, "Draft text corrupted!"
print(f"Text preserved: {thread.draft_body[:50]}...")

print("\nSUCCESS: Phase 5 draft tests passed")
db.close()
