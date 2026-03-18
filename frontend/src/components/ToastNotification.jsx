import { useEffect, useState } from "react";

/**
 * ToastNotification — bottom-right stacked toasts for live WS alerts.
 * Props:
 *   toasts: [{ id, username, risk_score, risk_level, action, timestamp }]
 *   onDismiss: (id) => void
 */
export default function ToastNotification({ toasts, onDismiss }) {
  return (
    <div
      style={{
        position: "fixed",
        bottom: "24px",
        right: "24px",
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        maxWidth: "360px",
        width: "100%",
      }}
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function Toast({ toast, onDismiss }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Animate in
    const showTimer = setTimeout(() => setVisible(true), 20);
    // Auto-dismiss after 5s
    const hideTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(toast.id), 300);
    }, 5000);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [toast.id, onDismiss]);

  const levelColors = {
    CRITICAL: { border: "#ff3b3b", bg: "rgba(255,59,59,0.12)", badge: "#ff3b3b" },
    HIGH:     { border: "#ff8c00", bg: "rgba(255,140,0,0.12)",  badge: "#ff8c00" },
    MEDIUM:   { border: "#ffd600", bg: "rgba(255,214,0,0.10)",  badge: "#ffd600" },
    LOW:      { border: "#00ff88", bg: "rgba(0,255,136,0.10)",  badge: "#00ff88" },
  };
  const colors = levelColors[toast.risk_level] || levelColors.MEDIUM;

  return (
    <div
      style={{
        background: "#0d1421",
        border: `1px solid ${colors.border}`,
        borderLeft: `4px solid ${colors.border}`,
        borderRadius: "8px",
        padding: "14px 16px",
        boxShadow: `0 4px 24px rgba(0,0,0,0.5), 0 0 12px ${colors.border}33`,
        transition: "opacity 0.3s ease, transform 0.3s ease",
        opacity: visible ? 1 : 0,
        transform: visible ? "translateX(0)" : "translateX(40px)",
        cursor: "pointer",
        position: "relative",
        backgroundColor: colors.bg,
      }}
      onClick={() => onDismiss(toast.id)}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
        <span style={{ fontSize: "16px" }}>🚨</span>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11px",
            fontWeight: 700,
            color: colors.badge,
            background: `${colors.badge}22`,
            padding: "2px 8px",
            borderRadius: "4px",
            letterSpacing: "1px",
          }}
        >
          {toast.risk_level}
        </span>
        <span
          style={{
            marginLeft: "auto",
            fontFamily: "var(--font-mono)",
            fontSize: "13px",
            fontWeight: 700,
            color: colors.badge,
          }}
        >
          {toast.risk_score}
        </span>
      </div>

      {/* Body */}
      <div style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--text)" }}>
        <span style={{ color: "#00d4ff", fontWeight: 600 }}>{toast.username}</span>
        <span style={{ color: "var(--muted)", marginLeft: "6px" }}>→ {toast.action}</span>
      </div>

      {/* Progress bar */}
      <ProgressBar color={colors.border} duration={5000} />

      {/* Close hint */}
      <div
        style={{
          position: "absolute",
          top: "8px",
          right: "10px",
          color: "var(--muted)",
          fontSize: "14px",
          lineHeight: 1,
        }}
      >
        ×
      </div>
    </div>
  );
}

function ProgressBar({ color, duration }) {
  const [width, setWidth] = useState(100);

  useEffect(() => {
    const steps = 100;
    const interval = duration / steps;
    let current = 100;
    const timer = setInterval(() => {
      current -= 1;
      setWidth(current);
      if (current <= 0) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, [duration]);

  return (
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        height: "3px",
        width: `${width}%`,
        background: color,
        borderRadius: "0 0 0 8px",
        transition: "width 0.05s linear",
        opacity: 0.6,
      }}
    />
  );
}
