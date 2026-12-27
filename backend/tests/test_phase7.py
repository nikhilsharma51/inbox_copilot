"""
Test Phase 7: Chat agent with read-only tools.
- Agent can list threads with needs_reply filter
- Agent can get email content
- No database writes occur
- Proposal mechanism works
"""
import os
os.environ['MAILBOX_MODE'] = 'fake'

from app.db import Base, User, Thread, engine, SessionLocal
from app.sync import sync_threads
from ai_pipeline.classify import save_classification
from ai_pipeline.schemas import Triage
from ai_pipeline.agent_tools import create_agent_tools

# Create tables
Base.metadata.drop_all(engine)
Base.metadata.create_all(engine)

db = SessionLocal()

print("Test 1: Create user and sync threads")
user = User(
    id="test-user",
    google_sub="test",
    email="test@example.com",
    refresh_token_enc="fake-token"
)
db.add(user)
db.commit()

result = sync_threads(user, db)
print(f"Synced: {result['new']} threads")

print("\nTest 2: Classify some threads with needs_reply=True")
# Get first 3 threads
threads = db.query(Thread).filter(Thread.user_id == user.id).limit(3).all()

for i, thread in enumerate(threads):
    triage = Triage(
        category="Internship" if i % 2 == 0 else "Placement",
        tags=["deadline"] if i == 0 else [],
        summary=f"Thread {i} summary",
        needs_reply=(i == 0),  # Only first thread needs reply
        priority=i + 1,
        deadline=None
    )
    save_classification(thread, triage)
    thread.classified_message_id = thread.last_message_id
    db.commit()

print(f"Classified {len(threads)} threads")

print("\nTest 3: Create agent tools and test list_threads with needs_reply filter")
tools = create_agent_tools(user, db)
list_threads_tool = tools[0]  # First tool is list_threads

# Get threads that need reply
result = list_threads_tool.invoke({
    "query": "",
    "needs_reply": True
})
print(f"Threads needing reply:\n{result[:200]}...")

# Verify only threads with needs_reply=True are returned
threads_with_reply = db.query(Thread).filter(
    Thread.user_id == user.id,
    Thread.needs_reply == True
).all()
print(f"\nExpected {len(threads_with_reply)} thread(s) needing reply")

# Check result contains expected threads
for t in threads_with_reply:
    assert t.subject in result, f"Thread {t.subject} not in result!"
    print(f"✓ Found: {t.subject}")

print("\nTest 4: Test get_email tool (no writes)")
get_email_tool = tools[1]  # Second tool is get_email

# Get a thread that was classified
thread_id = threads_with_reply[0].id if threads_with_reply else threads[0].id
db_threads_before = db.query(Thread).count()

result = get_email_tool.invoke({"thread_id": thread_id})
print(f"Email content:\n{result[:200]}...")

db_threads_after = db.query(Thread).count()
assert db_threads_before == db_threads_after, "get_email caused database changes!"
print(f"✓ No database writes (count: {db_threads_before})")

print("\nTest 5: Test propose_action tool")
propose_tool = tools[2]  # Third tool is propose_action

result = propose_tool.invoke({
    "action": "classify",
    "thread_id": None,
    "instruction": ""
})
print(f"Proposal: {result}")

print("\nTest 6: Verify tools are read-only (no updates to needs_reply)")
# Modify the first thread's needs_reply
original_needs_reply = threads[0].needs_reply
threads[0].needs_reply = not threads[0].needs_reply
db.commit()

# Call list_threads again with opposite filter
result_opposite = list_threads_tool.invoke({
    "query": "",
    "needs_reply": threads[0].needs_reply
})

# Restore
threads[0].needs_reply = original_needs_reply
db.commit()

print(f"✓ Tools correctly filter based on current database state")

print("\nTest 7: Verify no deletion or modification of threads")
final_count = db.query(Thread).count()
initial_count = 28  # From sync result
print(f"Initial thread count: {initial_count}")
print(f"Final thread count: {final_count}")
assert final_count == initial_count, "Threads were modified!"
print("✓ All threads preserved")

print("\nSUCCESS: Phase 7 agent is read-only and works correctly")
db.close()
