import { useCallback, useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import RiskBadge from '../components/RiskBadge'
import ScoreGauge from '../components/ScoreGauge'
import usePolling from '../hooks/usePolling'
import api from '../utils/api'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine
} from 'recharts'

const card = {
  background: 'var(--card)', border: '1px solid var(--border)',
  borderRadius: 12, padding: 20, marginBottom: 16,
}
const scoreColor = s => s >= 80 ? '#ff3b3b' : s >= 65 ? '#ff8c00' : s >= 40 ? '#ffd600' : '#00ff88'

export default function UserDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchUser = useCallback(async () => {
    try {
      const res = await api.get(`/users/${id}`)
      setData(res.data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }, [id])

  usePolling(fetchUser, 10000)

  const user  = data?.user
  const trend = data?.activity_trend ?? data?.activity ?? []
  const score = user?.current_risk_score ?? user?.risk_score ?? 0
  const color = scoreColor(score)

  const chartData = trend.map((t, i) => ({
    label: t.action ?? `E${i+1}`,
    score: Math.round(t.risk_score ?? 0),
  }))

  return (
    <div style={{ padding: 24 }}>
      {/* Back */}
      <button
        onClick={() => navigate('/users')}
        style={{ background:'none', border:'none', cursor:'pointer', color:'var(--muted)', fontSize:13, marginBottom:20, display:'flex', alignItems:'center', gap:6 }}
        onMouseEnter={e => e.currentTarget.style.color='var(--accent)'}
        onMouseLeave={e => e.currentTarget.style.color='var(--muted)'}
      >
        ← Back to Users
      </button>

      {loading && <div style={{ textAlign:'center', color:'var(--muted)', padding:60 }}>Loading…</div>}

      {!loading && user && (
        <>
          {/* Profile header */}
          <div style={{ ...card, display:'flex', gap:24, alignItems:'center', flexWrap:'wrap', borderTop:`3px solid ${color}` }}>
            <ScoreGauge score={score} size={100} />
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, flexWrap:'wrap', marginBottom:6 }}>
                <span style={{ fontSize:20, fontWeight:700, color:'#fff' }}>{user.username}</span>
                <RiskBadge level={user.risk_level} score={score} />
              </div>
              <div style={{ fontSize:12, color:'var(--muted)', fontFamily:'var(--font-mono)', marginBottom:4 }}>
                {user.user_id} · {user.department ?? '—'} · {user.role ?? 'employee'}
              </div>
              {user.explanation && (
                <div style={{
                  marginTop:10, padding:'10px 14px', borderRadius:8, fontSize:12, lineHeight:1.6,
                  background:`${color}0d`, border:`1px solid ${color}30`, color:'#c8dff0', maxWidth:520,
                }}>
                  🤖 <strong>AI Insight:</strong> {user.explanation}
                </div>
              )}
            </div>
          </div>

          {/* Score trend chart */}
          {chartData.length > 1 && (
            <div style={card}>
              <div style={{ fontSize:13, fontWeight:600, color:'#fff', marginBottom:16 }}>
                📈 Risk Score Trend (Last {chartData.length} Events)
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData} margin={{ top:5, right:10, bottom:5, left:0 }}>
                  <defs>
                    <linearGradient id="ug" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"   stopColor={color} stopOpacity={0.25} />
                      <stop offset="100%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 4" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="label" tick={{ fontSize:10, fill:'var(--muted)', fontFamily:'monospace' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0,100]} tick={{ fontSize:10, fill:'var(--muted)' }} axisLine={false} tickLine={false} />
                  <ReferenceLine y={65} stroke="rgba(255,140,0,0.5)" strokeDasharray="4 4"
                    label={{ value:'Threshold', position:'insideTopRight', fill:'rgba(255,140,0,0.7)', fontSize:9 }} />
                  <Tooltip contentStyle={{ background:'#0d1421', border:'1px solid #1e2d4a', borderRadius:8, fontSize:12 }}
                    formatter={v => [`${v}`, 'Risk Score']} />
                  <Area type="monotone" dataKey="score" stroke={color} strokeWidth={2}
                    fill="url(#ug)" dot={{ r:3, fill:color, strokeWidth:0 }} activeDot={{ r:5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Recent activity */}
          {trend.length > 0 && (
            <div style={card}>
              <div style={{ fontSize:13, fontWeight:600, color:'#fff', marginBottom:14 }}>🗂 Recent Activity</div>
              <div style={{ display:'flex', flexDirection:'column', gap:6, maxHeight:260, overflowY:'auto' }}>
                {[...trend].reverse().map((t, i) => {
                  const c = scoreColor(t.risk_score ?? 0)
                  return (
                    <div key={i} style={{
                      display:'flex', alignItems:'center', gap:10, padding:'8px 12px',
                      background:'rgba(255,255,255,0.02)', border:'1px solid var(--border)', borderRadius:8,
                    }}>
                      <span style={{ width:6, height:6, borderRadius:'50%', background:c, flexShrink:0 }} />
                      <span style={{ fontSize:11, fontFamily:'var(--font-mono)', padding:'2px 8px', borderRadius:4, background:`${c}18`, color:c }}>
                        {t.action ?? '—'}
                      </span>
                      <span style={{ flex:1, fontSize:12, color:'var(--muted)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {t.resource ?? '—'}
                      </span>
                      <span style={{ fontSize:13, fontWeight:700, fontFamily:'var(--font-mono)', color:c }}>
                        {Math.round(t.risk_score ?? 0)}
                      </span>
                      <span style={{ fontSize:10, color:'var(--muted)', flexShrink:0 }}>
                        {t.timestamp ? new Date(t.timestamp).toLocaleTimeString() : ''}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {!loading && !user && (
        <div style={{ textAlign:'center', color:'var(--muted)', padding:60 }}>User not found.</div>
      )}
    </div>
  )
}
