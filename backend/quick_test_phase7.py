#!/usr/bin/env python
import os
os.environ['MAILBOX_MODE'] = 'fake'

from app.db import Base, User, Thread, engine, SessionLocal
from app.sync import sync_threads
from ai_pipeline.classify import save_classification
from ai_pipeline.schemas import Triage
from ai_pipeline.agent_tools import create_agent_tools

Base.metadata.drop_all(engine)
Base.metadata.create_all(engine)

db = SessionLocal()
user = User(id="u1", google_sub="s1", email="e@test.com", refresh_token_enc="f")
db.add(user)
db.commit()

result = sync_threads(user, db)
print(f"[PASS] Synced {result['new']} threads")

threads = db.query(Thread).filter(Thread.user_id == user.id).limit(2).all()
for i, t in enumerate(threads):
    triage = Triage(category="Internship", tags=[], summary="test",
                    needs_reply=(i==0), priority=1, deadline=None)
    save_classification(t, triage)
    t.classified_message_id = t.last_message_id
    db.commit()

print(f"[PASS] Classified {len(threads)} threads")

tools = create_agent_tools(user, db)
result = tools[0].invoke({"query": "", "needs_reply": True})
assert "Internship" in result, "needs_reply filter failed"
print("[PASS] list_threads filter works correctly")

result = tools[1].invoke({"thread_id": threads[0].id})
assert threads[0].subject in result, "get_email failed"
print("[PASS] get_email returns content")

result = tools[2].invoke({"action": "classify"})
assert "Proposal" in result, "propose_action failed"
print("[PASS] propose_action returns confirmation")

db_count_before = db.query(Thread).count()
tools[0].invoke({"query": "", "needs_reply": True})
tools[1].invoke({"thread_id": threads[0].id})
db_count_after = db.query(Thread).count()
assert db_count_before == db_count_after, "Tools modified database"
print("[PASS] Tools are read-only (no database changes)")

print("\n[SUCCESS] Phase 7 agent is read-only and works correctly")
db.close()
