"""
Configuration for AI pipeline models and settings.
"""
from typing import Literal

# Model configuration
CLASSIFY_MODEL = "openai/gpt-oss-20b"
CHAT_MODEL = "openai/gpt-oss-20b"
DRAFT_MODEL = "openai/gpt-oss-120b"

# Processing limits
MAX_THREADS_PER_RUN = 5
MAX_DRAFTS_PER_RUN = 3
MAX_TRIES = 3

# Text processing limits (characters)
LATEST_CHARS = 2000
EARLIER_CHARS = 1000

# Email categories with descriptions
CATEGORIES = {
    "Internship": "Internship offers, applications, recruitment messages",
    "Placement": "Job offers, placement drive notifications, career opportunities",
    "Newsletter": "Mailing lists, newsletters, notifications, automated alerts",
    "Hackathon": "Hackathon announcements, event registrations, competition updates",
    "Other": "Everything else that doesn't fit other categories",
}

# Valid category and tag literals
CATEGORY_LITERAL = Literal["Internship", "Placement", "Newsletter", "Hackathon", "Other"]
TAG_LITERAL = Literal["deadline", "invoice", "meeting", "interview", "receipt"]
PRIORITY_LITERAL = Literal[1, 2, 3, 4]
