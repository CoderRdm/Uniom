"""ThreatWatch — FastAPI application entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, logs, users, alerts
from app.api.websocket import router as ws_router
from app.api.stats import router as stats_router
from app.api.ml import router as ml_router

app = FastAPI(
    title="ThreatWatch API",
    description="AI-Driven Insider Threat Early Warning System",
    version="2.0.0",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router,   prefix="/auth",   tags=["auth"])
app.include_router(logs.router,                     tags=["logs"])
app.include_router(users.router,                    tags=["users"])
app.include_router(alerts.router,                   tags=["alerts"])
app.include_router(stats_router)          # /stats/timeline, /stats/summary
app.include_router(ml_router)             # /ml/retrain, /ml/status
app.include_router(ws_router)             # /ws/alerts  (WebSocket)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ThreatWatch API v2"}
