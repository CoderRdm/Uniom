/**
 * Skeleton — shimmer placeholder for loading states.
 *
 * Usage:
 *   <Skeleton width="100%" height="40px" borderRadius="8px" />
 *   <SkeletonRow />         ← pre-built table row shape
 *   <SkeletonTable rows={5} />  ← full table skeleton
 */

const shimmerStyle = `
  @keyframes shimmer {
    0%   { background-position: -600px 0; }
    100% { background-position:  600px 0; }
  }
`;

if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.textContent = shimmerStyle;
  document.head.appendChild(style);
}

export default function Skeleton({
  width = "100%",
  height = "16px",
  borderRadius = "6px",
  style: extraStyle = {},
}) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius,
        background: "linear-gradient(90deg, #0d1421 25%, #1a2540 50%, #0d1421 75%)",
        backgroundSize: "600px 100%",
        animation: "shimmer 1.6s infinite linear",
        ...extraStyle,
      }}
    />
  );
}

/** A single skeleton row mimicking a user/alert table row */
export function SkeletonRow() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "14px",
        padding: "12px 16px",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "8px",
      }}
    >
      {/* Avatar */}
      <Skeleton width="32px" height="32px" borderRadius="50%" />
      {/* Name + sub */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
        <Skeleton width="140px" height="13px" />
        <Skeleton width="90px"  height="10px" />
      </div>
      {/* Badge */}
      <Skeleton width="70px" height="22px" borderRadius="4px" />
      {/* Score */}
      <Skeleton width="36px" height="18px" borderRadius="4px" />
      {/* Action button */}
      <Skeleton width="60px" height="28px" borderRadius="6px" />
    </div>
  );
}

/** Full table skeleton — renders N SkeletonRows */
export function SkeletonTable({ rows = 5 }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  );
}
