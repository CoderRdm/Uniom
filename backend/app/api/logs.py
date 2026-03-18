"""Log ingestion endpoint — scores, stores, alerts, and broadcasts."""

from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, timezone
from app.db.database import get_db
from app.db.schemas import LogEntry
from app.core.auth import get_current_user
from app.ml.ml_engine import MLEngine
from app.api.websocket import manager as ws_manager
import logging
import uuid

logger = logging.getLogger(__name__)
router = APIRouter()

ml_engine = MLEngine()


@router.post("/log")
async def ingest_log(entry: LogEntry, current_user: dict = Depends(get_current_user)):
    """
    Main log ingestion endpoint.
    1. Feature-engineer the raw log
    2. Score via hybrid ML + rule engine
    3. Store log + update user risk score
    4. Fire alert if score >= threshold
    5. Broadcast alert via WebSocket to all connected dashboard clients
    """
    db = await get_db()

    # Score the event
    result = ml_engine.score(entry.dict())

    log_doc = {
        "_id": str(uuid.uuid4()),
        "user_id": entry.user_id,
        "username": entry.username,
        "action": entry.action,
        "resource": entry.resource,
        "ip_address": entry.ip_address,
        "bytes_transferred": entry.bytes_transferred,
        "timestamp": entry.timestamp or datetime.now(timezone.utc).isoformat(),
        "risk_score": result["score"],
        "risk_level": result["level"],
        "explanation": result["explanation"],
        "features": result.get("features", {}),
        "rule_score": result.get("rule_score", 0),
        "ml_score": result.get("ml_score", 0),
    }

    await db.logs.insert_one(log_doc)

    # Update user's current risk score
    await db.users.update_one(
        {"user_id": entry.user_id},
        {
            "$set": {
                "current_risk_score": result["score"],
                "risk_level": result["level"],
                "last_seen": log_doc["timestamp"],
            },
            "$inc": {"total_events": 1},
        },
        upsert=True,
    )

    # Fire alert if score >= threshold
    alert_doc = None
    if result["score"] >= 65:
        alert_doc = {
            "_id": str(uuid.uuid4()),
            "user_id": entry.user_id,
            "username": entry.username,
            "risk_score": result["score"],
            "risk_level": result["level"],
            "action": entry.action,
            "resource": entry.resource,
            "explanation": result["explanation"],
            "timestamp": log_doc["timestamp"],
            "status": "open",
        }
        await db.alerts.insert_one(alert_doc)

        # ── WebSocket broadcast ──────────────────────────────────────────────
        await ws_manager.broadcast({
            "type": "alert",
            "user_id": entry.user_id,
            "username": entry.username,
            "risk_score": result["score"],
            "risk_level": result["level"],
            "action": entry.action,
            "resource": entry.resource,
            "explanation": result["explanation"],
            "timestamp": log_doc["timestamp"],
        })
        # ────────────────────────────────────────────────────────────────────

    return {
        "log_id": log_doc["_id"],
        "risk_score": result["score"],
        "risk_level": result["level"],
        "explanation": result["explanation"],
        "alert_triggered": alert_doc is not None,
    }


@router.get("/log/history/{user_id}")
async def get_log_history(
    user_id: str,
    limit: int = 50,
    current_user: dict = Depends(get_current_user),
):
    """Return recent activity log for a specific user."""
    db = await get_db()
    logs = (
        await db.logs.find({"user_id": user_id})
        .sort("timestamp", -1)
        .limit(limit)
        .to_list(length=limit)
    )
    return logs
