from src.formatting import format_email_body
from src.state import EmailState


def send_email(state: EmailState):
    """
    Final step in the workflow: simulate sending the email.
    Returns the subject, body, and a status message back to the frontend.
    """

    subject = state.get("subject", "No Subject")
    body = state.get("body", "No Body")
    formatted_body = format_email_body(body)

    return {
        "subject": subject,
        "body": formatted_body,
        "send_status": "Email generated successfully",
        "messages": state["messages"],
    }
