#!/usr/bin/env python
"""
Reset database script - run once by the user to clear and initialize tables.
Keeps user data, deletes threads and drafts.
"""
from sqlalchemy import text

from app.db import Base, engine


def reset_db():
    """Drop existing tables and create fresh schema."""
    with engine.begin() as conn:
        # Drop tables in correct order (handle cascades)
        conn.execute(text("DROP TABLE IF EXISTS drafts CASCADE"))
        conn.execute(text("DROP TABLE IF EXISTS threads CASCADE"))
        
        # Add new columns to users if they don't exist
        conn.execute(text("ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS last_fetch_at timestamptz"))
        conn.execute(text("ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS signature text NOT NULL DEFAULT ''"))
    
    # Recreate all tables from Base metadata
    Base.metadata.create_all(engine)
    print("Database reset complete. Tables created.")


if __name__ == "__main__":
    reset_db()
