from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from dotenv import load_dotenv
from email.mime.text import MIMEText
import base64
import os
import pathlib

from src.formatting import format_email_body

load_dotenv()

router = APIRouter()

BASE_DIR = pathlib.Path(__file__).parent
TOKEN_FILE = BASE_DIR / "token.json"

llm = ChatGroq(model="llama-3.1-8b-instant", api_key=os.getenv("GROQ_API_KEY"))


def get_gmail_service():
    """Load saved token and return Gmail API service."""
    if not TOKEN_FILE.exists():
        raise HTTPException(status_code=400, detail="Token file not found. Please authenticate first.")

    creds = Credentials.from_authorized_user_file(str(TOKEN_FILE))
    return build("gmail", "v1", credentials=creds)


def _extract_body(payload: dict) -> str:
    mime_type = payload.get("mimeType", "")

    if mime_type == "text/plain" and payload.get("body", {}).get("data"):
        return base64.urlsafe_b64decode(payload["body"]["data"]).decode("utf-8", errors="ignore")

    for part in payload.get("parts", []):
        if part.get("mimeType") == "text/plain" and part.get("body", {}).get("data"):
            return base64.urlsafe_b64decode(part["body"]["data"]).decode("utf-8", errors="ignore")

    for part in payload.get("parts", []):
        nested = _extract_body(part)
        if nested:
            return nested

    return ""


def _create_reply_message(sender: str, to: str, subject: str, body: str, thread_id: str | None = None):
    message = MIMEText(body)
    message["to"] = to
    message["from"] = sender
    message["subject"] = subject
    raw = base64.urlsafe_b64encode(message.as_bytes()).decode()

    payload = {"raw": raw}
    if thread_id:
        payload["threadId"] = thread_id
    return payload


@router.post("/gmail/reply")
def gmail_reply(message_id: str, intent: str = "reply politely", confirm: bool = False):
    """
    Draft a reply for a Gmail message using the original email and the user's intent.
    - message_id: Gmail message ID from inbox
    - intent: what the reply should do, e.g. "acknowledge update"
    - confirm: if true, send the drafted reply after generation
    """
    try:
        service = get_gmail_service()
        original = service.users().messages().get(userId="me", id=message_id, format="full").execute()

        headers = original.get("payload", {}).get("headers", [])
        subject = next((h["value"] for h in headers if h.get("name") == "Subject"), "")
        sender = next((h["value"] for h in headers if h.get("name") == "From"), "")

        original_body = _extract_body(original.get("payload", {})) or original.get("snippet", "")

        response = llm.invoke(
            [
                SystemMessage(
                    content=(
                        "You are an email assistant. Write a professional reply draft based on the original email and intent. "
                        "Return exactly one subject line and one body. Use this format:\n"
                        "Subject: <subject>\n\n<body>"
                    )
                ),
                HumanMessage(
                    content=(
                        f"Original subject: {subject}\n"
                        f"From: {sender}\n"
                        f"Intent: {intent}\n\n"
                        f"Original email:\n{original_body}"
                    )
                ),
            ]
        )

        content = (response.content or "").strip()
        reply_subject = f"Re: {subject}" if subject else "Re: Email"
        reply_body = content

        if "Subject:" in content:
            lines = content.splitlines()
            for line_index, line in enumerate(lines):
                if line.lower().startswith("subject:"):
                    reply_subject = line.replace("Subject:", "").strip() or reply_subject
                    reply_body = "\n".join(lines[line_index + 1 :]).strip()
                    break

        reply_body = format_email_body(reply_body)

        if not confirm:
            return JSONResponse(
                {
                    "message": "Draft generated",
                    "subject": reply_subject,
                    "body": reply_body,
                    "confirmed": False,
                }
            )

        to_address = sender
        if "<" in sender and ">" in sender:
            to_address = sender.split("<", 1)[1].split(">", 1)[0].strip()

        draft = _create_reply_message("me", to_address, reply_subject, reply_body, original.get("threadId"))
        sent = service.users().messages().send(userId="me", body=draft).execute()

        return JSONResponse(
            {
                "message": "Reply sent",
                "subject": reply_subject,
                "body": reply_body,
                "confirmed": True,
                "id": sent.get("id", ""),
            }
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))