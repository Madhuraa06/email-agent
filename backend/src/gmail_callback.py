from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from google_auth_oauthlib.flow import Flow
import pathlib, json

router = APIRouter()

BASE_DIR = pathlib.Path(__file__).parent
CLIENT_SECRET_FILE = BASE_DIR / "credentials.json"
STATE_FILE = BASE_DIR / "flow_state.json"
SCOPES = [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/gmail.readonly"
]
REDIRECT_URI = "http://localhost:8000/auth/callback"

@router.get("/auth/callback")
async def gmail_callback(request: Request):
    """Handle Google OAuth redirect and save token.json."""
    code = request.query_params.get("code")
    state = request.query_params.get("state")

    if not code:
        return JSONResponse({"error": "Missing authorization code"}, status_code=400)

    if not STATE_FILE.exists():
        return JSONResponse({"error": "OAuth state not found"}, status_code=400)

    with open(STATE_FILE) as f:
        saved = json.load(f)

    if state != saved.get("state"):
        return JSONResponse({"error": "State mismatch"}, status_code=400)

    flow = Flow.from_client_secrets_file(
        str(CLIENT_SECRET_FILE),
        scopes=SCOPES,
        redirect_uri=REDIRECT_URI
    )

    # Restore PKCE verifier
    flow.code_verifier = saved.get("code_verifier")

    flow.fetch_token(code=code)
    creds = flow.credentials

    token_path = BASE_DIR / "token.json"
    with open(token_path, "w") as token_file:
        token_file.write(creds.to_json())

    return {"message": "✅ Gmail authentication successful! Token saved."}
