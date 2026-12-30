import { type Listing } from './model'
const base = import.meta.env.DEV
  ? 'http://127.0.0.1:8791/v2'
  : 'https://repart-board.osmo-acks.workers.dev/v2'
const tokenName = 'repart-guest-v2'
export const photoUrl = (l: Listing) => base + '/photos/' + l.id + '?v=' + l.updated

export function token() {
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
export const dataKey = (key: string) => 'repart-library-' + key.slice(0, 16)
export function restore(value: string) {
  if (!/^[a-f0-9]{64}$/.test(value)) throw Error('Check the access key in your backup.')
  localStorage.setItem(tokenName, value)
}
export async function api<T>(action: string, data: object = {}, key = token()): Promise<T> {
  if (!key && !['browse', 'read'].includes(action))
    throw Error('Enable site storage so you can return to your posts and messages.')
  let r: Response
  try {
    r = await fetch(base, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
      },
      body: JSON.stringify({ ...data, action }),
      signal: AbortSignal.timeout(14000),
    })
  } catch {
    throw Error('Couldn’t reach the exchange. Check your connection and try again.')
  }
  const json = await r.json().catch(() => null)
  if (!r.ok || !json)
    throw Error(json?.error || 'The exchange is temporarily unavailable. Try again soon.')
  return json as T
}
export async function browse() {
  const list: Listing[] = []
  let cursor: unknown
  do {
    const res = await api<{ list: Listing[]; cursor: unknown }>('browse', { cursor })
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
      for (let j = 0; j < out.length; j += 8192) bin += String.fromCharCode(...out.subarray(j, j + 8192))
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
