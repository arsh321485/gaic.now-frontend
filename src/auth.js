const SESSION_KEY = 'gaic.session'
const EMAIL_HASH = 'ff4fa8ae23e4cc618aceffec17bfe561b8d67909dba4e403724897ee4f2f1f4e'
const PASS_HASH = '9e93ab12fa43c6a54eca14ea48ef87d392f9e23166ae8e2989520026e6701bbb'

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

export function isAuthed() {
  return sessionStorage.getItem(SESSION_KEY) === '1'
}

export async function login(email, password) {
  const [emailHash, passHash] = await Promise.all([
    sha256(email.trim().toLowerCase()),
    sha256(password),
  ])
  const ok = sameHash(emailHash, EMAIL_HASH) && sameHash(passHash, PASS_HASH)
  if (ok) sessionStorage.setItem(SESSION_KEY, '1')
  return ok
}
