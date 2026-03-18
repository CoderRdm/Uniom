import { useState, useRef, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const NAV = [
  { to: '/dashboard', icon: '📊', label: 'Overview'  },
  { to: '/users',     icon: '👥', label: 'Users'     },
  { to: '/alerts',    icon: '🚨', label: 'Alerts'    },
  { to: '/simulate',  icon: '⚡', label: 'Simulate'  },
]

const W = 220

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [pos,       setPos]       = useState({ x: 0, y: 0 })
  const [floating,  setFloating]  = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const dragging = useRef(false)
  const offset   = useRef({ x: 0, y: 0 })

  const onMouseDown = (e) => {
    if (!floating) return
    dragging.current = true
    offset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }
    e.preventDefault()
  }

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging.current) return
      setPos({
        x: Math.max(0, Math.min(window.innerWidth  - W,   e.clientX - offset.current.x)),
        y: Math.max(0, Math.min(window.innerHeight - 100, e.clientY - offset.current.y)),
      })
    }
    const onUp = () => { dragging.current = false }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
    }
  }, [])

  const detach = () => { setFloating(true);  setPos({ x: 24, y: 80 }) }
  const dock   = () => { setFloating(false); setCollapsed(false); setPos({ x: 0, y: 0 }) }

  const sidebarStyle = {
    position: 'fixed',
    left:   floating ? pos.x : 0,
    top:    floating ? pos.y : 0,
    height: floating ? 'auto' : '100%',
    width:  collapsed ? 56 : W,
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: floating ? 14 : 0,
    display: 'flex', flexDirection: 'column',
    zIndex: 200,
    boxShadow: floating ? '0 8px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,212,255,0.08)' : 'none',
    transition: 'width 0.2s ease, border-radius 0.2s ease',
    overflow: 'hidden',
    userSelect: 'none',
    maxHeight: floating ? '90vh' : 'none',
  }

  const handleStyle = {
    padding: floating ? '10px 12px 8px' : '18px 16px 14px',
    borderBottom: '1px solid var(--border)',
    display: 'flex', alignItems: 'center', gap: 8,
    cursor: floating ? 'grab' : 'default',
    background: floating ? 'rgba(0,212,255,0.03)' : 'transparent',
    flexShrink: 0,
  }

  return (
    <aside style={sidebarStyle}>

      {/* ── Header / drag handle ── */}
      <div style={handleStyle} onMouseDown={onMouseDown}>
        <div style={{
          width: 28, height: 28, borderRadius: 7, flexShrink: 0,
          background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
        }}>🛡️</div>

        {!collapsed && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#fff', fontFamily: 'var(--font-mono)' }}>
              ThreatWatch
            </div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>v2.0 · PS1 Track</div>
          </div>
        )}

        {/* Control buttons */}
        <div style={{ display: 'flex', gap: 4, marginLeft: 'auto', flexShrink: 0 }}>
          {floating && (
            <Btn color="#ffd600" title={collapsed ? 'Expand' : 'Collapse'}
              onClick={() => setCollapsed(c => !c)}>
              {collapsed ? '▶' : '◀'}
            </Btn>
          )}
          {!floating
            ? <Btn color="var(--accent)" title="Detach sidebar" onClick={detach}>↗</Btn>
            : <Btn color="var(--green)"  title="Dock back"      onClick={dock}>↙</Btn>
          }
          {floating && (
            <Btn color="var(--red)" title="Minimise" onClick={() => setCollapsed(true)}>✕</Btn>
          )}
        </div>
      </div>

      {/* ── Expanded content ── */}
      {!collapsed && (
        <>
          {/* Live indicator */}
          <div style={{
            margin: '10px 12px 4px', padding: '5px 10px',
            background: 'rgba(0,255,136,0.07)', border: '1px solid rgba(0,255,136,0.2)',
            borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0,
          }}>
            <span className="pulse-dot" />
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--green)', letterSpacing: '0.06em' }}>
              MONITORING LIVE
            </span>
          </div>

          {/* Nav */}
          <nav style={{ flex: 1, padding: '8px 10px', overflowY: 'auto' }}>
            {NAV.map(({ to, icon, label }) => (
              <NavLink key={to} to={to} style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 10px', borderRadius: 8, marginBottom: 2,
                fontSize: 13, fontWeight: isActive ? 600 : 400,
                textDecoration: 'none', transition: 'background 0.15s',
                background: isActive ? 'rgba(0,212,255,0.1)' : 'transparent',
                color: isActive ? 'var(--accent)' : 'var(--muted)',
                borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
              })}>
                <span style={{ fontSize: 15 }}>{icon}</span>
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Footer */}
          <div style={{ padding: '12px 14px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div style={{
                width: 26, height: 26, borderRadius: '50%',
                background: 'rgba(0,212,255,0.15)', border: '1px solid rgba(0,212,255,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700, color: 'var(--accent)', fontFamily: 'var(--font-mono)',
              }}>
                {(user?.username || 'U')[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: 12, color: '#fff', fontWeight: 500 }}>{user?.username}</div>
                <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}>
                  {user?.role}
                </div>
              </div>
            </div>
            <button
              style={{
                width: '100%', padding: '7px 10px', background: 'transparent',
                border: 'none', borderRadius: 6, cursor: 'pointer',
                color: 'var(--muted)', fontSize: 12,
                display: 'flex', alignItems: 'center', gap: 6,
              }}
              onClick={() => { logout(); navigate('/login') }}
              onMouseEnter={e => { e.currentTarget.style.background='rgba(255,59,59,0.08)'; e.currentTarget.style.color='var(--red)' }}
              onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='var(--muted)' }}
            >
              🚪 Sign out
            </button>
          </div>
        </>
      )}

      {/* ── Collapsed icon-only nav ── */}
      {collapsed && (
        <nav style={{ padding: '8px 6px', display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
          {NAV.map(({ to, icon }) => (
            <NavLink key={to} to={to} style={({ isActive }) => ({
              width: 36, height: 36, borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 17, textDecoration: 'none',
              background: isActive ? 'rgba(0,212,255,0.15)' : 'transparent',
              border: isActive ? '1px solid rgba(0,212,255,0.3)' : '1px solid transparent',
            })}>
              {icon}
            </NavLink>
          ))}
        </nav>
      )}
    </aside>
  )
}

function Btn({ color, title, onClick, children }) {
  return (
    <button
      title={title}
      onClick={onClick}
      style={{
        width: 20, height: 20, borderRadius: 4,
        background: `${color}22`, border: `1px solid ${color}55`,
        color, fontSize: 11, fontWeight: 700, cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        lineHeight: 1, padding: 0,
      }}
      onMouseEnter={e => e.currentTarget.style.background = `${color}44`}
      onMouseLeave={e => e.currentTarget.style.background = `${color}22`}
    >
      {children}
    </button>
  )
}