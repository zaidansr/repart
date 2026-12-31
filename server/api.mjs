import { siteOrigin, wwwOrigin, legacyOrigin, chatRooms } from '../shared/rules.mjs'
import { constantTimeEqual } from './auth.mjs'
import { isCountry } from '../shared/regions.mjs'
import { exchangeRates } from './rates.mjs'
const allowedOrigins = new Set([
  siteOrigin,
  wwwOrigin,
  legacyOrigin,
  'https://localhost',
  'capacitor://localhost',
])
const enc = new TextEncoder()
async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', enc.encode(text))
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}
function common(origin) {
  return {
    ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Guest-Key',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  }
}
export async function api(req, env) {
  const origin = req.headers.get('Origin') || ''
  const path = new URL(req.url).pathname
  const auth = req.headers.get('Authorization') || ''
  const authorized =
    Boolean(env.REPART_MODERATOR) &&
    constantTimeEqual(await hash(auth), await hash('Bearer ' + env.REPART_MODERATOR))
  const isLocal = env.LOCAL_ONLY === 'true'
  const local = isLocal && /^http:\/\/(?:localhost|127\.0\.0\.1):(?:8000|5190|5191|4173)$/.test(origin)
  const publicGet =
    req.method === 'GET' && (['/v2/health', '/v2/region', '/v2/rates'].includes(path) || /^\/v2\/photos\/[a-f0-9-]{36}$/.test(path))
  if (!allowedOrigins.has(origin) && !local && !(!origin && (authorized || publicGet)))
    return new Response(null, { status: 403 })
  const headers = common(origin)
  const send = (value, status = 200) => Response.json(value, { headers, status })
  const fail = (error, status) => send({ error }, status)
  if (req.method === 'OPTIONS') return send({})
  if (path === '/v2/presence') {
    if (!origin) return fail('Origin required.', 403)
    if (req.method !== 'GET' || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return fail('WebSocket required.', 426)
    return env.PRESENCE.getByName('site').fetch(req)
  }
  if (path === '/v2/chat') {
    if (!origin) return fail('Origin required.', 403)
    if (req.method !== 'GET' || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket')
      return fail('WebSocket required.', 426)
    const params = new URL(req.url).searchParams
    const room = params.get('room') || 'general'
    if (!chatRooms.includes(room)) return fail('Unknown room.', 404)
    const ticket = params.get('ticket') || ''
    const who = /^c_[a-f0-9]{64}$/.test(ticket)
      ? await env.BOARD.getByName('public').redeemChat(ticket)
      : null
    const ip = req.headers.get('CF-Connecting-IP') || 'local'
    // Build the inner request from scratch so a client can't supply identity headers.
    const inner = new Headers({
      Upgrade: 'websocket',
      'X-Chat-Room': room,
      'X-Chat-Net': await hash(Math.floor(Date.now() / 86400000) + '|' + ip),
    })
    if (who) {
      inner.set('X-Chat-Identity', who.identity)
      inner.set('X-Chat-Name', encodeURIComponent(who.name))
      inner.set('X-Chat-Verified', who.verified ? '1' : '0')
    }
    return env.CHAT.getByName('site').fetch(new Request('https://chat.internal/connect', { headers: inner }))
  }
  if (path === '/v2/health') return send({ version: 2 })
  if (req.method === 'GET' && path === '/v2/region') {
    // Never infer location from a user-supplied header. Development uses the browser fallback.
    const country = !isLocal && req.cf?.country
    return send({ country: isCountry(country) ? country : null })
  }
  if (req.method === 'GET' && path === '/v2/rates') {
    const snapshot = isLocal ? null : await exchangeRates()
    return Response.json(snapshot, { headers: { ...headers, 'Cache-Control': 'private, max-age=' + (snapshot ? 21600 : 300) } })
  }
  const board = env.BOARD.getByName('public')
  if (req.method === 'GET') {
    if (path === '/') return send(await board.list())
    if (/^\/v2\/photos\/[a-f0-9-]{36}$/.test(path)) {
      const bytes = await board.image(path.split('/').pop())
      return bytes
        ? new Response(bytes, {
            headers: {
              ...headers,
              'Content-Type': 'image/jpeg',
              'Cross-Origin-Resource-Policy': 'cross-origin',
            },
          })
        : fail('Photo not found.', 404)
    }
    return fail('Unknown path.', 404)
  }
  if (req.method !== 'POST' || !['/', '/v2'].includes(path)) return fail('Unknown request.', 405)
  if (req.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
    return fail('Use JSON.', 415)
  const maxBytes = path === '/' ? 4096 : 360000
  const cl = req.headers.get('Content-Length')
  if (cl !== null && (!/^\d+$/.test(cl) || Number(cl) > maxBytes))
    return fail('Choose a smaller photo.', 413)
  const text = await req.text()
  if (enc.encode(text).byteLength > maxBytes) return fail('Choose a smaller photo.', 413)
  let input
  try {
    input = JSON.parse(text)
  } catch {
    return fail('Invalid JSON.', 400)
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return fail('Invalid request.', 400)
  const ip = req.headers.get('CF-Connecting-IP') || 'local'
  const network = await hash(Math.floor(Date.now() / 86400000) + '|' + ip)
  if (path === '/') {
    const result = await board.write(input, network)
    return send(result, result.status || 200)
  }
  const sessionRaw = auth.match(/^Bearer (s_[a-f0-9]{64})$/)?.[1]
  const guestRaw = auth.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
  const headerGuestRaw = (req.headers.get('X-Guest-Key') || '').match(/^([a-f0-9]{64})$/)?.[1]
  const sessionHash = sessionRaw ? await hash('repart-session/' + sessionRaw) : ''
  const identity = guestRaw ? await hash('repart-v2/' + guestRaw) : ''
  const guestIdentity = headerGuestRaw ? await hash('repart-v2/' + headerGuestRaw) : ''
  if (input.action === 'admin' && !authorized) return fail('Access denied.', 403)
  if (input.action === 'admin' && input.kind === 'chat') {
    const chat = env.CHAT.getByName('site')
    return send(input.message ? await chat.remove(String(input.message)) : await chat.reported())
  }
  const outcome = await board.handle({
    input,
    identity,
    sessionHash,
    guestIdentity,
    network,
    admin: !!authorized,
    local: isLocal,
  })
  if (outcome.status) return fail(outcome.error, outcome.status)
  // Keep live chat in step with account erasure and guest-to-account upgrades.
  if (outcome.purged && env.CHAT) await env.CHAT.getByName('site').purge(outcome.purged)
  if (outcome.rekey && env.CHAT) await env.CHAT.getByName('site').rekey(...outcome.rekey)
  return send(outcome.result)
}
