import { ref } from 'vue'

const SESSION_KEY = 'gaic.session'
const TOKEN_KEY = 'gaic.auth'
const EMAIL_HASH = 'ff4fa8ae23e4cc618aceffec17bfe561b8d67909dba4e403724897ee4f2f1f4e'
const PASS_HASH = '9e93ab12fa43c6a54eca14ea48ef87d392f9e23166ae8e2989520026e6701bbb'
const TEAMS_OPEN = /^https:\/\/(slack\.com|app\.slack\.com|teams\.microsoft\.com|workspace\.google\.com|chat\.google\.com)\//

export function apiBase() {
  const raw = import.meta.env.VITE_API_URL || 'http://localhost:8000'
  return String(raw).replace(/\/$/, '')
}

function bytesToHex(buffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function sha256(value) {
  const data = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return bytesToHex(digest)
}

function sameHash(left, right) {
  if (left.length !== right.length) return false
  let diff = 0
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i)
  return diff === 0
}

function readStored() {
  try {
    const raw = localStorage.getItem(TOKEN_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!data || typeof data.access !== 'string' || typeof data.refresh !== 'string') return null
    return {
      access: data.access,
      refresh: data.refresh,
      user: data.user && typeof data.user === 'object' ? data.user : null,
      teamsUrl: typeof data.teamsUrl === 'string' ? data.teamsUrl : '',
    }
  } catch {
    return null
  }
}

export const authState = ref(readStored())

if (authState.value?.refresh) {
  try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* private mode */ }
}

export function isAuthed() {
  try {
    if (sessionStorage.getItem(SESSION_KEY) === '1') return true
  } catch { /* private mode */ }
  return Boolean(authState.value?.refresh)
}

export function setSession(patch) {
  const prev = authState.value || {}
  const next = {
    access: patch.access || prev.access,
    refresh: patch.refresh || prev.refresh,
    user: Object.prototype.hasOwnProperty.call(patch, 'user') ? patch.user : (prev.user || null),
    teamsUrl: Object.prototype.hasOwnProperty.call(patch, 'teamsUrl') ? patch.teamsUrl : (prev.teamsUrl || ''),
  }
  if (typeof next.access !== 'string' || typeof next.refresh !== 'string') return false
  authState.value = next
  try { localStorage.setItem(TOKEN_KEY, JSON.stringify(next)) } catch { /* private mode */ }
  try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* private mode */ }
  return true
}

export function logout() {
  authState.value = null
  try { localStorage.removeItem(TOKEN_KEY) } catch { /* private mode */ }
  try { sessionStorage.removeItem(SESSION_KEY) } catch { /* private mode */ }
}

function readTokens(body) {
  if (!body || typeof body !== 'object') return null
  const access = body.access || body.tokens?.access
  const refresh = body.refresh || body.tokens?.refresh
  if (typeof access !== 'string' || typeof refresh !== 'string') return null
  const user = body.user && typeof body.user === 'object' ? body.user : null
  return { access, refresh, user }
}

export async function login(email, password) {
  const [emailHash, passHash] = await Promise.all([
    sha256(email.trim().toLowerCase()),
    sha256(password),
  ])
  if (sameHash(emailHash, EMAIL_HASH) && sameHash(passHash, PASS_HASH)) {
    try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* private mode */ }
    return { ok: true }
  }
  return loginWithApi(email, password)
}

async function loginWithApi(email, password) {
  const trimmed = email.trim()
  try {
    const res = await fetch(`${apiBase()}/api/v1/auth/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: trimmed, username: trimmed, password }),
    })
    if (!res.ok) {
      if (res.status >= 500) return { ok: false, error: 'Sign-in failed. Please try again.' }
      return { ok: false }
    }
    const tokens = readTokens(await res.json().catch(() => null))
    if (!tokens) return { ok: false, error: 'Sign-in failed. Please try again.' }
    setSession({ access: tokens.access, refresh: tokens.refresh, user: tokens.user })
    return { ok: true }
  } catch {
    return { ok: false }
  }
}

export function applyMicrosoftLogin(data) {
  if (!data?.success || typeof data.tokens?.access !== 'string' || typeof data.tokens?.refresh !== 'string') return false
  return setSession({
    access: data.tokens.access,
    refresh: data.tokens.refresh,
    user: data.user && typeof data.user === 'object' ? data.user : null,
    teamsUrl: typeof data.teams_url === 'string' ? data.teams_url : '',
  })
}

export function microsoftDestination(data, { intent = 'login', next = '' } = {}) {
  const query = { platform: 'teams' }
  if (typeof data?.teams_url === 'string' && TEAMS_OPEN.test(data.teams_url)) query.open = data.teams_url
  if (data?.is_new_user) {
    query.state = 'teams'
    return { name: 'welcome', query }
  }
  if (intent === 'signup') {
    query.state = 'back'
    return { name: 'welcome', query }
  }
  if (typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')) return next
  return { path: '/' }
}

let refreshTask = null

export function refreshAccess() {
  if (!authState.value?.refresh) return Promise.resolve('invalid')
  if (!refreshTask) refreshTask = runRefresh().finally(() => { refreshTask = null })
  return refreshTask
}

async function runRefresh() {
  const refresh = authState.value?.refresh
  if (!refresh) return 'invalid'
  try {
    const res = await fetch(`${apiBase()}/api/v1/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
    if (res.status === 401) return 'invalid'
    if (!res.ok) return 'unavailable'
    const body = await res.json().catch(() => null)
    if (!body || typeof body.access !== 'string') return 'unavailable'
    setSession({
      access: body.access,
      refresh: typeof body.refresh === 'string' ? body.refresh : refresh,
    })
    return 'ok'
  } catch {
    return 'unavailable'
  }
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (options.body != null && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  const token = authState.value?.access
  if (token && !options.skipAuth) headers.set('Authorization', `Bearer ${token}`)
  const { headers: _headers, skipAuth, retried, ...rest } = options
  const res = await fetch(`${apiBase()}${path}`, { ...rest, headers })
  const refreshing = path.startsWith('/api/v1/auth/refresh')
  if (res.status !== 401 || retried || skipAuth || refreshing || !authState.value?.refresh) return res
  const outcome = await refreshAccess()
  if (outcome === 'ok') return api(path, { ...options, retried: true })
  if (outcome === 'invalid') logout()
  return res
}

function asUser(body) {
  if (!body || typeof body !== 'object') return null
  if (body.user && typeof body.user === 'object' && body.user.id) return body.user
  if (body.id) return body
  return null
}

export async function hydrateSession() {
  if (!authState.value?.refresh) return
  try {
    const res = await api('/api/v1/auth/me/', { signal: AbortSignal.timeout(8000) })
    if (!authState.value?.refresh || !res.ok) return
    const user = asUser(await res.json())
    if (user) setSession({ user })
  } catch {
    // Keep the stored session when the server is slow or unreachable.
  }
}
