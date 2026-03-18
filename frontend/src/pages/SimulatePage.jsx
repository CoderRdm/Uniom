import { useState } from "react";
import api from "../utils/api";
import { useAuth } from "../hooks/useAuth";
import RiskBadge from "../components/RiskBadge";

const PRESETS = [
  {
    label: "🚨 Mass Download at 2AM",
    description: "Large data exfil during off-hours",
    data: {
      user_id: "user_demo",
      username: "demo.user",
      action: "DOWNLOAD",
      resource: "/confidential/financial-records",
      ip_address: "10.0.0.99",
      bytes_transferred: 980000000,
      timestamp: new Date().toISOString().replace(/T\d{2}/, "T02"),
    },
  },
  {
    label: "⚠️ Weekend Admin Access",
    description: "Admin resource access on Saturday night",
    data: {
      user_id: "user_demo",
      username: "demo.user",
      action: "ACCESS",
      resource: "/admin/user-management",
      ip_address: "192.168.1.55",
      bytes_transferred: 4096,
      timestamp: (() => {
        const d = new Date();
        d.setDate(d.getDate() - ((d.getDay() + 1) % 7));
        d.setHours(22, 30, 0);
        return d.toISOString();
      })(),
    },
  },
  {
    label: "📂 Sensitive File Read",
    description: "Reading HR sensitive documents",
    data: {
      user_id: "user_demo",
      username: "demo.user",
      action: "READ",
      resource: "/hr/salary-data",
      ip_address: "10.1.2.3",
      bytes_transferred: 12800,
      timestamp: new Date().toISOString(),
    },
  },
  {
    label: "🔄 Normal Login",
    description: "Regular activity — should score LOW",
    data: {
      user_id: "user_demo",
      username: "demo.user",
      action: "LOGIN",
      resource: "/portal/home",
      ip_address: "10.0.1.10",
      bytes_transferred: 1024,
      timestamp: new Date().toISOString(),
    },
  },
];

const scoreColor = (s) => {
  if (s >= 80) return "#ff3b3b";
  if (s >= 65) return "#ff8c00";
  if (s >= 40) return "#ffd600";
  return "#00ff88";
};

export default function SimulatePage() {
  const { user } = useAuth();
  const [selected, setSelected]   = useState(null);
  const [custom, setCustom]       = useState("");
  const [result, setResult]       = useState(null);
  const [loading, setLoading]     = useState(false);
  const [retrain, setRetrain]     = useState({ loading: false, result: null, error: null });
  const [error, setError]         = useState(null);

  const submitLog = async (payload) => {
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await api.post("/log", payload);
      setResult(res.data);
    } catch (e) {
      setError(e.response?.data?.detail || "Submission failed");
    } finally {
      setLoading(false);
    }
  };

  const handlePreset = (preset) => {
    setSelected(preset);
    setCustom(JSON.stringify(preset.data, null, 2));
    setResult(null);
    setError(null);
  };

  const handleSubmit = async () => {
    try {
      const payload = JSON.parse(custom);
      await submitLog(payload);
    } catch {
      setError("Invalid JSON — check the log payload.");
    }
  };

  const handleRetrain = async () => {
    setRetrain({ loading: true, result: null, error: null });
    try {
      const res = await api.post("/ml/retrain");
      setRetrain({ loading: false, result: res.data, error: null });
    } catch (e) {
      setRetrain({ loading: false, result: null, error: e.response?.data?.detail || "Retrain failed" });
    }
  };

  return (
    <div style={{ padding: "24px", fontFamily: "var(--font-sans)" }}>
      <div style={{ marginBottom: "28px" }}>
        <h1 style={{ fontSize: "22px", fontWeight: 700, color: "var(--text)", margin: 0 }}>
          Log Simulator
        </h1>
        <p style={{ color: "var(--muted)", fontSize: "13px", marginTop: "4px" }}>
          Inject synthetic log events and watch the ML engine score them in real-time
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>

        {/* Left: presets + editor */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px" }}>
            <h2 style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)", marginBottom: "14px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Preset Scenarios
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {PRESETS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => handlePreset(p)}
                  style={{
                    padding: "12px 16px",
                    background: selected?.label === p.label ? "#00d4ff11" : "var(--surface)",
                    border: `1px solid ${selected?.label === p.label ? "#00d4ff66" : "var(--border)"}`,
                    borderRadius: "8px",
                    cursor: "pointer",
                    textAlign: "left",
                    transition: "all 0.2s",
                  }}
                >
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: selected?.label === p.label ? "#00d4ff" : "var(--text)", fontWeight: 600 }}>
                    {p.label}
                  </div>
                  <div style={{ color: "var(--muted)", fontSize: "11px", marginTop: "3px" }}>{p.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* JSON editor */}
          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px" }}>
            <h2 style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)", marginBottom: "14px", textTransform: "uppercase", letterSpacing: "1px" }}>
              Log Payload (JSON)
            </h2>
            <textarea
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              rows={14}
              placeholder='{"user_id": "...", "action": "...", ...}'
              style={{
                width: "100%",
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                color: "#00ff88",
                fontFamily: "var(--font-mono)",
                fontSize: "12px",
                padding: "12px",
                resize: "vertical",
                outline: "none",
                boxSizing: "border-box",
                lineHeight: 1.6,
              }}
            />
            {error && (
              <div style={{ color: "#ff3b3b", fontSize: "12px", fontFamily: "var(--font-mono)", marginTop: "8px" }}>
                ⚠ {error}
              </div>
            )}
            <button
              onClick={handleSubmit}
              disabled={loading || !custom.trim()}
              style={{
                marginTop: "12px",
                width: "100%",
                padding: "12px",
                background: loading ? "var(--border)" : "#00d4ff22",
                border: "1px solid #00d4ff66",
                borderRadius: "8px",
                color: "#00d4ff",
                cursor: loading ? "not-allowed" : "pointer",
                fontFamily: "var(--font-mono)",
                fontSize: "13px",
                fontWeight: 700,
                letterSpacing: "1px",
                transition: "all 0.2s",
              }}
            >
              {loading ? "SCORING…" : "▶ SUBMIT LOG"}
            </button>
          </div>
        </div>

        {/* Right: result + retrain */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* Score result */}
          <div style={{
            background: "var(--card)",
            border: `1px solid ${result ? scoreColor(result.risk_score) + "66" : "var(--border)"}`,
            borderRadius: "10px",
            padding: "24px",
            minHeight: "200px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}>
            {!result ? (
              <p style={{ color: "var(--muted)", fontSize: "13px", textAlign: "center" }}>
                Select a preset and submit a log to see the risk score
              </p>
            ) : (
              <>
                <div style={{
                  fontSize: "72px", fontWeight: 900,
                  fontFamily: "var(--font-mono)",
                  color: scoreColor(result.risk_score),
                  lineHeight: 1,
                  textShadow: `0 0 40px ${scoreColor(result.risk_score)}66`,
                }}>
                  {result.risk_score}
                </div>
                <div style={{ marginTop: "12px" }}>
                  <RiskBadge level={result.risk_level} />
                </div>
                {result.alert_triggered && (
                  <div style={{
                    marginTop: "14px",
                    padding: "8px 16px",
                    background: "#ff3b3b22",
                    border: "1px solid #ff3b3b66",
                    borderRadius: "6px",
                    color: "#ff3b3b",
                    fontFamily: "var(--font-mono)",
                    fontSize: "12px",
                    fontWeight: 700,
                    letterSpacing: "1px",
                  }}>
                    🚨 ALERT TRIGGERED
                  </div>
                )}
                <div style={{
                  marginTop: "16px",
                  padding: "12px 16px",
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  color: "var(--muted)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                  lineHeight: 1.6,
                  textAlign: "left",
                  width: "100%",
                }}>
                  {result.explanation}
                </div>
              </>
            )}
          </div>

          {/* Retrain model — admin only */}
          {user?.role === "admin" && (
            <div style={{
              background: "var(--card)",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "20px",
            }}>
              <h2 style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "1px" }}>
                🧠 ML Model Management
              </h2>
              <p style={{ color: "var(--muted)", fontSize: "12px", marginBottom: "14px" }}>
                Retrain the Isolation Forest model using all stored logs. Admin only.
              </p>

              {retrain.result && (
                <div style={{
                  marginBottom: "12px",
                  padding: "10px 14px",
                  background: "#00ff8822",
                  border: "1px solid #00ff8866",
                  borderRadius: "6px",
                  color: "#00ff88",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                }}>
                  ✅ {retrain.result.message} · {retrain.result.sample_count} samples used
                </div>
              )}
              {retrain.error && (
                <div style={{
                  marginBottom: "12px",
                  padding: "10px 14px",
                  background: "#ff3b3b22",
                  border: "1px solid #ff3b3b66",
                  borderRadius: "6px",
                  color: "#ff3b3b",
                  fontFamily: "var(--font-mono)",
                  fontSize: "12px",
                }}>
                  ⚠ {retrain.error}
                </div>
              )}

              <button
                onClick={handleRetrain}
                disabled={retrain.loading}
                style={{
                  width: "100%",
                  padding: "12px",
                  background: retrain.loading ? "var(--border)" : "#7c3aed22",
                  border: "1px solid #7c3aed66",
                  borderRadius: "8px",
                  color: "#a78bfa",
                  cursor: retrain.loading ? "not-allowed" : "pointer",
                  fontFamily: "var(--font-mono)",
                  fontSize: "13px",
                  fontWeight: 700,
                  letterSpacing: "1px",
                  transition: "all 0.2s",
                }}
              >
                {retrain.loading ? "RETRAINING…" : "🔄 RETRAIN MODEL"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
