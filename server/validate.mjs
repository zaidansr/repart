import { areas, conditions, categories, contactInfo, isLocality, projectIds, maxLines } from '../shared/rules.mjs'
import { isCountry } from '../shared/regions.mjs'
export class Problem extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
export function insist(value, status = 400, message = 'Check the details and try again.') {
  if (!value) throw new Problem(status, message)
}
export function choose(value, options) {
  insist(options.includes(value))
  return value
}
const control = /[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g
const emailPattern = /^[^\s@<>()[\]\\,;:"']+@[^\s@<>()[\]\\,;:"']+\.[^\s@<>()[\]\\,;:"']{2,}$/
const usernamePattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{2,23}$/
const reservedUsernames = new Set([
  'admin',
  'administrator',
  'moderator',
  'mod',
  'support',
  'repart',
  'system',
  'guest',
  'null',
  'undefined',
  'help',
  'staff',
  'official',
])
export function username(value) {
  insist(typeof value === 'string', 400, 'Enter a username (3 to 24 characters).')
  const s = value.replace(control, '').trim()
  insist(
    usernamePattern.test(s),
    400,
    'Username must be 3 to 24 characters using letters, numbers, dots, hyphens, or underscores.',
  )
  insist(!reservedUsernames.has(s.toLowerCase()), 400, 'That username is reserved.')
  return s
}
const weakPasswords = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'qwertyuiop',
  'letmein1',
  'welcome1',
  'admin123',
  'findhardware',
  'aaaaaaaa',
  '00000000',
])
export function password(value) {
  insist(
    typeof value === 'string' && !value.includes('\u0000'),
    400,
    'Password must be 8 to 128 characters.',
  )
  insist(value.length >= 8 && value.length <= 128, 400, 'Password must be 8 to 128 characters.')
  insist(
    !weakPasswords.has(value.trim().toLowerCase()),
    400,
    'Choose a stronger password that is harder to guess.',
  )
  return value
}
export function displayName(value, fallback) {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    return fallback
  }
  return clean(value, 40, 2)
}
export function optionalEmail(value) {
  if (value === undefined || value === null || value === '') return null
  insist(typeof value === 'string', 400, 'Enter a valid email address.')
  const trimmed = value.replace(control, '').trim().toLowerCase()
  if (!trimmed) return null
  insist(trimmed.length <= 254 && emailPattern.test(trimmed), 400, 'Enter a valid email address.')
  return trimmed
}
export function loginIdentifier(value) {
  insist(typeof value === 'string', 400, 'Enter your username or email.')
  const s = value.replace(control, '').trim()
  insist(s.length >= 3 && s.length <= 254, 400, 'Enter your username or email.')
  return s
}
export function libraryPayload(value) {
  insist(value && typeof value === 'object' && !Array.isArray(value), 400, 'Invalid library data.')
  const saved = Array.isArray(value.saved)
    ? value.saved.filter((x) => typeof x === 'string' && x.length <= 80).slice(0, 200)
    : []
  const offers = Array.isArray(value.offers)
    ? value.offers.filter((x) => typeof x === 'string' && x.length <= 80).slice(0, 200)
    : []
  const plans =
    value.plans && typeof value.plans === 'object' && !Array.isArray(value.plans) ? value.plans : {}
  const serialized = JSON.stringify({ saved, plans, offers })
  insist(serialized.length <= 120000, 413, 'Saved projects data is too large to sync.')
  return serialized
}
export const forumCategories = [
  'Wiring & Power',
  'Code & Firmware',
  'Salvage & Parts',
  'CAD & 3D Printing',
  'Show & Tell',
]
export const seededForumIds = new Set([
  'seed-sg90-twitch',
  'seed-simlim-standoffs',
  'seed-esp32-dht22',
  'seed-printer-salvage',
  'seed-l298n-vs-tb6612',
  'seed-lta-bus-board',
  'seed-3dp-tolerance',
  'seed-pico-macropad',
])
export function sanitizeGuestAuthor(raw) {
  if (typeof raw !== 'string') return 'Maker'
  const stripped = raw.replace(/^@+/, '').trim()
  if (!stripped) return 'Maker'
  const cleaned = clean(stripped, 32, 2)
  if (reservedUsernames.has(cleaned.toLowerCase())) return 'Maker'
  return cleaned
}
export function forumPost(input) {
  const category = choose(input.category, forumCategories)
  const title = clean(input.title, 120, 5)
  const body = clean(input.body, 2000, 10)
  const author = sanitizeGuestAuthor(input.author)
  return { category, title, body, author }
}
export function forumReply(input) {
  const postId = typeof input.postId === 'string' ? input.postId.trim() : ''
  insist(postId.length >= 2 && postId.length <= 80, 400, 'Invalid thread.')
  const body = clean(input.body, 1200, 2)
  const author = sanitizeGuestAuthor(input.author)
  return { postId, body, author }
}
export function clean(value, max, min = 1) {
  insist(typeof value === 'string')
  const s = value.replace(control, '').trim()
  insist(s.length >= min && s.length <= max, 400, 'Check the length of your text.')
  insist(
    !contactInfo(s),
    400,
    'Remove phone numbers, email, unit numbers and links. Arrange pickup in FindHardware.',
  )
  return s
}
export function support(input) {
  insist(typeof input.message === 'string', 400, 'Check the length of your message.')
  const message = input.message.replace(control, '').trim()
  insist(message.length >= 10 && message.length <= 2000, 400, 'Message must be 10 to 2000 characters.')
  let email = null
  if (input.email !== undefined && input.email !== null && input.email !== '') {
    insist(typeof input.email === 'string', 400, 'Enter a valid email address.')
    const trimmed = input.email.replace(control, '').trim()
    if (trimmed) {
      insist(trimmed.length <= 254 && emailPattern.test(trimmed), 400, 'Enter a valid email address.')
      email = trimmed
    }
  }
  return { message, email }
}
export function listing(input) {
  const kind = choose(input.kind, ['offer', 'wish'])
  // Pre-global clients only posted from Singapore. Preserve their area allowlist.
  const country = input.country === undefined ? 'SG' : input.country
  insist(isCountry(country), 400, 'Choose a pickup country or region.')
  const area = country === 'SG' ? choose(input.area, areas) : clean(input.area, 64)
  insist(country === 'SG' || isLocality(area), 400, 'Use a town or city only, without a street address or postcode.')
  const parts = []
  if (kind === 'wish') {
    insist(
      Array.isArray(input.parts) && input.parts.length > 0 && input.parts.length <= maxLines,
      400,
      'Include at least one missing part.',
    )
    for (const line of input.parts) {
      insist(line && Number.isInteger(line.qty) && line.qty > 0 && line.qty <= 999)
      const name = clean(line.name, 70)
      insist(
        !parts.some((p) => p.name.toLowerCase() === name.toLowerCase()),
        400,
        'Combine duplicate parts using the quantity field.',
      )
      parts.push({ name, qty: line.qty })
    }
  }
  let quantity = 1
  if (kind === 'offer' && input.quantity !== undefined) {
    insist(Number.isInteger(input.quantity) && input.quantity > 0 && input.quantity <= 999)
    quantity = input.quantity
  }
  return {
    kind,
    title: clean(input.title, 80, 2),
    country,
    area,
    description: clean(input.description, 600, 0),
    template: kind === 'wish' && input.template ? choose(input.template, projectIds) : null,
    parts,
    category: kind === 'offer' ? choose(input.category, categories) : null,
    condition: kind === 'offer' ? choose(input.condition, conditions) : null,
    quantity,
  }
}
// Accept only small baseline JPEGs produced by the photo form. Strip EXIF,
// ICC profiles, thumbnails and comments; reject arbitrary trailing data.
export function photo(value) {
  if (!value) return null
  insist(typeof value === 'string', 400, 'Choose a different photo.')
  insist(value.length <= 340000, 413, 'Use a smaller photo.')
  let bytes
  try {
    bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
  } catch {
    throw new Problem(400, 'Choose a different photo.')
  }
  const check = (ok) => insist(ok, 400, 'Choose a different photo.')
  check(
    bytes.length >= 4 &&
      bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes.at(-2) === 255 &&
      bytes.at(-1) === 217,
  )
  const chunks = [bytes.subarray(0, 2)]
  let i = 2,
    sized = false,
    total = 2
  while (i < bytes.length - 2) {
    check(bytes[i] === 255)
    const marker = bytes[i + 1],
      n = bytes[i + 2] * 256 + bytes[i + 3]
    check(n >= 2 && i + 2 + n <= bytes.length - 2)
    if (marker === 0xda) {
      check(sized)
      for (let j = i + 2 + n; j < bytes.length - 2; j++) {
        if (bytes[j] === 255) check(bytes[j + 1] === 0 || (bytes[j + 1] >= 208 && bytes[j + 1] <= 215))
      }
      const tail = bytes.subarray(i)
      chunks.push(tail)
      total += tail.length
      const out = new Uint8Array(total)
      let offset = 0
      for (const c of chunks) {
        out.set(c, offset)
        offset += c.length
      }
      return out.buffer
    }
    if (marker === 0xc0) {
      const h = bytes[i + 5] * 256 + bytes[i + 6],
        w = bytes[i + 7] * 256 + bytes[i + 8]
      check(!sized && n >= 8 && w > 0 && h > 0 && w <= 1280 && h <= 1280)
      sized = true
      chunks.push(bytes.subarray(i, i + 2 + n))
      total += 2 + n
    } else if ((marker === 0xe0 && n === 16) || [0xdb, 0xc4, 0xdd].includes(marker)) {
      chunks.push(bytes.subarray(i, i + 2 + n))
      total += 2 + n
    } else if ((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe) {
      // Strip APP0 thumbnails, APP1-APP15 (EXIF, ICC_PROFILE, Adobe) and COM metadata
    } else check(false)
    i += n + 2
  }
  throw new Problem(400, 'The photo is incomplete.')
}
