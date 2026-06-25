from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
import pathlib, base64
import os
from groq import Groq

from dotenv import load_dotenv
load_dotenv()


router = APIRouter()

BASE_DIR = pathlib.Path(__file__).parent
TOKEN_FILE = BASE_DIR / "token.json"

def get_service():
    """Load Gmail API service using saved token.json."""
    if not TOKEN_FILE.exists():
        raise HTTPException(status_code=400, detail="Token file not found. Please authenticate first.")
    creds = Credentials.from_authorized_user_file(str(TOKEN_FILE))
    return build("gmail", "v1", credentials=creds)

@router.post("/gmail/summarise")
def gmail_summarise(message_id: str):
    """
    Summarise the content of a Gmail message using Groq LLM.
    - message_id: Gmail message ID (from inbox)
    """
    try:
        service = get_service()
        msg = service.users().messages().get(userId="me", id=message_id, format="full").execute()

        # Extract plain text from message payload
        body_text = ""
        parts = msg["payload"].get("parts", [])
        for part in parts:
            if part["mimeType"] == "text/plain" and "data" in part["body"]:
                body_text = base64.urlsafe_b64decode(part["body"]["data"]).decode("utf-8")
                break

        if not body_text:
            body_text = msg.get("snippet", "")

        # ✅ Use Groq client for summarisation
        client = Groq(api_key=os.getenv("GROQ_API_KEY")) # or load from env
        completion = client.chat.completions.create(
            model="llama-3.1-8b-instant",   # you can swap with mixtral
            messages=[
                {"role": "system", "content": "You are an assistant that summarises emails into 3 concise bullet points."},
                {"role": "user", "content": body_text}
            ],
            temperature=0.3,
        )

        summary = completion.choices[0].message.content

        return JSONResponse({"summary": summary})

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
