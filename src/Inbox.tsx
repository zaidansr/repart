import { locationLabel } from './location'
import { useAgreement } from './Agreement'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  Inbox as Box,
  Send,
  ShieldCheck,
  Ban,
  MessageCircle,
  ChevronRight,
  Archive,
} from 'lucide-react'
import { api } from './api'
import {
  type Thread,
  type Inbox,
  type Listing,
  type ThreadSummary,
  type User,
  time,
  labelOf,
} from './model'
import { Access } from './Account'
import { ClosePost, Report } from './actions'
import { Back } from './ui'

function Caption({ row }: { row: ThreadSummary }) {
  return (
    <a className="thread-row" href={'/inbox/' + row.id}>
      <div className="between">
        <b>{row.title}</b>
        <small>{time(row.at)}</small>
      </div>
      <span className="tiny">
        {row.mine ? 'Your post' : row.kind === 'offer' ? 'Free offer' : 'Wishlist'} · Conversation{' '}
        {row.id.slice(0, 5)}
        {row.closed ? ' · Closed' : ''}
      </span>
      <div className="between">
        <span>{row.last}</span>
        {row.unread > 0 && <b className="number">{row.unread}</b>}
      </div>
    </a>
  )
}
export function InboxPage({
  data,
  error,
  user,
}: {
  data?: Inbox
  error: string
  user?: User | null
}) {
  return (
    <div className="wrap page">
      <div className="between titleline">
        <h1>Inbox</h1>
        {user ? (
          <a className="text" href="/account">
            Signed in as @{user.username}
          </a>
        ) : (
          <Access />
        )}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!data && !error ? (
        <p>Checking messages…</p>
      ) : (
        <div className="inbox">
          <section>
            <h2>
              <MessageCircle /> Messages
            </h2>
            {data?.threads.map((t) => (
              <Caption key={t.id} row={t} />
            ))}
            {data && !data.threads.length && (
              <div className="empty">
                <Box />
                <h3>No messages yet</h3>
                <p>
                  Offer a part from someone’s wishlist or ask about an item on the exchange. Replies
                  will appear here.
                </p>
                <a className="outline" href="/exchange">
                  Browse exchange <ArrowRight />
                </a>
              </div>
            )}
          </section>
          <section>
            <h2>
              <Archive /> Your posts
            </h2>
            {data?.list.map((l) => (
              <a key={l.id} className="rowlink" href={'/listing/' + l.id}>
                <span>
                  {l.title}
                  <small>
                    {l.kind === 'wish' ? 'Wishlist' : l.reserved ? 'Reserved' : 'Free offer'} · {locationLabel(l)}
                  </small>
                </span>
                <ChevronRight />
              </a>
            ))}
            {data && !data.list.length && (
              <p>
                You have no open posts.{' '}
                <a className="text" href="/give">
                  Give hardware
                </a>
              </p>
            )}
            <div className="notice">
              <ShieldCheck />
              {user ? (
                <span>
                  Signed in as <strong>@{user.username}</strong>. Your posts, chats, and saved
                  projects sync across devices.
                </span>
              ) : (
                <span>
                  This inbox belongs to this browser.{' '}
                  <a className="text" href="/signup">
                    Create an account
                  </a>{' '}
                  to sync across devices, or use Guest access to back up your key.
                </span>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
export function Chat({ id, refresh }: { id: string; refresh: () => void }) {
  const [thread, show] = useState<Thread>()
  const [err, fail] = useState('')
  const [loadErr, setLoadErr] = useState('')
  const [busy, wait] = useState(false)
  const agreement = useAgreement()
  const [text, type] = useState('')
  const bottom = useRef<HTMLDivElement>(null)
  const seq = useRef(0)
  async function load() {
    const current = ++seq.current
    try {
      const t = await api<Thread>('thread', { id })
      if (current !== seq.current) return
      show(t)
      setLoadErr('')
    } catch (e) {
      if (current === seq.current) setLoadErr(labelOf(e))
    }
  }
  useEffect(() => {
    load()
    const interval = setInterval(() => {
      if (!document.hidden) load()
    }, 10000)
    window.addEventListener('focus', load)
    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', load)
      seq.current++
    }
  }, [id])
  useEffect(() => {
    if (thread) {
      if (bottom.current) bottom.current.scrollTop = bottom.current.scrollHeight
      refresh()
    }
  }, [thread?.messages.length])
  async function send(action: string, body: object) {
    if (action === 'send' && !agreement.ready) return
    wait(true)
    fail('')
    try {
      await api(action, body)
      if (action === 'send') {
        agreement.remember()
        type('')
      }
      await load()
      refresh()
    } catch (e) {
      fail(labelOf(e))
    } finally {
      wait(false)
    }
  }
  const l: Listing | undefined = thread?.listing
  const reserved = l?.reserved
  return (
    <div className="wrap page chatpage">
      <Back to="/inbox" text="Inbox" />
      {loadErr && (
        <div className="error">
          {loadErr}
          <button onClick={load}>Retry</button>
        </div>
      )}
      {!thread || !l ? (
        !loadErr && <p>Opening conversation…</p>
      ) : (
        <>
          <div className="between">
            <h1>{l.title}</h1>
            {!l.closed && (
              <a className="text" href={'/listing/' + l.id}>
                View listing <ArrowRight />
              </a>
            )}
          </div>
          <p>
            {locationLabel(l)} · Conversation {id.slice(0, 5)} · your local time
          </p>
          <div className="notice">
            <ShieldCheck />
            Agree on a supervised public pickup. Keep private addresses and phone numbers out of chat.
          </div>
          <div ref={bottom} className="messages" role="log" aria-label="Messages">
            {thread.messages.map((m) => (
              <div key={m.id} className={m.mine ? 'outgoing' : 'incoming'}>
                <div>{m.text}</div>
                <small>
                  {m.mine ? 'You' : l.mine ? 'Guest' : 'Poster'} · {time(m.at)}
                </small>
              </div>
            ))}
          </div>
          {reserved && (
            <p className="notice">
              {thread.selected
                ? l.mine
                  ? 'Reserved for this guest'
                  : 'Reserved for you'
                : 'Reserved in another conversation'}
            </p>
          )}
          {l.closed ? (
            <p>This listing has closed.</p>
          ) : thread.blocked ? (
            <p>Messages are disabled for this conversation.</p>
          ) : (
            <>
              {agreement.control}
              <form
                className="horizontal send"
                onSubmit={(e) => {
                  e.preventDefault()
                  send('send', { thread: id, id: l.id, text })
                }}
              >
                <textarea
                  rows={2}
                  required
                  maxLength={600}
                  value={text}
                  onChange={(e) => type(e.target.value)}
                  aria-label="Message"
                  placeholder="Write a private message…"
                />
                <button className="primary" disabled={busy || !text.trim() || !agreement.ready}>
                  <Send />
                  Send
                </button>
              </form>
            </>
          )}
          {err && (
            <p role="alert" className="error">
              {err}
            </p>
          )}
          <div className="chat-actions horizontal">
            {l.mine && !l.closed && (
              <>
                {l.kind === 'offer' && !thread.blocked && (!reserved || thread.selected) && (
                  <button
                    disabled={busy}
                    className="outline"
                    onClick={() => send('reserve', { thread: id, id: l.id, reserve: !reserved })}
                  >
                    {reserved ? 'Release reservation' : 'Reserve for this guest'}
                  </button>
                )}
                <ClosePost listing={l} />
              </>
            )}
            {(!thread.blocked || thread.blockedByMe) && (
              <button
                disabled={busy}
                className="text subtle"
                onClick={() => send('block', { id, blocked: !thread.blocked })}
              >
                <Ban />
                {thread.blocked ? 'Unblock' : 'Block'}
              </button>
            )}
            <Report thread id={id} />
          </div>
        </>
      )}
    </div>
  )
}
