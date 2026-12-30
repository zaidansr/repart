const enc = new TextEncoder()

export const PBKDF2_ITERATIONS = 100000
export const SESSION_TTL = 30 * 86400000
export const DUMMY_SALT = '00112233445566778899aabbccddeeff'
export const DUMMY_HASH = '0'.repeat(64)

export function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return out
}

export function randomHex(byteLength = 32) {
  const bytes = new Uint8Array(byteLength)
  crypto.getRandomValues(bytes)
  return toHex(bytes)
}

export async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(text))
  return toHex(new Uint8Array(digest))
}

export async function hashPassword(password, saltHex = randomHex(16)) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: fromHex(saltHex),
      iterations: PBKDF2_ITERATIONS,
    },
    key,
    256,
  )
  return { salt: saltHex, hash: toHex(new Uint8Array(bits)) }
}

export function constantTimeEqual(aHex, bHex) {
  if (typeof aHex !== 'string' || typeof bHex !== 'string' || aHex.length !== bHex.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < aHex.length; i++) {
    diff |= aHex.charCodeAt(i) ^ bHex.charCodeAt(i)
  }
  return diff === 0
}

export async function verifyPassword(password, saltHex, expectedHashHex) {
  const { hash } = await hashPassword(password, saltHex)
  return constantTimeEqual(hash, expectedHashHex)
}

export function generateSessionToken() {
  return 's_' + randomHex(32)
}

export function hashSessionToken(token) {
  return sha256Hex('repart-session/' + token)
}
