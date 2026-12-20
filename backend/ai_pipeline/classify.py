import logging
from ai_pipeline.schemas import Classification
from ai_pipeline.prompt import build_prompt
from ai_pipeline.llm import get_llm, call_with_retry, parse_structured_response
from ai_pipeline.config import CLASSIFY_MODEL
from ai_pipeline.preprocess import clean_email
from ai_pipeline.tracing import trace_classify

logger = logging.getLogger(__name__)


def _validate_classification(parsed: Classification, category_names: list) -> bool:
    if parsed is None:
        return False
    if parsed.category not in category_names:
        return False
    if not isinstance(parsed.priority, int) or not (1 <= parsed.priority <= 4):
        return False
    if not isinstance(parsed.confidence, (int, float)) or not (0 <= parsed.confidence <= 1):
        return False
    if len(parsed.summary) > 160:
        parsed.summary = parsed.summary[:160]
    return True


@trace_classify
def classify_thread(subject: str, sender: str, body: str, categories: list, llm=None) -> tuple:
    if llm is None:
        llm = get_llm(CLASSIFY_MODEL)
    
    body_clean = clean_email(body)
    prompt_text = build_prompt(subject, sender, body_clean, categories)
    category_names = [name for name, _ in categories]
    structured_llm = llm.with_structured_output(Classification, include_raw=True)
    
    for attempt in range(2):
        try:
            response = call_with_retry(lambda: structured_llm.invoke(prompt_text))
            parsed, usage_tokens = parse_structured_response(response, Classification)
            
            if _validate_classification(parsed, category_names):
                return (parsed, usage_tokens)
            else:
                logger.warning(f"Classification validation failed on attempt {attempt + 1}")
        
        except Exception as e:
            logger.error(f"Classification error on attempt {attempt + 1}: {str(e)}")
            if attempt == 0:
                continue
            break
    
    logger.warning("Classification failed after all attempts, returning fallback")
    return (Classification(category="Needs Review", summary="", needs_reply=False, priority=3, confidence=0.0), 0)
