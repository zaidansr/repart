import { type Library, type Listing, type User } from './model'
export const base = import.meta.env.DEV
  ? 'http://127.0.0.1:8791/v2'
  : 'https://repart-board.osmo-acks.workers.dev/v2'
export const tokenName = 'repart-guest-v2'
export const sessionName = 'repart-session-v1'
export const photoUrl = (l: Listing) => base + '/photos/' + l.id + '?v=' + l.updated

export function sessionToken() {
  try {
    const saved = localStorage.getItem(sessionName)
    return saved && /^s_[a-f0-9]{64}$/.test(saved) ? saved : ''
  } catch {
    return ''
  }
}

export function setSessionToken(value: string) {
  if (!/^s_[a-f0-9]{64}$/.test(value)) throw Error('Invalid session token.')
  localStorage.setItem(sessionName, value)
}

export function clearSessionToken() {
  try {
    localStorage.removeItem(sessionName)
  } catch {
    // Ignore storage errors if browser storage is restricted.
  }
}

export function guestToken() {
  try {
    const saved = localStorage.getItem(tokenName)
    if (saved && /^[a-f0-9]{64}$/.test(saved)) return saved
    const value = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('')
    localStorage.setItem(tokenName, value)
    return value
  } catch {
    return ''
  }
}

export function token() {
  return sessionToken() || guestToken()
}

export const dataKey = (key: string) => 'repart-library-' + key.slice(0, 16)
export const userDataKey = (userId: string) => 'repart-library-' + userId

export function restore(value: string) {
  if (!/^[a-f0-9]{64}$/.test(value)) throw Error('Check the access key in your backup.')
  clearSessionToken()
  localStorage.setItem(tokenName, value)
}

export async function api<T>(
  action: string,
  data: object = {},
  key = token(),
  extraHeaders?: Record<string, string>,
): Promise<T> {
  if (!key && !['browse', 'read', 'me', 'login', 'register', 'forumList', 'forumRead'].includes(action))
    throw Error('Sign in or enable site storage so you can return to your posts and messages.')
  let r: Response
  try {
    r = await fetch(base, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
        ...(extraHeaders || {}),
      },
      body: JSON.stringify({ ...data, action }),
      signal: AbortSignal.timeout(14000),
    })
  } catch {
    throw Error('Couldn’t reach the exchange. Check your connection and try again.')
  }
  const json = await r.json().catch(() => null)
  if (r.status === 401 && sessionToken() && json?.error?.includes('session has expired')) {
    clearSessionToken()
  }
  if (!r.ok || !json)
    throw Error(json?.error || 'The exchange is temporarily unavailable. Try again soon.')
  return json as T
}

export async function fetchMe() {
  const res = await api<{ user: User | null; expired?: boolean }>('me')
  if (res.expired) clearSessionToken()
  return res.user
}

export async function loginAccount(identifier: string, password: string) {
  return api<{ token: string; user: User }>('login', { identifier, password }, '')
}

export async function registerAccount(payload: {
  username: string
  password: string
  displayName?: string
  email?: string
}) {
  const guest = guestToken()
  return api<{ token: string; user: User; migrated: boolean }>(
    'register',
    payload,
    '',
    guest ? { 'X-Guest-Key': guest } : undefined,
  )
}

export async function logoutAccount() {
  const s = sessionToken()
  if (s) {
    try {
      await api('logout', {}, s)
    } catch {
      // Clear local session even if server call fails or session already expired.
    }
  }
  clearSessionToken()
}

export async function logoutOtherDevices() {
  return api<{ ok: boolean }>('logoutAll', { keepCurrent: true })
}

export async function updateProfile(displayName: string, email: string) {
  return api<{ user: User }>('updateProfile', { displayName, email })
}

export async function changePassword(currentPassword: string, newPassword: string) {
  return api<{ ok: boolean }>('changePassword', { currentPassword, newPassword })
}

export async function deleteAccount(password: string, confirm: string) {
  return api<{ deleted: boolean }>('deleteAccount', { password, confirm })
}

export async function getCloudLibrary() {
  return api<{ library: Library | null; updated: number }>('getLibrary')
}

export async function saveCloudLibrary(library: Library) {
  return api<{ updated: number }>('saveLibrary', { library })
}

export async function browse(country?: string) {
  const list: Listing[] = []
  let cursor: unknown
  do {
    const res = await api<{ list: Listing[]; cursor: unknown }>('browse', { cursor, country })
    list.push(...res.list)
    cursor = res.cursor
  } while (cursor)
  return list
}

function normalizeJpeg(base64: string) {
  const raw = atob(base64)
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0))
  if (
    bytes.length < 4 ||
    bytes[0] !== 0xff ||
    bytes[1] !== 0xd8 ||
    bytes[bytes.length - 2] !== 0xff ||
    bytes[bytes.length - 1] !== 0xd9
  )
    return base64
  const chunks: Uint8Array[] = [bytes.subarray(0, 2)]
  let i = 2,
    total = 2
  while (i < bytes.length - 2) {
    if (bytes[i] !== 0xff) return base64
    const marker = bytes[i + 1],
      n = (bytes[i + 2] << 8) | bytes[i + 3]
    if (n < 2 || i + 2 + n > bytes.length - 2) return base64
    if (marker === 0xda) {
      const tail = bytes.subarray(i)
      chunks.push(tail)
      total += tail.length
      const out = new Uint8Array(total)
      let offset = 0
      for (const c of chunks) {
        out.set(c, offset)
        offset += c.length
      }
      let bin = ''
      for (let j = 0; j < out.length; j += 8192)
        bin += String.fromCharCode(...out.subarray(j, j + 8192))
      return btoa(bin)
    }
    const drop = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe || (marker === 0xe0 && n !== 16)
    if (!drop) {
      chunks.push(bytes.subarray(i, i + 2 + n))
      total += 2 + n
    }
    i += 2 + n
  }
  return base64
}

export async function preparePhoto(file: File) {
  if (file.size > 15_000_000 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw Error('Choose a JPG, PNG or WebP smaller than 15 MB.')
  const image = await createImageBitmap(file).catch(() => {
    throw Error('The image could not be read. Try a JPG or PNG.')
  })
  try {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { alpha: false })!
    for (const size of [1200, 960, 720, 540]) {
      const scale = Math.min(1, size / Math.max(image.width, image.height))
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const raw = canvas.toDataURL('image/jpeg', 0.82).split(',')[1]
      const jpeg = raw ? normalizeJpeg(raw) : ''
      if (jpeg && jpeg.length <= 340000) return jpeg
    }
    throw Error('This image is too large. Try a simpler photo.')
  } finally {
    image.close()
  }
}
