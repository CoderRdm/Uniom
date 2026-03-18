import { getRiskLevel, formatScore } from '../utils/risk'

export default function ScoreGauge({ score = 0, size = 80 }) {
  const level  = getRiskLevel(score)
  const radius = size * 0.38
  const circ   = 2 * Math.PI * radius
  const fill   = ((100 - score) / 100) * circ
  const cx = size / 2, cy = size / 2

  return (
    <div style={{ position:'relative', display:'inline-flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
      <svg width={size} height={size} style={{ transform:'rotate(-90deg)' }}>
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={size*0.08} />
        <circle cx={cx} cy={cy} r={radius} fill="none"
          stroke={level.color} strokeWidth={size*0.08}
          strokeDasharray={circ} strokeDashoffset={fill} strokeLinecap="round"
          style={{ filter:`drop-shadow(0 0 4px ${level.color}88)`, transition:'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div style={{
        position:'absolute', inset:0,
        display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
        fontFamily:'var(--font-mono)',
      }}>
        <span style={{ fontSize:size*0.22, fontWeight:700, color:level.color, lineHeight:1 }}>
          {formatScore(score)}
        </span>
        <span style={{ fontSize:size*0.1, color:'var(--muted)' }}>/100</span>
      </div>
    </div>
  )
}
