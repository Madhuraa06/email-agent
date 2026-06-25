from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from src.state import EmailState
import os
from dotenv import load_dotenv

load_dotenv()

llm = ChatGroq(model="llama-3.1-8b-instant", api_key=os.getenv("GROQ_API_KEY"))

def router(state: EmailState):
    """Classify the user request into a task type."""
    user_request = state["messages"][-1].content

    response = llm.invoke([
        SystemMessage(content="You are a router. Decide the task type: draft, reply, summarize, tasks, tone, or invalid."),
        HumanMessage(content=f"Classify this request: {user_request}")
    ])

    # Normalize output
    decision = response.content.strip().lower()
    if "draft" in decision:
        task_type = "draft"
    elif "reply" in decision:
        task_type = "reply"
    elif "summarize" in decision:
        task_type = "summarize"
    elif "task" in decision:
        task_type = "tasks"
    elif "tone" in decision:
        task_type = "tone"
    else:
        task_type = "invalid"

    return {
        "task_type": task_type,
        "messages": state["messages"]
    }

def route_decision(state: EmailState):
    return state.get("task_type", "invalid")
