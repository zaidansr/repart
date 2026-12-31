import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { ArrowDown, Flag, Hash, RefreshCw, Send, Trash2, UserRound, X } from 'lucide-react'
import { api, base, token } from './api'
import { markChatSent } from './presence'
import { type User, labelOf } from './model'
import './chat.css'
import { ROOMS } from './rooms'

export { ROOMS, roomName } from './rooms'

type Message = {
  id: number
  author: string
  verified: boolean
  body: string
  sent: number
  mine: boolean
}
type Pending = { nonce: string; body: string; sent: number }
type Status = 'connecting' | 'live' | 'offline'
type Incoming =
  | { type: 'hello'; room: string; canPost: boolean; name: string | null; verified: boolean; history: Message[] }
  | { type: 'message'; nonce?: string; message: Message }
  | { type: 'removed'; ids: number[] }
  | { type: 'online'; count: number }
  | { type: 'reported'; id: number }
  | { type: 'error'; nonce?: string; message: string }

const nameKey = 'fh-chat-name'
const maxLength = 500

function savedName() {
  try {
    return localStorage.getItem(nameKey) || ''
  } catch {
    return ''
  }
}

function hue(text: string) {
  let h = 0
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

const clock = (t: number) =>
  new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const dayLabel = (t: number) => {
  const d = new Date(t)
  const today = new Date()
  const yesterday = new Date(Date.now() - 86400000)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
}

function useChat(room: string, guestName: string, signedIn: boolean) {
  const [status, setStatus] = useState<Status>('connecting')
  const [messages, setMessages] = useState<Message[]>([])
  const [pending, setPending] = useState<Pending[]>([])
  const [online, setOnline] = useState<number | null>(null)
  const [me, setMe] = useState<{ name: string; verified: boolean } | null>(null)
  const [problem, setProblem] = useState('')
  const [notice, setNotice] = useState('')
  const [attempt, setAttempt] = useState(0)
  const socket = useRef<WebSocket | null>(null)
  const failed = useRef<(nonce: string, body: string, message: string) => void>(() => {})

  useEffect(() => {
    let alive = true
    let ws: WebSocket | null = null
    let heartbeat: number | undefined
    let retry: number | undefined
    let delay = 1500
    setMessages([])
    setPending([])
    setOnline(null)
    setStatus('connecting')

    async function open() {
      if (!alive) return
      setStatus('connecting')
      let ticket = ''
      if (token()) {
        try {
          ticket = (await api<{ ticket: string }>('chatTicket', { name: guestName || undefined })).ticket
          setProblem('')
        } catch (e) {
          // Still connect so people can read along; posting stays off.
          setProblem(labelOf(e))
        }
      }
      if (!alive) return
      const url =
        base.replace(/^http/i, 'ws') +
        '/chat?room=' +
        encodeURIComponent(room) +
        (ticket ? '&ticket=' + ticket : '')
      try {
        ws = new WebSocket(url)
      } catch {
        return later()
      }
      socket.current = ws
      const current = ws
      current.addEventListener('open', () => {
        delay = 1500
        heartbeat = window.setInterval(() => {
          if (current.readyState === WebSocket.OPEN) current.send('ping')
        }, 25000)
      })
      current.addEventListener('message', (event) => {
        if (!alive || typeof event.data !== 'string' || event.data === 'pong') return
        let data: Incoming
        try {
          data = JSON.parse(event.data)
        } catch {
          return
        }
        if (data.type === 'hello') {
          setStatus('live')
          setMessages(data.history)
          setMe(data.canPost && data.name ? { name: data.name, verified: data.verified } : null)
        } else if (data.type === 'message') {
          const incoming = data.message
          if (data.nonce) setPending((p) => p.filter((x) => x.nonce !== data.nonce))
          setMessages((list) => (list.some((m) => m.id === incoming.id) ? list : [...list, incoming].slice(-300)))
        } else if (data.type === 'removed') {
          setMessages((list) => list.filter((m) => !data.ids.includes(m.id)))
        } else if (data.type === 'online') {
          setOnline(data.count)
        } else if (data.type === 'reported') {
          setNotice('Thanks. Messages with several reports are hidden and reviewed.')
        } else if (data.type === 'error') {
          const match = data.nonce
          if (match) {
            setPending((p) => {
              const failedOne = p.find((x) => x.nonce === match)
              if (failedOne) failed.current(match, failedOne.body, data.message)
              return p.filter((x) => x.nonce !== match)
            })
          } else setNotice(data.message)
        }
      })
      current.addEventListener('close', () => {
        window.clearInterval(heartbeat)
        if (socket.current === current) socket.current = null
        if (!alive) return
        setStatus('offline')
        setPending([])
        later()
      })
      current.addEventListener('error', () => current.close())
    }
    function later() {
      if (!alive) return
      window.clearTimeout(retry)
      retry = window.setTimeout(open, delay)
      delay = Math.min(delay * 2, 30000)
    }
    const wake = () => {
      if (document.visibilityState === 'visible' && !socket.current) {
        delay = 1500
        window.clearTimeout(retry)
        open()
      }
    }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    open()
    return () => {
      alive = false
      window.clearInterval(heartbeat)
      window.clearTimeout(retry)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      socket.current = null
      ws?.close()
    }
  }, [room, guestName, signedIn, attempt])

  function send(body: string) {
    const ws = socket.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return false
    const nonce = crypto.randomUUID()
    markChatSent(nonce)
    setPending((p) => [...p, { nonce, body, sent: Date.now() }])
    ws.send(JSON.stringify({ type: 'send', body, nonce }))
    return true
  }
  function act(type: 'delete' | 'report', id: number) {
    socket.current?.send(JSON.stringify({ type, id }))
  }
  return {
    status,
    messages,
    pending,
    online,
    me,
    problem,
    notice,
    setNotice,
    send,
    act,
    failed,
    reconnect: () => setAttempt((n) => n + 1),
  }
}

export default function Chat({ room: requested, user }: { room?: string; user: User | null }) {
  const room = ROOMS.find((r) => r.id === requested) || ROOMS[0]
  const [guestName, setGuestName] = useState(savedName)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState(guestName)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState<number | null>(null)
  const [unseen, setUnseen] = useState(false)
  const chat = useChat(room.id, user ? '' : guestName, !!user)
  const list = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)
  const input = useRef<HTMLTextAreaElement>(null)

  chat.failed.current = (_nonce, body, message) => {
    setError(message)
    setDraft((d) => d || body)
  }

  useLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const mineLast = chat.messages.at(-1)?.mine || chat.pending.length > 0
    if (pinned.current || mineLast) {
      el.scrollTop = el.scrollHeight
      setUnseen(false)
    } else setUnseen(true)
  }, [chat.messages, chat.pending])

  useEffect(() => {
    pinned.current = true
    setConfirming(null)
    setError('')
  }, [room.id])

  useEffect(() => {
    if (!chat.notice) return
    const t = window.setTimeout(() => chat.setNotice(''), 5000)
    return () => window.clearTimeout(t)
  }, [chat.notice])

  function onScroll() {
    const el = list.current
    if (!el) return
    pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    if (pinned.current) setUnseen(false)
  }

  function submit(e?: FormEvent) {
    e?.preventDefault()
    const body = draft.trim()
    if (!body) return
    if (body.length > maxLength) return setError(`Keep messages under ${maxLength} characters.`)
    if (!chat.send(body)) return setError('Not connected yet. Your message is still here.')
    setError('')
    setDraft('')
    pinned.current = true
    input.current?.focus()
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  function saveName(e: FormEvent) {
    e.preventDefault()
    const next = nameDraft.replace(/^@+/, '').trim().slice(0, 32)
    if (next && next.length < 2) return setError('Use at least 2 characters for your name.')
    try {
      if (next) localStorage.setItem(nameKey, next)
      else localStorage.removeItem(nameKey)
    } catch {}
    setGuestName(next)
    setEditingName(false)
    setError('')
  }

  const rows: Array<{ m: Message; first: boolean; day?: string }> = []
  chat.messages.forEach((m, i) => {
    const prev = chat.messages[i - 1]
    const newDay = !prev || new Date(prev.sent).toDateString() !== new Date(m.sent).toDateString()
    const first =
      newDay || !prev || prev.author !== m.author || prev.verified !== m.verified || m.sent - prev.sent > 300000
    rows.push({ m, first, day: newDay ? dayLabel(m.sent) : undefined })
  })

  const canPost = chat.status === 'live' && !!chat.me

  return (
    <div className="wrap page chat-page">
      <div className="chat-head">
        <div>
          <h1>Live maker chat</h1>
          <p>
            Get quick help with wiring, code and salvaged parts from people building right now.
          </p>
        </div>
        <span className={'chat-status ' + chat.status} role="status">
          <span className="chat-dot" aria-hidden="true" />
          {chat.status === 'live'
            ? chat.online !== null
              ? `${chat.online} here now`
              : 'Live'
            : chat.status === 'connecting'
              ? 'Connecting…'
              : 'Reconnecting…'}
        </span>
      </div>

      <div className="chat-layout">
        <nav className="chat-rooms" aria-label="Chat rooms">
          {ROOMS.map((r) => (
            <a
              key={r.id}
              href={'/chat/' + r.id}
              aria-current={r.id === room.id ? 'page' : undefined}
            >
              <Hash aria-hidden="true" />
              {r.name}
            </a>
          ))}
        </nav>

        <section className="chat-panel" aria-labelledby="chat-room-title">
          <header className="chat-room-head">
            <h2 id="chat-room-title">
              <Hash aria-hidden="true" />
              {room.name}
            </h2>
            <p>{room.blurb}</p>
          </header>

          <div className="chat-scroll" ref={list} onScroll={onScroll}>
            <div className="chat-log" role="log" aria-live="polite" aria-relevant="additions" aria-label={room.name + ' messages'}>
              {chat.status !== 'live' && !chat.messages.length ? (
                <p className="chat-empty">{chat.status === 'connecting' ? 'Loading messages…' : 'Can’t reach the chat right now.'}</p>
              ) : !chat.messages.length && !chat.pending.length ? (
                <div className="chat-empty">
                  <strong>No messages yet</strong>
                  <span>Start the conversation. Ask a question or share what you’re working on.</span>
                </div>
              ) : null}
              {rows.map(({ m, first, day }) => (
                <div key={m.id} className="chat-item">
                  {day && (
                    <div className="chat-day">
                      <span>{day}</span>
                    </div>
                  )}
                  <article className={'chat-msg' + (first ? ' first' : '') + (m.mine ? ' mine' : '')}>
                    {first ? (
                      <span
                        className="chat-avatar"
                        aria-hidden="true"
                        style={{ '--h': hue(m.author) } as CSSProperties}
                      >
                        {m.author.replace(/^@/, '').slice(0, 1).toUpperCase()}
                      </span>
                    ) : (
                      <time className="chat-gutter" dateTime={new Date(m.sent).toISOString()}>
                        {clock(m.sent)}
                      </time>
                    )}
                    <div className="chat-body">
                      {first && (
                        <div className="chat-meta">
                          <strong>{m.author}</strong>
                          {!m.verified && <span className="chat-tag">guest</span>}
                          {m.mine && <span className="chat-tag you">you</span>}
                          <time dateTime={new Date(m.sent).toISOString()}>{clock(m.sent)}</time>
                        </div>
                      )}
                      <p>{m.body}</p>
                    </div>
                    {chat.me && (
                      <div className={'chat-actions' + (confirming === m.id ? ' open' : '')}>
                        {confirming === m.id ? (
                          <>
                            <button
                              type="button"
                              className="chat-confirm"
                              onClick={() => {
                                chat.act(m.mine ? 'delete' : 'report', m.id)
                                setConfirming(null)
                              }}
                            >
                              {m.mine ? 'Delete' : 'Report'}
                            </button>
                            <button
                              type="button"
                              className="icon"
                              aria-label="Cancel"
                              onClick={() => setConfirming(null)}
                            >
                              <X aria-hidden="true" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="icon"
                            aria-label={(m.mine ? 'Delete your message: ' : 'Report message from ' + m.author + ': ') + m.body.slice(0, 40)}
                            onClick={() => setConfirming(m.id)}
                          >
                            {m.mine ? <Trash2 aria-hidden="true" /> : <Flag aria-hidden="true" />}
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                </div>
              ))}
              {chat.pending.map((p) => (
                <article key={p.nonce} className="chat-msg mine sending" aria-busy="true">
                  <span className="chat-gutter">Sending</span>
                  <div className="chat-body">
                    <p>{p.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {unseen && (
            <button
              type="button"
              className="chat-jump"
              onClick={() => {
                const el = list.current
                if (el) el.scrollTop = el.scrollHeight
                pinned.current = true
                setUnseen(false)
              }}
            >
              <ArrowDown aria-hidden="true" />
              New messages
            </button>
          )}

          <div className="chat-compose">
            {chat.notice && (
              <p className="chat-notice" role="status">
                {chat.notice}
              </p>
            )}
            {(error || chat.problem) && (
              <p className="error" role="alert">
                {error || chat.problem}
              </p>
            )}
            {chat.status === 'offline' && (
              <p className="chat-offline">
                Connection lost. Retrying automatically.
                <button type="button" className="text" onClick={chat.reconnect}>
                  <RefreshCw aria-hidden="true" />
                  Retry now
                </button>
              </p>
            )}
            <form onSubmit={submit} className="chat-form">
              <label className="visually-hidden" htmlFor="chat-input">
                Message #{room.name}
              </label>
              <textarea
                id="chat-input"
                ref={input}
                rows={1}
                value={draft}
                maxLength={maxLength}
                disabled={!canPost}
                placeholder={canPost ? `Message #${room.name}` : chat.status === 'live' ? 'Enable site storage or sign in to chat' : 'Connecting…'}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKey}
                enterKeyHint="send"
              />
              <button type="submit" className="primary chat-send" disabled={!canPost || !draft.trim()} aria-label="Send message">
                <Send aria-hidden="true" />
              </button>
            </form>
            <div className="chat-identity">
              {user ? (
                <span>
                  Chatting as <strong>@{user.username}</strong>
                </span>
              ) : editingName ? (
                <form className="chat-name-form" onSubmit={saveName}>
                  <label htmlFor="chat-name">Display name</label>
                  <input
                    id="chat-name"
                    value={nameDraft}
                    maxLength={32}
                    autoComplete="nickname"
                    onChange={(e) => setNameDraft(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="outline">
                    Save
                  </button>
                  <button type="button" className="text" onClick={() => setEditingName(false)}>
                    Cancel
                  </button>
                </form>
              ) : (
                <span>
                  <UserRound aria-hidden="true" />
                  Chatting as <strong>{chat.me?.name || guestName || 'Maker'}</strong> (guest) ·{' '}
                  <button
                    type="button"
                    className="text"
                    onClick={() => {
                      setNameDraft(guestName)
                      setEditingName(true)
                    }}
                  >
                    Change name
                  </button>{' '}
                  · <a href="/login">Sign in</a> for a verified @handle
                </span>
              )}
              <span className="chat-count" aria-live="off">
                {draft.length > maxLength - 100 ? `${maxLength - draft.length} left` : ''}
              </span>
            </div>
          </div>
        </section>
      </div>
      <p className="chat-rules">
        Be kind and stay on topic. Phone numbers, emails, addresses and links are blocked, so arrange
        pickups through <a href="/exchange">Exchange</a> messages. Messages are kept for 7 days, and
        anyone can report one.
      </p>
    </div>
  )
}
