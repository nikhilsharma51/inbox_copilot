"""
Pytest configuration for Phase 8 comprehensive tests.

Sets TEST_DATABASE_URL before importing the app to ensure test isolation.
"""
import os
import sys

# MUST set before any app imports
test_db_url = os.environ.get('TEST_DATABASE_URL', 'sqlite:///test_inbox.db')
prod_db_url = os.environ.get('DATABASE_URL', '')

# Abort if TEST_DATABASE_URL equals DATABASE_URL (safety check)
if test_db_url and prod_db_url and test_db_url == prod_db_url:
    raise RuntimeError(
        "TEST_DATABASE_URL must be different from DATABASE_URL to prevent data loss!\n"
        f"TEST_DATABASE_URL={test_db_url}\n"
        f"DATABASE_URL={prod_db_url}"
    )

# Set test database URL
os.environ['DATABASE_URL'] = test_db_url
os.environ['MAILBOX_MODE'] = 'fake'  # Always use fake mail for tests

# Now safe to import the app
import pytest
from app.db import Base, engine, SessionLocal
from app.config import settings


@pytest.fixture(scope="session")
def setup_test_db():
    """Create test database and tables."""
    # Drop and recreate all tables
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    
    yield
    
    # Cleanup after all tests
    Base.metadata.drop_all(engine)


@pytest.fixture
def db():
    """Provide a fresh database session for each test."""
    # Create tables
    Base.metadata.create_all(engine)
    
    # Create session
    session = SessionLocal()
    
    yield session
    
    # Cleanup
    session.close()
    Base.metadata.drop_all(engine)


def pytest_configure(config):
    """Pytest hook for configuration."""
    print(f"\n[TEST CONFIG]")
    print(f"DATABASE_URL: {os.environ.get('DATABASE_URL')}")
    print(f"MAILBOX_MODE: {os.environ.get('MAILBOX_MODE')}")
