import { useState, type FormEvent } from 'react'
import { AlertTriangle, CheckCircle2, FileText, LifeBuoy, Send, Shield, Trash2 } from 'lucide-react'
import {
  api,
  clearSessionToken,
  dataKey,
  deleteAccount,
  guestToken,
  tokenName,
  userDataKey,
} from './api'
import { type User, labelOf } from './model'
import { termsKey } from './Agreement'
import { Access } from './Account'
import { Back } from './ui'
import { projects } from './catalog'
import './trust.css'

const UPDATED = '31 December 2026'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const TABS = [
  { id: 'privacy', label: 'Privacy', href: '/privacy', icon: Shield },
  { id: 'terms', label: 'Terms & rules', href: '/terms', icon: FileText },
  { id: 'support', label: 'Support', href: '/support', icon: LifeBuoy },
  { id: 'delete', label: 'Delete data', href: '/delete', icon: Trash2 },
] as const

function clearGuestStorage(currentKey: string, userId?: string) {
  try {
    if (currentKey) localStorage.removeItem(dataKey(currentKey))
    if (userId) localStorage.removeItem(userDataKey(userId))
    localStorage.removeItem(tokenName)
    clearSessionToken()
    localStorage.removeItem(termsKey(currentKey))
  } catch {
    // Ignore storage errors if browser storage is restricted.
  }
}

export function Trust({ page, user }: { page: string; user?: User | null }) {
  const active = TABS.some((t) => t.id === page) ? page : 'privacy'
  return (
    <div className="wrap page trust">
      <Back to="/" text="All projects" />
      <nav className="trust-nav" aria-label="Trust and support">
        {TABS.map(({ id, label, href, icon: Icon }) => (
          <a key={id} href={href} aria-current={active === id ? 'page' : undefined}>
            <Icon />
            {label}
          </a>
        ))}
      </nav>
      {active === 'privacy' && <Privacy />}
      {active === 'terms' && <Terms />}
      {active === 'support' && <Support />}
      {active === 'delete' && <DeleteData user={user} />}
    </div>
  )
}

function Privacy() {
  return (
    <>
      <div className="trust-head">
        <h1>Privacy notice</h1>
        <span className="trust-meta">Updated {UPDATED}</span>
        <p className="trust-lead">
          FindHardware helps students and makers plan builds and share spare hardware without
          creating an account or password. Here is what stays on your device, what is sent to the
          server, and how long it is kept.
        </p>
      </div>

      <section className="trust-section">
        <h2>Optional accounts &amp; guest access</h2>
        <p>
          You can use FindHardware without an account, or create an optional account with a username and
          password (plus an optional private email) to sync your posts, inbox, and saved projects
          across devices. Passwords are hashed with PBKDF2-SHA-256 and sessions expire after 30 days.
        </p>
        <p>
          If you use guest mode, your device generates a random 64-character guest access key and
          saves it in browser or app storage. The server identifies your guest session using a
          SHA-256 hash and does not store your raw key. Anyone with your guest key can manage your
          posts and read your messages, so keep backups private.
        </p>
        <div className="trust-actions">
          <a href="/login" className="outline">
            Sign in or create account
          </a>
          <Access />
        </div>
      </section>

      <section className="trust-section">
        <h2>Project library and preferences</h2>
        <ul className="trust-list">
          <li>
            <strong>Project library.</strong> In guest mode, saved projects, parts lists, checked items,
            prices and comparison links stay on your device. When you sign in, FindHardware syncs
            your account library to the server so you can use it on other devices.
          </li>
          <li>
            <strong>Guest key and preferences.</strong> Your guest access key, onboarding dismissal, and
            terms acceptance are stored locally.
          </li>
        </ul>
      </section>

      <section className="trust-section">
        <h2>Location and pricing</h2>
        <p>
          In automatic mode Cloudflare estimates your country from your network. We also use your browser’s
          time zone and language as a fallback. We don’t request GPS or publish your detected location.
          Your location and theme choices stay in this browser. Our server requests a common exchange-rate
          table without sending your country or account information to the rates provider.
        </p>
      </section>
      <section className="trust-section">
        <h2>What is public on the community exchange</h2>
        <p>
          If you publish a hardware offer or a parts wishlist, its title, description, selected country,
          pickup area, parts list, category, condition, quantity, and any uploaded offer photo are
          visible to anyone browsing FindHardware for up to 30 days.
        </p>
        <p>
          Uploaded photos are converted to baseline JPEG and stripped of EXIF, ICC profile, thumbnail,
          and comment metadata before being stored. Keep personal names, phone numbers, emails, unit
          numbers, and links out of posts and photos.
        </p>
        <p>
          Build photos sent through “Share a photo” go to the support inbox for review. If selected,
          your photo and the public credit you provide may appear in the catalogue. Anyone with the
          link may also be able to view the original on its host.
        </p>
      </section>

      <section className="trust-section">
        <h2>Messages, reports, and moderation</h2>
        <p>
          Exchange messages are stored on the server and hidden from other guests, but they are not
          end-to-end encrypted. If a listing or conversation is reported, moderators can review the
          listing and the reported conversation’s messages to handle abuse or safety issues.
        </p>
      </section>

      <section className="trust-section">
        <h2>Live maker chat</h2>
        <p>
          Chat messages are public. Anyone viewing a room can read them along with your display name,
          a guest or verified label and the time you sent them. Guests get a
          numbered name such as Maker12, which stays with their guest key until it goes unused for 90
          days, and can choose a different one. If a name is taken, a number is added to it.
          Signed-in members appear as their @username. Messages are deleted after 7 days. You can
          delete your own messages at any time, and deleting your account or guest data removes them.
        </p>
        <p>
          A message reported by three people is hidden and kept for moderators to review. To limit
          spam, the chat checks how often your guest key or account sends messages and how many chat
          windows your network’s daily hash has open. The chat server never receives your raw guest
          key or sign-in token.
        </p>
      </section>

      <section className="trust-section">
        <h2>Hosting, network hashes, and analytics</h2>
        <ul className="trust-list">
          <li>
            <strong>Hosting:</strong> the web app is served via GitHub Pages. The community exchange
            API, listings, photos, and messages run on Cloudflare Workers and Durable Objects.
            Cloudflare processes standard connection metadata (such as IP address) to deliver requests.
          </li>
          <li>
            <strong>Spam and rate limiting:</strong> the exchange creates a daily SHA-256 hash of the
            date and your network IP address to enforce short-term rate limits.
          </li>
          <li>
            <strong>Analytics:</strong> FindHardware does not use third-party analytics trackers, ad networks,
            or advertising cookies.
          </li>
          <li>
            <strong>External shops and links:</strong> marketplace search links and e-waste recycling
            links open third-party websites that have their own privacy practices.
          </li>
        </ul>
      </section>

      <section className="trust-section">
        <h2>How long data is kept</h2>
        <ul className="trust-list">
          <li>
            <strong>Listings and linked messages:</strong> automatically removed within a day after 30
            days of posting, or 7 days after a listing is closed, whichever comes first. Closing a
            listing removes its photo immediately.
          </li>
          <li>
            <strong>Reports:</strong> removed after 30 days, or when the reported listing or
            conversation is deleted.
          </li>
          <li>
            <strong>Confirmed handoffs:</strong> a minimal record (listing ID and timestamp) is kept for
            up to 90 days.
          </li>
          <li>
            <strong>Support messages:</strong> kept privately for the operator for up to 30 days.
          </li>
          <li>
            <strong>Rate-limit counters:</strong> expire automatically after their short window.
          </li>
        </ul>
      </section>

      <section className="trust-section">
        <h2>Deleting your data &amp; contact</h2>
        <p>
          You can delete your current guest data directly from{' '}
          <a href="/delete" className="trust-inline">
            Delete data
          </a>
          . If you lost your guest key, we cannot automatically verify ownership of an old guest
          identity; you can still reach the operator via the{' '}
          <a href="/support" className="trust-inline">
            Support form
          </a>
          .
        </p>
      </section>
    </>
  )
}

function Terms() {
  return (
    <>
      <div className="trust-head">
        <h1>Terms &amp; community rules</h1>
        <span className="trust-meta">Updated {UPDATED}</span>
        <p className="trust-lead">
          FindHardware is a community tool for makers to plan projects, salvage reusable parts, and
          give away spare hardware for free. By posting or messaging on the exchange, you agree to
          follow these practical rules.
        </p>
      </div>

      <section className="trust-section">
        <h2>Free hardware sharing only</h2>
        <ul className="trust-list">
          <li>
            <strong>No selling or payments:</strong> all offers on FindHardware must be free. Never ask for or
            send payment, deposits, or delivery fees.
          </li>
          <li>
            <strong>No spam or commercial ads:</strong> keep posts focused on genuine spare parts,
            devices for salvage, and maker wishlists.
          </li>
        </ul>
      </section>

      <section className="trust-section">
        <h2>Keep personal details private</h2>
        <p>
          Do not post phone numbers, email addresses, home or unit numbers, or external links in public
          listings, photos, or chat. Use a town or district and arrange
          pickup inside FindHardware chat.
        </p>
      </section>

      <section className="trust-section">
        <h2>Meet safely and check hardware yourself</h2>
        <ul className="trust-list">
          <li>
            <strong>Public handoffs:</strong> meet at a well-lit, supervised public spot (like a train
            station concourse or community centre). If you are under 18, involve a trusted adult.
          </li>
          <li>
            <strong>Inspect before use:</strong> FindHardware does not inspect, test, or vouch for any
            hardware. Check parts, voltages, mains wiring, and batteries (especially lithium cells)
            yourself before powering anything on.
          </li>
          <li>
            <strong>Guides and external shops:</strong> project photos show example builds, and salvage
            guides only describe parts you might find inside a device. External shop links go to
            third-party sites whose prices and stock can change.
          </li>
        </ul>
      </section>

      <section className="trust-section">
        <h2>What is not allowed</h2>
        <p>
          Do not post unsafe, illegal, hazardous, or stolen items, or harass other makers. You can
          report listings or chats and block someone in chat at any time. Moderators may remove reported
          listings or conversations to keep the exchange safe.
        </p>
      </section>

      <section className="trust-section">
        <h2>As-is service</h2>
        <p>
          FindHardware is provided as-is without warranties or guarantees of uptime, availability, or pickup
          outcomes. You are responsible for backing up your guest access key if you want to keep access
          across devices. For questions or to flag a problem, use the{' '}
          <a href="/support" className="trust-inline">
            Support form
          </a>
          .
        </p>
      </section>
    </>
  )
}

function Support() {
  const project = projects.find((p) => p.id === new URLSearchParams(location.search).get('project'))
  const [message, setMessage] = useState('')
  const [photoLink, setPhotoLink] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [refId, setRefId] = useState('')

  const trimmed = message.trim()
  const trimmedEmail = email.trim()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (project) {
      try {
        const url = new URL(photoLink)
        if (url.protocol !== 'https:' || url.username || url.password) throw Error()
      } catch {
        setError('Use an HTTPS link to a photo you can share.')
        return
      }
    }
    if (!project && trimmed.length < 10) {
      setError('Please write at least 10 characters so we know how to help.')
      return
    }
    if (trimmed.length > 2000) {
      setError('Please keep your message under 2,000 characters.')
      return
    }
    if (trimmedEmail) {
      if (trimmedEmail.length > 254 || !EMAIL_RE.test(trimmedEmail)) {
        setError('Enter a valid email address, or leave the email field blank.')
        return
      }
    }
    setBusy(true)
    try {
      const payload: { message: string; email?: string } = { message: project
        ? ['Build photo for ' + project.title, photoLink.trim(), 'I took this photo and allow FindHardware to feature it for this project.', trimmed].join('\n')
        : trimmed }
      if (trimmedEmail) payload.email = trimmedEmail
      const res = await api<{ id: string }>('support', payload)
      setRefId(res.id)
      setPhotoLink('')
      setMessage('')
      setEmail('')
    } catch (err) {
      setError(labelOf(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="trust-head">
        <h1>{project ? 'Share your build' : 'Support'}</h1>
        <span className="trust-meta">Updated {UPDATED}</span>
        <p className="trust-lead">
          {project ? 'Show us your ' + project.title.toLowerCase() + '. We review photos before featuring them.'
            : 'Send a private note to the FindHardware operator about a bug, safety concern, or question.'}
        </p>
      </div>

      <div className="trust-notice">
        <Shield />
        <span>
          Messages go privately to the operator and are kept for up to 30 days. We cannot promise a
          reply or response time. Never paste your private guest access key here.
        </span>
      </div>

      <section className="trust-section">
        {refId ? (
          <div className="trust-card" role="status">
            <div className="horizontal">
              <CheckCircle2 size={20} color="var(--green)" />
              <strong>{project ? 'Build photo submitted for review' : 'Support message received'}</strong>
            </div>
            <p>Keep this reference if you need to follow up:</p>
            <code className="trust-ref">{refId}</code>
            <p>
              Your message is stored privately for up to 30 days. There is no guarantee of a response.
            </p>
            <div className="trust-actions">
              <button type="button" className="outline" onClick={() => setRefId('')}>
                Send another message
              </button>
              <a href="/" className="text">
                Back to projects
              </a>
            </div>
          </div>
        ) : (
          <form className="stack" onSubmit={onSubmit} noValidate>
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            {project && (
              <label>
                Photo link
                <input type="url" value={photoLink} onChange={(e) => setPhotoLink(e.target.value)}
                  maxLength={1200} required placeholder="https://…" disabled={busy} />
                <small>Share a viewable link to your own photo. Keep faces and contact details out of the shot.
                  By sending it, you allow FindHardware to feature it for this project.</small>
              </label>
            )}
            <label>
              {project ? 'Build notes and credit (optional)' : 'How can we help?'}
              <textarea
                required={!project}
                minLength={project ? 0 : 10}
                maxLength={project ? 500 : 2000}
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={project ? 'What did you reuse? How should we credit you?' : 'Describe the issue, listing title, or question…'}
                disabled={busy}
              />
              <span className="trust-field-hint">
                <span>{project ? 'Use a public alias for credit.' : '10 to 2,000 characters. Do not include your guest key.'}</span>
                <span>{trimmed.length}/{project ? 500 : 2000}</span>
              </span>
            </label>
            <label>
              Email (optional)
              <input
                type="email"
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Optional — only if you want to leave a contact"
                disabled={busy}
              />
            </label>
            <div className="trust-actions">
              <button type="submit" className="primary" disabled={busy || (project ? !photoLink.trim() : trimmed.length < 10)}>
                <Send />
                {busy ? 'Sending…' : project ? 'Submit photo link' : 'Send support message'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="trust-section">
        <h2>Lost your guest key?</h2>
        <p>
          If you still have access on this device, you can delete your data immediately on the{' '}
          <a href="/delete" className="trust-inline">
            Delete data
          </a>{' '}
          page. If you lost your guest key, you can describe the old listing here, but we cannot
          automatically verify that you are the original poster.
        </p>
      </section>
    </>
  )
}

function DeleteData({ user }: { user?: User | null }) {
  const [confirmText, setConfirmText] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const ready = confirmText.trim() === 'DELETE' && (!user || password.length > 0)

  async function onDelete(e: FormEvent) {
    e.preventDefault()
    if (!ready || busy) return
    setError('')
    setBusy(true)
    const currentKey = guestToken()
    try {
      if (user) {
        await deleteAccount(password, 'DELETE')
      } else {
        await api('deleteGuest', { confirm: 'DELETE' })
      }
      clearGuestStorage(currentKey, user?.id)
      history.replaceState(null, '', '/')
      location.reload()
    } catch (err) {
      setError(labelOf(err))
      setBusy(false)
    }
  }

  return (
    <>
      <div className="trust-head">
        <h1>{user ? 'Delete account & data' : 'Delete guest data'}</h1>
        <span className="trust-meta">Updated {UPDATED}</span>
        <p className="trust-lead">
          {user
            ? `Permanently delete @${user.username}, your synced projects, and all exchange data tied to your account.`
            : 'Permanently remove the exchange data tied to your current guest key and clear this guest’s local data from this device.'}
        </p>
      </div>

      <section className="trust-section">
        <h2>What gets deleted</h2>
        <ul className="trust-list">
          {user && (
            <li>
              <strong>Account &amp; synced library:</strong> your login credentials, active
              sessions on all devices, and cloud-synced saved projects and parts lists.
            </li>
          )}
          <li>
            <strong>Listings &amp; photos:</strong> all active and closed offers and wishlists
            created by you, including uploaded photos.
          </li>
          <li>
            <strong>Message threads:</strong> all conversations you are part of, including the other
            participants’ copies.
          </li>
          <li>
            <strong>Reports, blocks, and support tickets:</strong> records associated with your
            identity.
          </li>
          <li>
            <strong>This device’s local data:</strong> saved projects, parts lists, price links,
            session or guest key, and terms consent on this device.
          </li>
        </ul>
      </section>

      <section className="trust-section">
        <div className="trust-danger-box">
          <h2>{user ? `Delete @${user.username} permanently` : 'Delete current guest permanently'}</h2>
          <div className="trust-notice trust-warn">
            <AlertTriangle />
            <span>
              {user
                ? 'This cannot be undone. Enter your password and type DELETE to permanently delete your account.'
                : 'This cannot be undone. No password or login is required — your current guest key in this browser or app authorizes the deletion.'}
            </span>
          </div>
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <form className="stack" onSubmit={onDelete}>
            {user && (
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={busy}
                />
              </label>
            )}
            <label>
              Type DELETE to confirm
              <input
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="DELETE"
                disabled={busy}
              />
            </label>
            <div className="trust-actions">
              <button type="submit" className="trust-danger-btn" disabled={!ready || busy}>
                <Trash2 />
                {busy
                  ? 'Deleting…'
                  : user
                    ? 'Delete my account & data'
                    : 'Delete my guest data'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="trust-section">
        <h2>Lost your guest key or using another device?</h2>
        <p>
          If you backed up your key, you can restore it first using Guest access below and then return
          here to delete it.
        </p>
        <div className="trust-actions">
          <Access />
        </div>
        <p style={{ marginTop: 12 }}>
          If you no longer have your guest key, FindHardware cannot automatically verify that you own an old
          guest identity. You can contact the operator via the{' '}
          <a href="/support" className="trust-inline">
            Support form
          </a>{' '}
          with details of the listing, though manual removal is not guaranteed without verification.
        </p>
      </section>
    </>
  )
}
