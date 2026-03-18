"""Stats endpoints — timeline aggregation for the 24h chart."""

from fastapi import APIRouter, Depends
from datetime import datetime, timedelta, timezone
from app.db.database import get_db
from app.core.auth import get_current_user

router = APIRouter(prefix="/stats", tags=["stats"])


@router.get("/timeline")
async def get_timeline(current_user: dict = Depends(get_current_user)):
    """
    Returns hourly avg risk scores for the last 24 hours.
    Response: [{"hour": "14:00", "avg_score": 45.2, "count": 12}, ...]
    """
    db = await get_db()

    # Use MongoDB aggregation — timestamps are stored as ISO strings
    # Group by extracting hour from the stored timestamp string
    pipeline = [
        {
            "$addFields": {
                "ts": {
                    "$dateFromString": {
                        "dateString": "$timestamp",
                        "onError": datetime.now(timezone.utc)
                    }
                }
            }
        },
        {
            "$group": {
                "_id": {"$hour": "$ts"},
                "avg_score": {"$avg": "$risk_score"},
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"_id": 1}}
    ]

    results = await db.logs.aggregate(pipeline).to_list(length=24)
    hour_map = {r["_id"]: r for r in results}

    timeline = []
    for h in range(24):
        if h in hour_map:
            timeline.append({
                "hour": f"{h:02d}:00",
                "avg_score": round(hour_map[h]["avg_score"], 1),
                "count": hour_map[h]["count"]
            })
        else:
            timeline.append({"hour": f"{h:02d}:00", "avg_score": 0, "count": 0})

    return timeline
