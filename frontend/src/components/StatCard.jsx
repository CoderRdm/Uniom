const ACCENT_MAP = {
  red: 'var(--red)', orange: 'var(--orange)',
  yellow: 'var(--yellow)', green: 'var(--green)', blue: 'var(--accent)',
}

export default function StatCard({ label, value, icon, color, accent, sub }) {
  const resolvedColor = color || ACCENT_MAP[accent] || 'var(--accent)'
  const isEmoji = typeof icon === 'string'

  return (
    <div style={{
      background: 'var(--card)', border: '1px solid var(--border)',
      borderRadius: '12px', padding: '16px',
      display: 'flex', alignItems: 'flex-start', gap: '12px',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: '8px', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: `${resolvedColor}18`, border: `1px solid ${resolvedColor}35`,
        fontSize: isEmoji ? '18px' : undefined,
      }}>
        {isEmoji ? icon : icon && (() => { const I = icon; return <I size={17} style={{ color: resolvedColor }} /> })()}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: '"JetBrains Mono",monospace', color: '#c9d8e8', lineHeight: 1 }}>
          {value ?? '—'}
        </div>
        <div style={{ fontSize: '12px', marginTop: '4px', color: 'var(--muted)' }}>{label}</div>
        {sub && <div style={{ fontSize: '11px', marginTop: '4px', fontFamily: 'monospace', color: resolvedColor }}>{sub}</div>}
      </div>
    </div>
  )
}
