from fastapi import APIRouter
from fastapi.responses import JSONResponse
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
import pathlib
import base64
from email.mime.text import MIMEText

router = APIRouter()

BASE_DIR = pathlib.Path(__file__).parent
TOKEN_FILE = BASE_DIR / "token.json"

def get_gmail_service():
    """Load saved token and return Gmail API service."""
    creds = Credentials.from_authorized_user_file(str(TOKEN_FILE))
    service = build("gmail", "v1", credentials=creds)
    return service

def create_message(sender, to, subject, body_text):
    """Create a MIME email message."""
    message = MIMEText(body_text)
    message["to"] = to
    message["from"] = sender
    message["subject"] = subject
    raw = base64.urlsafe_b64encode(message.as_bytes()).decode()
    return {"raw": raw}

@router.post("/gmail/send")
def send_email(to: str, subject: str, body: str):
    """Send email via Gmail API."""
    try:
        service = get_gmail_service()
        message = create_message("me", to, subject, body)
        sent = service.users().messages().send(userId="me", body=message).execute()
        return {"message": "✅ Email sent successfully!", "id": sent["id"]}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
