import { useState, useEffect, useCallback, useRef } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer
} from "recharts";
import api from "../utils/api";
import { getRiskLevel } from "../utils/risk";
import StatCard from "../components/StatCard";
import RiskBadge from "../components/RiskBadge";
import ToastNotification from "../components/ToastNotification";
import usePolling from "../hooks/usePolling";

// ── helpers ──────────────────────────────────────────────────────────────────
const scoreColor = (score) => {
  if (score >= 80) return "#ff3b3b";
  if (score >= 65) return "#ff8c00";
  if (score >= 40) return "#ffd600";
  return "#00ff88";
};

let toastIdCounter = 0;

// ── component ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [summary, setSummary]     = useState(null);
  const [alerts, setAlerts]       = useState([]);
  const [users, setUsers]         = useState([]);
  const [timeline, setTimeline]   = useState([]);
  const [toasts, setToasts]       = useState([]);
  const wsRef                     = useRef(null);

  // ── fetch data ─────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    try {
      const [sumRes, alertRes, userRes, timeRes] = await Promise.all([
        api.get("/alerts/stats/summary"),
        api.get("/alerts?limit=5&status=open"),
        api.get("/users?limit=5&sort=risk"),
        api.get("/stats/timeline"),
      ]);
      setSummary(sumRes.data);
      setAlerts(alertRes.data?.alerts || alertRes.data || []);
      setUsers(userRes.data?.users   || userRes.data   || []);
      setTimeline(timeRes.data || []);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    }
  }, []);

  usePolling(fetchAll, 6000);

  // ── WebSocket setup ────────────────────────────────────────────────────────
  useEffect(() => {
    const connect = () => {
      const ws = new WebSocket("ws://localhost:8000/ws/alerts");
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "alert") {
            const id = ++toastIdCounter;
            setToasts((prev) => [...prev.slice(-2), { ...data, id }]);
            // Refresh data
            fetchAll();
          }
        } catch (_) {}
      };

      ws.onclose = () => {
        // Reconnect after 3s
        setTimeout(connect, 3000);
      };
    };

    connect();
    return () => wsRef.current?.close();
  }, [fetchAll]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ── gradient stops for timeline ────────────────────────────────────────────
  const CustomDot = (props) => {
    const { cx, cy, payload } = props;
    const color = scoreColor(payload.avg_score);
    if (payload.avg_score === 0) return null;
    return <circle cx={cx} cy={cy} r={3} fill={color} stroke="none" />;
  };

  return (
    <div style={{ padding: "24px", fontFamily: "var(--font-sans)" }}>
      {/* ── Page header ── */}
      <div style={{ marginBottom: "28px" }}>
        <h1 style={{ fontSize: "22px", fontWeight: 700, color: "var(--text)", margin: 0 }}>
          Threat Dashboard
        </h1>
        <p style={{ color: "var(--muted)", marginTop: "4px", fontSize: "13px" }}>
          Real-time insider threat monitoring · auto-refresh every 6s
        </p>
      </div>

      {/* ── Stat cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "28px" }}>
        <StatCard label="Total Users"    value={summary?.total_users    ?? "—"} icon="👥" />
        <StatCard label="Active Alerts"  value={summary?.active_alerts  ?? "—"} icon="🚨" accent="red" />
        <StatCard label="High Risk"      value={summary?.high_risk_users ?? "—"} icon="⚠️"  accent="orange" />
        <StatCard label="Events (24h)"   value={summary?.logs_24h       ?? "—"} icon="📋" />
      </div>

      {/* ── Main grid ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "24px" }}>

        {/* Top alerts */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px" }}>
          <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "1px" }}>
            🚨 Open Alerts
          </h2>
          {alerts.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: "13px" }}>No open alerts. System nominal.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {alerts.map((alert) => (
                <div
                  key={alert._id}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "10px 14px",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                  }}
                >
                  <div>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "#00d4ff", fontWeight: 600 }}>
                      {alert.username}
                    </div>
                    <div style={{ color: "var(--muted)", fontSize: "11px", marginTop: "2px" }}>
                      {alert.action} → {alert.resource}
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "18px", fontWeight: 700, color: scoreColor(alert.risk_score) }}>
                      {alert.risk_score}
                    </span>
                    <RiskBadge level={alert.risk_level} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top risky users */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px" }}>
          <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", marginBottom: "16px", textTransform: "uppercase", letterSpacing: "1px" }}>
            ⚠️ Highest Risk Users
          </h2>
          {users.length === 0 ? (
            <p style={{ color: "var(--muted)", fontSize: "13px" }}>No user data yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {users.map((user, i) => (
                <div
                  key={user.user_id || i}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    padding: "10px 14px",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{
                      width: "28px", height: "28px", borderRadius: "50%",
                      background: "var(--border)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontFamily: "var(--font-mono)", fontSize: "12px", color: "#00d4ff",
                    }}>
                      {(user.username || "?")[0].toUpperCase()}
                    </span>
                    <div>
                      <div style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text)" }}>
                        {user.username}
                      </div>
                      <div style={{ color: "var(--muted)", fontSize: "11px" }}>{user.department || "—"}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{
                      width: "80px", height: "6px",
                      background: "var(--border)",
                      borderRadius: "3px", overflow: "hidden",
                    }}>
                      <div style={{
                        width: `${user.current_risk_score || 0}%`,
                        height: "100%",
                        background: scoreColor(user.current_risk_score || 0),
                        borderRadius: "3px",
                        transition: "width 0.4s ease",
                      }} />
                    </div>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: "14px",
                      fontWeight: 700,
                      color: scoreColor(user.current_risk_score || 0),
                      minWidth: "28px",
                      textAlign: "right",
                    }}>
                      {user.current_risk_score ?? 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── 24h Risk Timeline Chart ── */}
      <div style={{
        background: "var(--card)",
        border: "1px solid var(--border)",
        borderRadius: "10px",
        padding: "24px",
      }}>
        <h2 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text)", marginBottom: "20px", textTransform: "uppercase", letterSpacing: "1px" }}>
          📈 24h Risk Timeline
        </h2>

        {timeline.length === 0 ? (
          <p style={{ color: "var(--muted)", fontSize: "13px" }}>No timeline data yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={timeline} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#00d4ff" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis
                dataKey="hour"
                tick={{ fontFamily: "var(--font-mono)", fontSize: 10, fill: "#6b7a99" }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontFamily: "var(--font-mono)", fontSize: 10, fill: "#6b7a99" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: "#0d1421",
                  border: "1px solid #1e2d4a",
                  borderRadius: "8px",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  color: "#e2e8f0",
                }}
                formatter={(value) => [`${value}`, "Avg Risk Score"]}
              />
              <ReferenceLine
                y={65}
                stroke="#ff3b3b"
                strokeDasharray="4 4"
                label={{
                  value: "Alert Threshold",
                  position: "insideTopRight",
                  fill: "#ff3b3b",
                  fontSize: 10,
                  fontFamily: "var(--font-mono)",
                }}
              />
              <Area
                type="monotone"
                dataKey="avg_score"
                stroke="#00d4ff"
                strokeWidth={2}
                fill="url(#riskGradient)"
                dot={<CustomDot />}
                activeDot={{ r: 5, fill: "#00d4ff" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Live alert toasts ── */}
      <ToastNotification toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
