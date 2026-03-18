"""ML management endpoints — retrain model on demand."""

from fastapi import APIRouter, Depends, HTTPException
from app.core.auth import require_admin
from app.db.database import get_db
from app.ml.ml_engine import MLEngine
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/ml", tags=["ml"])

# Shared ML engine instance (same as used in logs.py)
ml_engine = MLEngine()


@router.post("/retrain")
async def retrain_model(current_user: dict = Depends(require_admin)):
    """
    Admin-only endpoint to retrain the Isolation Forest model
    using all logs currently stored in MongoDB.
    """
    db = await get_db()

    logs = await db.logs.find({}).to_list(length=10000)

    if len(logs) < 50:
        raise HTTPException(
            status_code=400,
            detail=f"Not enough data to retrain. Need 50+ logs, got {len(logs)}."
        )

    # Extract feature rows
    feature_rows = []
    for log in logs:
        features = log.get("features")
        if features:
            feature_rows.append(features)

    if len(feature_rows) < 50:
        raise HTTPException(
            status_code=400,
            detail="Logs found but feature vectors missing. Run seed_data first."
        )

    try:
        ml_engine.retrain(feature_rows)
        logger.info(f"Model retrained on {len(feature_rows)} samples.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retrain failed: {str(e)}")

    return {
        "message": "Model retrained successfully",
        "sample_count": len(feature_rows)
    }


@router.get("/status")
async def model_status(current_user: dict = Depends(require_admin)):
    """Return current model info."""
    return {
        "model": "IsolationForest",
        "contamination": 0.08,
        "features": [
            "login_hour", "is_weekend", "bytes_transferred",
            "is_suspicious_hour", "is_high_risk_action",
            "is_sensitive_resource", "ip_entropy", "action_encoded"
        ],
        "score_fusion": "50% rule-based + 50% ML"
    }
