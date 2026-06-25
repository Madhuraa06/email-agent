from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
import pathlib

router = APIRouter()

BASE_DIR = pathlib.Path(__file__).parent
TOKEN_FILE = BASE_DIR / "token.json"

def get_service():
    """Load Gmail API service using saved token.json."""
    if not TOKEN_FILE.exists():
        raise HTTPException(status_code=400, detail="Token file not found. Please authenticate first.")
    creds = Credentials.from_authorized_user_file(str(TOKEN_FILE))
    return build("gmail", "v1", credentials=creds)

@router.get("/gmail/inbox")
def gmail_inbox(max_results: int = 5):
    """
    Fetch recent emails from Gmail inbox.
    - max_results: number of emails to fetch (default 5)
    """
    try:
        service = get_service()
        results = service.users().messages().list(userId="me", maxResults=max_results).execute()
        messages = results.get("messages", [])

        inbox_data = []
        for msg in messages:
            msg_detail = service.users().messages().get(userId="me", id=msg["id"]).execute()
            snippet = msg_detail.get("snippet", "")
            subject = next((h["value"] for h in msg_detail["payload"]["headers"] if h["name"] == "Subject"), "No Subject")
            sender = next((h["value"] for h in msg_detail["payload"]["headers"] if h["name"] == "From"), "Unknown Sender")

            inbox_data.append({
                "id": msg["id"],          # ✅ message_id for replies
                "threadId": msg_detail["threadId"],
                "from": sender,
                "subject": subject,
                "snippet": snippet
            })

        return {"messages": inbox_data}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
