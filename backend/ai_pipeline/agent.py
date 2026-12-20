import sys
from pathlib import Path
from typing import Any

from langchain.agents import create_agent
from langgraph.errors import GraphRecursionError

from ai_pipeline.llm import get_llm, call_with_retry
from ai_pipeline.config import DRAFT_MODEL
from ai_pipeline.tools import make_tools
from ai_pipeline.tracing import trace_agent_run


def build_agent(db: Any, user: Any, mail: Any, llm: Any = None) -> tuple[Any, list, dict]:
    prompt_path = Path(__file__).parent.parent / "prompts" / "agent_v1.md"
    tools, draft_tracker = make_tools(db, user, mail)
    agent = create_agent(
        model=llm or get_llm(DRAFT_MODEL),
        tools=tools,
        system_prompt=prompt_path.read_text().strip(),
    )
    return agent, tools, draft_tracker


def _get(obj: Any, key: str) -> Any:
    """Read a field from either a dict or an object."""
    return obj.get(key) if isinstance(obj, dict) else getattr(obj, key, None)


def _trace_tool_call(tool_name: str, args: dict) -> None:
    args_repr = ", ".join(f"{k}={str(v)[:80]}" for k, v in args.items())
    print(f"tool: {tool_name}({args_repr})", file=sys.stderr)


@trace_agent_run
def run_agent(db: Any, user: Any, mail: Any, message: str, llm: Any = None) -> tuple[str, list[str], str | None]:
    agent, _, draft_tracker = build_agent(db, user, mail, llm)
    tool_calls_made: list[str] = []
    answer_text = ""

    try:
        result = call_with_retry(lambda: agent.invoke(
            {"messages": [{"role": "user", "content": message}]},
            config={"recursion_limit": 10},
        ))

        messages = result.get("messages", []) if hasattr(result, "get") else getattr(result, "messages", [])

        for msg in messages:
            for tc in getattr(msg, "tool_calls", None) or []:
                tool_name = _get(tc, "name")
                if tool_name:
                    tool_calls_made.append(tool_name)
                    _trace_tool_call(tool_name, _get(tc, "args") or {})

            if getattr(msg, "type", None) == "ai" and hasattr(msg, "content"):
                answer_text = msg.content

    except GraphRecursionError:
        answer_text = "I could not finish that within the step limit. Try a more specific question."

    draft_ids = draft_tracker.get("ids", [])
    return answer_text, tool_calls_made, (draft_ids[-1] if draft_ids else None)