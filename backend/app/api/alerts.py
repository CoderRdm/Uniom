"""GET /alerts, PATCH /alerts/{id}/ack, PATCH /alerts/{id}/resolve"""

from fastapi import APIRouter, Depends, Query, HTTPException
from app.db.database import get_db
from app.core.auth import get_current_user
from datetime import datetime, timezone

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("")
async def list_alerts(
    status: str = Query("open"),
    limit:  int = Query(50, le=200),
    current_user: dict = Depends(get_current_user),
):
    db = await get_db()
    query = {} if status == "all" else {"status": status}
    alerts = (
        await db.alerts
        .find(query)
        .sort("timestamp", -1)
        .limit(limit)
        .to_list(length=limit)
    )
    for a in alerts:
        a.pop("_id", None)
    # Return both formats for compatibility
    return {"alerts": alerts, "total": len(alerts)}


@router.patch("/{alert_id}/ack")
async def acknowledge_alert(
    alert_id: str,
    current_user: dict = Depends(get_current_user),
):
    db = await get_db()
    result = await db.alerts.update_one(
        {"_id": alert_id},
        {"$set": {"status": "acknowledged", "acked_at": datetime.now(timezone.utc).isoformat()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert acknowledged"}


@router.patch("/{alert_id}/resolve")
async def resolve_alert(
    alert_id: str,
    current_user: dict = Depends(get_current_user),
):
    db = await get_db()
    result = await db.alerts.update_one(
        {"_id": alert_id},
        {"$set": {"status": "resolved", "resolved_at": datetime.now(timezone.utc).isoformat()}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert resolved"}


@router.get("/stats/summary")
async def alert_stats(current_user: dict = Depends(get_current_user)):
    """Summary stats for the dashboard stat cards."""
    db = await get_db()
    total_users    = await db.users.count_documents({})
    active_alerts  = await db.alerts.count_documents({"status": "open"})
    resolved_count = await db.alerts.count_documents({"status": "resolved"})
    logs_24h       = await db.logs.count_documents({})   # simplified for demo
    high_risk_users = await db.users.count_documents({"current_risk_score": {"$gte": 65}})
    critical_users  = await db.users.count_documents({"current_risk_score": {"$gte": 80}})

    return {
        "total_users":    total_users,
        "active_alerts":  active_alerts,
        "resolved":       resolved_count,
        "logs_24h":       logs_24h,
        "high_risk_users": high_risk_users,
        "critical":       critical_users,
    }
