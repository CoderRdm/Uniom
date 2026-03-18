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

export default function UsersPage() {
  const [users, setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchUsers = useCallback(async () => {
    try {
      const res = await api.get("/users?limit=100");
      setUsers(res.data?.users || res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  usePolling(fetchUsers, 8000);

  const filtered = users
    .filter((u) => {
      if (filter === "critical") return u.current_risk_score >= 80;
      if (filter === "high")     return u.current_risk_score >= 65 && u.current_risk_score < 80;
      if (filter === "medium")   return u.current_risk_score >= 40 && u.current_risk_score < 65;
      if (filter === "low")      return u.current_risk_score < 40;
      return true;
    })
    .filter((u) =>
      (u.username || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.department || "").toLowerCase().includes(search.toLowerCase())
    );

  const btnStyle = (active) => ({
    padding: "6px 14px",
    borderRadius: "6px",
    border: "1px solid var(--border)",
    background: active ? "#00d4ff22" : "transparent",
    color: active ? "#00d4ff" : "var(--muted)",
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
          User Risk Monitor
        </h1>
        <p style={{ color: "var(--muted)", fontSize: "13px", marginTop: "4px" }}>
          {users.length} users tracked · sorted by risk score
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap", alignItems: "center" }}>
        <input
          type="text"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: "8px 14px",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "8px",
            color: "var(--text)",
            fontFamily: "var(--font-mono)",
            fontSize: "12px",
            outline: "none",
            width: "200px",
          }}
        />
        {["all", "critical", "high", "medium", "low"].map((f) => (
          <button key={f} style={btnStyle(filter === f)} onClick={() => setFilter(f)}>
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px" }}>
        {loading ? (
          <SkeletonTable rows={8} />
        ) : filtered.length === 0 ? (
          <p style={{ color: "var(--muted)", textAlign: "center", padding: "40px 0", fontSize: "14px" }}>
            No users match the current filter.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {filtered
              .sort((a, b) => (b.current_risk_score || 0) - (a.current_risk_score || 0))
              .map((user, i) => (
                <div
                  key={user.user_id || i}
                  style={{
                    display: "flex", alignItems: "center", gap: "14px",
                    padding: "12px 16px",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    transition: "border-color 0.2s",
                  }}
                >
                  {/* Avatar */}
                  <div style={{
                    width: "32px", height: "32px", borderRadius: "50%",
                    background: `${scoreColor(user.current_risk_score || 0)}22`,
                    border: `1px solid ${scoreColor(user.current_risk_score || 0)}66`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: "var(--font-mono)", fontSize: "13px",
                    color: scoreColor(user.current_risk_score || 0),
                    fontWeight: 700, flexShrink: 0,
                  }}>
                    {(user.username || "?")[0].toUpperCase()}
                  </div>

                  {/* Name + dept */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "#00d4ff", fontWeight: 600 }}>
                      {user.username}
                    </div>
                    <div style={{ color: "var(--muted)", fontSize: "11px", marginTop: "2px" }}>
                      {user.department || "—"} · {user.role || "employee"}
                    </div>
                  </div>

                  {/* Events */}
                  <div style={{ textAlign: "center", minWidth: "50px" }}>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: "14px", color: "var(--text)", fontWeight: 600 }}>
                      {user.total_events || 0}
                    </div>
                    <div style={{ color: "var(--muted)", fontSize: "10px" }}>events</div>
                  </div>

                  {/* Badge */}
                  <RiskBadge level={user.risk_level || "LOW"} />

                  {/* Score bar + number */}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: "120px" }}>
                    <div style={{ flex: 1, height: "6px", background: "var(--border)", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{
                        width: `${user.current_risk_score || 0}%`,
                        height: "100%",
                        background: scoreColor(user.current_risk_score || 0),
                        borderRadius: "3px",
                        transition: "width 0.4s ease",
                      }} />
                    </div>
                    <span style={{
                      fontFamily: "var(--font-mono)", fontSize: "15px", fontWeight: 700,
                      color: scoreColor(user.current_risk_score || 0), minWidth: "28px", textAlign: "right",
                    }}>
                      {user.current_risk_score ?? 0}
                    </span>
                  </div>

                  {/* View button */}
                  <a
                    href={`/users/${user.user_id}`}
                    style={{
                      padding: "5px 12px",
                      background: "var(--border)",
                      border: "1px solid var(--border)",
                      borderRadius: "6px",
                      color: "var(--text)",
                      textDecoration: "none",
                      fontFamily: "var(--font-mono)",
                      fontSize: "11px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    View →
                  </a>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
