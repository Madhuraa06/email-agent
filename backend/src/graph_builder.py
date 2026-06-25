from langgraph.graph import StateGraph, START, END
from src.state import EmailState
from src.router import router, route_decision
from src.draft_node import draft_email
from src.send_node import send_email
from src.enhance_nodes import summarize_thread, auto_reply, extract_tasks, adjust_tone
from src.evaluator import evaluator, re_polish, route_evaluation
from src.gmail_service import send_email as gmail_send   # Gmail API send
from src.gmail_read import read_inbox as gmail_read     # Gmail API read

# Build workflow
builder = StateGraph(EmailState)

# Add nodes
builder.add_node("router", router)
builder.add_node("draft_email", draft_email)
builder.add_node("send_email", send_email)          # LangGraph send node
builder.add_node("summarize_thread", summarize_thread)
builder.add_node("auto_reply", auto_reply)
builder.add_node("extract_tasks", extract_tasks)
builder.add_node("adjust_tone", adjust_tone)
builder.add_node("evaluator", evaluator)
builder.add_node("re_polish", re_polish)

# Gmail integration nodes
builder.add_node("gmail_send", gmail_send)
builder.add_node("gmail_read", gmail_read)

# Entry point
builder.add_edge(START, "router")

# Router → conditional paths
builder.add_conditional_edges("router", route_decision, {
    "draft": "draft_email",
    "reply": "auto_reply",
    "summarize": "summarize_thread",
    "tasks": "extract_tasks",
    "tone": "adjust_tone",
    "send_gmail": "gmail_send",   # ✅ Gmail send route
    "read_gmail": "gmail_read",   # ✅ Gmail read route
    "invalid": END
})

# Draft path → evaluator
builder.add_edge("draft_email", "evaluator")

# Reply path → evaluator
builder.add_edge("auto_reply", "evaluator")

# Evaluator → conditional paths (define ONCE)
builder.add_conditional_edges("evaluator", route_evaluation, {
    "re_polish": "re_polish",
    "done": "send_email"
})

# Re-polish loops back into evaluator
builder.add_edge("re_polish", "evaluator")

# Send → END
builder.add_edge("send_email", END)

# Summarize path → END
builder.add_edge("summarize_thread", END)

# Extract tasks path → END
builder.add_edge("extract_tasks", END)

# Tone adjustment path → evaluator
builder.add_edge("adjust_tone", "evaluator")

# Gmail send → END
builder.add_edge("gmail_send", END)

# Gmail read → END
builder.add_edge("gmail_read", END)

# Compile graph
app = builder.compile()
