import { DurableObject } from 'cloudflare:workers'

const sweepMs = 20_000
const timeoutMs = 60_000

// One object for the whole site. Attachments live only as long as the socket,
// including when Cloudflare puts the object to sleep between visits.
export class Presence extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(server)
    server.serializeAttachment({ opened: Date.now() })
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + sweepMs)
    return new Response(null, { status: 101, webSocket: client })
  }

  webSocketMessage(socket, message) {
    const state = socket.deserializeAttachment()
    if (state.id || typeof message !== 'string' || !/^[a-f0-9]{32}$/.test(message)) {
      socket.close(1008, 'Invalid subscription')
      if (state.id) this.#publish(socket)
      return
    }
    socket.serializeAttachment({ ...state, id: message })
    this.#publish()
  }

  webSocketClose(socket, code) {
    // Acknowledge the peer's close, excluding reserved status codes.
    if (code !== 1006) socket.close()
    if (socket.deserializeAttachment()?.id) this.#publish(socket)
  }

  webSocketError(socket) {
    socket.close(1011, 'Connection failed')
    this.#publish(socket)
  }

  // Called by the Chat object; old clients ignore anything that is not a number.
  notice(value) {
    const text = JSON.stringify(value)
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState !== WebSocket.OPEN || !socket.deserializeAttachment()?.id) continue
      try {
        socket.send(text)
      } catch {}
    }
  }

  #publish(leaving) {
    const visitors = new Set()
    const subscribers = []
    // Closing sockets can still be returned until the handshake completes.
    for (const socket of this.ctx.getWebSockets()) {
      if (socket === leaving || socket.readyState !== WebSocket.OPEN) continue
      const id = socket.deserializeAttachment()?.id
      if (id) {
        visitors.add(id)
        subscribers.push(socket)
      }
    }
    const total = String(visitors.size)
    for (const socket of subscribers) socket.send(total)
  }

  async alarm() {
    const now = Date.now()
    let expired = false
    let remaining = false
    for (const socket of this.ctx.getWebSockets()) {
      if (socket.readyState !== WebSocket.OPEN) continue
      const { id, opened } = socket.deserializeAttachment()
      const last = this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? opened
      if (id ? now - last >= timeoutMs : now - opened >= sweepMs) {
        socket.close(1001, 'Inactive')
        expired = true
      } else remaining = true
    }
    if (expired) this.#publish()
    if (remaining) await this.ctx.storage.setAlarm(now + sweepMs)
  }
}
