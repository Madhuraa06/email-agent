from fastapi import APIRouter
from fastapi.responses import RedirectResponse
from google_auth_oauthlib.flow import Flow
import pathlib, json

router = APIRouter()

BASE_DIR = pathlib.Path(__file__).parent
CLIENT_SECRET_FILE = BASE_DIR / "credentials.json"
SCOPES = [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.readonly"
]
REDIRECT_URI = "http://localhost:8000/auth/callback"
STATE_FILE = BASE_DIR / "flow_state.json"

@router.get("/auth/gmail")
def gmail_login():
    """Start OAuth login flow with PKCE."""
    flow = Flow.from_client_secrets_file(
        str(CLIENT_SECRET_FILE),
        scopes=SCOPES,
        redirect_uri=REDIRECT_URI
    )

    auth_url, state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
        code_challenge_method="S256"  # ✅ PKCE enabled
    )

    # Save verifier and state
    with open(STATE_FILE, "w") as f:
        json.dump({
            "state": state,
            "code_verifier": flow.code_verifier
        }, f)

    return RedirectResponse(auth_url)
