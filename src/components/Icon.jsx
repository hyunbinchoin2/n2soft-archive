// src/components/Icon.jsx
// 이모지 대신 쓰는 선 아이콘과 파일 종류 표시. 글자색(currentColor)을 따릅니다.

const PATHS = {
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" /></>,
  box: <><path d="M21 8l-9-5-9 5v8l9 5 9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
  download: <><path d="M12 4v11M7 10l5 5 5-5M4 20h16" /></>,
  upload: <><path d="M12 20V9M7 14l5-5 5 5M4 4h16" /></>,
  chat: <><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  folder: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></>,
  file: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /></>,
  check: <><path d="M5 12.5l4.5 4.5L19 7.5" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4" /></>,
  alert: <><path d="M12 9v4M12 17h.01" /><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></>,
  bulb: <><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01" /></>,
  trend: <><path d="M3 17l6-6 4 4 8-8M15 7h6v6" /></>,
  chevron: <><path d="M9 6l6 6-6 6" /></>,
  logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></>
}

export function Icon({ name, size = 16, style, className }) {
  return (
    <svg className={'ic' + (className ? ' ' + className : '')} width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" style={style}>
      {PATHS[name] || PATHS.file}
    </svg>
  )
}

// 파일 종류: 그림 대신 확장자를 작은 표로 보여 줍니다.
const KIND = {
  pdf: ['PDF', 'var(--brand)'], doc: ['DOC', '#2b5797'], docx: ['DOC', '#2b5797'], hwp: ['HWP', '#2b5797'],
  xls: ['XLS', '#2f7a4a'], xlsx: ['XLS', '#2f7a4a'], csv: ['CSV', '#2f7a4a'],
  ppt: ['PPT', '#b4532a'], pptx: ['PPT', '#b4532a'],
  png: ['IMG', '#5d4a96'], jpg: ['IMG', '#5d4a96'], jpeg: ['IMG', '#5d4a96'], gif: ['IMG', '#5d4a96'], svg: ['IMG', '#5d4a96'],
  mp4: ['MP4', 'var(--text2)'], mp3: ['MP3', 'var(--text2)'], zip: ['ZIP', 'var(--text2)'], txt: ['TXT', 'var(--text2)'], text: ['글', 'var(--text2)']
}

export function FileBadge({ type, size = 40 }) {
  const [label, color] = KIND[String(type || '').toLowerCase()] || [String(type || '파일').slice(0, 4).toUpperCase(), 'var(--text2)']
  return (
    <span className="file-badge" aria-hidden="true" style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.27)), color }}>
      {label}
    </span>
  )
}

// 목록 줄 아래의 작은 정보 (작성자, 조회수 등)
export function Meta({ icon, label, children }) {
  return (
    <span title={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
      <Icon name={icon} size={13} />
      {label && <span className="sr-only">{label} </span>}
      {children}
    </span>
  )
}

// 빈 화면 위의 아이콘
export function EmptyIcon({ name }) {
  return (
    <span aria-hidden="true" style={{
      width: 56, height: 56, borderRadius: 16, marginBottom: 16,
      background: 'var(--surface)', color: 'var(--text2)',
      display: 'inline-grid', placeItems: 'center'
    }}><Icon name={name} size={24} /></span>
  )
}
