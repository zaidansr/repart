import { useState } from 'react'
import { Check, Flag } from 'lucide-react'
import { reasons } from '../shared/rules.mjs'
import { api } from './api'
import { type Listing, labelOf, go } from './model'
import { Modal } from './ui'
export function Report({ id, thread = false }: { id: string; thread?: boolean }) {
  const [shown, open] = useState(false)
  const [reason, choose] = useState(reasons[0])
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  const [done, set] = useState(false)
  return (
    <>
      {done ? (
        <small role="status">Report sent</small>
      ) : (
        <button
          type="button"
          className="text subtle"
          onClick={() => {
            fail('')
            open(true)
          }}
        >
          <Flag />
          Report
        </button>
      )}
      {shown && (
        <Modal
          title={thread ? 'Report conversation' : 'Report listing'}
          close={() => {
            open(false)
            fail('')
          }}
        >
          <div className="stack">
            <p>
              {thread
                ? 'Your message history in this conversation will be available for moderation.'
                : 'This listing will be hidden from your exchange and sent for review.'}
            </p>
            <label>
              Reason
              <select value={reason} onChange={(e) => choose(e.target.value)}>
                {reasons.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={async () => {
                wait(true)
                fail('')
                try {
                  await api('report', { id, thread, reason })
                  set(true)
                  open(false)
                  if (!thread) go('exchange')
                } catch (e) {
                  fail(labelOf(e))
                } finally {
                  wait(false)
                }
              }}
            >
              Submit report
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
export function ClosePost({ listing }: { listing: Listing }) {
  const [shown, open] = useState(false)
  const [busy, wait] = useState(false)
  const [error, fail] = useState('')
  async function close(completed: boolean) {
    wait(true)
    try {
      await api('close', { id: listing.id, completed })
      go('inbox')
    } catch (e) {
      fail(labelOf(e))
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <button
        type="button"
        className="text subtle"
        onClick={() => {
          fail('')
          open(true)
        }}
      >
        Close listing
      </button>
      {shown && (
        <Modal
          title="Close this listing?"
          close={() => {
            open(false)
            fail('')
          }}
        >
          <div className="stack">
            <p>
              “{listing.title}” will leave the exchange. Its chats become read-only. This can’t be
              undone.
            </p>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button type="button" className="primary" disabled={busy} onClick={() => close(true)}>
              <Check />
              Pickup completed
            </button>
            <button type="button" className="outline" disabled={busy} onClick={() => close(false)}>
              Close without pickup
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
