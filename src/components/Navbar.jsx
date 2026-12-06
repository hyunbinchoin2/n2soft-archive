// src/components/Navbar.jsx
import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import logo from '../assets/n2soft-logo.png'
import { Icon } from './Icon'

export default function Navbar() {
  const { user, userInfo, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [queryStr, setQueryStr] = useState('')
  const [showMenu, setShowMenu] = useState(false)

  const handleSearch = (e) => {
    e.preventDefault()
    if (queryStr.trim()) navigate(`/search?q=${encodeURIComponent(queryStr.trim())}`)
  }

  const initial = userInfo?.name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'
  const navRef = useRef(null)
  const menuRef = useRef(null)

  // 스크롤하면 상단바에 옅은 그림자, 메뉴는 바깥을 누르거나 Esc로 닫힘
  useEffect(() => {
    const onScroll = () => navRef.current && navRef.current.classList.toggle('scrolled', window.scrollY > 4)
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false) }
    const onKey = (e) => { if (e.key === 'Escape') setShowMenu(false) }
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    onScroll()
    return () => { window.removeEventListener('scroll', onScroll); document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [])

  return (
    <nav className="nav" ref={navRef}>
      <NavLink to="/" className="nav-logo" aria-label="N2SOFT 아카이브 홈">
        <img src={logo} alt="N2SOFT" /><span className="sep" aria-hidden="true" /><span>아카이브</span>
      </NavLink>

      <form className="nav-search" onSubmit={handleSearch}>
        <span className="search-icon"><Icon name="search" size={16} /></span>
        <input
          type="text"
          aria-label="아카이브 검색"
          placeholder="문서, Q&A, 태그 검색"
          value={queryStr}
          onChange={e => setQueryStr(e.target.value)}
        />
      </form>

      <div className="nav-links">
        <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>홈</NavLink>
        <NavLink to="/upload" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>업로드</NavLink>
        <NavLink to="/qa" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>Q&A</NavLink>
        <NavLink to="/stats" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>통계</NavLink>

        {isAdmin && (
          <NavLink to="/admin" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>관리자</NavLink>
        )}
      </div>

      <div className="nav-account">
        <NavLink to="/search" className="mobile-search-btn" aria-label="검색"><Icon name="search" size={19} /></NavLink>
        <div style={{ position: 'relative' }} ref={menuRef}>
          <button className="nav-avatar" onClick={() => setShowMenu(v => !v)} title={userInfo?.name || user?.email}
            aria-label={'내 계정: ' + (userInfo?.name || user?.email || '')} aria-expanded={showMenu}>
            <div className="nav-avatar-fallback">{initial}</div>
          </button>

          {showMenu && (
            <div className="nav-menu" style={{
              position: 'absolute', right: 0, top: 'calc(100% + 8px)',
              background: '#fff', border: '1px solid var(--border)',
              borderRadius: 12, padding: '8px',
              minWidth: 220, boxShadow: 'var(--shadow)', zIndex: 200
            }}>
              <div style={{ padding: '8px 12px 12px', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text)' }}>
                  {userInfo?.name || '이름 없음'}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginTop: 2 }}>
                  {user?.email}
                </div>
                {isAdmin && <span className="badge badge-amber" style={{ marginTop: 6 }}>관리자</span>}
              </div>
              <button
                onClick={() => { setShowMenu(false); logout() }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  width: '100%', padding: '10px 12px', borderRadius: 6,
                  color: 'var(--red)', fontSize: '0.875rem', marginTop: 4,
                  transition: 'background 0.15s', background: 'none', cursor: 'pointer'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--red-bg)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <Icon name="logout" size={15} />
                로그아웃
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

// 빈 export (ChatPage에서 import 하던 것 대응)
export function markChatRead() {}
