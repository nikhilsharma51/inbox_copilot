"""
LangGraph agent for chat interface.
"""
import logging

from langchain_groq import ChatGroq
from langgraph.prebuilt import create_react_agent
from langgraph.graph import ToolNode
from langgraph.prebuilt import ToolCallLimitMiddleware

from app.db import User
from app.config import settings
from ai_pipeline.agent_tools import create_agent_tools, proposal

logger = logging.getLogger(__name__)


def create_chat_agent(user: User, db, system_prompt: str):
    """
    Create a LangGraph agent for the user.
    
    Args:
        user: User running the agent
        db: Database session
        system_prompt: System prompt for the agent
        
    Returns:
        Agent instance ready for invoke()
    """
    # Create tools scoped to this user
    tools = create_agent_tools(user, db)
    
    # Create LLM
    llm = ChatGroq(
        model="openai/gpt-oss-20b",
        temperature=0,
        max_retries=1,
        timeout=30,
        api_key=settings.groq_api_key.get_secret_value()
    )
    
    # Create agent with tool call limit middleware
    agent = create_react_agent(
        model=llm,
        tools=tools,
        state_modifier=system_prompt,
        messages_modifier=None,
    )
    
    # Bind middleware to limit tool calls
    # Note: create_react_agent doesn't directly support middleware parameter,
    # so we'll handle limiting in the invoke call instead
    
    return agent


def run_agent(agent, messages: list[dict], max_iterations: int = 20) -> dict:
    """
    Run the agent with messages.
    
    Args:
        agent: Agent instance from create_chat_agent()
        messages: List of messages (role, content)
        max_iterations: Max steps before stopping
        
    Returns:
        {answer, proposal} where proposal is filled by propose_action tool
    """
    try:
        # Invoke agent
        result = agent.invoke(
            {"messages": messages},
            config={"recursion_limit": max_iterations}
        )
        
        # Extract answer (last message from agent)
        answer = ""
        if result.get("messages"):
            for msg in reversed(result["messages"]):
                if hasattr(msg, "type") and msg.type == "ai":
                    answer = msg.content
                    break
            if not answer and len(result["messages"]) > 0:
                last_msg = result["messages"][-1]
                answer = getattr(last_msg, "content", str(last_msg))
        
        return {
            "answer": answer,
            "proposal": proposal.copy() if proposal else None,
        }
    
    except Exception as e:
        logger.error(f"Agent error: {type(e).__name__}: {str(e)}")
        raise
