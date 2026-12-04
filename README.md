# N2SOFT Archive

N2SOFT 임직원 전용 내부 지식 아카이브 시스템입니다.  
문서 업로드, 검색, Q&A를 통해 팀의 지식을 체계적으로 관리합니다.

---

## 주요 기능

| 기능 | 설명 |
|------|------|
| 🔐 인증 | **N2 포털(N2 패스) 전용** — 포털에서 아카이브 카드를 눌러야만 들어올 수 있음 |
| 🔍 검색 | Google 스타일 홈 화면 + 문서/Q&A 통합 검색 |
| 📤 업로드 | 파일 업로드 + 업로더 이력 자동 기록 |
| 💬 Q&A | 질문 등록 / 답변 / 채택 기능 |
| 📋 이력 | 문서별 업로드 이력 (누가, 언제) 추적 |

---

## 기술 스택

- **Frontend**: React 18 + Vite + React Router v6
- **Auth**: Firebase Authentication (커스텀 토큰 — 통합 포털 서버 함수가 발급)
- **Database**: Cloud Firestore
- **Storage**: Firebase Storage (파일 원본)
- **Hosting**: GitHub Pages
- **CI/CD**: GitHub Actions

---

## 설치 및 로컬 실행

### 1. 저장소 클론

```bash
git clone https://github.com/YOUR_ORG/n2soft-archive.git
cd n2soft-archive
npm install
```

### 2. Firebase 프로젝트 생성

1. [Firebase Console](https://console.firebase.google.com) 접속
2. **새 프로젝트 생성** → 프로젝트 이름: `n2soft-archive`
3. **Authentication** 시작하기
   - 로그인 방법(Sign-in method)의 제공업체(이메일/비밀번호, Google 등)는 **모두 꺼 둡니다.** 포털이 만든 커스텀 토큰은 제공업체를 켜지 않아도 동작합니다.
4. **Firestore Database** 생성 (프로덕션 모드)
5. **Storage** 활성화
6. **웹 앱 추가** → 설정값 복사

### 3. 환경변수 설정

```bash
cp .env.example .env
```

`.env` 파일을 열고 Firebase 설정값 입력:

```env
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=n2soft-archive.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=n2soft-archive
VITE_FIREBASE_STORAGE_BUCKET=n2soft-archive.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123:web:abc
```

### 4. Firebase Security Rules 설정

**Firestore Rules** (`Firebase Console > Firestore > Rules`):
- `firestore.rules` 파일 내용을 붙여넣고 게시

**Storage Rules** (`Firebase Console > Storage > Rules`):
- `storage.rules` 파일 내용을 붙여넣고 게시

### 5. 로컬 개발 서버 실행

```bash
npm run dev
# http://localhost:5173/n2soft-archive
```

---

## GitHub Pages 배포

### 방법 1: GitHub Actions 자동 배포 (권장)

1. GitHub 저장소 생성 후 코드 Push

2. **GitHub Secrets 등록**  
   `Settings > Secrets and variables > Actions > New repository secret`
   
   아래 6개를 모두 등록:
   ```
   VITE_FIREBASE_API_KEY
   VITE_FIREBASE_AUTH_DOMAIN
   VITE_FIREBASE_PROJECT_ID
   VITE_FIREBASE_STORAGE_BUCKET
   VITE_FIREBASE_MESSAGING_SENDER_ID
   VITE_FIREBASE_APP_ID
   ```

3. **GitHub Pages 설정**  
   `Settings > Pages > Source: GitHub Actions`

4. `main` 브랜치에 Push하면 자동 배포됩니다.

### 방법 2: 수동 배포

```bash
npm run build
# dist/ 폴더를 gh-pages 브랜치에 Push
```

---

## 로그인: N2 포털(N2 패스) 전용

아카이브에는 로그인 화면이 없습니다. 통합 포털(https://portal.n2soft.co.kr)에서 아카이브 카드를 누르면 바로 들어오고, 아카이브 주소로 직접 들어오면 "N2 포털로 가기" 안내만 나옵니다.

**동작 방식**
1. 포털 서버 함수(`sso-ticket`)가 권한을 확인한 뒤, 아카이브 Firebase 프로젝트의 서비스 계정 키로 2분짜리 커스텀 토큰을 만들어 `아카이브주소/#sso=토큰`으로 엽니다.
2. 아카이브는 토큰을 주소에서 바로 지우고 `signInWithCustomToken`으로 로그인합니다. 토큰에는 포털 메일(`n2pass_email`)과 이름(`n2pass_name`)이 들어 있습니다.
3. Firestore·Storage 규칙은 `n2pass_email`이 있는 로그인만 받습니다. 예전 이메일+비밀번호 계정이나 직접 만든 계정으로는 데이터를 볼 수 없습니다.
4. 로그인은 **그 탭에서만** 유지됩니다(세션 저장). 새로고침은 그대로, 탭이나 창을 닫으면 끝나고 다음에는 다시 포털을 거칩니다.

**누가 들어올 수 있나:** 포털 관리 콘솔에서 아카이브 서비스의 접근 권한(부서·개별 직원)으로 정합니다. 처음 들어온 직원은 `allowedUsers`에 일반 권한으로 자동 등록되고, 관리자 권한은 아카이브 관리 화면에서 줍니다.

**처음 연결하기**
1. **기존 로그인 끄기:** Firebase 콘솔 → Authentication → 로그인 방법에서 이메일/비밀번호(와 Google)를 **사용 중지**합니다. 사용자 탭의 예전 계정은 지워도 됩니다.
2. **규칙 게시:** `firestore.rules`를 Firestore 규칙에, `storage.rules`를 Storage 규칙에 붙여 넣고 게시합니다.
3. **관리자 확인:** Firestore 데이터 → `allowedUsers` → **본인 포털 메일(소문자)** 문서의 `role`이 `admin`인지 확인합니다. 없으면 문서를 만들고 `role: "admin"`, `name: "이름"`을 넣습니다.
4. **서비스 계정 키:** 프로젝트 설정 → 서비스 계정 → 새 비공개 키 생성 → JSON 전체를 포털 Supabase → Edge Functions → Secrets에 `SSO_FIREBASE_ARCHIVE`로 넣습니다. 내려받은 파일은 지웁니다.
5. **포털에 등록:** 포털 관리 콘솔 → 서비스에서 아카이브 주소를 등록하고, 로그인 방식 **포털 계정으로 자동 로그인 (N2 패스)**, SSO 대상 이름 **`archive`**로 저장합니다.
6. 이 저장소에 바뀐 파일을 올리면 GitHub Actions가 다시 배포합니다.

포털 주소를 바꾸면 GitHub Secrets에 `VITE_PORTAL_URL`(예: `https://portal.n2soft.co.kr/`)을 넣고 `deploy.yml`의 Build env에 같은 줄을 추가합니다. 넣지 않으면 `https://portal.n2soft.co.kr/`을 씁니다.

---

## vite.config.js 수정 (저장소 이름 변경 시)

```js
// vite.config.js
export default defineConfig({
  base: '/YOUR_REPO_NAME/', // ← 실제 GitHub 저장소 이름으로 변경
})
```

`src/main.jsx`의 `basename`도 동일하게 변경:
```jsx
<BrowserRouter basename="/YOUR_REPO_NAME">
```

---

## 폴더 구조

```
n2soft-archive/
├── .github/workflows/deploy.yml   # GitHub Actions CI/CD
├── public/
│   └── 404.html                   # SPA 라우팅 지원
├── src/
│   ├── contexts/
│   │   └── AuthContext.jsx        # N2 패스 로그인, 사용자 정보
│   ├── pages/
│   │   ├── LoginPage.jsx          # '포털에서 열어 주세요' 안내
│   │   ├── HomePage.jsx           # 메인 검색 홈
│   │   ├── SearchResultsPage.jsx  # 검색 결과
│   │   ├── UploadPage.jsx         # 문서 업로드
│   │   ├── DocumentDetailPage.jsx # 문서 상세 + 이력
│   │   ├── QAPage.jsx             # Q&A 목록
│   │   ├── AskQuestionPage.jsx    # 질문 작성
│   │   └── QuestionDetailPage.jsx # 질문 상세 + 답변
│   ├── services/
│   │   ├── firebase.js            # Firebase 초기화
│   │   └── archiveService.js      # Firestore/Storage CRUD
│   ├── components/
│   │   └── Navbar.jsx             # 네비게이션 바
│   ├── App.jsx                    # 라우팅
│   ├── main.jsx                   # 진입점
│   └── index.css                  # 전역 스타일
├── firestore.rules                # Firestore 보안 규칙
├── storage.rules                  # Storage 보안 규칙
├── .env.example                   # 환경변수 예시
├── vite.config.js
└── package.json
```

---

## 추후 개선 권장 사항

| 기능 | 설명 |
|------|------|
| 전문 검색 | Algolia 또는 Firebase Extension (Search) 연동 |
| 알림 | 새 답변 시 이메일 알림 (Firebase Cloud Functions) |
| 권한 등급 | 관리자 / 일반 직원 역할 분리 |
| 문서 미리보기 | PDF.js로 브라우저 내 미리보기 |
| 북마크 | 개인 즐겨찾기 기능 |
| 통계 대시보드 | 업로드 현황, 인기 문서 등 |

---

## 문의

관리자: admin@n2soft.co.kr
