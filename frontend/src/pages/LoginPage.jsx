import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function LoginPage() {
  const { login }   = useAuth()
  const navigate    = useNavigate()
  const [form, setForm]       = useState({ username: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw]   = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      await login(form.username, form.password)
      navigate('/dashboard')
    } catch {
      setError('Invalid credentials. Try admin/admin123 or analyst/analyst123')
    } finally {
      setLoading(false)
    }
  }

  const S = {
    page: {
      minHeight: '100vh', background: 'var(--bg)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
      backgroundImage: 'linear-gradient(rgba(0,212,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,0.03) 1px,transparent 1px)',
      backgroundSize: '40px 40px',
    },
    card: {
      width: '100%', maxWidth: 380,
      background: 'rgba(13,20,33,0.95)',
      border: '1px solid var(--border)',
      borderRadius: 16, padding: 32,
      boxShadow: '0 0 40px rgba(0,212,255,0.06)',
    },
    logo: {
      textAlign: 'center', marginBottom: 28,
    },
    logoIcon: {
      width: 56, height: 56, borderRadius: 14, margin: '0 auto 14px',
      background: 'rgba(0,212,255,0.1)',
      border: '1px solid rgba(0,212,255,0.3)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 26,
    },
    title: {
      fontSize: 22, fontWeight: 700, color: '#fff',
      fontFamily: 'var(--font-mono)', letterSpacing: '-0.5px',
    },
    subtitle: { fontSize: 12, color: 'var(--muted)', marginTop: 4 },
    sectionLabel: {
      fontSize: 11, color: 'var(--muted)', letterSpacing: '0.1em',
      textTransform: 'uppercase', fontFamily: 'var(--font-mono)',
      marginBottom: 20,
    },
    fieldLabel: {
      display: 'block', fontSize: 11, color: 'var(--muted)',
      fontFamily: 'var(--font-mono)', letterSpacing: '0.08em',
      marginBottom: 6,
    },
    fieldWrap: { marginBottom: 16 },
    pwWrap: { position: 'relative' },
    pwToggle: {
      position: 'absolute', right: 10, top: '50%',
      transform: 'translateY(-50%)',
      background: 'none', border: 'none',
      color: 'var(--muted)', cursor: 'pointer', fontSize: 14,
    },
    error: {
      background: 'rgba(255,59,59,0.1)',
      border: '1px solid rgba(255,59,59,0.3)',
      borderRadius: 8, padding: '10px 12px',
      fontSize: 12, color: '#ff9999', marginBottom: 14,
    },
    btn: {
      width: '100%', padding: '11px 0',
      background: 'rgba(0,212,255,0.1)',
      border: '1px solid rgba(0,212,255,0.4)',
      borderRadius: 8, color: '#00d4ff',
      fontFamily: 'var(--font-mono)', fontWeight: 700,
      fontSize: 13, cursor: 'pointer', letterSpacing: '0.05em',
      transition: 'background 0.2s',
    },
    hint: {
      marginTop: 14, padding: '10px 12px',
      background: 'rgba(255,214,0,0.05)',
      border: '1px solid rgba(255,214,0,0.2)',
      borderRadius: 8, fontSize: 12,
      fontFamily: 'var(--font-mono)', color: 'rgba(255,214,0,0.5)',
    },
  }

  return (
    <div style={S.page}>
      <div style={S.card}>
        {/* Logo */}
        <div style={S.logo}>
          <div style={S.logoIcon}>🛡️</div>
          <div style={S.title}>ThreatWatch</div>
          <div style={S.subtitle}>Insider Threat Early Warning System</div>
        </div>

        <div style={S.sectionLabel}>Secure Access</div>

        <form onSubmit={handleSubmit}>
          <div style={S.fieldWrap}>
            <label style={S.fieldLabel}>USERNAME</label>
            <input
              type="text"
              value={form.username}
              onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              placeholder="admin"
              required
            />
          </div>

          <div style={S.fieldWrap}>
            <label style={S.fieldLabel}>PASSWORD</label>
            <div style={S.pwWrap}>
              <input
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                style={{ paddingRight: 36 }}
                required
              />
              <button type="button" style={S.pwToggle} onClick={() => setShowPw(p => !p)}>
                {showPw ? '🙈' : '👁'}
              </button>
            </div>
          </div>

          {error && <div style={S.error}>⚠ {error}</div>}

          <button
            type="submit"
            disabled={loading}
            style={{ ...S.btn, opacity: loading ? 0.6 : 1 }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,212,255,0.18)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(0,212,255,0.1)'}
          >
            {loading ? 'AUTHENTICATING...' : 'ACCESS SYSTEM →'}
          </button>
        </form>

        <div style={S.hint}>
          Demo:{' '}
          <span style={{ color: '#ffd600' }}>admin/admin123</span>
          {' '}or{' '}
          <span style={{ color: '#ffd600' }}>analyst/analyst123</span>
        </div>
      </div>
    </div>
  )
}
