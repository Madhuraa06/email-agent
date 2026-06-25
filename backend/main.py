from fastapi import FastAPI
from pydantic import BaseModel
from src.graph_builder import app as graph_app   # ✅ LangGraph compiled graph
from langchain_core.messages import HumanMessage

# Import Gmail routers
from src.gmail_auth import router as gmail_auth_router
from src.gmail_callback import router as gmail_callback_router
from src.gmail_service import router as gmail_service_router
from src.smtp_service import router as smtp_service_router
from src.gmail_read import router as gmail_read_router
from src.gmail_reply import router as gmail_reply_router
from src.gmail_summarise import router as gmail_summarise_router

from fastapi.middleware.cors import CORSMiddleware

# ✅ FastAPI app instance
api = FastAPI()

# ✅ Add CORS middleware to FastAPI app (not LangGraph)
api.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://localhost:3000"] for React frontend
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Include Gmail routes
api.include_router(gmail_auth_router)
api.include_router(gmail_callback_router)
api.include_router(gmail_service_router)
api.include_router(smtp_service_router)
api.include_router(gmail_read_router)
api.include_router(gmail_reply_router)
api.include_router(gmail_summarise_router)

# ✅ Request schema
class EmailRequest(BaseModel):
    request: str
    task_type: str = "draft"
    recipients: list[str] = ["manager@example.com"]
    tone: str = "formal"

# ✅ Email agent endpoint
@api.post("/email-agent")
async def email_agent(req: EmailRequest):
    # Run LangGraph workflow
    result = graph_app.invoke({
        "messages": [HumanMessage(content=req.request)],
        "subject": "",
        "body": "",
        "recipients": req.recipients,
        "tone": req.tone,
        "send_status": "pending",
        "task_type": req.task_type,
        "feedback": "",
        "iteration": 0,
    })
    return {
        "subject": result.get("subject", ""),
        "body": result.get("body", ""),
        "send_status": result.get("send_status", ""),
    }
