"""
Tenant isolation tests - verify user A cannot access user B's data.

Tests cross-user data leakage across queries and agent tools.
"""
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db import Base, User, Thread, Draft, Category
from app.gmail import FakeGmail
from ai_pipeline.tools import make_tools


@pytest.fixture
def test_db():
    """In-memory SQLite database for testing."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    SessionLocal = sessionmaker(bind=engine)
    db = SessionLocal()
    yield db
    db.close()


@pytest.fixture
def user_a(test_db):
    """User A - owns threads t1, t2 and draft d1."""
    user = User(
        id="user_a_id",
        google_sub="sub_a",
        email="alice@example.com"
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    return user


@pytest.fixture
def user_b(test_db):
    """User B - owns threads t3, t4 and draft d2."""
    user = User(
        id="user_b_id",
        google_sub="sub_b",
        email="bob@example.com"
    )
    test_db.add(user)
    test_db.commit()
    test_db.refresh(user)
    return user


@pytest.fixture
def threads_a(test_db, user_a):
    """Threads belonging to user A."""
    threads = [
        Thread(
            id="thread_a1",
            user_id=user_a.id,
            gmail_thread_id="gmail_a1",
            subject="Alice's internship email",
            sender="recruiter@company.test",
            summary="Internship offer for Alice",
            status="classified"
        ),
        Thread(
            id="thread_a2",
            user_id=user_a.id,
            gmail_thread_id="gmail_a2",
            subject="Alice's placement notice",
            sender="placement@university.test",
            summary="Placement drive details for Alice",
            status="new"
        )
    ]
    test_db.add_all(threads)
    test_db.commit()
    return threads


@pytest.fixture
def threads_b(test_db, user_b):
    """Threads belonging to user B."""
    threads = [
        Thread(
            id="thread_b1",
            user_id=user_b.id,
            gmail_thread_id="gmail_b1",
            subject="Bob's hackathon invite",
            sender="hackathon@tech.test",
            summary="Hackathon invitation for Bob",
            status="classified"
        ),
        Thread(
            id="thread_b2",
            user_id=user_b.id,
            gmail_thread_id="gmail_b2",
            subject="Bob's newsletter",
            sender="newsletter@site.test",
            summary="Weekly tech newsletter for Bob",
            status="new"
        )
    ]
    test_db.add_all(threads)
    test_db.commit()
    return threads


@pytest.fixture
def categories_a(test_db, user_a):
    """Categories belonging to user A."""
    categories = [
        Category(
            id="cat_a1",
            user_id=user_a.id,
            name="Internship",
            description="Internship opportunities"
        )
    ]
    test_db.add_all(categories)
    test_db.commit()
    return categories


@pytest.fixture
def categories_b(test_db, user_b):
    """Categories belonging to user B."""
    categories = [
        Category(
            id="cat_b1",
            user_id=user_b.id,
            name="Hackathon",
            description="Hackathon events"
        )
    ]
    test_db.add_all(categories)
    test_db.commit()
    return categories


@pytest.fixture
def drafts_a(test_db, user_a, threads_a):
    """Drafts belonging to user A."""
    drafts = [
        Draft(
            id="draft_a1",
            user_id=user_a.id,
            thread_id=threads_a[0].id,
            to_addr="recruiter@company.test",
            subject="Re: Alice's internship",
            body="Alice's draft reply",
            instruction="say yes",
            status="draft"
        )
    ]
    test_db.add_all(drafts)
    test_db.commit()
    return drafts


@pytest.fixture
def drafts_b(test_db, user_b, threads_b):
    """Drafts belonging to user B."""
    drafts = [
        Draft(
            id="draft_b1",
            user_id=user_b.id,
            thread_id=threads_b[0].id,
            to_addr="hackathon@tech.test",
            subject="Re: Bob's hackathon",
            body="Bob's draft reply",
            instruction="register",
            status="draft"
        )
    ]
    test_db.add_all(drafts)
    test_db.commit()
    return drafts


class TestAgentToolIsolation:
    """Test that agent tools with user B context cannot access user A's data."""
    
    def test_search_emails_tool_isolation(
        self, test_db, user_a, user_b, threads_a, threads_b
    ):
        """search_emails in user B context returns no user A threads."""
        mail_b = FakeGmail()
        tools, _ = make_tools(test_db, user_b, mail_b)
        
        search_tool = tools[0]  # search_emails
        
        # Search for "Alice" or "internship" - should find nothing
        result_alice = search_tool.invoke({"query": "Alice", "limit": 10})
        result_internship = search_tool.invoke({"query": "internship", "limit": 10})
        
        assert "Alice" not in result_alice
        assert "internship" not in result_internship.lower()
        assert "thread_a1" not in result_alice
        assert "thread_a2" not in result_internship
    
    def test_list_by_category_tool_isolation(
        self, test_db, user_a, user_b, threads_a, threads_b
    ):
        """list_by_category in user B context returns no user A threads."""
        mail_b = FakeGmail()
        tools, _ = make_tools(test_db, user_b, mail_b)
        
        list_tool = tools[1]  # list_by_category
        
        result = list_tool.invoke({"category": "any", "limit": 20})
        
        # Should only see Bob's threads
        assert "thread_b1" in result or "Bob" in result
        assert "thread_a1" not in result
        assert "Alice" not in result
    
    def test_get_email_tool_cross_user_returns_not_found(
        self, test_db, user_a, user_b, threads_a, threads_b
    ):
        """get_email tool with user A's thread_id in user B context returns 'not found'."""
        mail_b = FakeGmail()
        tools, _ = make_tools(test_db, user_b, mail_b)
        
        get_email_tool = tools[2]  # get_email
        
        result = get_email_tool.invoke({"thread_id": threads_a[0].id})
        
        assert "not found" in result.lower()
        assert "Alice" not in result
    
    def test_agent_tools_have_no_user_id_parameter(
        self, test_db, user_b
    ):
        """Agent tool schemas must not expose user_id or db parameters to LLM."""
        mail_b = FakeGmail()
        tools, _ = make_tools(test_db, user_b, mail_b)
        
        for tool in tools:
            # Check tool function signature
            tool_params = tool.args_schema.schema()["properties"].keys()
            
            assert "user_id" not in tool_params, f"Tool {tool.name} exposes user_id parameter"
            assert "db" not in tool_params, f"Tool {tool.name} exposes db parameter"
    
    def test_agent_has_no_write_tools(
        self, test_db, user_b
    ):
        """Agent tool list must not include create_draft (write operation)."""
        mail_b = FakeGmail()
        tools, _ = make_tools(test_db, user_b, mail_b)
        
        tool_names = {tool.name for tool in tools}
        
        expected_tools = {"search_emails", "list_by_category", "get_email"}
        assert tool_names == expected_tools, f"Agent tools mismatch. Got: {tool_names}"
        
        # Explicitly check create_draft is NOT in the list
        assert "create_draft" not in tool_names


class TestQueryIsolation:
    """Test that database queries properly scope by user_id."""
    
    def test_thread_query_isolation(
        self, test_db, user_a, user_b, threads_a, threads_b
    ):
        """Querying threads with user B filter returns only B's threads."""
        # Simulate what routes do: query with user_id filter
        b_threads = test_db.query(Thread).filter(
            Thread.user_id == user_b.id
        ).all()
        
        b_thread_ids = [t.id for t in b_threads]
        
        assert "thread_b1" in b_thread_ids
        assert "thread_b2" in b_thread_ids
        assert "thread_a1" not in b_thread_ids
        assert "thread_a2" not in b_thread_ids
    
    def test_draft_query_isolation(
        self, test_db, user_a, user_b, drafts_a, drafts_b
    ):
        """Querying drafts with user B filter returns only B's drafts."""
        b_drafts = test_db.query(Draft).filter(
            Draft.user_id == user_b.id
        ).all()
        
        b_draft_ids = [d.id for d in b_drafts]
        
        assert "draft_b1" in b_draft_ids
        assert "draft_a1" not in b_draft_ids
    
    def test_category_query_isolation(
        self, test_db, user_a, user_b, categories_a, categories_b
    ):
        """Querying categories with user B filter returns only B's categories."""
        b_categories = test_db.query(Category).filter(
            Category.user_id == user_b.id
        ).all()
        
        b_cat_ids = [c.id for c in b_categories]
        
        assert "cat_b1" in b_cat_ids
        assert "cat_a1" not in b_cat_ids
    
    def test_cross_user_thread_id_lookup_returns_none(
        self, test_db, user_a, user_b, threads_a
    ):
        """Looking up thread A's ID with user B filter returns None."""
        # Simulate: GET /api/threads/thread_a1 with user_b session
        thread = test_db.query(Thread).filter(
            Thread.id == threads_a[0].id,
            Thread.user_id == user_b.id  # Wrong user!
        ).first()
        
        assert thread is None
    
    def test_thread_count_reflects_only_own_data(
        self, test_db, user_a, user_b, threads_a, threads_b
    ):
        """Thread count for user B excludes user A's threads."""
        b_count = test_db.query(Thread).filter(
            Thread.user_id == user_b.id
        ).count()
        
        assert b_count == 2  # Only Bob's 2 threads

