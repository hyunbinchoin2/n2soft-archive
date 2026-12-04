// src/pages/LoginPage.jsx
// 아카이브는 직접 로그인할 수 없습니다. 통합 포털(N2 패스)을 거쳐서만 들어옵니다.
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth, PORTAL_URL } from '../contexts/AuthContext'

export default function LoginPage() {
  const { isAuthenticated, authError, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: 24, background: 'var(--bg)', position: 'relative', overflow: 'hidden'
    }}>
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(79,127,255,0.06) 0%, transparent 70%)'
      }} />

      <div className="card fade-in" style={{
        maxWidth: 400, width: '100%',
        textAlign: 'center', padding: '48px 40px', position: 'relative'
      }}>
        {/* 로고 */}
        <div style={{
          width: 64, height: 64, borderRadius: 16,
          background: 'var(--accent-bg)', border: '1px solid var(--accent-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 24px', fontSize: '1.8rem', fontWeight: 800,
          color: 'var(--accent2)'
        }}>N</div>

        <h1 style={{
          fontSize: '1.5rem', fontWeight: 700,
          color: 'var(--text)', marginBottom: 8, letterSpacing: '-0.02em'
        }}>N2SOFT Archive</h1>

        <p style={{ color: 'var(--text3)', fontSize: '0.9rem', marginBottom: 28, lineHeight: 1.7 }}>
          내부 임직원 전용 지식 아카이브입니다.<br />
          <b style={{ color: 'var(--text2)' }}>N2 포털</b>에서 아카이브 카드를 눌러 들어와 주세요.
        </p>

        {authError && (
          <div role="alert" style={{
            background: 'var(--red-bg)', border: '1px solid rgba(248,113,113,0.2)',
            borderRadius: 'var(--radius)', padding: '12px 16px',
            marginBottom: 20, color: 'var(--red)', fontSize: '0.875rem', textAlign: 'left'
          }}>{authError}</div>
        )}

        <a
          href={PORTAL_URL}
          className="btn btn-primary"
          style={{ width: '100%', justifyContent: 'center', padding: '12px', textDecoration: 'none' }}
        >
          N2 포털로 가기 →
        </a>

        <p style={{ color: 'var(--text3)', fontSize: '0.8rem', marginTop: 20, lineHeight: 1.6 }}>
          로그인은 이 탭에서만 유지됩니다. 탭을 닫았다면 포털에서 다시 열어 주세요.
        </p>
      </div>
    </div>
  )
}
