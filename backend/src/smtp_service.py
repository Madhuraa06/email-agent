from fastapi import APIRouter
from fastapi.responses import JSONResponse
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

router = APIRouter()

SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587

@router.post("/smtp/send")
def send_email_smtp(
    sender: str,
    password: str,
    to: str,
    subject: str,
    body: str
):
    """
    Send email using Gmail SMTP.
    - sender: your Gmail address
    - password: app password (if 2FA enabled) or Gmail password
    - to: recipient email
    - subject: subject line
    - body: email body
    """
    try:
        # Build message
        msg = MIMEMultipart()
        msg["From"] = sender
        msg["To"] = to
        msg["Subject"] = subject
        msg.attach(MIMEText(body, "plain"))

        # Connect to Gmail SMTP
        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(sender, password)
        server.sendmail(sender, to, msg.as_string())
        server.quit()

        return {"message": "✅ Email sent successfully via SMTP!"}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
