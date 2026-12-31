import { type CSSProperties, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { onChatNotice, sentHere } from './presence'
import { ROOMS } from './rooms'
import './chat-toast.css'

type Toast = { id: number; room: string; author: string; verified: boolean; body: string }

const showMs = 6000
const maxShown = 3

function hue(text: string) {
  let h = 0
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

/** Bottom-right popups for chat messages posted anywhere on the site. */
export function ChatToasts({ page, room }: { page: string; room?: string }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [muted, setMuted] = useState(() => {
    try {
      return sessionStorage.getItem('fh-chat-popups') === 'off'
    } catch {
      return false
    }
  })
  // The room on screen already shows the message, so it never pops up there.
  const watching = page === 'chat' ? room || 'general' : ''

  useEffect(
    () =>
      onChatNotice((n) => {
        if (n.type === 'chat-removed') {
          setToasts((list) => list.filter((t) => !n.ids.includes(t.id)))
          return
        }
        if (muted || n.room === watching || sentHere(n.nonce) || document.visibilityState !== 'visible') return
        if (!ROOMS.some((r) => r.id === n.room)) return
        setToasts((list) => [...list.filter((t) => t.id !== n.id), n].slice(-maxShown))
      }),
    [muted, watching],
  )
  useEffect(() => {
    if (watching) setToasts((list) => list.filter((t) => t.room !== watching))
  }, [watching])

  const dismiss = (id: number) => setToasts((list) => list.filter((t) => t.id !== id))
  function mute() {
    setMuted(true)
    setToasts([])
    try {
      sessionStorage.setItem('fh-chat-popups', 'off')
    } catch {}
  }

  return (
    <div className="chat-toasts" role="region" aria-label="Chat notifications" aria-live="polite">
      {toasts.map((t) => (
        <div className="chat-toast" key={t.id} style={{ '--h': hue(t.author), '--toast-ms': showMs + 'ms' } as CSSProperties}>
          <a className="chat-toast-link" href={'/chat/' + t.room} onClick={() => dismiss(t.id)}>
            <span className="chat-toast-head">
              <span className="chat-toast-room">#{t.room}</span>
              <span className="chat-toast-now">just now</span>
            </span>
            <span className="chat-toast-main">
              <span className="chat-toast-avatar" aria-hidden="true">
                {(t.author.replace(/^@/, '')[0] || '?').toUpperCase()}
              </span>
              <span className="chat-toast-text">
                <strong>
                  {t.author}
                  {!t.verified && <span className="chat-toast-tag">guest</span>}
                </strong>
                <span className="chat-toast-body">{t.body}</span>
              </span>
            </span>
          </a>
          <button type="button" className="chat-toast-close" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
            <X size={15} aria-hidden="true" />
          </button>
          <button type="button" className="chat-toast-mute" onClick={mute}>
            Mute for this visit
          </button>
          <span className="chat-toast-timer" aria-hidden="true" onAnimationEnd={() => dismiss(t.id)} />
        </div>
      ))}
    </div>
  )
}
