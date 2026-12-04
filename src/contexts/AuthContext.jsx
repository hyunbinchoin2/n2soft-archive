// src/contexts/AuthContext.jsx
// 로그인은 통합 포털(N2 패스)로만 합니다.
//  - 포털에서 아카이브 카드를 누르면 https://.../n2soft-archive/#sso=토큰 으로 열립니다.
//  - 토큰은 포털 서버 함수가 만든 Firebase 커스텀 토큰이고, 포털 메일(n2pass_email)이 들어 있습니다.
//  - 아카이브 주소로 직접 들어오면 로그인할 수 없고, 포털로 안내합니다.
//  - 로그인은 그 탭에서만 유지됩니다(새로고침은 유지, 새 탭·창을 닫으면 끝). 새로 들어올 때마다 포털을 거칩니다.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import {
  signInWithCustomToken,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence
} from 'firebase/auth'
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { auth, db } from '../services/firebase'

export const PORTAL_URL = import.meta.env.VITE_PORTAL_URL || 'https://portal.n2soft.co.kr/'

// 라우터가 주소를 바꾸기 전에 토큰을 꺼내고 주소에서 지웁니다.
const SSO_TOKEN = (() => {
  const m = window.location.hash.match(/^#sso=([A-Za-z0-9_.-]+)$/)
  if (!m) return null
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
  return m[1]
})()

// 이미 열린 탭으로 포털 링크가 들어오면(주소의 #sso=만 바뀜) 새로 읽어 그 토큰으로 로그인합니다.
window.addEventListener('hashchange', () => {
  if (/^#sso=/.test(window.location.hash)) window.location.reload()
})

const AuthContext = createContext(null)

// 글·답변·댓글의 작성자가 나인지: 예전 글(비밀번호 로그인 시절 uid)도 메일로 알아봅니다.
export function isMine(user, person) {
  if (!user || !person) return false
  if (person.uid && person.uid === user.uid) return true
  return !!person.email && String(person.email).toLowerCase() === user.email
}

function ssoMessage(err) {
  switch (err?.code) {
    case 'auth/invalid-custom-token':
      return 'N2 패스 로그인 정보가 올바르지 않거나 만료되었습니다. 포털에서 다시 열어 주세요.'
    case 'auth/custom-token-mismatch':
      return 'N2 패스 설정이 이 아카이브의 Firebase 프로젝트와 맞지 않습니다. 포털 관리자에게 알려 주세요.'
    case 'auth/network-request-failed':
      return '네트워크에 연결하지 못했습니다. 포털에서 다시 열어 주세요.'
    default:
      return `N2 패스로 로그인하지 못했습니다. (${err?.code || err?.message || '알 수 없는 오류'})`
  }
}

async function loadProfile(email, name) {
  const ref = doc(db, 'allowedUsers', email)
  const snap = await getDoc(ref)
  if (snap.exists()) return { email, ...snap.data() }
  // 처음 들어온 직원: 이름만 등록합니다. 역할(관리자)은 관리 화면에서 관리자가 정합니다.
  const profile = { email, name, createdAt: new Date().toISOString() }
  await setDoc(ref, profile, { merge: true })
  return profile
}

export function AuthProvider({ children }) {
  const [user, setUser]           = useState(null)  // { uid, email, displayName, photoURL }
  const [userInfo, setUserInfo]   = useState(null)  // allowedUsers 문서 (name, role 등)
  const [loading, setLoading]     = useState(true)
  const [authError, setAuthError] = useState(null)
  const signingIn = useRef(!!SSO_TOKEN)

  useEffect(() => {
    let alive = true
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (signingIn.current) return              // N2 패스 로그인 중
        if (alive) { setUser(null); setUserInfo(null); setLoading(false) }
        return
      }
      try {
        const { claims } = await fbUser.getIdTokenResult()
        const email = String(claims.n2pass_email || '').toLowerCase()
        if (!email) {
          // 예전 비밀번호 로그인 등 포털을 거치지 않은 로그인은 받지 않습니다.
          await signOut(auth)
          if (alive) setAuthError('아카이브는 N2 포털을 통해서만 들어올 수 있습니다.')
          return
        }
        const name = String(claims.n2pass_name || email)
        const info = await loadProfile(email, name)
        if (!alive || auth.currentUser !== fbUser) return
        setUser({ uid: fbUser.uid, email, displayName: info.name || name, photoURL: null })
        setUserInfo(info)
        setAuthError(null)
      } catch (err) {
        if (alive) setAuthError('사용자 정보를 불러오지 못했습니다. 포털에서 다시 열어 주세요. (' + (err?.code || err?.message) + ')')
        await signOut(auth).catch(() => {})
      } finally {
        if (alive && auth.currentUser === fbUser) setLoading(false)
      }
    })

    ;(async () => {
      try { await setPersistence(auth, browserSessionPersistence) } catch { /* 지원하지 않는 브라우저면 기본값 */ }
      if (!SSO_TOKEN) return
      try {
        await signInWithCustomToken(auth, SSO_TOKEN)
      } catch (err) {
        if (alive) { setAuthError(ssoMessage(err)); setLoading(false) }
      } finally {
        signingIn.current = false
        if (alive && !auth.currentUser) setLoading(false)
      }
    })()

    return () => { alive = false; unsubscribe() }
  }, [])

  const logout = async () => {
    await signOut(auth)
    setUser(null)
    setUserInfo(null)
  }

  const isAdmin = userInfo?.role === 'admin'

  const value = {
    user, userInfo, loading, authError,
    logout,
    isAuthenticated: !!user,
    isAdmin
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
