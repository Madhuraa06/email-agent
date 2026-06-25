from src.formatting import format_email_body
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from src.state import EmailState
import os
from dotenv import load_dotenv

load_dotenv()
llm = ChatGroq(model="llama-3.1-8b-instant", api_key=os.getenv("GROQ_API_KEY"))

def draft_email(state: EmailState):
    """Draft a professional email with proper formatting."""
    user_request = state["messages"][-1].content.strip()

    response = llm.invoke([
        SystemMessage(content=(
            "Draft a professional email with a single subject line. "
            "Ensure 'Dear [Recipient],' appears on its own line. "
            "Format the body into multiple paragraphs for readability. "
            "End with 'Sincerely,' and sender name on separate lines."
        )),
        HumanMessage(content=user_request)
    ])

    content = response.content
    subject = "Draft Email"
    body = content

    if "Subject:" in content:
        lines = content.splitlines()
        for i, line in enumerate(lines):
            if line.lower().startswith("subject:"):
                subject = line.replace("Subject:", "").strip()
                body = "\n".join(lines[i+1:]).strip()
                break

    # Split paragraphs cleanly
    body = format_email_body(body)

    return {"subject": subject, "body": body, "messages": state["messages"]}
