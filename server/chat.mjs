import { DurableObject } from 'cloudflare:workers'
import { clean, Problem } from './validate.mjs'
import { chatRooms } from '../shared/rules.mjs'

const day = 86400000
const keepMs = 7 * day
const keepPerRoom = 300
const historySize = 60
const sweepMs = 30_000
const idleMs = 90_000
const perNetwork = 8
const maxSockets = 4000
const reportsToHide = 3

// One live room set for the whole site. The Worker authenticates each socket
// before it arrives here and passes only an opaque identity hash and a display
// name; raw tokens never reach this object.
export class Chat extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS chat_messages(
        id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT NOT NULL, owner TEXT NOT NULL,
        author TEXT NOT NULL, verified INTEGER NOT NULL, body TEXT NOT NULL,
        sent INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS chat_by_room ON chat_messages(room, id DESC);
      CREATE INDEX IF NOT EXISTS chat_by_owner ON chat_messages(owner);
      CREATE TABLE IF NOT EXISTS chat_reports(
        message INTEGER NOT NULL, reporter TEXT NOT NULL, created INTEGER NOT NULL,
        PRIMARY KEY(message, reporter)
      );
      CREATE TABLE IF NOT EXISTS chat_limits(k TEXT PRIMARY KEY, n INTEGER NOT NULL, expires INTEGER NOT NULL);
    `)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  all(q, ...args) {
    return this.sql.exec(q, ...args).toArray()
  }

  limit(key, max, duration) {
    const now = Date.now()
    const { n } = this.all(
      `INSERT INTO chat_limits VALUES(?,1,?)
       ON CONFLICT(k) DO UPDATE SET n=CASE WHEN expires<=? THEN 1 ELSE n+1 END,
       expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING n`,
      key,
      now + duration,
      now,
      now,
    )[0]
    if (n > max) throw new Problem(429, 'You’re sending messages too quickly. Wait a moment.')
  }

  async fetch(request) {
    const room = request.headers.get('X-Chat-Room')
    const net = request.headers.get('X-Chat-Net') || ''
    if (!chatRooms.includes(room) || !/^[a-f0-9]{64}$/.test(net))
      return new Response(null, { status: 400 })
    if (this.ctx.getWebSockets('net:' + net).length >= perNetwork)
      return new Response('Too many open chat windows.', { status: 429 })
    if (this.ctx.getWebSockets().length >= maxSockets)
      return new Response('Chat is full. Try again soon.', { status: 503 })
    const identity = request.headers.get('X-Chat-Identity') || ''
    let name = ''
    try {
      name = decodeURIComponent(request.headers.get('X-Chat-Name') || '')
    } catch {}
    const who = identity && name ? { identity, name, verified: request.headers.get('X-Chat-Verified') === '1' } : null

    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server, [room, 'net:' + net])
    server.serializeAttachment({
      room,
      net,
      opened: Date.now(),
      identity: who?.identity || '',
      name: who?.name || '',
      verified: !!who?.verified,
    })
    server.send(
      JSON.stringify({
        type: 'hello',
        room,
        canPost: !!who,
        name: who?.name || null,
        verified: !!who?.verified,
        history: this.history(room, who?.identity || ''),
      }),
    )
    this.#online(room)
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + sweepMs)
    return new Response(null, { status: 101, webSocket: client })
  }

  history(room, me) {
    return this.all(
      'SELECT id,owner,author,verified,body,sent FROM chat_messages WHERE room=? AND hidden=0 ORDER BY id DESC LIMIT ?',
      room,
      historySize,
    )
      .reverse()
      .map((m) => this.#view(m, me))
  }

  #view(m, me) {
    return {
      id: m.id,
      author: m.author,
      verified: !!m.verified,
      body: m.body,
      sent: m.sent,
      mine: !!me && m.owner === me,
    }
  }

  webSocketMessage(socket, raw) {
    const state = socket.deserializeAttachment()
    let input
    try {
      if (typeof raw !== 'string' || raw.length > 4000) throw new Problem(400, 'Message too long.')
      input = JSON.parse(raw)
      if (!input || typeof input !== 'object') throw new Problem(400, 'Invalid message.')
    } catch {
      return this.#reply(socket, { type: 'error', message: 'That message couldn’t be read.' })
    }
    const nonce = typeof input.nonce === 'string' ? input.nonce.slice(0, 40) : undefined
    try {
      if (!state.identity) throw new Problem(401, 'Sign in or allow site storage to chat.')
      if (input.type === 'send') return this.#send(state, input, nonce)
      if (input.type === 'delete') return this.#delete(state, input.id)
      if (input.type === 'report') return this.#report(socket, state, input.id, nonce)
      throw new Problem(400, 'Unknown request.')
    } catch (e) {
      if (!(e instanceof Problem)) throw e
      this.#reply(socket, { type: 'error', nonce, message: e.message })
    }
  }

  #send(state, input, nonce) {
    const body = clean(input.body, 500)
    this.limit('id:' + state.identity, 6, 15_000)
    this.limit('net:' + state.net, 30, 60_000)
    const now = Date.now()
    const row = this.all(
      'INSERT INTO chat_messages(room,owner,author,verified,body,sent) VALUES(?,?,?,?,?,?) RETURNING id,owner,author,verified,body,sent',
      state.room,
      state.identity,
      state.name,
      state.verified ? 1 : 0,
      body,
      now,
    )[0]
    this.sql.exec(
      'DELETE FROM chat_messages WHERE room=? AND id<=(SELECT id FROM chat_messages WHERE room=? ORDER BY id DESC LIMIT 1 OFFSET ?)',
      state.room,
      state.room,
      keepPerRoom,
    )
    for (const socket of this.#sockets(state.room)) {
      const them = socket.deserializeAttachment()
      const mine = them.identity === state.identity
      this.#reply(socket, {
        type: 'message',
        nonce: mine ? nonce : undefined,
        message: this.#view(row, them.identity),
      })
    }
    // Site-wide popups ride on the visitor tracker's socket, so no extra connection per visitor.
    this.#notify({
      type: 'chat',
      id: row.id,
      room: state.room,
      author: state.name,
      verified: !!state.verified,
      body: body.length > 160 ? body.slice(0, 159) + '…' : body,
      sent: now,
      nonce,
    })
  }

  #delete(state, id) {
    if (!Number.isSafeInteger(id)) throw new Problem(400, 'Choose a message.')
    const done = this.sql.exec(
      'UPDATE chat_messages SET hidden=1 WHERE id=? AND owner=? AND hidden=0',
      id,
      state.identity,
    ).rowsWritten
    if (!done) throw new Problem(404, 'That message is no longer available.')
    this.#removed(state.room, [id])
  }

  #report(socket, state, id, nonce) {
    if (!Number.isSafeInteger(id)) throw new Problem(400, 'Choose a message.')
    this.limit('report:' + state.identity, 10, 3600_000)
    const msg = this.all('SELECT room,owner FROM chat_messages WHERE id=? AND hidden=0', id)[0]
    if (!msg) throw new Problem(404, 'That message is no longer available.')
    if (msg.owner === state.identity) throw new Problem(400, 'You can delete your own message instead.')
    this.sql.exec('INSERT OR IGNORE INTO chat_reports VALUES(?,?,?)', id, state.identity, Date.now())
    const { n } = this.all('SELECT count(*) AS n FROM chat_reports WHERE message=?', id)[0]
    this.#reply(socket, { type: 'reported', nonce, id })
    if (n >= reportsToHide) {
      this.sql.exec('UPDATE chat_messages SET hidden=2 WHERE id=?', id)
      this.#removed(msg.room, [id])
    }
  }

  #removed(room, ids) {
    if (!ids.length) return
    for (const socket of this.#sockets(room)) this.#reply(socket, { type: 'removed', ids })
    this.#notify({ type: 'chat-removed', ids })
  }

  #notify(value) {
    try {
      this.env?.PRESENCE?.getByName('site').notice(value)?.catch?.(() => {})
    } catch {}
  }

  #reply(socket, value) {
    try {
      socket.send(JSON.stringify(value))
    } catch {}
  }

  #sockets(room, leaving) {
    return this.ctx
      .getWebSockets(room)
      .filter((s) => s !== leaving && s.readyState === WebSocket.OPEN)
  }

  #online(room, leaving) {
    const sockets = this.#sockets(room, leaving)
    const people = new Set(
      sockets.map((s) => {
        const a = s.deserializeAttachment()
        return a.identity || 'net:' + a.net
      }),
    )
    for (const socket of sockets) this.#reply(socket, { type: 'online', count: people.size })
  }

  webSocketClose(socket, code) {
    if (code !== 1006) {
      try {
        socket.close()
      } catch {}
    }
    this.#online(socket.deserializeAttachment()?.room, socket)
  }

  webSocketError(socket) {
    try {
      socket.close(1011, 'Connection failed')
    } catch {}
    this.#online(socket.deserializeAttachment()?.room, socket)
  }

  // Moderator and erasure hooks, called from the Worker over RPC.
  reported() {
    return this.all(
      `SELECT m.id, m.room, m.author, m.verified, m.body, m.sent, m.hidden, count(r.reporter) AS reports
       FROM chat_messages m JOIN chat_reports r ON r.message=m.id
       GROUP BY m.id ORDER BY reports DESC, m.id DESC LIMIT 100`,
    )
  }

  remove(id) {
    const msg = this.all('SELECT room FROM chat_messages WHERE id=?', Number(id))[0]
    if (!msg) return { removed: false }
    this.sql.exec('DELETE FROM chat_reports WHERE message=?', Number(id))
    this.sql.exec('DELETE FROM chat_messages WHERE id=?', Number(id))
    this.#removed(msg.room, [Number(id)])
    return { removed: true }
  }

  // A guest who creates an account keeps authorship of their recent messages.
  rekey(from, to) {
    if (typeof from !== 'string' || typeof to !== 'string' || !from || !to) return
    this.sql.exec('UPDATE chat_messages SET owner=? WHERE owner=?', to, from)
    this.sql.exec('UPDATE OR IGNORE chat_reports SET reporter=? WHERE reporter=?', to, from)
    this.sql.exec('DELETE FROM chat_reports WHERE reporter=?', from)
  }

  purge(identity) {
    if (typeof identity !== 'string' || !identity) return { removed: 0 }
    const rows = this.all('SELECT id, room FROM chat_messages WHERE owner=?', identity)
    this.sql.exec('DELETE FROM chat_reports WHERE reporter=? OR message IN (SELECT id FROM chat_messages WHERE owner=?)', identity, identity)
    this.sql.exec('DELETE FROM chat_messages WHERE owner=?', identity)
    for (const room of chatRooms)
      this.#removed(
        room,
        rows.filter((r) => r.room === room).map((r) => r.id),
      )
    return { removed: rows.length }
  }

  async alarm() {
    const now = Date.now()
    this.sql.exec('DELETE FROM chat_reports WHERE message IN (SELECT id FROM chat_messages WHERE sent<=?)', now - keepMs)
    this.sql.exec('DELETE FROM chat_messages WHERE sent<=?', now - keepMs)
    this.sql.exec('DELETE FROM chat_limits WHERE expires<=?', now)
    const stale = new Set()
    let open = 0
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState !== WebSocket.OPEN) continue
      const { opened, room } = socket.deserializeAttachment()
      const last = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? opened
      if (now - last >= idleMs) {
        socket.close(1001, 'Inactive')
        stale.add(room)
      } else open++
    }
    for (const room of stale) this.#online(room)
    if (open) await this.ctx.storage.setAlarm(now + sweepMs)
    else if (this.all('SELECT 1 FROM chat_messages LIMIT 1').length)
      await this.ctx.storage.setAlarm(now + 6 * 3600_000)
  }
}
