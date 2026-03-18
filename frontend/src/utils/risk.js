export const RISK_LEVELS = {
  CRITICAL: { label: 'CRITICAL', color: '#ff3b3b', bg: 'rgba(255,59,59,0.15)', border: 'rgba(255,59,59,0.4)', min: 80 },
  HIGH:     { label: 'HIGH',     color: '#ff8c00', bg: 'rgba(255,140,0,0.15)', border: 'rgba(255,140,0,0.4)', min: 65 },
  MEDIUM:   { label: 'MEDIUM',   color: '#ffd60a', bg: 'rgba(255,214,10,0.1)', border: 'rgba(255,214,10,0.35)', min: 40 },
  LOW:      { label: 'LOW',      color: '#00ff88', bg: 'rgba(0,255,136,0.1)',  border: 'rgba(0,255,136,0.3)', min: 0  },
}

export function getRiskLevel(score) {
  if (score >= 80) return RISK_LEVELS.CRITICAL
  if (score >= 65) return RISK_LEVELS.HIGH
  if (score >= 40) return RISK_LEVELS.MEDIUM
  return RISK_LEVELS.LOW
}

export function formatScore(score) {
  return Math.round(score ?? 0)
}

export function formatTime(ts) {
  if (!ts) return '—'
  const d = new Date(ts)
  return d.toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })
}

export function scoreGradient(score) {
  const r = getRiskLevel(score)
  return r.color
}
