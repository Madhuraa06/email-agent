from typing import TypedDict, Annotated
import operator

class EmailState(TypedDict):
    """Holds all data flowing through the Email Agent."""
    messages: Annotated[list, operator.add]          # Conversation history
    subject: str                                     # Email subject line
    body: str                                        # Email body text
    recipients: list[str]                            # To addresses
    tone: str                                        # formal / casual / persuasive
    send_status: str                                 # pending / sent / failed
    task_type: str                                   # draft / reply / summarize / invalid
    feedback: str                                    # evaluator feedback
    iteration: int                                   # optimization loop counter
