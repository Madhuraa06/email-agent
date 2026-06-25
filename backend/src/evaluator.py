from langchain_groq import ChatGroq
from src.state import EmailState
import os
from dotenv import load_dotenv

load_dotenv()

# Initialize Groq LLM
llm = ChatGroq(model="llama-3.1-8b-instant", api_key=os.getenv("GROQ_API_KEY"))

def evaluator(state: EmailState):
    """Evaluate the drafted email for clarity and professionalism."""
    email_text = f"Subject: {state.get('subject', '')}\nBody:\n{state.get('body', '')}"

    response = llm.invoke([
        # Force plain text output, no function calls
        {"role": "system", "content": "Evaluate this email draft for clarity, politeness, and professionalism. Respond in plain text only with grade and feedback."},
        {"role": "user", "content": email_text}
    ])

    # Parse feedback text
    feedback_text = response.content

    return {
        "feedback": feedback_text,
        "iteration": state.get("iteration", 0) + 1,
        "messages": state["messages"],
        "task_type": state.get("task_type", ""),
    }

def re_polish(state: EmailState):
    """Improve the email draft based on evaluator feedback."""
    body = state.get("body", "")
    feedback = state.get("feedback", "")

    response = llm.invoke([
        {"role": "system", "content": "Improve this email draft based on the feedback provided. Respond with the revised email only."},
        {"role": "user", "content": f"Draft:\n{body}\n\nFeedback:\n{feedback}"}
    ])

    return {
        "body": response.content,
        "messages": state["messages"],
    }

def route_evaluation(state: EmailState):
    """Decide whether to re-polish or finish."""
    if state.get("feedback") and state.get("iteration", 0) < 2:
        return "re_polish"
    return "done"
