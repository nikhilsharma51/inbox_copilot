import re
import unicodedata
import uuid
from bs4 import BeautifulSoup
from ai_pipeline.config import LATEST_CHARS, EARLIER_CHARS


def _looks_like_html(text: str) -> bool:
    return bool(re.search(r'<[a-z]+[^>]*>', text, re.IGNORECASE))


def _parse_html(html: str) -> str:
    soup = BeautifulSoup(html, 'html.parser')
    
    for script in soup.find_all('script'):
        script.decompose()
    
    for style in soup.find_all('style'):
        style.decompose()
    
    for comment in soup.find_all(string=lambda text: isinstance(text, str) and text.strip().startswith('<!--')):
        comment.extract()
    
    for element in soup.find_all(True):
        style_attr = element.get('style', '')
        if style_attr:
            style_lower = style_attr.lower()
            style_normalized = re.sub(r'\s+', '', style_lower)
            if 'display:none' in style_normalized or 'visibility:hidden' in style_normalized or 'font-size:0' in style_normalized:
                element.decompose()
    
    return soup.get_text()


def _normalize(text: str) -> str:
    text = unicodedata.normalize('NFKC', text)
    zero_width_chars = '\u200b\u200c\u200d\u2060\ufeff'
    trans_table = str.maketrans('', '', zero_width_chars)
    return text.translate(trans_table)


def _cut_quoted_and_signatures(text: str) -> str:
    lines = text.split('\n')
    result = []
    
    for i, line in enumerate(lines):
        if re.search(r'^On\s+.+\s+wrote:', line, re.IGNORECASE):
            break
        if line.lstrip().startswith('>'):
            continue
        result.append(line)
    
    text = '\n'.join(result)
    
    signature_markers = [
        r'^\s*--\s*$',
        r'Sent from my',
        r'This email and any attachments',
        r'Confidentiality notice',
        r'Unsubscribe'
    ]
    
    lines = text.split('\n')
    cutoff_index = next(
        (i for i, line in enumerate(lines) 
         if any(re.search(marker, line, re.IGNORECASE) for marker in signature_markers)),
        len(lines)
    )
    
    text = '\n'.join(lines[:cutoff_index])
    return text.rstrip()


def _redact(text: str) -> str:
    """
    Redact sensitive information:
    - Long digit sequences as [REDACTED_NUMBER]
    - Query strings from URLs (keep the base URL)
    """
    def replace_code(match):
        pos = match.start()
        context_start = max(0, pos - 40)
        context_end = min(len(text), pos + 40)
        context = text[context_start:context_end].lower()
        
        if any(word in context for word in ['code', 'otp', 'verification']):
            return '[REDACTED_CODE]'
        return match.group(0)
    
    # Redact long digit sequences
    text = re.sub(r'\d{4,8}', replace_code, text)
    
    # Redact long digit runs (phone-like patterns)
    text = re.sub(
        r'\d[\d\s\-]{11,17}\d',
        '[REDACTED_NUMBER]',
        text
    )
    
    # Strip query strings from URLs: (https?://[^\s?]+)\?\S* -> \1
    text = re.sub(r'(https?://[^\s?]+)\?\S*', r'\1', text)
    
    return text


def clean_email(raw: str, max_chars: int = 8000) -> str:
    """Clean email text: parse HTML, normalize, remove quotes, redact, truncate."""
    if not raw:
        return ''
    
    if _looks_like_html(raw):
        text = _parse_html(raw)
    else:
        text = raw
    
    text = _normalize(text)
    text = _cut_quoted_and_signatures(text)
    text = _redact(text)
    
    if len(text) > max_chars:
        text = text[:max_chars] + ' [truncated]'
    
    return text


def wrap_email(text: str) -> str:
    """Wrap email text with random ID to mark as untrusted external content."""
    email_id = str(uuid.uuid4())[:8]
    return f"<email_{email_id}>{text}</email_{email_id}>"


def extract_message_text(messages: list[dict], user_email: str = None) -> str:
    """
    Extract email text from messages for classification.
    
    Strategy:
    - Latest message up to LATEST_CHARS
    - Earlier messages (oldest first) up to EARLIER_CHARS total
    - Skip messages from the user
    
    Args:
        messages: List of message dicts from get_thread
        user_email: User email to skip their own messages
        
    Returns:
        Combined email text, cleaned and wrapped
    """
    if not messages:
        return ""
    
    # Separate messages: latest is last, earlier are the rest (oldest first)
    latest_msg = messages[-1]
    earlier_msgs = list(reversed(messages[:-1]))  # Reverse to get oldest first
    
    text_parts = []
    
    # Add latest message
    latest_text = clean_email(latest_msg.get("body", ""), max_chars=LATEST_CHARS)
    if latest_text:
        text_parts.append(f"Latest: {latest_text}")
    
    # Add subject and sender
    subject = latest_msg.get("subject", "")
    sender = latest_msg.get("sender", "")
    if subject or sender:
        info = f"Subject: {subject}\nFrom: {sender}"
        text_parts.insert(0, info)
    
    # Add earlier messages up to EARLIER_CHARS
    earlier_chars_used = 0
    for msg in earlier_msgs:
        if earlier_chars_used >= EARLIER_CHARS:
            break
        msg_text = clean_email(msg.get("body", ""), max_chars=EARLIER_CHARS - earlier_chars_used)
        if msg_text:
            text_parts.append(f"Earlier: {msg_text}")
            earlier_chars_used += len(msg_text)
    
    combined = "\n\n".join(text_parts)
    return wrap_email(combined)
