const LEVELS = {
  CRITICAL: { label: 'CRITICAL', color: '#ff3b3b', bg: 'rgba(255,59,59,0.15)', border: 'rgba(255,59,59,0.4)' },
  HIGH:     { label: 'HIGH',     color: '#ff8c00', bg: 'rgba(255,140,0,0.15)', border: 'rgba(255,140,0,0.4)' },
  MEDIUM:   { label: 'MEDIUM',   color: '#ffd60a', bg: 'rgba(255,214,10,0.1)', border: 'rgba(255,214,10,0.35)' },
  LOW:      { label: 'LOW',      color: '#00ff88', bg: 'rgba(0,255,136,0.1)',  border: 'rgba(0,255,136,0.3)' },
}
function scoreToLevel(score) {
  if (score >= 80) return 'CRITICAL'
  if (score >= 65) return 'HIGH'
  if (score >= 40) return 'MEDIUM'
  return 'LOW'
}
export default function RiskBadge({ score, level, size = 'sm' }) {
  const key = level || scoreToLevel(score ?? 0)
  const cfg = LEVELS[key] || LEVELS.LOW
  return (
    <span style={{
      display:'inline-flex',alignItems:'center',gap:5,
      padding: size==='lg'?'3px 10px':'2px 7px', borderRadius:'3px',
      fontSize:'0.65rem',fontWeight:700,fontFamily:'"JetBrains Mono",monospace',
      letterSpacing:'0.08em',textTransform:'uppercase',
      color:cfg.color,background:cfg.bg,border:`1px solid ${cfg.border}`,
    }}>
      <span style={{width:5,height:5,borderRadius:'50%',background:cfg.color,display:'inline-block'}}/>
      {cfg.label}
    </span>
  )
}
