// src/pages/AdminPage.jsx
import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  collection, getDocs, doc, setDoc, deleteDoc
} from 'firebase/firestore'
import { db } from '../services/firebase'
import { isOnline } from '../hooks/useOnlineStatus'
import { Icon } from '../components/Icon'

export default function AdminPage() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()

  const [users, setUsers]             = useState([])
  const [loading, setLoading]         = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [submitting, setSubmitting]   = useState(false)
  const [message, setMessage]         = useState(null)
  const [activeTab, setActiveTab]     = useState('users')
  const [editingId, setEditingId]     = useState(null)
  const [editingName, setEditingName] = useState('')

  const [form, setForm] = useState({ email: '', name: '', role: 'user' })

  useEffect(() => {
    if (!isAdmin) { navigate('/'); return }
    fetchUsers()
  }, [isAdmin])

  // 온라인 탭일 때 30초마다 자동 새로고침
  useEffect(() => {
    if (activeTab !== 'online') return
    const interval = setInterval(fetchUsers, 30000)
    return () => clearInterval(interval)
  }, [activeTab])

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const snap = await getDocs(collection(db, 'allowedUsers'))
      const list = snap.docs.map(d => ({
        id: d.id,
        email: d.id,
        ...d.data()
      }))
      setUsers(list)
    } catch (err) {
      console.error('fetchUsers error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAddUser = async (e) => {
    e.preventDefault()
    if (!form.email || !form.name) return
    const email = form.email.trim().toLowerCase()   // 포털 메일과 같은 형태(소문자)로 저장
    setSubmitting(true)
    setMessage(null)
    try {
      const existing = users.find(u => u.id === email)
      if (existing) {
        setMessage({ type: 'error', text: '이미 등록된 이메일입니다.' })
        setSubmitting(false)
        return
      }
      await setDoc(doc(db, 'allowedUsers', email), {
        name: form.name, email, role: form.role,
        createdAt: new Date().toISOString(), createdBy: user.email
      })
      setMessage({ type: 'success', text: `${form.name}(${email}) 등록 완료! 이 직원이 N2 포털에서 아카이브를 열면 지정한 권한으로 들어옵니다.` })
      setForm({ email: '', name: '', role: 'user' })
      setShowAddForm(false)
      fetchUsers()
    } catch (err) {
      setMessage({ type: 'error', text: `등록 오류: ${err.message}` })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteUser = async (email, name) => {
    if (!window.confirm(`${name}(${email})을(를) 목록에서 삭제하시겠습니까?\n\n아카이브에 들어올 수 있는지는 N2 포털에서 정합니다. 이 직원이 포털에서 다시 들어오면 일반 권한으로 다시 등록됩니다.`)) return
    try {
      await deleteDoc(doc(db, 'allowedUsers', email))
      setMessage({ type: 'success', text: `${name} 계정이 삭제됐습니다.` })
      fetchUsers()
    } catch (err) {
      setMessage({ type: 'error', text: `삭제 오류 (${err.code}): ${err.message}` })
    }
  }

  const handleRoleChange = async (email, newRole) => {
    try {
      await setDoc(doc(db, 'allowedUsers', email), { role: newRole }, { merge: true })
      setMessage({ type: 'success', text: '권한이 변경됐습니다.' })
      fetchUsers()
    } catch (err) {
      setMessage({ type: 'error', text: `권한 변경 오류: ${err.message}` })
    }
  }

  const startEditName = (u) => {
    setEditingId(u.id)
    setEditingName(u.name || '')
    setMessage(null)
  }

  const handleSaveName = async (email) => {
    if (!editingName.trim()) {
      setMessage({ type: 'error', text: '이름을 입력해주세요.' })
      return
    }
    try {
      await setDoc(doc(db, 'allowedUsers', email), { name: editingName.trim() }, { merge: true })
      setMessage({ type: 'success', text: '이름이 변경됐습니다.' })
      setEditingId(null)
      setEditingName('')
      fetchUsers()
    } catch (err) {
      setMessage({ type: 'error', text: `이름 변경 오류: ${err.message}` })
    }
  }

  const onlineUsers  = users.filter(u => isOnline(u.lastSeen))
  const offlineUsers = users.filter(u => !isOnline(u.lastSeen))

  const formatLastSeen = (lastSeen) => {
    if (!lastSeen) return '접속 기록 없음'
    const ts = lastSeen?.toDate ? lastSeen.toDate() : new Date(lastSeen)
    const diff = Date.now() - ts.getTime()
    const min  = Math.floor(diff / 60000)
    const hour = Math.floor(diff / 3600000)
    const day  = Math.floor(diff / 86400000)
    if (min < 1)   return '방금 전'
    if (min < 60)  return `${min}분 전`
    if (hour < 24) return `${hour}시간 전`
    return `${day}일 전`
  }

  if (!isAdmin) return null

  return (
    <div className="page-container" style={{ maxWidth: 760 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: 4 }}>관리자 페이지</h1>
          <p style={{ color: 'var(--text3)', fontSize: '0.9rem' }}>사용자 접근 권한을 관리합니다</p>
        </div>
      </div>

      {/* 탭 */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, flexWrap: 'wrap' }}>
        {[
          { key: 'users',  label: `사용자 목록 (${users.length})` },
          { key: 'online', label: `온라인 현황`, badge: onlineUsers.length },
          { key: 'guide',  label: '신규 사용자 추가 방법' }
        ].map(t => (
          <button className="chip" aria-pressed={activeTab === t.key} key={t.key} onClick={() => { setActiveTab(t.key); if (t.key === 'online') fetchUsers() }} style={{
            padding: '7px 16px', borderRadius: 8, fontSize: '0.875rem',
            fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s',
            display: 'flex', alignItems: 'center', gap: 6,
            background: activeTab === t.key ? 'var(--text)' : '#fff',
            color: activeTab === t.key ? '#fff' : 'var(--text2)',
            border: activeTab === t.key ? '1px solid var(--text)' : '1px solid var(--border2)'
          }}>
            {t.label}
            {t.badge > 0 && (
              <span style={{
                background: 'var(--green)', color: '#fff',
                borderRadius: 100, padding: '1px 7px',
                fontSize: '0.7rem', fontWeight: 700
              }}>{t.badge}</span>
            )}
          </button>
        ))}
      </div>

      {/* 메시지 */}
      {message && (
        <div style={{
          background: message.type === 'success' ? 'var(--green-bg)' : 'var(--red-bg)',
          border: `1px solid ${message.type === 'success' ? '#cfe6d6' : '#f1cdc9'}`,
          borderRadius: 'var(--radius)', padding: '12px 16px',
          color: message.type === 'success' ? 'var(--green)' : 'var(--red)',
          fontSize: '0.875rem', marginBottom: 20, lineHeight: 1.6
        }}>{message.text}</div>
      )}

      {/* ── 사용자 목록 탭 ── */}
      {activeTab === 'users' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button onClick={() => { setShowAddForm(v => !v); setMessage(null) }} className="btn btn-primary">
              {showAddForm ? '취소' : '+ 사용자 추가'}
            </button>
          </div>

          {showAddForm && (
            <div className="card" style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 6 }}>접근 권한 등록</h2>
              <p style={{ fontSize: '0.8rem', color: 'var(--text3)', marginBottom: 16, lineHeight: 1.6 }}>
                미리 이름과 권한을 정해 둘 때 씁니다. 등록하지 않아도 <strong style={{ color: 'var(--amber)' }}>N2 포털</strong>에서
                아카이브를 열면 일반 권한으로 자동 등록됩니다. 이메일은 포털 계정과 같은 회사 메일로 넣으세요.
              </p>
              <form onSubmit={handleAddUser} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text3)', marginBottom: 6 }}>이름 *</label>
                    <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                      placeholder="홍길동" style={{ width: '100%', padding: '10px 14px' }} required />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text3)', marginBottom: 6 }}>이메일 *</label>
                    <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                      placeholder="hong@example.com" style={{ width: '100%', padding: '10px 14px' }} required />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text3)', marginBottom: 6 }}>권한</label>
                  <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                    style={{ padding: '10px 14px', cursor: 'pointer', borderRadius: 'var(--radius)', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)' }}>
                    <option value="user">일반 사용자</option>
                    <option value="admin">관리자</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowAddForm(false)} className="btn btn-ghost">취소</button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? '등록 중...' : '권한 등록'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 72 }} />)}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {users.map(u => (
                <div key={u.id} className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: u.role === 'admin' ? 'var(--amber-bg)' : 'var(--accent-bg)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, fontSize: '1rem',
                        color: u.role === 'admin' ? 'var(--amber)' : 'var(--accent2)'
                      }}>
                        {u.name?.[0]?.toUpperCase() || '?'}
                      </div>
                      {/* 온라인 표시 점 */}
                      <div style={{
                        position: 'absolute', bottom: 1, right: 1,
                        width: 10, height: 10, borderRadius: '50%',
                        background: isOnline(u.lastSeen) ? 'var(--green)' : 'var(--text3)',
                        border: '2px solid var(--bg2)'
                      }} />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      {editingId === u.id ? (
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <input type="text" value={editingName} onChange={e => setEditingName(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') handleSaveName(u.id)
                              if (e.key === 'Escape') { setEditingId(null); setEditingName('') }
                            }}
                            style={{ padding: '5px 10px', fontSize: '0.875rem', borderRadius: 6, width: 140 }} autoFocus />
                          <button onClick={() => handleSaveName(u.id)} className="btn btn-primary"
                            style={{ fontSize: '0.78rem', padding: '5px 12px' }}>저장</button>
                          <button onClick={() => { setEditingId(null); setEditingName('') }} className="btn btn-ghost"
                            style={{ fontSize: '0.78rem', padding: '5px 10px' }}>취소</button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>{u.name}</span>
                          <span className={`badge ${u.role === 'admin' ? 'badge-amber' : 'badge-blue'}`}>
                            {u.role === 'admin' ? '관리자' : '일반'}
                          </span>
                          {u.id === user?.email && <span className="badge badge-green">나</span>}
                          <button onClick={() => startEditName(u)} style={{
                            fontSize: '0.75rem', color: 'var(--text3)', background: 'none', cursor: 'pointer',
                            padding: '2px 6px', borderRadius: 4, border: '1px solid var(--border)', transition: 'all 0.15s'
                          }}
                            onMouseEnter={e => { e.currentTarget.style.color = 'var(--text)'; e.currentTarget.style.borderColor = 'var(--border2)' }}
                            onMouseLeave={e => { e.currentTarget.style.color = 'var(--text3)'; e.currentTarget.style.borderColor = 'var(--border)' }}
                          ><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icon name="edit" size={12} />이름 변경</span></button>
                        </div>
                      )}
                      <div style={{ fontSize: '0.8rem', color: 'var(--text3)', marginTop: 4, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <span>{u.id}</span>
                        <span style={{ color: isOnline(u.lastSeen) ? 'var(--green)' : 'var(--text3)' }}>
                          {isOnline(u.lastSeen) ? '● 온라인' : `○ ${formatLastSeen(u.lastSeen)}`}
                        </span>
                      </div>
                    </div>

                    {u.id !== user?.email && editingId !== u.id && (
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                        <select value={u.role || 'user'} onChange={e => handleRoleChange(u.id, e.target.value)}
                          style={{ padding: '5px 10px', fontSize: '0.78rem', borderRadius: 6, cursor: 'pointer', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text2)' }}>
                          <option value="user">일반</option>
                          <option value="admin">관리자</option>
                        </select>
                        <button onClick={() => handleDeleteUser(u.id, u.name)} className="btn btn-danger"
                          style={{ fontSize: '0.78rem', padding: '5px 10px' }}>삭제</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── 온라인 현황 탭 ── */}
      {activeTab === 'online' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text3)' }}>
              5분 이내 활동 기준 · 30초마다 자동 갱신
            </p>
            <button onClick={fetchUsers} className="btn btn-ghost" style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
              <Icon name="refresh" size={14} />새로고침
            </button>
          </div>

          {/* 온라인 사용자 */}
          <div style={{ marginBottom: 24 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12
            }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)' }} />
              <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--green)' }}>
                온라인 {onlineUsers.length}명
              </h2>
            </div>

            {onlineUsers.length === 0 ? (
              <div style={{
                padding: '20px', textAlign: 'center',
                color: 'var(--text3)', fontSize: '0.875rem',
                background: 'var(--surface)', borderRadius: 'var(--radius)',
                border: '1px dashed var(--border)'
              }}>현재 접속 중인 사용자가 없습니다</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {onlineUsers.map(u => (
                  <div key={u.id} style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '12px 16px',
                    background: '#f6fbf7',
                    border: '1px solid #cfe6d6',
                    borderRadius: 'var(--radius)'
                  }}>
                    <div style={{ position: 'relative' }}>
                      <div style={{
                        width: 40, height: 40, borderRadius: '50%',
                        background: 'var(--green-bg)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontWeight: 700, color: 'var(--green)'
                      }}>{u.name?.[0]?.toUpperCase() || '?'}</div>
                      <div style={{
                        position: 'absolute', bottom: 1, right: 1,
                        width: 10, height: 10, borderRadius: '50%',
                        background: 'var(--green)', border: '2px solid var(--bg2)'
                      }} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                        {u.name}
                        <span className={`badge ${u.role === 'admin' ? 'badge-amber' : 'badge-green'}`}>
                          {u.role === 'admin' ? '관리자' : '일반'}
                        </span>
                        {u.id === user?.email && <span className="badge badge-blue">나</span>}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--green)', marginTop: 2 }}>
                        ● 접속 중 · {formatLastSeen(u.lastSeen)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 오프라인 사용자 */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--text3)' }} />
              <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text3)' }}>
                오프라인 {offlineUsers.length}명
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {offlineUsers.map(u => (
                <div key={u.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 16px',
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius)', opacity: 0.7
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: 'var(--surface2)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, color: 'var(--text3)', fontSize: '0.9rem'
                  }}>{u.name?.[0]?.toUpperCase() || '?'}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text2)' }}>{u.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginTop: 1 }}>
                      마지막 접속: {formatLastSeen(u.lastSeen)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── 가이드 탭 ── */}
      {activeTab === 'guide' && (
        <div className="card">
          <h2 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 20 }}>신규 사용자 추가 방법</h2>
          {[
            { step: '1', title: 'N2 포털에서 계정 발급', content: '포털 관리 콘솔 → 계정에서 직원의 회사 메일로 계정을 발급합니다. 아카이브는 비밀번호가 없고, 포털 계정으로만 들어옵니다.' },
            { step: '2', title: 'N2 포털에서 아카이브 권한 주기', content: '포털 관리 콘솔 → 서비스 → 아카이브의 접근 권한에 그 직원의 부서(또는 전체 직원)가 들어 있으면 포털에 아카이브 카드가 보입니다.' },
            { step: '3', title: '직원이 포털에서 아카이브 열기', content: '포털의 아카이브 카드를 누르면 바로 들어옵니다. 처음 들어오면 이 목록에 일반 권한으로 자동 등록됩니다.' },
            { step: '4', title: '(필요하면) 관리자 권한 주기', content: '"사용자 목록" 탭에서 권한을 "관리자"로 바꿉니다. 미리 "+ 사용자 추가"로 등록해 두어도 됩니다.' }
          ].map((item, i) => (
            <div key={i} style={{
              display: 'flex', gap: 14,
              marginBottom: i < 3 ? 20 : 0, paddingBottom: i < 3 ? 20 : 0,
              borderBottom: i < 3 ? '1px solid var(--border)' : 'none'
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                background: 'var(--accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 700, fontSize: '0.8rem', color: 'var(--accent2)'
              }}>{item.step}</div>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 4 }}>{item.title}</div>
                <div style={{ fontSize: '0.825rem', color: 'var(--text2)', lineHeight: 1.6 }}>{item.content}</div>
              </div>
            </div>
          ))}
          <div style={{
            marginTop: 20, padding: '14px 16px',
            background: 'var(--amber-bg)', border: '1px solid #efdcae',
            borderRadius: 'var(--radius)', fontSize: '0.825rem', color: 'var(--amber)', lineHeight: 1.6
          }}>
            아카이브 주소로 직접 들어오면 로그인할 수 없습니다. 항상 N2 포털에서 아카이브 카드를 눌러 들어옵니다. 들어올 수 있는 사람은 포털의 아카이브 접근 권한으로 정합니다.
          </div>
        </div>
      )}
    </div>
  )
}
