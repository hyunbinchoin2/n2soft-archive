// src/pages/HomePage.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getDocuments, getQuestions, CATEGORIES } from '../services/archiveService'
import { Icon, FileBadge } from '../components/Icon'

export default function HomePage() {
  const { user, userInfo } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery]       = useState('')
  const [recentDocs, setRecentDocs] = useState([])
  const [recentQA, setRecentQA]     = useState([])
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([getDocuments(), getQuestions()])
      .then(([docs, qas]) => {
        setRecentDocs(docs.slice(0, 4))
        setRecentQA(qas.slice(0, 3))
      })
      .finally(() => setLoading(false))
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    }
  }

  const firstName = userInfo?.name || user?.displayName?.split(' ')[0] || '직원'

  return (
    <div style={{ minHeight: 'calc(100vh - 60px)' }}>
      {/* ── Hero Search Section ── */}
      <div style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        padding: 'clamp(48px, 9vw, 88px) 20px clamp(40px, 7vw, 64px)', textAlign: 'center',
        background: 'var(--surface)', borderBottom: '1px solid var(--border)', marginBottom: 40
      }}>
        <p style={{
          fontSize: '1rem', color: 'var(--text2)',
          marginBottom: 10, fontWeight: 500
        }}>
          {firstName}님, 무엇을 찾고 계신가요?
        </p>

        <h1 style={{
          fontSize: 'clamp(2rem, 5vw, 3.2rem)',
          fontWeight: 700, color: 'var(--text)',
          letterSpacing: '-0.035em', marginBottom: 32, lineHeight: 1.1
        }}>
          N2SOFT Knowledge Archive
        </h1>

        {/* 검색창 */}
        <form onSubmit={handleSearch} style={{ width: '100%', maxWidth: 640 }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            background: '#fff', border: '1px solid var(--border2)',
            borderRadius: 100, padding: '6px 6px 6px 22px', gap: 8,
            boxShadow: '0 10px 30px rgba(21,24,29,0.07)',
            transition: 'border-color 0.2s, box-shadow 0.3s'
          }}
          onFocus={e => {
            e.currentTarget.style.borderColor = 'var(--text)'
            e.currentTarget.style.boxShadow = '0 14px 36px rgba(21,24,29,0.10), 0 0 0 3px rgba(21,24,29,0.10)'
          }}
          onBlur={e => {
            e.currentTarget.style.borderColor = 'var(--border2)'
            e.currentTarget.style.boxShadow = '0 10px 30px rgba(21,24,29,0.07)'
          }}
          >
            <span style={{ color: 'var(--text3)', flexShrink: 0 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </span>
            <input
              type="text" value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="문서, Q&A, 태그 검색"
              aria-label="아카이브 검색"
              style={{
                flex: 1, minWidth: 0, border: 'none', background: 'transparent', boxShadow: 'none',
                fontSize: '1.05rem', padding: '10px 4px', color: 'var(--text)'
              }}
              autoFocus
            />
            <button
              type="submit"
              className="btn btn-primary"
              style={{ borderRadius: 100, padding: '10px 24px', fontWeight: 600, fontSize: '0.9rem' }}
            >검색</button>
          </div>
        </form>

        {/* 카테고리 필터 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 20 }}>
          {CATEGORIES.filter(c => c !== '전체').map(cat => (
            <button
              key={cat}
              onClick={() => navigate(`/search?q=${encodeURIComponent(cat)}`)}
              style={{
                height: 34, padding: '0 14px', borderRadius: 100,
                background: '#fff', border: '1px solid var(--border2)',
                color: 'var(--text2)', fontSize: '0.85rem',
                cursor: 'pointer', transition: 'border-color .15s, color .15s, transform .15s'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--text)'
                e.currentTarget.style.color = 'var(--text)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border2)'
                e.currentTarget.style.color = 'var(--text2)'
              }}
            >{cat}</button>
          ))}
        </div>
      </div>

      {/* ── 최근 콘텐츠 ── */}
      <div className="page-container" style={{ paddingTop: 0 }}>
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 72 }} />
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32 }}>
            {/* 최근 문서 */}
            <section>
              <SectionHeader title="최근 업로드" href="/documents" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recentDocs.length === 0
                  ? <EmptyState text="아직 문서가 없습니다" />
                  : recentDocs.map(doc => (
                    <DocCard key={doc.id} doc={doc} navigate={navigate} />
                  ))
                }
              </div>
            </section>

            {/* 최근 Q&A */}
            <section>
              <SectionHeader title="최근 Q&A" href="/qa" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recentQA.length === 0
                  ? <EmptyState text="아직 질문이 없습니다" />
                  : recentQA.map(q => (
                    <QACard key={q.id} qa={q} navigate={navigate} />
                  ))
                }
              </div>
            </section>
          </div>
        )}

        {/* 빠른 액션 */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 12, marginTop: 32
        }}>
          <QuickAction icon={<Icon name="upload" size={20} />} title="문서 등록" desc="파일을 올리거나 글로 남깁니다" onClick={() => navigate('/upload')} />
          <QuickAction icon={<Icon name="chat" size={20} />} title="질문하기" desc="동료에게 묻고, 답을 아카이브에 쌓습니다" onClick={() => navigate('/qa/ask')} />
        </div>
      </div>
    </div>
  )
}

function SectionHeader({ title, href }) {
  const navigate = useNavigate()
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
      <h2 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text)' }}>{title}</h2>
      <button
        onClick={() => navigate(href)}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: '0.85rem', fontWeight: 500, color: 'var(--text2)', background: 'none', cursor: 'pointer' }}
      >전체 보기<Icon name="chevron" size={14} /></button>
    </div>
  )
}

function DocCard({ doc, navigate }) {
  return (
    <button
      className="lift"
      onClick={() => navigate(`/documents/${doc.id}`)}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '12px 14px', background: 'var(--bg2)',
        border: '1px solid var(--border)', borderRadius: 'var(--radius)',
        textAlign: 'left', cursor: 'pointer',
        transition: 'all 0.15s', width: '100%'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--border2)'
        e.currentTarget.style.background = 'var(--surface)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border)'
        e.currentTarget.style.background = 'var(--bg2)'
      }}
    >
      <FileBadge type={doc.fileType} size={38} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontWeight: 500, fontSize: '0.875rem', color: 'var(--text)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
        }}>{doc.title}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginTop: 2 }}>
          {doc.uploader?.name} · {doc.category}
        </div>
      </div>
    </button>
  )
}

function QACard({ qa, navigate }) {
  const answerCount = qa.answers?.length || 0
  return (
    <button
      className="lift"
      onClick={() => navigate(`/qa/${qa.id}`)}
      style={{
        display: 'flex', alignItems: 'flex-start', gap: 12,
        padding: '12px 14px', background: 'var(--bg2)',
        border: '1px solid var(--border)', borderRadius: 'var(--radius)',
        textAlign: 'left', cursor: 'pointer',
        transition: 'all 0.15s', width: '100%'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--border2)'
        e.currentTarget.style.background = 'var(--surface)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border)'
        e.currentTarget.style.background = 'var(--bg2)'
      }}
    >
      <div style={{
        width: 32, height: 32, borderRadius: 8, flexShrink: 0,
        background: qa.status === 'resolved' ? 'var(--green-bg)' : 'var(--amber-bg)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '0.75rem', fontWeight: 700,
        color: qa.status === 'resolved' ? 'var(--green)' : 'var(--amber)'
      }}>
        {answerCount}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontWeight: 500, fontSize: '0.875rem', color: 'var(--text)',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
        }}>{qa.title}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginTop: 2 }}>
          {qa.author?.name} · 답변 {answerCount}개
        </div>
      </div>
      {qa.status === 'resolved' && (
        <span className="badge badge-green">해결</span>
      )}
    </button>
  )
}

function QuickAction({ icon, title, desc, onClick }) {
  return (
    <button
      onClick={onClick}
      className="card lift"
      style={{
        display: 'flex', alignItems: 'center', gap: 16,
        cursor: 'pointer', textAlign: 'left',
        border: '1px solid var(--border)',
        transition: 'all 0.2s', width: '100%'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'var(--border-strong)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'var(--border)'
      }}
    >
      <span style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--surface)', display: 'grid', placeItems: 'center', color: 'var(--text)', flexShrink: 0 }}>{icon}</span>
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>{title}</div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text3)', marginTop: 2 }}>{desc}</div>
      </div>
    </button>
  )
}

function EmptyState({ text }) {
  return (
    <div style={{
      padding: '24px', textAlign: 'center',
      color: 'var(--text3)', fontSize: '0.85rem',
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px dashed var(--border)'
    }}>{text}</div>
  )
}
