"""Pydantic request/response models."""

from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, timezone


class LogEntry(BaseModel):
    user_id: str
    username: str
    action: str
    resource: str
    ip_address: str = "0.0.0.0"
    bytes_transferred: float = 0
    timestamp: Optional[str] = None

    def model_post_init(self, __context):
        if not self.timestamp:
            self.timestamp = datetime.now(timezone.utc).isoformat()


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str


class AlertUpdate(BaseModel):
    status: str  # acknowledged | resolved


class LoginRequest(BaseModel):
    username: str
    password: str
