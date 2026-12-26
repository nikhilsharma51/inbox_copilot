"""
Rules for determining skip_ai and no_reply flags during fetch.
"""
from email.utils import parseaddr


def should_skip_ai(labels: list[str], headers: dict[str, str]) -> bool:
    """
    Skip AI classification if thread is promotional or social.
    
    Args:
        labels: Gmail labels list
        headers: Email headers dict
        
    Returns:
        True if should skip AI
    """
    skip_labels = {"CATEGORY_PROMOTIONS", "CATEGORY_SOCIAL"}
    return bool(skip_labels & set(labels))


def is_no_reply(from_me: bool, sender: str, headers: dict[str, str]) -> bool:
    """
    Determine if thread should not be replied to.
    
    Rules:
    - Thread from me
    - Sender address is a no-reply address
    - Has List-Unsubscribe header
    - Precedence is bulk or junk
    - Auto-Submitted is present and not "no"
    
    Args:
        from_me: Thread is from the user
        sender: Sender email address
        headers: Email headers dict
        
    Returns:
        True if should not reply
    """
    if from_me:
        return True
    
    # Parse sender email and check for no-reply patterns
    _, email_addr = parseaddr(sender)
    if email_addr:
        email_local = email_addr.split("@")[0].lower()
        no_reply_patterns = {"noreply", "no-reply", "donotreply", "mailer-daemon", "notifications"}
        if email_local in no_reply_patterns:
            return True
    
    # Check List-Unsubscribe header
    if headers.get("list-unsubscribe"):
        return True
    
    # Check Precedence header
    precedence = headers.get("precedence", "").lower()
    if precedence in {"bulk", "junk"}:
        return True
    
    # Check Auto-Submitted header
    auto_submitted = headers.get("auto-submitted", "").lower()
    if auto_submitted and auto_submitted != "no":
        return True
    
    return False
