// src/pages/SearchResultsPage.jsx
import { useState, useEffect, useCallback } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { searchDocuments } from '../services/archiveService'
import { Icon, FileBadge, Meta, EmptyIcon } from '../components/Icon'

export default function SearchResultsPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const q = params.get('q') || ''

  const [results, setResults]   = useState([])
  const [loading, setLoading]   = useState(false)
  const [filter, setFilter]     = useState('all') // all | document | question
  const [query, setQuery]       = useState(q)

  const doSearch = useCallback(async (kw) => {
    if (!kw.trim()) { setResults([]); return }
    setLoading(true)
    try {
      const res = await searchDocuments(kw)
      setResults(res)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { doSearch(q); setQuery(q) }, [q, doSearch])

  const filtered = filter === 'all' ? results
    : results.filter(r => r.type === filter)

  const handleSearch = (e) => {
    e.preventDefault()
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  const docCount = results.filter(r => r.type === 'document').length
  const qaCount  = results.filter(r => r.type === 'question').length

  return (
    <div className="page-container">
      {/* Search bar */}
      <form onSubmit={handleSearch} style={{ marginBottom: 28 }}>
        <div style={{
          display: 'flex', gap: 10, alignItems: 'center'
        }}>
          <div className="search-box" style={{
            flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10,
            background: '#fff', border: '1px solid var(--border2)',
            borderRadius: 100, padding: '0 16px', height: 46
          }}>
            <span style={{ color: 'var(--text3)', display: 'flex' }}><Icon name="search" size={18} /></span>
            <input
              type="text"
              value={query}
              aria-label="검색어"
              placeholder="문서, Q&A, 태그 검색"
              onChange={e => setQuery(e.target.value)}
              style={{
                flex: 1, minWidth: 0, border: 'none', background: 'transparent', boxShadow: 'none',
                fontSize: '1rem', color: 'var(--text)', height: '100%'
              }}
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(''); setResults([]) }}
                style={{ color: 'var(--text3)', background: 'none', lineHeight: 0 }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            )}
          </div>
          <button type="submit" className="btn btn-primary" style={{ borderRadius: 100, height: 46, flexShrink: 0 }}>검색</button>
        </div>
      </form>

      {/* Result summary + filter tabs */}
      {!loading && q && (
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          marginBottom: 20, flexWrap: 'wrap', gap: 12, flexDirection: 'column'
        }}>
          <p style={{ color: 'var(--text3)', fontSize: '0.875rem' }}>
            <strong style={{ color: 'var(--text)' }}>"{q}"</strong> 검색 결과{' '}
            <strong style={{ color: 'var(--accent2)' }}>{results.length}건</strong>
          </p>
          <div style={{ display: 'flex', gap: 4 }}>
            {[
              { key: 'all',      label: `전체 ${results.length}` },
              { key: 'document', label: `문서 ${docCount}` },
              { key: 'question', label: `Q&A ${qaCount}` }
            ].map(t => (
              <button className="chip" aria-pressed={filter === t.key}
                key={t.key}
                onClick={() => setFilter(t.key)}
                style={{
                  height: 34, padding: '0 14px', borderRadius: 100,
                  fontSize: '0.8rem', fontWeight: 500,
                  cursor: 'pointer', transition: 'all 0.15s',
                  background: filter === t.key ? 'var(--text)' : '#fff',
                  color: filter === t.key ? '#fff' : 'var(--text2)',
                  border: filter === t.key ? '1px solid var(--text)' : '1px solid var(--border2)'
                }}
              >{t.label}</button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 88 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '80px 24px',
          color: 'var(--text3)'
        }}>
          {q
            ? <>
                <EmptyIcon name="search" />
                <p style={{ fontSize: '1rem', color: 'var(--text2)' }}>"{q}"에 대한 검색 결과가 없습니다</p>
                <p style={{ fontSize: '0.85rem', marginTop: 8 }}>다른 키워드로 검색하거나 문서를 업로드해보세요</p>
                <button
                  className="lift"
                  onClick={() => navigate('/upload')}
                  className="btn btn-primary"
                  style={{ marginTop: 20 }}
                >문서 업로드하기</button>
              </>
            : <p>검색어를 입력하세요</p>
          }
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(item => (
            item.type === 'document'
              ? <DocResult key={item.id} item={item} navigate={navigate} query={q} />
              : <QAResult  key={item.id} item={item} navigate={navigate} query={q} />
          ))}
        </div>
      )}
    </div>
  )
}

function highlight(text = '', keyword = '') {
  if (!keyword || !text) return text
  const idx = text.toLowerCase().indexOf(keyword.toLowerCase())
  if (idx === -1) return text
  return (
    <>
      {text.slice(0, idx)}
      <mark style={{ background: 'var(--brand-soft)', color: 'var(--brand-d)', borderRadius: 3, padding: '0 1px' }}>
        {text.slice(idx, idx + keyword.length)}
      </mark>
      {text.slice(idx + keyword.length)}
    </>
  )
}

function DocResult({ item, navigate, query }) {
  return (
    <button
      className="lift"
      onClick={() => navigate(`/documents/${item.id}`)}
      style={{
        display: 'flex', gap: 16, padding: '16px 20px',
        background: 'var(--bg2)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', textAlign: 'left',
        cursor: 'pointer', transition: 'all 0.15s', width: '100%'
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
      <FileBadge type={item.fileType} size={40} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>
            {highlight(item.title, query)}
          </span>
          <span className="badge badge-blue">{item.category}</span>
        </div>
        {item.description && (
          <p style={{
            fontSize: '0.825rem', color: 'var(--text2)', marginTop: 4,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
          }}>
            {highlight(item.description, query)}
          </p>
        )}
        <div style={{
          display: 'flex', gap: 12, marginTop: 6,
          fontSize: '0.75rem', color: 'var(--text3)'
        }}>
          <Meta icon="file">문서</Meta>
          <Meta icon="user" label="올린 사람">{item.uploader?.name}</Meta>
          <Meta icon="eye" label="조회수">{item.viewCount || 0}</Meta>
          {item.tags?.slice(0, 3).map(t => (
            <span key={t} className="tag" style={{ fontSize: '0.7rem', padding: '0 6px' }}>#{t}</span>
          ))}
        </div>
      </div>
    </button>
  )
}

function QAResult({ item, navigate, query }) {
  const ans = item.answers?.length || 0
  return (
    <button
      className="lift"
      onClick={() => navigate(`/qa/${item.id}`)}
      style={{
        display: 'flex', gap: 16, padding: '16px 20px',
        background: 'var(--bg2)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius)', textAlign: 'left',
        cursor: 'pointer', transition: 'all 0.15s', width: '100%'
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
        width: 40, height: 40, borderRadius: 10, flexShrink: 0,
        background: item.status === 'resolved' ? 'var(--green-bg)' : 'var(--amber-bg)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 0
      }}>
        <span style={{ fontSize: '0.65rem', color: item.status === 'resolved' ? 'var(--green)' : 'var(--amber)', fontWeight: 700 }}>
          답변
        </span>
        <span style={{ fontSize: '1rem', fontWeight: 700, color: item.status === 'resolved' ? 'var(--green)' : 'var(--amber)', lineHeight: 1 }}>
          {ans}
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>
            {highlight(item.title, query)}
          </span>
          {item.status === 'resolved' && <span className="badge badge-green">해결됨</span>}
        </div>
        <p style={{
          fontSize: '0.825rem', color: 'var(--text2)', marginTop: 4,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
        }}>
          {highlight(item.body, query)}
        </p>
        <div style={{
          display: 'flex', gap: 12, marginTop: 6,
          fontSize: '0.75rem', color: 'var(--text3)'
        }}>
          <Meta icon="chat">Q&A</Meta>
          <Meta icon="user" label="질문한 사람">{item.author?.name}</Meta>
        </div>
      </div>
    </button>
  )
}
