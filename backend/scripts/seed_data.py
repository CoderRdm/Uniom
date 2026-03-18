"""
ThreatWatch — Seed Data Generator + Model Trainer
Run once: python -m scripts.seed_data
"""

import asyncio
import random
import uuid
from datetime import datetime, timedelta, timezone

import numpy as np
from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import settings
from app.core.auth import hash_password
from app.ml.ml_engine import train_model, ACTION_MAP, HIGH_RISK_ACTIONS, SENSITIVE_RESOURCES

USERS = [
    {"user_id": "u001", "username": "admin",       "role": "admin",    "department": "IT",       "password": "admin123"},
    {"user_id": "u002", "username": "analyst",     "role": "employee", "department": "Security", "password": "analyst123"},
    {"user_id": "u003", "username": "alice.chen",  "role": "employee", "department": "Finance",  "password": "alice123"},
    {"user_id": "u004", "username": "bob.smith",   "role": "employee", "department": "HR",       "password": "bob123"},
    {"user_id": "u005", "username": "carol.jones", "role": "employee", "department": "Sales",    "password": "carol123"},
    {"user_id": "u006", "username": "dave.wilson", "role": "employee", "department": "Engineering", "password": "dave123"},
    {"user_id": "u007", "username": "eve.martin",  "role": "employee", "department": "Legal",    "password": "eve123"},
    {"user_id": "u008", "username": "frank.lee",   "role": "employee", "department": "IT",       "password": "frank123"},
]

NORMAL_ACTIONS    = ["LOGIN", "READ", "LOGOUT", "ACCESS"]
ALL_ACTIONS       = list(ACTION_MAP.keys())
NORMAL_RESOURCES  = ["/portal/home", "/docs/public", "/email", "/calendar", "/reports/public"]
SENSITIVE_RES     = ["/confidential/financial-records", "/hr/salary-data", "/admin/user-management", "/secrets/api-keys", "/finance/q4-results"]


def random_ip():
    return f"10.{random.randint(0,5)}.{random.randint(0,255)}.{random.randint(1,254)}"


def make_normal_log(user, base_time):
    hour = random.randint(8, 18)
    ts   = base_time.replace(hour=hour, minute=random.randint(0, 59))
    return {
        "_id":               str(uuid.uuid4()),
        "user_id":           user["user_id"],
        "username":          user["username"],
        "action":            random.choice(NORMAL_ACTIONS),
        "resource":          random.choice(NORMAL_RESOURCES),
        "ip_address":        random_ip(),
        "bytes_transferred": random.randint(512, 50_000),
        "timestamp":         ts.isoformat(),
        "risk_score":        random.uniform(5, 35),
        "risk_level":        "LOW",
        "explanation":       "Normal activity.",
        "features": {
            "login_hour": hour, "is_weekend": 0,
            "bytes_transferred": random.randint(512, 50_000),
            "is_suspicious_hour": 0, "is_high_risk_action": 0,
            "is_sensitive_resource": 0, "ip_entropy": 0.6,
            "action_encoded": 0,
        },
    }


def make_anomalous_log(user, base_time):
    hour = random.choice([0, 1, 2, 3, 23, 22])
    ts   = base_time.replace(hour=hour, minute=random.randint(0, 59))
    action   = random.choice(list(HIGH_RISK_ACTIONS))
    resource = random.choice(SENSITIVE_RES)
    score    = random.uniform(68, 98)
    level    = "CRITICAL" if score >= 80 else "HIGH"
    return {
        "_id":               str(uuid.uuid4()),
        "user_id":           user["user_id"],
        "username":          user["username"],
        "action":            action,
        "resource":          resource,
        "ip_address":        random_ip(),
        "bytes_transferred": random.randint(10_000_000, 999_000_000),
        "timestamp":         ts.isoformat(),
        "risk_score":        round(score, 1),
        "risk_level":        level,
        "explanation":       f"{level} risk: off-hours {action} on sensitive resource.",
        "features": {
            "login_hour": hour, "is_weekend": random.randint(0, 1),
            "bytes_transferred": random.randint(10_000_000, 999_000_000),
            "is_suspicious_hour": 1, "is_high_risk_action": 1,
            "is_sensitive_resource": 1, "ip_entropy": 0.4,
            "action_encoded": ACTION_MAP.get(action, 5),
        },
    }


async def seed():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db     = client[settings.DATABASE_NAME]

    # ── Users ─────────────────────────────────────────────────────────────────
    existing = await db.users.count_documents({})
    if existing == 0:
        print("🌱 Seeding users...")
        for u in USERS:
            await db.users.insert_one({
                "user_id":            u["user_id"],
                "username":           u["username"],
                "role":               u["role"],
                "department":         u["department"],
                "password_hash":      hash_password(u["password"]),
                "current_risk_score": 0,
                "risk_level":         "LOW",
                "total_events":       0,
                "last_seen":          datetime.now(timezone.utc).isoformat(),
            })
        print(f"   ✅ {len(USERS)} users created")
    else:
        print(f"   ⏭  Users already seeded ({existing} found)")

    # ── Logs ──────────────────────────────────────────────────────────────────
    existing_logs = await db.logs.count_documents({})
    if existing_logs < 100:
        print("🌱 Generating synthetic logs...")
        logs = []
        now  = datetime.now(timezone.utc)

        for i in range(30):
            day = now - timedelta(days=i)
            for user in USERS:
                # 6-8 normal logs per user per day
                for _ in range(random.randint(6, 8)):
                    logs.append(make_normal_log(user, day))
                # ~10% chance of anomalous log
                if random.random() < 0.10:
                    logs.append(make_anomalous_log(user, day))

        await db.logs.insert_many(logs)
        print(f"   ✅ {len(logs)} logs inserted")

        # Update user risk scores from latest log
        for user in USERS:
            latest = await db.logs.find_one(
                {"user_id": user["user_id"]},
                sort=[("timestamp", -1)]
            )
            if latest:
                await db.users.update_one(
                    {"user_id": user["user_id"]},
                    {"$set": {
                        "current_risk_score": latest["risk_score"],
                        "risk_level":         latest["risk_level"],
                        "total_events":       await db.logs.count_documents({"user_id": user["user_id"]}),
                    }}
                )
    else:
        print(f"   ⏭  Logs already seeded ({existing_logs} found)")

    # ── Alerts ────────────────────────────────────────────────────────────────
    existing_alerts = await db.alerts.count_documents({})
    if existing_alerts == 0:
        print("🌱 Generating sample alerts...")
        high_logs = await db.logs.find({"risk_score": {"$gte": 65}}).to_list(length=20)
        alerts = []
        for log in high_logs:
            alerts.append({
                "_id":         str(uuid.uuid4()),
                "user_id":     log["user_id"],
                "username":    log["username"],
                "risk_score":  log["risk_score"],
                "risk_level":  log["risk_level"],
                "action":      log["action"],
                "resource":    log["resource"],
                "explanation": log["explanation"],
                "timestamp":   log["timestamp"],
                "status":      random.choice(["open", "open", "acknowledged", "resolved"]),
            })
        if alerts:
            await db.alerts.insert_many(alerts)
        print(f"   ✅ {len(alerts)} alerts created")
    else:
        print(f"   ⏭  Alerts already seeded ({existing_alerts} found)")

    # ── Train ML model ────────────────────────────────────────────────────────
    import os
    model_path = os.path.join(os.path.dirname(__file__), "..", "app", "ml", "isolation_forest.pkl")
    if not os.path.exists(model_path):
        print("🤖 Training Isolation Forest model...")
        all_logs = await db.logs.find({}).to_list(length=5000)
        keys = ["login_hour", "is_weekend", "bytes_transferred",
                "is_suspicious_hour", "is_high_risk_action",
                "is_sensitive_resource", "ip_entropy", "action_encoded"]
        X = np.array([[log.get("features", {}).get(k, 0) for k in keys] for log in all_logs if log.get("features")])
        if len(X) > 10:
            train_model(X)
            print(f"   ✅ Model trained on {len(X)} samples")
        else:
            print("   ⚠️  Not enough feature data to train — run again after more logs")
    else:
        print("   ⏭  ML model already trained")

    client.close()
    print("\n✅ Seed complete! Run: uvicorn app.main:app --reload --port 8000")


if __name__ == "__main__":
    asyncio.run(seed())
