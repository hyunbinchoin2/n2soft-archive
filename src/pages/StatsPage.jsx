// src/pages/StatsPage.jsx
import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '../services/firebase'
import { Icon, FileBadge, Meta } from '../components/Icon'

export default function StatsPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats]     = useState(null)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setLoading(true)
    try {
      const [docSnap, qaSnap, userSnap] = await Promise.all([
        getDocs(query(collection(db, 'documents'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'questions'), orderBy('createdAt', 'desc'))),
        getDocs(collection(db, 'allowedUsers'))
      ])

      const docs  = docSnap.docs.map(d => ({ id: d.id, ...d.data() }))
      const qas   = qaSnap.docs.map(d => ({ id: d.id, ...d.data() }))

      // allowedUsers 에서 이메일 → 이름 매핑
      const nameMap = {}
      userSnap.docs.forEach(d => {
        nameMap[d.id] = d.data().name || d.id
      })

      // 이메일로 이름 조회 (없으면 기존 name 필드 사용, 그것도 없으면 이메일)
      const getName = (email, fallbackName) => {
        if (!email) return fallbackName || '알 수 없음'
        return nameMap[email] || fallbackName || email
      }

      // ── 업로드 랭킹 ──────────────────────────────────
      const uploadMap = {}
      docs.forEach(d => {
        const email = d.uploader?.email || ''
        const name  = getName(email, d.uploader?.name)
        if (!uploadMap[email]) uploadMap[email] = { name, email, count: 0 }
        uploadMap[email].count++
        uploadMap[email].name = getName(email, d.uploader?.name)
      })
      const uploadRank = Object.values(uploadMap).sort((a, b) => b.count - a.count)

      // ── 질문 랭킹 ────────────────────────────────────
      const questionMap = {}
      qas.forEach(q => {
        const email = q.author?.email || ''
        const name  = getName(email, q.author?.name)
        if (!questionMap[email]) questionMap[email] = { name, email, count: 0 }
        questionMap[email].count++
        questionMap[email].name = getName(email, q.author?.name)
      })
      const questionRank = Object.values(questionMap).sort((a, b) => b.count - a.count)

      // ── 답변 랭킹 ────────────────────────────────────
      const answerMap = {}
      qas.forEach(q => {
        ;(q.answers || []).forEach(a => {
          const email = a.author?.email || ''
          const name  = getName(email, a.author?.name)
          if (!answerMap[email]) answerMap[email] = { name, email, count: 0 }
          answerMap[email].count++
          answerMap[email].name = getName(email, a.author?.name)
        })
      })
      const answerRank = Object.values(answerMap).sort((a, b) => b.count - a.count)

      // ── 조회수 TOP 문서 ──────────────────────────────
      const topViewed = [...docs]
        .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0))
        .slice(0, 5)

      // ── 종합 활동 랭킹 (업로드 2점 + 질문 1점 + 답변 1점) ──
      const totalMap = {}
      const addScore = (email, fallbackName, score, type) => {
        if (!email) return
        const name = getName(email, fallbackName)
        if (!totalMap[email]) totalMap[email] = { name, email, score: 0, upload: 0, question: 0, answer: 0 }
        totalMap[email].score += score
        totalMap[email][type] += 1
        totalMap[email].name = getName(email, fallbackName)
      }
      docs.forEach(d => addScore(d.uploader?.email, d.uploader?.name, 2, 'upload'))
      qas.forEach(q => {
        addScore(q.author?.email, q.author?.name, 1, 'question')
        ;(q.answers || []).forEach(a => addScore(a.author?.email, a.author?.name, 1, 'answer'))
      })
      const totalRank = Object.values(totalMap).sort((a, b) => b.score - a.score)

      // ── 전체 요약 ────────────────────────────────────
      const summary = {
        totalDocs: docs.length,
        totalQA: qas.length,
        totalAnswers: qas.reduce((acc, q) => acc + (q.answers?.length || 0), 0),
        totalViews: docs.reduce((acc, d) => acc + (d.viewCount || 0), 0),
        totalMembers: new Set([
          ...docs.map(d => d.uploader?.email),
          ...qas.map(q => q.author?.email)
        ].filter(Boolean)).size
      }

      setStats({ uploadRank, questionRank, answerRank, topViewed, totalRank, summary })
    } finally {
      setLoading(false)
    }
  }

  if (loading) return (
    <div className="page-container">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 32 }}>
        {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 88 }} />)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 240 }} />)}
      </div>
    </div>
  )

  if (!stats) return null

  const { uploadRank, questionRank, answerRank, topViewed, totalRank, summary } = stats

  return (
    <div className="page-container">
      {/* 헤더 */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: 4 }}>활동 통계</h1>
        <p style={{ color: 'var(--text3)', fontSize: '0.9rem' }}>아카이브에 문서와 답변을 쌓은 사람들</p>
      </div>

      {/* 요약 */}
      <div className="stats-summary" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 12, marginBottom: 32
      }}>
        {[
          { label: '문서',     value: summary.totalDocs,    icon: 'file' },
          { label: '질문',     value: summary.totalQA,      icon: 'help' },
          { label: '답변',     value: summary.totalAnswers, icon: 'chat' },
          { label: '조회수',   value: summary.totalViews,   icon: 'eye' },
          { label: '기여한 사람', value: summary.totalMembers, icon: 'users' }
        ].map((s, i) => (
          <div key={i} className="card" style={{ padding: '18px 18px 16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text3)', fontSize: '0.85rem', marginBottom: 10 }}>
              <Icon name={s.icon} size={15} />{s.label}
            </div>
            <div style={{ fontSize: '1.7rem', fontWeight: 700, color: 'var(--text)', lineHeight: 1, letterSpacing: '-0.02em' }}>
              <CountUp value={s.value} />
            </div>
          </div>
        ))}
      </div>

      {/* 종합 랭킹 */}
      <div className="card" style={{ marginBottom: 24 }}>
        <SectionHead title="종합 활동 랭킹" desc="업로드 2점, 질문 1점, 답변 1점으로 계산합니다" />
        {totalRank.length === 0 ? <EmptyState /> : (
          <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
            {totalRank.slice(0, 10).map((u, i) => (
              <li key={u.email} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '12px 4px',
                borderTop: i === 0 ? 'none' : '1px solid var(--border)'
              }}>
                <RankMark i={i} />
                <Avatar name={u.name} size={36} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text)' }}>{u.name}</div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text3)', marginTop: 2 }}>
                    <span>업로드 {u.upload}</span><span>질문 {u.question}</span><span>답변 {u.answer}</span>
                  </div>
                </div>
                <div style={{
                  fontWeight: 700, fontSize: '1.05rem', flexShrink: 0,
                  color: i === 0 ? 'var(--brand)' : 'var(--text)'
                }}>
                  {u.score}<span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text3)', marginLeft: 2 }}>점</span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* 항목별 랭킹 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 16, marginBottom: 24
      }}>
        <RankCard title="업로드" desc="문서를 가장 많이 올린 사람" data={uploadRank.slice(0, 5)} unit="개" />
        <RankCard title="질문"   desc="질문을 가장 많이 한 사람"   data={questionRank.slice(0, 5)} unit="건" />
        <RankCard title="답변"   desc="답변을 가장 많이 한 사람"   data={answerRank.slice(0, 5)} unit="개" />
      </div>

      {/* 많이 본 문서 */}
      <div className="card">
        <SectionHead title="많이 본 문서" desc="조회수가 높은 문서 다섯 개" />
        {topViewed.length === 0 ? <EmptyState /> : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {topViewed.map((doc, i) => (
              <button
                className="lift"
                key={doc.id}
                onClick={() => navigate(`/documents/${doc.id}`)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 14px',
                  background: '#fff', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)', textAlign: 'left',
                  cursor: 'pointer', width: '100%'
                }}
              >
                <span style={{ width: 20, textAlign: 'center', flexShrink: 0, fontSize: '0.9rem', fontWeight: 700, color: i === 0 ? 'var(--brand)' : 'var(--text3)' }}>
                  {i + 1}
                </span>
                <FileBadge type={doc.fileType} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontWeight: 500, fontSize: '0.92rem', color: 'var(--text)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
                  }}>{doc.title}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text3)', marginTop: 2 }}>
                    {doc.uploader?.name} · {doc.category}
                  </div>
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text2)', flexShrink: 0 }}>
                  <Meta icon="eye" label="조회수">{(doc.viewCount || 0).toLocaleString()}</Meta>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SectionHead({ title, desc }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{title}</h2>
      <p style={{ fontSize: '0.82rem', color: 'var(--text3)', marginTop: 2 }}>{desc}</p>
    </div>
  )
}

// 순위 표시: 1위는 먹색으로 채움, 2·3위는 테두리, 나머지는 숫자만
function RankMark({ i }) {
  const top = i === 0, podium = i > 0 && i < 3
  return (
    <span aria-label={`${i + 1}위`} style={{
      width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
      display: 'grid', placeItems: 'center',
      fontSize: '0.8rem', fontWeight: 700,
      background: top ? 'var(--text)' : '#fff',
      color: top ? '#fff' : podium ? 'var(--text)' : 'var(--text3)',
      border: `1px solid ${top ? 'var(--text)' : podium ? 'var(--border-strong)' : 'transparent'}`
    }}>{i + 1}</span>
  )
}

function Avatar({ name, size }) {
  return (
    <span aria-hidden="true" style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: 'var(--surface)', color: 'var(--text)',
      display: 'grid', placeItems: 'center',
      fontWeight: 600, fontSize: size * 0.4
    }}>{name?.[0]?.toUpperCase() || '?'}</span>
  )
}

// 숫자가 0부터 올라가며 채워짐 (움직임 줄이기 설정이면 바로 표시)
function CountUp({ value }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || value < 2) { el.textContent = value.toLocaleString(); return }
    let raf, t0
    const step = (t) => {
      if (!t0) t0 = t
      const p = Math.min(1, (t - t0) / 700)
      el.textContent = Math.round(value * (1 - Math.pow(1 - p, 3))).toLocaleString()
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span ref={ref}>{value.toLocaleString()}</span>
}

function RankCard({ title, desc, data, unit }) {
  return (
    <div className="card">
      <SectionHead title={title} desc={desc} />
      {data.length === 0 ? <EmptyState /> : (
        <ol style={{ listStyle: 'none', display: 'flex', flexDirection: 'column' }}>
          {data.map((u, i) => (
            <li key={u.email} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 2px',
              borderTop: i === 0 ? 'none' : '1px solid var(--border)'
            }}>
              <RankMark i={i} />
              <Avatar name={u.name} size={30} />
              <div style={{
                flex: 1, minWidth: 0, fontWeight: 500, fontSize: '0.9rem', color: 'var(--text)',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'
              }}>{u.name}</div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', flexShrink: 0, color: i === 0 ? 'var(--brand)' : 'var(--text)' }}>
                {u.count}<span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text3)', marginLeft: 2 }}>{unit}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text3)', fontSize: '0.85rem' }}>
      아직 쌓인 활동이 없습니다
    </div>
  )
}
