// src/pages/LoginPage.jsx
// 아카이브는 직접 로그인할 수 없습니다. 통합 포털(N2 패스)을 거쳐서만 들어옵니다.
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth, PORTAL_URL } from '../contexts/AuthContext'
import logo from '../assets/n2soft-logo.png'

export default function LoginPage() {
  const { isAuthenticated, authError, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" style={{ width: 28, height: 28 }} />
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: 24, background: 'var(--surface)'
    }}>
      <div className="fade-in" style={{ maxWidth: 400, width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 22 }}>
          <img src={logo} alt="N2SOFT" style={{ height: 28, width: 'auto', display: 'block' }} />
          <span aria-hidden="true" style={{ width: 1, height: 18, background: '#d6d9de' }} />
          <span style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text)' }}>아카이브</span>
        </div>

        <div className="card" style={{ padding: '36px 32px', boxShadow: '0 16px 40px rgba(21,24,29,.06)' }}>
          <h1 style={{
            fontSize: '1.35rem', fontWeight: 700,
            color: 'var(--text)', marginBottom: 10, letterSpacing: '-0.02em'
          }}>N2 포털에서 열어 주세요</h1>

          <p style={{ color: 'var(--text2)', fontSize: '0.92rem', marginBottom: 24, lineHeight: 1.7 }}>
            아카이브는 임직원 전용입니다. N2 포털에 로그인한 뒤 아카이브 카드를 누르면 바로 들어옵니다.
          </p>

          {authError && (
            <div role="alert" style={{
              background: 'var(--red-bg)', border: '1px solid #f1cdc9',
              borderRadius: 'var(--radius)', padding: '12px 14px',
              marginBottom: 18, color: 'var(--red)', fontSize: '0.875rem'
            }}>{authError}</div>
          )}

          <a
            href={PORTAL_URL}
            className="btn btn-primary"
            style={{ width: '100%', height: 46, fontSize: '0.95rem', textDecoration: 'none' }}
          >
            N2 포털로 가기
          </a>

          <p style={{ color: 'var(--text3)', fontSize: '0.8rem', marginTop: 18, lineHeight: 1.6 }}>
            로그인은 이 탭에서만 유지됩니다. 탭을 닫았다면 포털에서 다시 열어 주세요.
          </p>
        </div>
      </div>
    </div>
  )
}
