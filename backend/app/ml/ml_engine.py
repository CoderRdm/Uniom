"""
ThreatWatch ML Engine
Hybrid: Isolation Forest (sklearn) + rule-based scorer
"""

import pickle
import os
import math
import random
import logging
from datetime import datetime

import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)

MODEL_PATH  = os.path.join(os.path.dirname(__file__), "isolation_forest.pkl")
SCALER_PATH = os.path.join(os.path.dirname(__file__), "scaler.pkl")

ACTION_MAP = {
    "LOGIN": 0, "LOGOUT": 1, "READ": 2, "WRITE": 3,
    "DELETE": 4, "DOWNLOAD": 5, "UPLOAD": 6, "ACCESS": 7,
    "MODIFY": 8, "EXECUTE": 9,
}

HIGH_RISK_ACTIONS    = {"DELETE", "DOWNLOAD", "EXECUTE", "MODIFY"}
SENSITIVE_RESOURCES  = {"/admin", "/hr", "/finance", "/confidential", "/secrets"}
SUSPICIOUS_HOURS     = set(range(0, 6)) | set(range(22, 24))  # midnight–6am, 10pm–midnight


class MLEngine:
    def __init__(self):
        self.model  = None
        self.scaler = None
        self._load()

    # ── I/O ──────────────────────────────────────────────────────────────────

    def _load(self):
        try:
            with open(MODEL_PATH,  "rb") as f: self.model  = pickle.load(f)
            with open(SCALER_PATH, "rb") as f: self.scaler = pickle.load(f)
            logger.info("ML model loaded from disk.")
        except FileNotFoundError:
            logger.warning("Model files not found — running rule-only mode until seed_data is run.")

    def _save(self):
        with open(MODEL_PATH,  "wb") as f: pickle.dump(self.model,  f)
        with open(SCALER_PATH, "wb") as f: pickle.dump(self.scaler, f)

    # ── Feature engineering ───────────────────────────────────────────────────

    def _extract_features(self, log: dict) -> dict:
        ts = log.get("timestamp", datetime.utcnow().isoformat())
        try:
            dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
        except Exception:
            dt = datetime.utcnow()

        action   = str(log.get("action", "")).upper()
        resource = str(log.get("resource", "")).lower()
        ip       = str(log.get("ip_address", "0.0.0.0"))

        # IP entropy: unique digit diversity
        digits = [c for c in ip if c.isdigit()]
        ip_entropy = len(set(digits)) / (len(digits) + 1e-9)

        return {
            "login_hour":           dt.hour,
            "is_weekend":           int(dt.weekday() >= 5),
            "bytes_transferred":    float(log.get("bytes_transferred", 0)),
            "is_suspicious_hour":   int(dt.hour in SUSPICIOUS_HOURS),
            "is_high_risk_action":  int(action in HIGH_RISK_ACTIONS),
            "is_sensitive_resource":int(any(resource.startswith(r) for r in SENSITIVE_RESOURCES)),
            "ip_entropy":           round(ip_entropy, 4),
            "action_encoded":       ACTION_MAP.get(action, 5),
        }

    # ── Rule-based scorer ─────────────────────────────────────────────────────

    def _rule_score(self, features: dict) -> float:
        score = 0.0
        if features["is_suspicious_hour"]:      score += 30
        if features["is_high_risk_action"]:     score += 25
        if features["is_sensitive_resource"]:   score += 20
        if features["is_weekend"]:              score += 10
        if features["bytes_transferred"] > 1e8: score += 15  # > 100MB
        return min(score, 100.0)

    # ── ML scorer ─────────────────────────────────────────────────────────────

    def _ml_score(self, features: dict) -> float:
        if self.model is None or self.scaler is None:
            return 50.0  # neutral fallback
        vec = np.array([[
            features["login_hour"],
            features["is_weekend"],
            features["bytes_transferred"],
            features["is_suspicious_hour"],
            features["is_high_risk_action"],
            features["is_sensitive_resource"],
            features["ip_entropy"],
            features["action_encoded"],
        ]])
        scaled  = self.scaler.transform(vec)
        # anomaly_score: negative = more anomalous
        raw     = self.model.decision_function(scaled)[0]
        # Map [-0.5, 0.5] → [0, 100]; clamp
        ml_score = ((-raw) + 0.5) * 100
        return float(np.clip(ml_score, 0, 100))

    # ── Explanation generator ─────────────────────────────────────────────────

    def _explain(self, features: dict, rule: float, ml: float, score: float) -> str:
        reasons = []
        if features["is_suspicious_hour"]:
            reasons.append(f"activity at suspicious hour ({features['login_hour']}:00)")
        if features["is_high_risk_action"]:
            reasons.append("high-risk action type detected")
        if features["is_sensitive_resource"]:
            reasons.append("access to sensitive resource")
        if features["is_weekend"]:
            reasons.append("weekend access")
        if features["bytes_transferred"] > 1e8:
            reasons.append(f"large data transfer ({features['bytes_transferred']/1e6:.0f} MB)")

        if not reasons:
            return "Behaviour within normal parameters. No anomalies detected."

        level = "CRITICAL" if score >= 80 else "HIGH" if score >= 65 else "MEDIUM"
        return (
            f"{level} risk score {score:.0f}/100. "
            f"Triggered by: {'; '.join(reasons)}. "
            f"Rule score: {rule:.0f}, ML anomaly score: {ml:.0f}."
        )

    # ── Public API ────────────────────────────────────────────────────────────

    def score(self, log: dict) -> dict:
        features   = self._extract_features(log)
        rule_score = self._rule_score(features)
        ml_score   = self._ml_score(features)
        final      = round(0.5 * rule_score + 0.5 * ml_score, 1)

        level = (
            "CRITICAL" if final >= 80 else
            "HIGH"     if final >= 65 else
            "MEDIUM"   if final >= 40 else
            "LOW"
        )

        return {
            "score":       final,
            "level":       level,
            "rule_score":  round(rule_score, 1),
            "ml_score":    round(ml_score, 1),
            "features":    features,
            "explanation": self._explain(features, rule_score, ml_score, final),
        }

    def retrain(self, feature_rows: list):
        """
        Retrain the Isolation Forest on a list of feature dicts.
        Called from POST /ml/retrain.
        """
        keys = [
            "login_hour", "is_weekend", "bytes_transferred",
            "is_suspicious_hour", "is_high_risk_action",
            "is_sensitive_resource", "ip_entropy", "action_encoded",
        ]
        X = np.array([[row.get(k, 0) for k in keys] for row in feature_rows])

        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)

        model = IsolationForest(
            n_estimators=200,
            contamination=0.08,
            random_state=42,
            n_jobs=-1,
        )
        model.fit(X_scaled)

        self.model  = model
        self.scaler = scaler
        self._save()
        logger.info(f"Model retrained on {len(X)} samples and saved.")


def train_model(X: np.ndarray):
    """Standalone helper used by seed_data.py."""
    scaler  = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    model   = IsolationForest(n_estimators=200, contamination=0.08, random_state=42, n_jobs=-1)
    model.fit(X_scaled)
    with open(MODEL_PATH,  "wb") as f: pickle.dump(model,  f)
    with open(SCALER_PATH, "wb") as f: pickle.dump(scaler, f)
    logger.info("Model trained and saved.")
    return model, scaler
