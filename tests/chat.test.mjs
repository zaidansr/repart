import test from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { DatabaseSync } from 'node:sqlite'
import { siteOrigin } from '../shared/rules.mjs'

// Stand in for the Workers runtime module so the Durable Object runs under Node.
register(
  'data:text/javascript,' +
    encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier === 'cloudflare:workers') return { url: 'stub:cloudflare-workers', shortCircuit: true }
  return next(specifier, context)
}
export async function load(url, context, next) {
  if (url === 'stub:cloudflare-workers')
    return { format: 'module', shortCircuit: true, source: 'export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env } }' }
  return next(url, context)
}`),
)
globalThis.WebSocketRequestResponsePair ??= class {
  constructor(request, response) {
    Object.assign(this, { request, response })
  }
}
globalThis.WebSocket ??= { OPEN: 1 }
const { Chat } = await import('../server/chat.mjs')
const { api } = await import('../server/api.mjs')
const { Presence } = await import('../server/presence.mjs')

class FakeSocket {
  constructor() {
    this.readyState = 1
    this.sent = []
    this.attachment = null
    this.tags = []
  }
  send(text) {
    this.sent.push(JSON.parse(text))
  }
  close() {
    this.readyState = 3
  }
  serializeAttachment(value) {
    this.attachment = structuredClone(value)
  }
  deserializeAttachment() {
    return structuredClone(this.attachment)
  }
  last(type) {
    return this.sent.filter((m) => m.type === type).at(-1)
  }
}

function makeChat(env = {}) {
  const db = new DatabaseSync(':memory:')
  const sql = {
    exec(query, ...args) {
      if (args.length === 0 && query.includes(';')) {
        db.exec(query)
        return { toArray: () => [], rowsWritten: 0 }
      }
      const stmt = db.prepare(query)
      if (/^\s*SELECT\b/i.test(query) || /\bRETURNING\b/i.test(query)) {
        const rows = stmt.all(...args)
        return { toArray: () => rows, rowsWritten: rows.length }
      }
      const info = stmt.run(...args)
      return { toArray: () => [], rowsWritten: Number(info.changes || 0) }
    },
  }
  const sockets = []
  const ctx = {
    storage: { sql, getAlarm: async () => 1, setAlarm: async () => {} },
    setWebSocketAutoResponse() {},
    getWebSocketAutoResponseTimestamp: () => null,
    acceptWebSocket(socket, tags) {
      socket.tags = tags
      sockets.push(socket)
    },
    getWebSockets: (tag) => sockets.filter((s) => !tag || s.tags.includes(tag)),
  }
  const chat = new Chat(ctx, env)
  // Join a room the way fetch() does, without a real WebSocketPair.
  const join = (room, who = null, net = 'a'.repeat(64)) => {
    const socket = new FakeSocket()
    ctx.acceptWebSocket(socket, [room, 'net:' + net])
    socket.serializeAttachment({
      room,
      net,
      opened: Date.now(),
      identity: who?.identity || '',
      name: who?.name || '',
      verified: !!who?.verified,
    })
    socket.send(JSON.stringify({ type: 'hello', history: chat.history(room, who?.identity || '') }))
    return socket
  }
  const say = (socket, value) => chat.webSocketMessage(socket, JSON.stringify(value))
  return { db, chat, join, say, sockets }
}

const ana = { identity: 'acct:ana', name: '@ana', verified: true }
const ben = { identity: 'guest-ben', name: 'Ben', verified: false }

test('chat broadcasts within a room only and marks the sender', () => {
  const { join, say } = makeChat()
  const a = join('general', ana)
  const b = join('general', ben, 'b'.repeat(64))
  const elsewhere = join('code', ben, 'c'.repeat(64))
  say(a, { type: 'send', body: 'Anyone used a TB6612 with N20 motors?', nonce: 'n1' })
  const mine = a.last('message')
  assert.equal(mine.nonce, 'n1')
  assert.equal(mine.message.mine, true)
  assert.equal(mine.message.author, '@ana')
  assert.equal(mine.message.verified, true)
  const theirs = b.last('message')
  assert.equal(theirs.nonce, undefined)
  assert.equal(theirs.message.mine, false)
  assert.equal('owner' in theirs.message, false)
  assert.equal(elsewhere.last('message'), undefined)
  // Late joiners get history
  const late = join('general', null, 'd'.repeat(64))
  assert.equal(late.last('hello').history.length, 1)
  assert.equal(late.last('hello').history[0].mine, false)
})

test('chat refuses read-only sockets, contact details, bad JSON and floods', () => {
  const { join, say, chat } = makeChat()
  const reader = join('general')
  say(reader, { type: 'send', body: 'hello', nonce: 'r' })
  assert.equal(reader.last('error').nonce, 'r')
  assert.match(reader.last('error').message, /Sign in/)

  const a = join('general', ana)
  say(a, { type: 'send', body: 'WhatsApp me at 9123 4567', nonce: 'c' })
  assert.match(a.last('error').message, /phone numbers/)
  say(a, { type: 'send', body: 'see https://example.com', nonce: 'l' })
  assert.equal(a.last('error').nonce, 'l')
  say(a, { type: 'send', body: 'x'.repeat(501), nonce: 'long' })
  assert.equal(a.last('error').nonce, 'long')
  chat.webSocketMessage(a, '{not json')
  assert.match(a.last('error').message, /couldn’t be read/)

  for (let i = 0; i < 6; i++) say(a, { type: 'send', body: 'message ' + i, nonce: 'f' + i })
  say(a, { type: 'send', body: 'one too many', nonce: 'f6' })
  assert.equal(a.last('error').nonce, 'f6')
  assert.match(a.last('error').message, /too quickly/)
  assert.equal(a.sent.filter((m) => m.type === 'message').length, 6)
})

test('authors can delete, reports hide after three people, moderators remove', () => {
  const { join, say, chat, db } = makeChat()
  const a = join('general', ana)
  const b = join('general', ben, 'b'.repeat(64))
  say(a, { type: 'send', body: 'first', nonce: '1' })
  say(a, { type: 'send', body: 'second', nonce: '2' })
  const [first, second] = a.sent.filter((m) => m.type === 'message').map((m) => m.message.id)

  say(b, { type: 'delete', id: first })
  assert.match(b.last('error').message, /no longer available/)
  say(a, { type: 'report', id: first })
  assert.match(a.last('error').message, /delete your own/)
  say(a, { type: 'delete', id: first })
  assert.deepEqual(b.last('removed').ids, [first])

  for (const n of [1, 2, 3]) {
    const r = join('general', { identity: 'r' + n, name: 'R' + n }, String(n).repeat(64))
    say(r, { type: 'report', id: second })
    say(r, { type: 'report', id: second })
    assert.equal(r.last('reported').id, second)
  }
  assert.deepEqual(b.last('removed').ids, [second])
  assert.equal(join('general').last('hello').history.length, 0)
  assert.equal(chat.reported()[0].reports, 3)
  assert.deepEqual(chat.remove(String(second)), { removed: true })
  assert.equal(db.prepare('SELECT count(*) AS n FROM chat_reports').get().n, 0)
})

test('erasure and account upgrade follow the author', () => {
  const { join, say, chat, db } = makeChat()
  const g = join('salvage', ben)
  say(g, { type: 'send', body: 'Old printers have great steppers', nonce: '1' })
  chat.rekey('guest-ben', 'acct:ben')
  assert.equal(db.prepare('SELECT owner FROM chat_messages').get().owner, 'acct:ben')
  const watcher = join('salvage', ana, 'e'.repeat(64))
  assert.deepEqual(chat.purge('acct:ben'), { removed: 1 })
  assert.equal(watcher.last('removed').ids.length, 1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM chat_messages').get().n, 0)
})

test('per-network socket cap and room validation happen before accepting', async () => {
  const { chat, join } = makeChat()
  const net = 'f'.repeat(64)
  for (let i = 0; i < 8; i++) join('general', null, net)
  const res = await chat.fetch(
    new Request('https://chat.internal/', { headers: { 'X-Chat-Room': 'general', 'X-Chat-Net': net } }),
  )
  assert.equal(res.status, 429)
  const bad = await chat.fetch(
    new Request('https://chat.internal/', { headers: { 'X-Chat-Room': 'nope', 'X-Chat-Net': net } }),
  )
  assert.equal(bad.status, 400)
})

test('the Worker builds chat identity itself and never trusts client headers', async () => {
  let forwarded
  let redeemed
  const env = {
    BOARD: {
      getByName: () => ({
        async redeemChat(t) {
          redeemed = t
          return t === 'c_' + '1'.repeat(64) ? { identity: 'acct:ana', name: '@ana', verified: true } : null
        },
      }),
    },
    CHAT: { getByName: () => ({ fetch: async (r) => ((forwarded = r), new Response('ok')) }) },
  }
  const ws = (q, headers = {}) =>
    api(
      new Request('https://api.example/v2/chat' + q, {
        headers: { Origin: siteOrigin, Upgrade: 'websocket', ...headers },
      }),
      env,
    )
  await ws('?room=code', { 'X-Chat-Identity': 'acct:victim', 'X-Chat-Name': '@victim' })
  assert.equal(forwarded.headers.get('X-Chat-Room'), 'code')
  assert.equal(forwarded.headers.get('X-Chat-Identity'), null)
  assert.equal(forwarded.headers.get('X-Chat-Name'), null)
  assert.match(forwarded.headers.get('X-Chat-Net'), /^[a-f0-9]{64}$/)

  await ws('?room=general&ticket=c_' + '1'.repeat(64))
  assert.equal(forwarded.headers.get('X-Chat-Identity'), 'acct:ana')
  assert.equal(decodeURIComponent(forwarded.headers.get('X-Chat-Name')), '@ana')
  assert.equal(forwarded.headers.get('X-Chat-Verified'), '1')

  redeemed = undefined
  await ws('?room=general&ticket=bogus')
  assert.equal(redeemed, undefined)
  assert.equal((await ws('?room=lobby')).status, 404)
  assert.equal(
    (await api(new Request('https://api.example/v2/chat', { headers: { Upgrade: 'websocket' } }), env)).status,
    403,
  )
  assert.equal(
    (await api(new Request('https://api.example/v2/chat', { headers: { Origin: siteOrigin } }), env)).status,
    426,
  )
})

test('chat sends site-wide popup notices through the visitor tracker', () => {
  const tracked = []
  const sockets = [new FakeSocket(), new FakeSocket(), new FakeSocket()]
  sockets[0].serializeAttachment({ id: 'a'.repeat(32) })
  sockets[1].serializeAttachment({ opened: 1 })
  sockets[2].serializeAttachment({ id: 'b'.repeat(32) })
  sockets[2].readyState = 3
  const presence = new Presence(
    { setWebSocketAutoResponse() {}, getWebSockets: () => sockets, storage: {} },
    {},
  )
  const env = { PRESENCE: { getByName: () => ({ notice: (v) => (tracked.push(v), presence.notice(v)) }) } }
  const { join, say } = makeChat(env)
  const a = join('wiring', ana)
  say(a, { type: 'send', body: 'Is 22 AWG fine for a 2 A motor?', nonce: 'p1' })
  assert.deepEqual(
    { ...tracked[0], id: 0, sent: 0 },
    { type: 'chat', id: 0, room: 'wiring', author: '@ana', verified: true, body: 'Is 22 AWG fine for a 2 A motor?', sent: 0, nonce: 'p1' },
  )
  assert.equal('owner' in tracked[0], false)
  // Only subscribed, open visitor sockets get it
  assert.equal(sockets[0].last('chat').nonce, 'p1')
  assert.equal(sockets[1].sent.length, 0)
  assert.equal(sockets[2].sent.length, 0)
  say(a, { type: 'send', body: 'y'.repeat(300), nonce: 'p2' })
  assert.equal(tracked[1].body.length, 160)
  say(a, { type: 'delete', id: tracked[1].id })
  assert.deepEqual(sockets[0].last('chat-removed').ids, [tracked[1].id])
  // A failing tracker never breaks the chat itself
  const broken = makeChat({ PRESENCE: { getByName: () => { throw new Error('down') } } })
  const s = broken.join('general', ben)
  broken.say(s, { type: 'send', body: 'still works', nonce: 'z' })
  assert.equal(s.last('message').nonce, 'z')
})
