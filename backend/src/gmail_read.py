from fastapi import APIRouter
from fastapi.responses import JSONResponse
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
import pathlib

router = APIRouter()

BASE_DIR = pathlib.Path(__file__).parent
TOKEN_FILE = BASE_DIR / "token.json"

def get_gmail_service():
    """Load saved token and return Gmail API service."""
    creds = Credentials.from_authorized_user_file(str(TOKEN_FILE))
    service = build("gmail", "v1", credentials=creds)
    return service

@router.get("/gmail/inbox")
def read_inbox(max_results: int = 5):
    """Fetch latest emails from Gmail inbox."""
    try:
        service = get_gmail_service()
        results = service.users().messages().list(
            userId="me", labelIds=["INBOX"], maxResults=max_results
        ).execute()
        messages = results.get("messages", [])

        inbox_data = []
        for msg in messages:
            msg_detail = service.users().messages().get(
                userId="me", id=msg["id"]
            ).execute()
            headers = msg_detail.get("payload", {}).get("headers", [])
            subject = next((h["value"] for h in headers if h["name"] == "Subject"), "")
            sender = next((h["value"] for h in headers if h["name"] == "From"), "")
            snippet = msg_detail.get("snippet", "")
            inbox_data.append({
                "id": msg["id"],
                "subject": subject,
                "from": sender,
                "snippet": snippet
            })

        return {"inbox": inbox_data}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
