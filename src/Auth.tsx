import { useId, useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  UserPlus,
} from 'lucide-react'
import {
  changePassword,
  loginAccount,
  logoutOtherDevices,
  registerAccount,
  updateProfile,
} from './api'
import { type User, date, go, labelOf } from './model'
import { Access } from './Account'
import { Back } from './ui'
import './auth.css'

const USERNAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{2,23}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  disabled,
  hint,
  minLength,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  placeholder?: string
  disabled?: boolean
  hint?: string
  minLength?: number
}) {
  const [shown, setShown] = useState(false)
  const id = useId()
  const hintId = useId()
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <span className="auth-field-wrap">
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          required
          minLength={minLength}
          maxLength={128}
          autoComplete={autoComplete}
          aria-describedby={hint ? hintId : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
        />
        <button
          type="button"
          className="auth-eye"
          onClick={() => setShown((v) => !v)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          tabIndex={-1}
        >
          {shown ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
      {hint && (
        <span id={hintId} className="auth-hint">
          {hint}
        </span>
      )}
    </div>
  )
}

export function AuthPage({
  mode,
  user,
  onAuth,
}: {
  mode: 'login' | 'signup'
  user: User | null
  onAuth: (user: User, sessionToken: string, migrated?: boolean) => Promise<void>
}) {
  const [identifier, setIdentifier] = useState('')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (user) {
    return (
      <div className="wrap page auth-page">
        <Back to="#/" text="All projects" />
        <div className="auth-card stack">
          <div className="auth-success" role="status">
            <CheckCircle2 size={20} />
            <span>Signed in as @{user.username}</span>
          </div>
          <p>Your saved projects, listings, and inbox are linked to your account.</p>
          <div className="account-actions">
            <a className="primary" href="#/account">
              <UserIcon size={18} />
              Account settings
            </a>
            <a className="outline" href="#/inbox">
              Open inbox
            </a>
          </div>
        </div>
      </div>
    )
  }

  async function submitLogin(e: FormEvent) {
    e.preventDefault()
    setError('')
    const id = identifier.trim()
    if (id.length < 3) {
      setError('Enter your username or email.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }
    setBusy(true)
    try {
      const res = await loginAccount(id, password)
      await onAuth(res.user, res.token, false)
      go('inbox')
    } catch (err) {
      setError(labelOf(err))
    } finally {
      setBusy(false)
    }
  }

  async function submitSignup(e: FormEvent) {
    e.preventDefault()
    setError('')
    const u = username.trim()
    const mail = email.trim()
    if (!USERNAME_RE.test(u)) {
      setError(
        'Username must be 3 to 24 characters using letters, numbers, dots, hyphens, or underscores.',
      )
      return
    }
    if (mail && (mail.length > 254 || !EMAIL_RE.test(mail))) {
      setError('Enter a valid email address, or leave the email field blank.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    if (!agree) {
      setError('Accept the terms and privacy notice to create an account.')
      return
    }
    setBusy(true)
    try {
      const res = await registerAccount({
        username: u,
        password,
        displayName: displayName.trim() || undefined,
        email: mail || undefined,
      })
      await onAuth(res.user, res.token, res.migrated)
      go('account')
    } catch (err) {
      setError(labelOf(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="wrap page auth-page">
      <Back to="#/" text="All projects" />
      <div className="auth-card">
        <div className="auth-tabs" role="navigation" aria-label="Authentication">
          <a href="#/login" aria-current={mode === 'login' ? 'page' : undefined}>
            <LogIn size={16} />
            Sign in
          </a>
          <a href="#/signup" aria-current={mode === 'signup' ? 'page' : undefined}>
            <UserPlus size={16} />
            Create account
          </a>
        </div>

        {mode === 'login' ? (
          <>
            <div className="auth-head">
              <h1>Welcome back</h1>
              <p>Sign in to access your inbox, posts, and synced project plans on any device.</p>
            </div>
            {error && (
              <div className="error" role="alert" style={{ marginBottom: 16 }}>
                {error}
              </div>
            )}
            <form className="stack" onSubmit={submitLogin} noValidate>
              <label>
                Username or email
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. kai_maker"
                  disabled={busy}
                />
              </label>
              <PasswordField
                label="Password"
                value={password}
                onChange={setPassword}
                autoComplete="current-password"
                placeholder="Your password"
                disabled={busy}
              />
              <button type="submit" className="primary" disabled={busy}>
                <LogIn size={18} />
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
            <div className="auth-footer">
              New to FindHardware? <a href="#/signup">Create an account</a> — or keep browsing and posting
              as a guest without signing in.
            </div>
          </>
        ) : (
          <>
            <div className="auth-head">
              <h1>Create your FindHardware account</h1>
              <p>Keep your posts, private chats, and saved projects synced across devices.</p>
            </div>
            <div className="notice" style={{ marginBottom: 16 }}>
              <ShieldCheck />
              <span>
                Any guest posts, chats, and saved projects in this browser will move into your new
                account automatically.
              </span>
            </div>
            {error && (
              <div className="error" role="alert" style={{ marginBottom: 16 }}>
                {error}
              </div>
            )}
            <form className="stack" onSubmit={submitSignup} noValidate>
              <label>
                Username
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. kai_maker"
                  disabled={busy}
                />
                <span className="auth-hint">
                  3–24 characters using letters, numbers, dots, hyphens, or underscores.
                </span>
              </label>
              <label>
                Display name (optional)
                <input
                  type="text"
                  maxLength={40}
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Defaults to your username"
                  disabled={busy}
                />
              </label>
              <label>
                Email (optional, private)
                <input
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Never shown on listings or chats"
                  disabled={busy}
                />
              </label>
              <PasswordField
                label="Password"
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                hint="Use at least 8 characters. Keep it unique to FindHardware."
                minLength={8}
                disabled={busy}
              />
              <PasswordField
                label="Confirm password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                minLength={8}
                disabled={busy}
              />
              <label className="agree-rules">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  disabled={busy}
                />
                <span>
                  I agree to FindHardware’s{' '}
                  <a href="#/terms" target="_blank" rel="noopener noreferrer">
                    terms and community rules
                  </a>{' '}
                  and have read the{' '}
                  <a href="#/privacy" target="_blank" rel="noopener noreferrer">
                    privacy notice
                  </a>
                  .
                </span>
              </label>
              <button type="submit" className="primary" disabled={busy}>
                <UserPlus size={18} />
                {busy ? 'Creating account…' : 'Create account'}
              </button>
            </form>
            <div className="auth-footer">
              Already have an account? <a href="#/login">Sign in</a>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function AccountPage({
  user,
  migratedNotice,
  onUpdate,
  onLogout,
}: {
  user: User | null
  migratedNotice?: boolean
  onUpdate: (user: User) => void
  onLogout: () => Promise<void>
}) {
  const [displayName, setDisplayName] = useState(user?.displayName || '')
  const [email, setEmail] = useState(user?.email || '')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwBusy, setPwBusy] = useState(false)
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')

  const [sessionBusy, setSessionBusy] = useState(false)
  const [sessionMsg, setSessionMsg] = useState('')

  if (!user) {
    return (
      <div className="wrap page account-page">
        <Back to="#/" text="All projects" />
        <div className="account-section stack">
          <h1>You’re using guest mode</h1>
          <p>
            Create an account or sign in to sync your saved projects, parts lists, offers, and inbox
            across devices without managing a manual key file.
          </p>
          <div className="account-actions">
            <a className="primary" href="#/login">
              <LogIn size={18} />
              Sign in
            </a>
            <a className="outline" href="#/signup">
              <UserPlus size={18} />
              Create account
            </a>
          </div>
        </div>
        <div className="account-section stack">
          <h2>
            <KeyRound size={19} />
            Guest access key
          </h2>
          <p>
            Prefer to stay without an account? Back up your browser’s private guest key so you don’t
            lose access to your posts and messages.
          </p>
          <div className="account-actions">
            <Access />
            <a className="text" href="#/delete">
              Delete guest data
            </a>
          </div>
        </div>
      </div>
    )
  }

  const initials = (user.displayName || user.username).slice(0, 2).toUpperCase()

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setProfileErr('')
    setProfileMsg('')
    const mail = email.trim()
    if (mail && (mail.length > 254 || !EMAIL_RE.test(mail))) {
      setProfileErr('Enter a valid email address, or leave it blank.')
      return
    }
    setProfileBusy(true)
    try {
      const res = await updateProfile(displayName.trim(), mail)
      onUpdate(res.user)
      setDisplayName(res.user.displayName)
      setEmail(res.user.email || '')
      setProfileMsg('Profile updated.')
    } catch (err) {
      setProfileErr(labelOf(err))
    } finally {
      setProfileBusy(false)
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault()
    setPwErr('')
    setPwMsg('')
    if (!currentPassword) {
      setPwErr('Enter your current password.')
      return
    }
    if (newPassword.length < 8) {
      setPwErr('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwErr('New passwords do not match.')
      return
    }
    setPwBusy(true)
    try {
      await changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPwMsg('Password updated. Other devices have been signed out.')
    } catch (err) {
      setPwErr(labelOf(err))
    } finally {
      setPwBusy(false)
    }
  }

  async function handleSignOutOthers() {
    setSessionBusy(true)
    setSessionMsg('')
    try {
      await logoutOtherDevices()
      setSessionMsg('Signed out of all other devices.')
    } catch (err) {
      setSessionMsg(labelOf(err))
    } finally {
      setSessionBusy(false)
    }
  }

  return (
    <div className="wrap page account-page">
      <Back to="#/" text="All projects" />

      <div className="account-hero">
        <div className="account-avatar" aria-hidden="true">
          {initials}
        </div>
        <div>
          <h1>{user.displayName}</h1>
          <div className="account-meta">
            <span>@{user.username}</span>
            <span>Joined {date(user.created)}</span>
            <span className="account-badge">
              <Cloud size={14} />
              Synced across devices
            </span>
          </div>
        </div>
      </div>

      {migratedNotice && (
        <div className="auth-success" role="status" style={{ marginBottom: 18 }}>
          <CheckCircle2 size={20} />
          <span>Your guest posts, chats, and saved projects have been moved into your account.</span>
        </div>
      )}

      <section className="account-section">
        <h2>
          <UserIcon size={19} />
          Profile details
        </h2>
        <p>Your email is private and never shown on public listings or chats.</p>
        {profileErr && (
          <div className="error" role="alert" style={{ marginBottom: 12 }}>
            {profileErr}
          </div>
        )}
        {profileMsg && (
          <div className="auth-success" role="status" style={{ marginBottom: 12 }}>
            <CheckCircle2 size={18} />
            <span>{profileMsg}</span>
          </div>
        )}
        <form className="stack" onSubmit={saveProfile} noValidate>
          <label>
            Display name
            <input
              type="text"
              maxLength={40}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={profileBusy}
            />
          </label>
          <label>
            Email (optional, private)
            <input
              type="email"
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Optional — used for sign-in"
              disabled={profileBusy}
            />
          </label>
          <div className="account-actions">
            <button type="submit" className="primary" disabled={profileBusy}>
              {profileBusy ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </section>

      <section className="account-section">
        <h2>
          <KeyRound size={19} />
          Change password
        </h2>
        <p>Updating your password signs out all other devices automatically.</p>
        {pwErr && (
          <div className="error" role="alert" style={{ marginBottom: 12 }}>
            {pwErr}
          </div>
        )}
        {pwMsg && (
          <div className="auth-success" role="status" style={{ marginBottom: 12 }}>
            <CheckCircle2 size={18} />
            <span>{pwMsg}</span>
          </div>
        )}
        <form className="stack" onSubmit={savePassword} noValidate>
          <PasswordField
            label="Current password"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
            disabled={pwBusy}
          />
          <PasswordField
            label="New password"
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            minLength={8}
            hint="At least 8 characters."
            disabled={pwBusy}
          />
          <PasswordField
            label="Confirm new password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            minLength={8}
            disabled={pwBusy}
          />
          <div className="account-actions">
            <button type="submit" className="outline" disabled={pwBusy}>
              {pwBusy ? 'Updating…' : 'Update password'}
            </button>
          </div>
        </form>
      </section>

      <section className="account-section">
        <h2>
          <LogOut size={19} />
          Sessions
        </h2>
        <p>Sign out of this browser or revoke access on other phones and computers.</p>
        {sessionMsg && (
          <div className="auth-success" role="status" style={{ marginBottom: 12 }}>
            <CheckCircle2 size={18} />
            <span>{sessionMsg}</span>
          </div>
        )}
        <div className="account-actions">
          <button
            type="button"
            className="outline"
            disabled={sessionBusy}
            onClick={() => {
              setSessionBusy(true)
              onLogout().finally(() => setSessionBusy(false))
            }}
          >
            <LogOut size={17} />
            Sign out
          </button>
          <button
            type="button"
            className="text"
            disabled={sessionBusy}
            onClick={handleSignOutOthers}
          >
            Sign out other devices
          </button>
        </div>
      </section>

      <section className="account-section account-danger">
        <h2>
          <Trash2 size={19} />
          Delete account
        </h2>
        <p>
          Permanently remove your account, synced projects, listings, photos, and message threads.
        </p>
        <div className="account-actions">
          <a className="outline" href="#/delete">
            <Trash2 size={16} />
            Go to delete account
          </a>
        </div>
      </section>
    </div>
  )
}
