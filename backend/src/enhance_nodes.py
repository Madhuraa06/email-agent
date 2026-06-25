import os

from dotenv import load_dotenv
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_groq import ChatGroq

from src.formatting import format_bullets, format_email_body
from src.state import EmailState

load_dotenv()

# Initialize Groq LLM
llm = ChatGroq(model="llama-3.1-8b-instant", api_key=os.getenv("GROQ_API_KEY"))


def summarize_thread(state: EmailState):
    """Summarize a long email thread into bullet points, each on a new line."""
    user_request = state["messages"][-1].content.strip()

    if "Summarize this email thread:" in user_request:
        thread_text = user_request.split("Summarize this email thread:")[-1].strip()
    else:
        thread_text = user_request

    if not thread_text:
        return {"body": "No email thread provided.", "messages": state["messages"]}

    response = llm.invoke(
        [
            SystemMessage(
                content=(
                    "Summarize the following email text into 3-4 concise bullet points. "
                    "Each bullet must start with '-' and appear on a new line."
                )
            ),
            HumanMessage(content=thread_text),
        ]
    )

    body = format_bullets(response.content)

    return {"subject": "Summary", "body": body, "messages": state["messages"]}


def auto_reply(state: EmailState):
    """Generate a polite reply email with proper formatting and separated paragraphs."""
    last_email = state["messages"][-1].content.strip()

    response = llm.invoke(
        [
            SystemMessage(
                content=(
                    "You are a polite assistant. Draft a clear reply email with a single subject line. "
                    "Format the body with proper paragraph spacing. 'Dear [Recipient],' should be on its own line. "
                    "End with 'Sincerely,' and the sender's name on separate lines."
                )
            ),
            HumanMessage(content=f"Reply to this email: {last_email}"),
        ]
    )

    content = response.content
    subject = "Re: " + last_email[:40]
    body = content

    if "Subject:" in content:
        lines = content.splitlines()
        for line_index, line in enumerate(lines):
            if line.lower().startswith("subject:"):
                subject = line.replace("Subject:", "").strip()
                body = "\n".join(lines[line_index + 1 :]).strip()
                break

    body = format_email_body(body)

    return {"subject": subject, "body": body, "messages": state["messages"]}


def extract_tasks(state: EmailState):
    """Extract tasks or action items from an email as a bullet list."""
    email_text = state["messages"][-1].content.strip()

    response = llm.invoke(
        [
            SystemMessage(
                content=(
                    "Extract tasks and deadlines from this email. Return only as a bullet list, "
                    "each bullet on a new line starting with '-'."
                )
            ),
            HumanMessage(content=email_text),
        ]
    )

    body = "\n".join([line.strip() for line in response.content.splitlines() if line.strip()])

    return {"body": body, "messages": state["messages"]}


def adjust_tone(state: EmailState):
    """Rewrite the drafted email in the requested tone, with subject/body separated and formatted."""
    tone = state.get("tone", "formal")
    body = state.get("body", "").strip()

    response = llm.invoke(
        [
            SystemMessage(
                content=(
                    f"Rewrite the following email in a {tone} tone. Include a single subject line. "
                    "Ensure paragraphs are properly spaced and 'Sincerely,' with sender name appear on separate lines."
                )
            ),
            HumanMessage(content=body),
        ]
    )

    content = response.content
    subject = "Rewritten Email"
    final_body = content

    if "Subject:" in content:
        lines = content.splitlines()
        for line_index, line in enumerate(lines):
            if line.lower().startswith("subject:"):
                subject = line.replace("Subject:", "").strip()
                final_body = "\n".join(lines[line_index + 1 :]).strip()
                break

    final_body = format_email_body(final_body)

    return {"subject": subject, "body": final_body, "messages": state["messages"]}
