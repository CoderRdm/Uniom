import { useState, useCallback } from "react";
import api from "../utils/api";
import RiskBadge from "../components/RiskBadge";
import { SkeletonTable } from "../components/Skeleton";
import usePolling from "../hooks/usePolling";

const scoreColor = (s) => {
  if (s >= 80) return "#ff3b3b";
  if (s >= 65) return "#ff8c00";
  if (s >= 40) return "#ffd600";
  return "#00ff88";
};

const STATUS_COLORS = {
  open:       { bg: "#ff3b3b22", border: "#ff3b3b66", text: "#ff3b3b" },
  acknowledged: { bg: "#ff8c0022", border: "#ff8c0066", text: "#ff8c00" },
  resolved:   { bg: "#00ff8822", border: "#00ff8866", text: "#00ff88" },
};

export default function AlertsPage() {
  const [alerts, setAlerts]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [statusFilter, setStatusFilter] = useState("open");
  const [actioning, setActioning] = useState({});

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await api.get(`/alerts?status=${statusFilter}&limit=100`);
      setAlerts(res.data?.alerts || res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  usePolling(fetchAlerts, 6000);

  const handleAction = async (alertId, action) => {
    setActioning((prev) => ({ ...prev, [alertId]: action }));
    try {
      await api.patch(`/alerts/${alertId}/${action}`);
      await fetchAlerts();
    } catch (e) {
      console.error(e);
    } finally {
      setActioning((prev) => { const n = { ...prev }; delete n[alertId]; return n; });
    }
  };

  const btnStyle = (active, color = "#00d4ff") => ({
    padding: "6px 14px",
    borderRadius: "6px",
    border: `1px solid ${active ? color : "var(--border)"}`,
    background: active ? `${color}22` : "transparent",
    color: active ? color : "var(--muted)",
    cursor: "pointer",
    fontFamily: "var(--font-mono)",
    fontSize: "11px",
    fontWeight: active ? 700 : 400,
    transition: "all 0.2s",
  });

  return (
    <div style={{ padding: "24px", fontFamily: "var(--font-sans)" }}>
      <div style={{ marginBottom: "24px" }}>
        <h1 style={{ fontSize: "22px", fontWeight: 700, color: "var(--text)", margin: 0 }}>
          Alert Management
        </h1>
        <p style={{ color: "var(--muted)", fontSize: "13px", marginTop: "4px" }}>
          Review, acknowledge, and resolve triggered threat alerts
        </p>
      </div>

      {/* Status filter */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
        {["open", "acknowledged", "resolved"].map((s) => (
          <button
            key={s}
            style={btnStyle(statusFilter === s, STATUS_COLORS[s]?.text)}
            onClick={() => { setStatusFilter(s); setLoading(true); }}
          >
            {s.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Alerts list */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px" }}>
        {loading ? (
          <SkeletonTable rows={6} />
        ) : alerts.length === 0 ? (
          <p style={{ color: "var(--muted)", textAlign: "center", padding: "40px 0", fontSize: "14px" }}>
            No {statusFilter} alerts. ✅
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {alerts.map((alert, i) => {
              const sc = STATUS_COLORS[alert.status] || STATUS_COLORS.open;
              return (
                <div
                  key={alert._id || i}
                  style={{
                    padding: "16px",
                    background: "var(--surface)",
                    border: `1px solid ${sc.border}`,
                    borderLeft: `4px solid ${sc.text}`,
                    borderRadius: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "16px" }}>
                    {/* Score */}
                    <div style={{ textAlign: "center", flexShrink: 0 }}>
                      <div style={{
                        fontSize: "26px", fontWeight: 800, fontFamily: "var(--font-mono)",
                        color: scoreColor(alert.risk_score),
                        lineHeight: 1,
                      }}>
                        {alert.risk_score}
                      </div>
                      <RiskBadge level={alert.risk_level} />
                    </div>

                    {/* Details */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: "14px", color: "#00d4ff", fontWeight: 700 }}>
                          {alert.username}
                        </span>
                        <span style={{
                          padding: "2px 8px",
                          background: sc.bg,
                          border: `1px solid ${sc.border}`,
                          borderRadius: "4px",
                          fontSize: "10px",
                          fontFamily: "var(--font-mono)",
                          color: sc.text,
                          fontWeight: 700,
                          letterSpacing: "0.5px",
                        }}>
                          {alert.status?.toUpperCase()}
                        </span>
                      </div>

                      <div style={{ color: "var(--muted)", fontSize: "12px", marginBottom: "8px", fontFamily: "var(--font-mono)" }}>
                        {alert.action} → <span style={{ color: "var(--text)" }}>{alert.resource}</span>
                      </div>

                      <div style={{
                        fontSize: "12px", color: "var(--muted)",
                        background: "rgba(0,0,0,0.2)",
                        border: "1px solid var(--border)",
                        borderRadius: "6px", padding: "8px 12px",
                        fontFamily: "var(--font-mono)", lineHeight: 1.5,
                      }}>
                        {alert.explanation}
                      </div>

                      <div style={{ color: "var(--muted)", fontSize: "11px", marginTop: "8px" }}>
                        {new Date(alert.timestamp).toLocaleString()}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", flexShrink: 0 }}>
                      {alert.status === "open" && (
                        <button
                          onClick={() => handleAction(alert._id, "ack")}
                          disabled={!!actioning[alert._id]}
                          style={{
                            padding: "7px 14px",
                            background: "#ff8c0022",
                            border: "1px solid #ff8c0066",
                            borderRadius: "6px",
                            color: "#ff8c00",
                            cursor: "pointer",
                            fontFamily: "var(--font-mono)",
                            fontSize: "11px", fontWeight: 700,
                          }}
                        >
                          {actioning[alert._id] === "ack" ? "..." : "ACK"}
                        </button>
                      )}
                      {alert.status !== "resolved" && (
                        <button
                          onClick={() => handleAction(alert._id, "resolve")}
                          disabled={!!actioning[alert._id]}
                          style={{
                            padding: "7px 14px",
                            background: "#00ff8822",
                            border: "1px solid #00ff8866",
                            borderRadius: "6px",
                            color: "#00ff88",
                            cursor: "pointer",
                            fontFamily: "var(--font-mono)",
                            fontSize: "11px", fontWeight: 700,
                          }}
                        >
                          {actioning[alert._id] === "resolve" ? "..." : "RESOLVE"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
