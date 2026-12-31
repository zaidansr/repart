import { useEffect, useState } from 'react'
import { base } from './api'

const visitorKey = 'fh-visitor-id'
const heartbeatMs = 20_000
const maxBackoffMs = 30_000

let memoryId = ''

function randomHex16Bytes() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
}

export function visitorId() {
  try {
    const saved = localStorage.getItem(visitorKey)
    if (saved && /^[a-f0-9]{32}$/.test(saved)) return saved
    const fresh = randomHex16Bytes()
    localStorage.setItem(visitorKey, fresh)
    return fresh
  } catch {
    if (!memoryId) memoryId = randomHex16Bytes()
    return memoryId
  }
}

export function presenceUrl() {
  return base.replace(/^http/i, 'ws') + '/presence'
}

type Listener = (count: number | null) => void

let activeCount: number | null = null
let socket: WebSocket | null = null
let heartbeat: number | undefined
let retryTimer: number | undefined
let retryDelay = 1500
let stopped = false
const listeners = new Set<Listener>()

function notify(next: number | null) {
  if (activeCount === next) return
  activeCount = next
  for (const fn of listeners) fn(next)
}

function clearTimers() {
  window.clearInterval(heartbeat)
  window.clearTimeout(retryTimer)
  heartbeat = undefined
  retryTimer = undefined
}

function scheduleReconnect() {
  if (stopped || listeners.size === 0 || retryTimer !== undefined) return
  const wait = retryDelay
  retryDelay = Math.min(retryDelay * 2, maxBackoffMs)
  retryTimer = window.setTimeout(() => {
    retryTimer = undefined
    connect()
  }, wait)
}

function connect() {
  if (stopped || listeners.size === 0 || typeof WebSocket === 'undefined') return
  if (socket && (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN))
    return

  let ws: WebSocket
  try {
    ws = new WebSocket(presenceUrl())
  } catch {
    scheduleReconnect()
    return
  }
  socket = ws

  ws.addEventListener('open', () => {
    if (socket !== ws) return
    retryDelay = 1500
    try {
      ws.send(visitorId())
    } catch {
      ws.close()
      return
    }
    window.clearInterval(heartbeat)
    heartbeat = window.setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) ws.send('ping')
    }, heartbeatMs)
  })

  ws.addEventListener('message', (event) => {
    if (socket !== ws || typeof event.data !== 'string' || event.data === 'pong') return
    const parsed = Number(event.data)
    if (Number.isInteger(parsed) && parsed >= 0) notify(parsed)
  })

  ws.addEventListener('close', () => {
    if (socket !== ws) return
    socket = null
    clearTimers()
    scheduleReconnect()
  })

  ws.addEventListener('error', () => {
    if (socket === ws) ws.close()
  })
}

function onVisibilityChange() {
  if (document.visibilityState !== 'visible' || listeners.size === 0) return
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send('ping')
  } else {
    window.clearTimeout(retryTimer)
    retryTimer = undefined
    retryDelay = 1500
    connect()
  }
}

function onOnline() {
  if (listeners.size === 0) return
  window.clearTimeout(retryTimer)
  retryTimer = undefined
  retryDelay = 1500
  connect()
}

function subscribe(listener: Listener) {
  const first = listeners.size === 0
  listeners.add(listener)
  if (first) {
    stopped = false
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('online', onOnline)
    connect()
  }
  listener(activeCount)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      stopped = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('online', onOnline)
      clearTimers()
      if (socket) {
        const closing = socket
        socket = null
        closing.close()
      }
    }
  }
}

export function usePresence() {
  const [count, setCount] = useState<number | null>(activeCount)
  useEffect(() => subscribe(setCount), [])
  return count
}
