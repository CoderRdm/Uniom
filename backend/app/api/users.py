"""GET /users, GET /users/{id} — user risk data."""

from fastapi import APIRouter, Depends, Query, HTTPException
from app.db.database import get_db
from app.core.auth import get_current_user

router = APIRouter(prefix="/users", tags=["users"])


@router.get("")
async def list_users(
    limit: int = Query(100, le=200),
    sort: str = Query("risk"),
    current_user: dict = Depends(get_current_user),
):
    db = await get_db()
    sort_field = "current_risk_score" if sort == "risk" else "username"
    sort_dir   = -1 if sort == "risk" else 1

    users = (
        await db.users
        .find({}, {"password_hash": 0, "_id": 0})
        .sort(sort_field, sort_dir)
        .limit(limit)
        .to_list(length=limit)
    )
    return {"users": users, "total": len(users)}


@router.get("/{user_id}")
async def get_user(
    user_id: str,
    current_user: dict = Depends(get_current_user),
):
    db = await get_db()
    user = await db.users.find_one({"user_id": user_id}, {"password_hash": 0, "_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Activity trend: last 20 logs
    logs = (
        await db.logs
        .find({"user_id": user_id}, {"risk_score": 1, "timestamp": 1, "action": 1, "resource": 1, "_id": 0})
        .sort("timestamp", -1)
        .limit(20)
        .to_list(length=20)
    )

    trend = list(reversed(logs))
    return {
        "user": user,
        "activity_trend": trend,   # Session 1 name
        "activity": trend,         # Session 2 name
    }
