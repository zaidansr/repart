import { useState } from 'react'
import { Check, Copy, Download, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import { token, restore } from './api'
import { Modal } from './ui'
import { labelOf } from './model'
import { copyText, isNative } from './native'
export function Access() {
  const [shown, open] = useState(false)
  const [key, input] = useState('')
  const [confirm, set] = useState(false)
  const [message, status] = useState('')
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  const current = token()
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          'FindHardware private access key\nKeep this file private. Anyone with this key can access your messages and posts.\nOpen Inbox > Guest access on FindHardware to restore your access.\n\n' +
            current +
            '\n',
        ],
        { type: 'text/plain' },
      ),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'findhardware-private-key-' + current.slice(0, 6) + '.txt'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 3000)
    status('Keep the downloaded key somewhere private.')
  }
  return (
    <>
      <button type="button" className="text" onClick={() => open(true)}>
        <KeyRound />
        Guest access
      </button>
      {shown && (
        <Modal
          title="Guest access"
          close={() => {
            open(false)
            input('')
            status('')
            set(false)
            setRevealed(false)
            setCopied(false)
          }}
        >
          <div className="stack">
            <div className="notice">
              <ShieldCheck />
              <span>
                Anyone with your key can manage your posts and read your inbox. Never send it to another
                person.
              </span>
            </div>
            <p>
              Keep a private copy before switching devices or clearing site data. The key restores your
              posts and messages. Drafts, saved projects and prices stay in this browser.
            </p>
            {isNative ? (
              <div className="stack">
                <button
                  type="button"
                  className="outline"
                  disabled={!current}
                  onClick={() => setRevealed((v) => !v)}
                >
                  {revealed ? <EyeOff /> : <Eye />}
                  {revealed ? 'Hide private key' : 'Reveal private key'}
                </button>
                {revealed && current && (
                  <>
                    <code className="key-box" aria-label="Private access key">
                      {current}
                    </code>
                    <button
                      type="button"
                      className="primary"
                      onClick={async () => {
                        try {
                          await copyText(current)
                          setCopied(true)
                          setTimeout(() => setCopied(false), 2200)
                          status(
                            'Private key copied. Store it somewhere safe and clear your clipboard.',
                          )
                        } catch {
                          status('Could not copy key. Select and copy the key shown above.')
                        }
                      }}
                    >
                      {copied ? <Check /> : <Copy />}
                      {copied ? 'Copied' : 'Copy private key'}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <button className="primary" disabled={!current} onClick={download}>
                <Download />
                Download my key
              </button>
            )}
            <details>
              <summary>Restore another key</summary>
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault()
                  try {
                    restore(key.trim())
                    history.replaceState(null, '', '/inbox')
                    location.reload()
                  } catch (e) {
                    status(labelOf(e))
                  }
                }}
              >
                <p>
                  Save your current key first. Restoring a key switches this browser to a different
                  guest.
                </p>
                <label>
                  Access key
                  <input
                    value={key}
                    type="password"
                    autoComplete="off"
                    onChange={(e) => input(e.target.value)}
                    placeholder="64 characters"
                    required
                  />
                </label>
                <label className="horizontal">
                  <input type="checkbox" checked={confirm} onChange={(e) => set(e.target.checked)} />
                  I’m ready to switch guests.
                </label>
                <button className="outline" disabled={!confirm || !key.trim()}>
                  Restore access
                </button>
              </form>
            </details>
            {message && <p role="status">{message}</p>}
          </div>
        </Modal>
      )}
    </>
  )
}
