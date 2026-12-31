import React, { Suspense, useState, useEffect, useRef } from 'react'
import {
  Activity,
  Bookmark,
  Plus,
  SlidersHorizontal,
  Search,
  LayoutGrid,
  Bot,
  House,
  AudioLines,
  Cpu,
  Wrench,
  Sparkles,
  ArrowRight,
  Layers,
  LogIn,
  Recycle,
  ArrowDownNarrowWide,
  Menu,
  MessageCircle,
  User as UserIcon,
  X,
} from 'lucide-react'
import { projects, groups, levels, devices } from './catalog'
import {
  type Library,
  type Inbox,
  type Project,
  type Plan,
  type Listing,
  type User,
  planFor,
  img,
  go,
  uid,
} from './model'
import {
  api,
  guestToken,
  sessionToken,
  setSessionToken,
  logoutAccount,
  fetchMe,
  getCloudLibrary,
  saveCloudLibrary,
  dataKey,
  userDataKey,
  browse,
  tokenName,
  sessionName,
} from './api'
import Guides from './Guides'
import { matches, recoveryKey } from '../shared/match.mjs'
import { Modal, Save } from './ui'
import { Access } from './Account'
import { AuthPage, AccountPage } from './Auth'
import { Photos, ProjectImage } from './Photos'
import { ProjectCost, reuseCount } from './Costs'
import { LocationButton, ThemeButton, useRegion } from './Preferences'
import { Trust } from './Trust'
import Onboarding from './Onboarding'
import Exchange from './Exchange'
import Tutorials from './Tutorials'
import Forum from './Forum'
import Matcher from './Matcher'
import { Mascot } from './Mascot'

const Mascot3D = React.lazy(() => import('./Mascot3D'))
const Planner = React.lazy(() => import('./Planner'))

const icons = [LayoutGrid, Bot, House, AudioLines, Cpu, Wrench, Activity, Sparkles]
const platforms = [
  ['', 'All platforms'],
  ['arduino', 'Arduino (Uno / Nano)'],
  ['esp', 'ESP32 / ESP8266'],
  ['pico', 'Raspberry Pi Pico'],
  ['pi', 'Raspberry Pi'],
  ['none', 'No microcontroller'],
] as const
function matchesPlatform(p: Project, platform: string) {
  if (!platform) return true
  const keys = new Set(p.items.map((i) => i.key))
  if (platform === 'arduino') return keys.has('uno') || keys.has('nano')
  if (platform === 'esp') return keys.has('esp') || keys.has('esp8266')
  if (platform === 'pico') return keys.has('pico')
  if (platform === 'pi') return keys.has('pi') || keys.has('pizero')
  if (platform === 'none')
    return (
      !keys.has('uno') &&
      !keys.has('nano') &&
      !keys.has('esp') &&
      !keys.has('esp8266') &&
      !keys.has('pico') &&
      !keys.has('pi') &&
      !keys.has('pizero')
    )
  return true
}
const emptyLibrary: Library = { saved: [], plans: {}, offers: [] }
function readLibrary(storageKey: string): Library {
  try {
    const x = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (x?.plans && x?.saved && x?.offers) return x
  } catch {}
  return emptyLibrary
}
function mergeLibraries(a: Library, b: Library): Library {
  const saved = Array.from(new Set([...a.saved, ...b.saved]))
  const offers = Array.from(new Set([...a.offers, ...b.offers]))
  const plans: Record<string, Plan> = { ...a.plans }
  for (const [id, plan] of Object.entries(b.plans)) {
    if (!plans[id] || (plan.updated || 0) >= (plans[id].updated || 0)) {
      plans[id] = plan
    }
  }
  return { saved, plans, offers }
}
function normalizePath() {
  if (location.hash.startsWith('#/')) {
    const clean = '/' + location.hash.slice(2).replace(/^\/+/, '')
    history.replaceState(null, '', clean)
    return clean
  }
  return location.pathname || '/'
}
export default function App() {
  const { country } = useRegion()
  const [pathname, setPathname] = useState(normalizePath)
  const [search, setSearch] = useState(location.search)
  const [user, setUser] = useState<User | null>(null)
  const [migratedNotice, setMigratedNotice] = useState(false)
  const guestKey = dataKey(guestToken())
  const storageKey = user ? userDataKey(user.id) : guestKey
  const [lib, set] = useState<Library>(() => readLibrary(guestKey))
  const [posts, setPosts] = useState<Listing[]>([])
  const [inbox, setInbox] = useState<Inbox>()
  const [mailError, setMailError] = useState('')
  const [loading, setLoading] = useState(true)
  const sequence = useRef(0)
  const syncTimer = useRef<number | undefined>(undefined)
  async function syncIn(loggedInUser: User, mergeGuest: boolean) {
    const localAccount = readLibrary(userDataKey(loggedInUser.id))
    const localBase = mergeGuest
      ? mergeLibraries(localAccount, readLibrary(guestKey))
      : localAccount
    try {
      const { library: remote } = await getCloudLibrary()
      const merged = remote ? mergeLibraries(remote, localBase) : localBase
      set(merged)
      try {
        localStorage.setItem(userDataKey(loggedInUser.id), JSON.stringify(merged))
      } catch {}
      if (!remote || JSON.stringify(merged) !== JSON.stringify(remote)) {
        saveCloudLibrary(merged).catch(() => {})
      }
    } catch {
      set(localBase)
    }
  }
  useEffect(() => {
    if (!sessionToken()) return
    let active = true
    fetchMe()
      .then((u) => {
        if (!active) return
        if (u) {
          setUser(u)
          syncIn(u, false)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  async function handleAuth(loggedInUser: User, newSessionToken: string, migrated?: boolean) {
    setSessionToken(newSessionToken)
    setUser(loggedInUser)
    setMigratedNotice(!!migrated)
    await syncIn(
      loggedInUser,
      !!migrated || !readLibrary(userDataKey(loggedInUser.id)).saved.length,
    )
    await refresh()
  }
  async function handleLogout() {
    await logoutAccount()
    setUser(null)
    setMigratedNotice(false)
    set(readLibrary(guestKey))
    go('')
    await refresh()
  }
  async function refresh() {
    const current = ++sequence.current
    try {
      const result = await api<Inbox>('inbox')
      if (current === sequence.current) {
        setInbox(result)
        setMailError('')
      }
    } catch (e) {
      if (current === sequence.current) setMailError((e as Error).message)
    }
  }
  const unread = inbox?.threads.reduce((n, t) => n + t.unread, 0) || 0
  const [failure, error] = useState('')
  const [creating, create] = useState(false)
  const [menu, showMenu] = useState(false)
  const [title, setTitle] = useState('')
  const [route = '', id = ''] = pathname.replace(/^\/+/, '').split('/')
  const page = route === 'welcome' ? '' : route
  useEffect(() => {
    if (route === 'welcome') {
      window.dispatchEvent(new Event('repart-onboard'))
      history.replaceState(null, '', '/')
      setPathname('/')
    }
  }, [route])
  function update(data: Partial<Library>) {
    const next = { ...lib, ...data }
    set(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      error('Saving is unavailable. Enable browser storage to keep your changes.')
    }
    if (user) {
      window.clearTimeout(syncTimer.current)
      syncTimer.current = window.setTimeout(() => {
        saveCloudLibrary(next).catch(() => {})
      }, 500)
    }
  }
  function save(plan: Plan) {
    update({ plans: { ...lib.plans, [plan.id]: { ...plan, updated: Date.now() } } })
  }
  function toggle(id: string) {
    update({
      saved: lib.saved.includes(id) ? lib.saved.filter((s) => s !== id) : [id, ...lib.saved],
    })
  }
  useEffect(() => {
    const move = () => {
      setPathname(normalizePath())
      setSearch(location.search)
      create(false)
      window.scrollTo(0, 0)
      document.getElementById('main')?.focus({ preventScroll: true })
    }
    const onLinkClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return
      const target = e.target
      if (!(target instanceof Element)) return
      const a = target.closest<HTMLAnchorElement>('a[href]')
      if (!a || a.target || a.hasAttribute('download')) return
      const raw = a.getAttribute('href')
      if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return
      let url: URL
      try {
        url = new URL(a.href, location.href)
      } catch {
        return
      }
      if (url.origin !== location.origin) return
      e.preventDefault()
      if (url.pathname !== location.pathname || url.search !== location.search || location.hash) {
        history.pushState(null, '', url.pathname + url.search)
        move()
      }
    }
    window.addEventListener('popstate', move)
    window.addEventListener('hashchange', move)
    document.addEventListener('click', onLinkClick)
    return () => {
      window.removeEventListener('popstate', move)
      window.removeEventListener('hashchange', move)
      document.removeEventListener('click', onLinkClick)
    }
  }, [])
  useEffect(() => {
    let active = true
    const reload = () => {
      refresh()
      if (['plan', 'exchange'].includes(page))
        browse(page === 'plan' && country ? country : undefined)
          .then((list) => {
            if (active) {
              setPosts(list)
              error('')
            }
          })
          .catch((e) => {
            if (active) error(e.message)
          })
          .finally(() => {
            if (active) setLoading(false)
          })
    }
    setLoading(true)
    reload()
    const timer = setInterval(
      () => {
        if (!document.hidden) reload()
      },
      page === 'inbox' ? 12000 : 60000,
    )
    window.addEventListener('focus', reload)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('focus', reload)
    }
  }, [pathname, country])
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey) set(readLibrary(storageKey))
      if (event.key === tokenName || event.key === sessionName || event.key === null)
        location.reload()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [storageKey])
  const project = projects.find((p) => p.id === id)
  const plan = (Object.hasOwn(lib.plans, id) && lib.plans[id]) || (project && planFor(project))
  useEffect(() => {
    const titles: Record<string, string> = {
      '': 'FindHardware — Budget electronics projects and free hardware',
      saved: 'Saved projects — FindHardware',
      guides: id
        ? (devices.find((d) => d.id === id)?.title || 'Device') + ' salvage guide — FindHardware'
        : 'Salvage guide — FindHardware',
      exchange: 'Hardware exchange — FindHardware',
      build: 'Plan a project from your parts — FindHardware',
      forum: 'Maker forum — FindHardware',
      tutorials: 'Robotics & hardware tutorials — FindHardware',
      give: 'Give hardware — FindHardware',
      listing: 'Hardware listing — FindHardware',
      edit: 'Edit listing — FindHardware',
      inbox: id ? 'Conversation — FindHardware' : 'Inbox — FindHardware',
      login: 'Sign in — FindHardware',
      signup: 'Create account — FindHardware',
      account: 'Account settings — FindHardware',
      privacy: 'Privacy notice — FindHardware',
      terms: 'Terms & community rules — FindHardware',
      support: new URLSearchParams(search).has('project')
        ? 'Share your build — FindHardware'
        : 'Support — FindHardware',
      delete: 'Delete data — FindHardware',
      help: 'How it works — FindHardware',
      photos: 'Photo credits — FindHardware',
    }
    document.title =
      page === 'plan' && plan
        ? `${plan.title} — FindHardware`
        : titles[page] || 'FindHardware — Local hardware exchange'
  }, [page, id, plan?.title, search])
  const start = () => {
    setTitle('')
    create(true)
  }
  const links = [
    ['', 'Projects'],
    ['build', 'Plan a project'],
    ['forum', 'Forum'],
    ['tutorials', 'Tutorials'],
    ['guides', 'Salvage'],
    ['exchange', 'Exchange'],
  ]
  return (
    <>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <header>
        <div className="wrap top">
          <a className="brand" href="/">
            <img alt="" src={import.meta.env.BASE_URL + 'icon.svg'} />
            FindHardware
          </a>
          <LocationButton />
          <nav aria-label="Main">
            {links.map(([path, label]) => (
              <a
                key={path}
                href={'/' + path}
                aria-current={
                  page === path ||
                  (!path && page === 'plan') ||
                  (path === 'exchange' && ['give', 'listing', 'edit'].includes(page))
                    ? 'page'
                    : undefined
                }
              >
                {label}
              </a>
            ))}
            <button
              className="menu-button"
              type="button"
              aria-haspopup="dialog"
              onClick={() => showMenu(true)}
            >
              <Menu size={16} /> More
            </button>
          </nav>
          <div className="actions">
            <ThemeButton />
            <a
              aria-current={page === 'saved' ? 'page' : undefined}
              className="icon"
              href="/saved"
              title="Saved projects"
              aria-label="Saved projects"
            >
              <Bookmark />
            </a>
            <a
              aria-current={page === 'inbox' ? 'page' : undefined}
              className="icon"
              href="/inbox"
              title="Inbox"
              aria-label="Inbox"
            >
              <MessageCircle />
              {unread > 0 && <span className="unread">{unread > 99 ? '99+' : unread}</span>}
            </a>
            <a
              aria-current={['login', 'signup', 'account'].includes(page) ? 'page' : undefined}
              className="account-btn"
              href={user ? '/account' : '/login'}
              title={user ? 'Account (@' + user.username + ')' : 'Sign in'}
              aria-label={user ? 'Account (@' + user.username + ')' : 'Sign in'}
            >
              {user ? <UserIcon /> : <LogIn />}
              <span className="account-btn-label">{user ? user.username : 'Sign in'}</span>
            </a>
            <a className="primary" href="/give" aria-label="Give hardware">
              <Plus />
              <span>Give hardware</span>
            </a>
          </div>
        </div>
      </header>
      {menu && (
        <Modal title="Browse FindHardware" close={() => showMenu(false)}>
          <div className="mobile-links">
            {[...links, ['give', 'Give hardware'], ['help', 'How it works']].map(
              ([path, label]) => (
                <a key={path} href={'/' + path} className="rowlink" onClick={() => showMenu(false)}>
                  {label}
                  <ArrowRight size={16} />
                </a>
              ),
            )}
          </div>
        </Modal>
      )}
      <main id="main" tabIndex={-1}>
        {failure && (
          <div className="wrap error" role="alert">
            {failure}
            <button onClick={() => error('')} aria-label="Dismiss">
              <X />
            </button>
          </div>
        )}
        {!page || page === 'saved' ? (
          <Catalog key={page} lib={lib} toggle={toggle} saved={page === 'saved'} start={start} />
        ) : page === 'plan' && plan ? (
          <Suspense
            fallback={
              <p className="wrap page" role="status">
                Loading plan…
              </p>
            }
          >
            <Planner
              key={plan.id}
              plan={plan}
              save={save}
              posts={posts}
              toggle={() => toggle(plan.id)}
              saved={lib.saved.includes(plan.id)}
            />
          </Suspense>
        ) : page === 'login' || page === 'signup' ? (
          <AuthPage mode={page} user={user} onAuth={handleAuth} />
        ) : page === 'account' ? (
          <AccountPage
            user={user}
            migratedNotice={migratedNotice}
            onUpdate={setUser}
            onLogout={handleLogout}
          />
        ) : ['privacy', 'terms', 'support', 'delete'].includes(page) ? (
          <Trust key={search} page={page} user={user} />
        ) : page === 'photos' ? (
          <Photos />
        ) : page === 'help' ? (
          <Help />
        ) : page === 'guides' ? (
          <Guides id={id} />
        ) : page === 'build' ? (
          <Matcher save={save} existingPlans={lib.plans} />
        ) : page === 'forum' ? (
          <Forum id={id} user={user} />
        ) : page === 'tutorials' ? (
          <Tutorials />
        ) : (
          <Exchange
            key={page === 'exchange' ? pathname + country : pathname}
            page={page}
            id={id}
            posts={posts}
            start={start}
            refresh={refresh}
            inbox={inbox}
            error={mailError}
            loading={loading}
            user={user}
          />
        )}
      </main>
      <footer>
        <div className="wrap between">
          <LocationButton full />

          <button
            onClick={() => {
              if (!page) window.dispatchEvent(new Event('repart-onboard'))
              else go('welcome')
            }}
          >
            Quick tour
          </button>
          <a href="/help">How it works</a>
          <a href="/photos">Photo credits</a>
          <a href="/terms">Community rules</a>
          <a href="/privacy">Privacy</a>
          <a href="/support">Support</a>
          <a href="/delete">Delete data</a>
        </div>
      </footer>
      {creating && (
        <Modal title="Start a project" close={() => create(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              if (!title.trim()) return
              const id = uid()
              save({ id, title: title.trim(), template: null, links: {}, items: [], updated: 0 })
              create(false)
              go('plan/' + id)
            }}
          >
            <label>
              Project name
              <input
                required
                maxLength={70}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Bike light"
              />
            </label>
            <button className="primary" disabled={!title.trim()}>
              Create parts list <ArrowRight />
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}
let last = {
  q: '',
  group: 0,
  level: '',
  platform: '',
  order: '',
  small: false,
  ceiling: '',
  currency: '',
  salvage: false,
}
function Catalog({
  lib,
  saved,
  toggle,
  start,
}: {
  lib: Library
  saved: boolean
  toggle: (id: string) => void
  start: () => void
}) {
  const { budget } = useRegion()
  const [q, query] = useState(saved ? '' : last.q)
  const [group, select] = useState(saved ? 0 : last.group)
  const [filter, open] = useState(false)
  const [level, difficulty] = useState(saved ? '' : last.level)
  const [platform, setPlatform] = useState(saved ? '' : last.platform)
  const [order, sort] = useState(saved ? '' : last.order)
  const [small, limit] = useState(saved ? false : last.small)
  const [salvage, setSalvage] = useState(!saved && last.salvage)
  const [amount, setAmount] = useState({
    value: saved ? '' : last.ceiling,
    currency: last.currency,
  })
  const currency = budget.currency
  const ceiling = amount.currency === currency ? amount.value : ''
  const maxSpend = (value: string) => setAmount({ value, currency })
  useEffect(() => {
    if (!saved) last = { q, group, level, platform, order, small, salvage, ceiling, currency }
  }, [saved, q, group, level, platform, order, small, salvage, ceiling, currency])
  const all = projects.filter((p) => !saved || lib.saved.includes(p.id) || lib.plans[p.id])
  const foundDevices = q.trim()
    ? devices.filter((d) => matches(q, d.title) || matches(q, d.finds.map((f) => f[0]).join(' ')))
    : []
  const price = (p: Project) => {
    const result = budget.estimate(lib.plans[p.id] || p)
    return result.unpriced ? Infinity : result.cost
  }
  const rows = all.filter(
    (p) =>
      (!group || groups[group] === p.category) &&
      (!level || p.level === level) &&
      matchesPlatform(p, platform) &&
      (!small || p.items.length <= 6) &&
      (!salvage || reuseCount(lib.plans[p.id] || p) > 0) &&
      (!ceiling || price(p) <= Number(ceiling)) &&
      (matches(
        q,
        [p.title, p.tags, p.category, ...p.items.flatMap((i) => [i.name, i.term])].join(' '),
      ) ||
        foundDevices.some((d) =>
          d.finds.some((f) => p.items.some((i) => f[2].includes(recoveryKey(i.key, p.id)))),
        )),
  )
  if (order === 'name') rows.sort((a, b) => a.title.localeCompare(b.title))
  if (order === 'cost') rows.sort((a, b) => price(a) - price(b))
  if (order === 'reuse')
    rows.sort((a, b) => reuseCount(lib.plans[b.id] || b) - reuseCount(lib.plans[a.id] || a))
  if (order === 'parts') rows.sort((a, b) => a.items.length - b.items.length)
  if (order === 'level') rows.sort((a, b) => levels.indexOf(a.level) - levels.indexOf(b.level))
  const plans = Object.values(lib.plans).filter((p) => !p.template)
  const reset = () => {
    query('')
    select(0)
    difficulty('')
    setPlatform('')
    sort('')
    limit(false)
    maxSpend('')
    setSalvage(false)
  }
  const filters =
    Number(!!level) +
    Number(!!platform) +
    Number(small) +
    Number(!!order) +
    Number(!!ceiling) +
    Number(salvage)
  return (
    <>
      {!saved && (
        <div className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <h1>What do you want to build?</h1>
              <p>
                Build on a student budget. Reuse old electronics to cut e-waste and see what’s left
                to buy.
              </p>
              <form
                className="search"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (rows.length === 1 && !foundDevices.length) go('plan/' + rows[0].id)
                  else document.querySelector('.catalog')?.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                <Search />
                <input
                  type="search"
                  aria-label="Search projects and parts"
                  value={q}
                  placeholder="Find a project or part"
                  onChange={(e) => query(e.target.value)}
                />
                <button className="primary">Search</button>
              </form>
              <div className="hero-shortcuts">
                <a href="/build">
                  Use my parts <ArrowRight size={14} />
                </a>
                <a href="/guides">
                  Salvage <ArrowRight size={14} />
                </a>
                <a href="/exchange">
                  Free parts <ArrowRight size={14} />
                </a>
              </div>
            </div>
            <div className="hero-mascot">
              <Suspense fallback={<Mascot size={172} />}>
                <Mascot3D size={208} interactive />
              </Suspense>
            </div>
          </div>
        </div>
      )}
      {!saved && <Onboarding start={start} />}
      <div className="wrap catalog">
        <div className="between titleline">
          {saved ? (
            <h1>Saved projects</h1>
          ) : (
            <h2>
              {q || group || filters
                ? `${rows.length} matching ${rows.length === 1 ? 'project' : 'projects'}`
                : `Explore ${projects.length} projects`}
            </h2>
          )}
          <div className="catalog-actions">
            {!saved && (
              <button
                type="button"
                className="sort-price"
                aria-pressed={order === 'cost'}
                onClick={() => sort(order === 'cost' ? '' : 'cost')}
              >
                <ArrowDownNarrowWide size={17} /> Lowest cost
              </button>
            )}
            <button className="text new-plan" aria-label="Start from scratch" onClick={start}>
              <Plus />
              <span>Start from scratch</span>
            </button>
          </div>
        </div>
        {saved &&
          plans.map((p) => (
            <a className="rowlink" key={p.id} href={'/plan/' + p.id}>
              <Wrench />
              <span className="saved-plan">
                {p.title}
                <small>
                  {p.items.length} {p.items.length === 1 ? 'part' : 'parts'}
                  {p.items.length > 0 && (
                    <>
                      {' '}
                      · <ProjectCost plan={p} />
                    </>
                  )}
                </small>
              </span>
              <ArrowRight />
            </a>
          ))}
        {!saved && (
          <div className="between toolrow">
            <label className="mobile-category">
              <LayoutGrid size={17} />
              <select
                aria-label="Project category"
                value={group}
                onChange={(e) => select(Number(e.target.value))}
              >
                {groups.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <div className="categories">
              {groups.map((g, i) => {
                const Icon = icons[i]
                return (
                  <button
                    type="button"
                    key={g}
                    aria-pressed={group === i}
                    onClick={() => select(i)}
                  >
                    <Icon />
                    {g}
                  </button>
                )
              })}
            </div>
            <button className="outline" onClick={() => open(true)}>
              <SlidersHorizontal />
              Filters &amp; budget{filters ? ' (' + filters + ')' : ''}
            </button>
          </div>
        )}
        {ceiling && (
          <button
            type="button"
            className="budget-chip"
            onClick={() => maxSpend('')}
            aria-label="Clear maximum budget"
          >
            Up to {budget.money(Number(ceiling))} <X size={15} />
          </button>
        )}
        {foundDevices.length > 0 && (
          <div className="found">
            {foundDevices.map((d) => (
              <a key={d.id} className="rowlink" href={'/guides/' + d.id}>
                <img src={img(d.id)} alt="" />
                <span>
                  {d.title}
                  <small>See reusable parts</small>
                </span>
                <ArrowRight />
              </a>
            ))}
          </div>
        )}
        <div className="grid">
          {rows.map((p) => (
            <ProjectCard
              key={p.id}
              p={p}
              plan={lib.plans[p.id]}
              saved={lib.saved.includes(p.id)}
              toggle={() => toggle(p.id)}
            />
          ))}
        </div>
        {!rows.length && !(saved && plans.length > 0) && (
          <div className="empty">
            <Mascot size={92} />
            <h3>{saved ? 'No saved projects yet' : 'No projects match'}</h3>
            <p>
              {saved
                ? 'Bookmark a project or start a parts list to find it here.'
                : 'Try a different part or start your own list.'}
            </p>
            {saved ? (
              <a className="primary" href="/">
                Explore projects
              </a>
            ) : (
              <button className="outline" onClick={reset}>
                Reset search
              </button>
            )}
          </div>
        )}
      </div>
      {filter && (
        <Modal title="Filter projects" close={() => open(false)}>
          <div className="stack">
            <label>
              Maximum cost ({currency})
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="Any budget"
                value={ceiling}
                onChange={(e) =>
                  maxSpend(e.target.value && Number(e.target.value) >= 0 ? e.target.value : '')
                }
              />
            </label>
            <label>
              Difficulty
              <select value={level} onChange={(e) => difficulty(e.target.value)}>
                <option value="">All levels</option>
                {levels.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <label>
              Platform / controller
              <select value={platform} onChange={(e) => setPlatform(e.target.value)}>
                {platforms.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select value={order} onChange={(e) => sort(e.target.value)}>
                <option value="">Featured</option>
                <option value="cost">Lowest cost first</option>
                <option value="reuse">Most reuse options</option>
                <option value="level">Beginner first</option>
                <option value="parts">Fewest parts</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </label>
            <label className="horizontal">
              <input type="checkbox" checked={small} onChange={(e) => limit(e.target.checked)} />
              Six parts or fewer
            </label>
            <label className="horizontal">
              <input
                type="checkbox"
                checked={salvage}
                onChange={(e) => setSalvage(e.target.checked)}
              />
              Has a salvage guide
            </label>
            <div className="between">
              <button
                onClick={() => {
                  difficulty('')
                  setPlatform('')
                  limit(false)
                  maxSpend('')
                  setSalvage(false)
                  sort('')
                }}
              >
                Clear filters
              </button>
              <button className="primary" onClick={() => open(false)}>
                Show {rows.length} projects
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
function ProjectCard({
  p,
  plan,
  saved,
  toggle,
}: {
  p: Project
  plan?: Plan
  saved: boolean
  toggle: () => void
}) {
  const items = plan?.items || p.items
  const reuse = reuseCount(plan || p)
  return (
    <article className="card">
      <a href={'/plan/' + p.id}>
        <div className={'picture shot-' + p.id}>
          <ProjectImage id={p.id} />
        </div>
        <h3>{p.title}</h3>
        <div className="price-row">
          <ProjectCost plan={plan || p} />
          {reuse > 0 && (
            <span className="reuse-label">
              <Recycle size={14} />
              {reuse} reuse {reuse === 1 ? 'idea' : 'ideas'}
            </span>
          )}
        </div>
        <div className="meta">
          <span>
            <i className={'level l' + levels.indexOf(p.level)}>
              <b />
              <b />
              <b />
            </i>
            {p.level}
          </span>
          <span>
            <Layers />
            {items.length} parts
          </span>
        </div>
        {plan && (
          <progress
            aria-label="Parts collected"
            max={items.length || 1}
            value={items.filter((i) => i.qty === i.have).length}
          />
        )}
      </a>
      <Save active={saved} onClick={toggle} name={p.title} />
    </article>
  )
}
function Help() {
  const { country } = useRegion()
  return (
    <div className="wrap page help">
      <h1>How FindHardware works</h1>
      <h2>Make the most of what you have</h2>
      <p>
        Choose{' '}
        <a className="text" href="/build">
          Plan a project
        </a>{' '}
        to match parts you own to builds. Use{' '}
        <a className="text" href="/guides">
          Salvage
        </a>{' '}
        to check what an old device might contain. Reuse a working device whole when you can, and
        offer spare parts to other builders.
      </p>
      <h2>Find parts for a build</h2>
      <p>
        Open a project and tick what you already own. Choose Find for each missing part to see free
        offers, potential salvage sources and shops for your region. Enter the price of a listing or
        a local quote to update your budget. Only missing quantities count toward the total.
      </p>
      <p>
        Project photos show example builds. A device guide describes possible parts, not a guarantee
        of fit. Check the actual model, specifications and condition. Shop links go to third
        parties. Prices and availability can change.
      </p>
      <h2>Set your location and prices</h2>
      <p>
        Use the globe in the header to change country or switch to worldwide prices in US dollars.
        Automatic mode checks your network’s country, then your browser settings. It never asks for
        GPS. We use regional prices for selected parts and convert other estimates using{' '}
        <a className="text" href="https://frankfurter.dev/" target="_blank" rel="noreferrer">
          Frankfurter
        </a>
        . The figures exclude tools, shipping and taxes. Currency data uses{' '}
        <a
          className="text"
          href={import.meta.env.BASE_URL + 'Unicode-LICENSE.txt'}
          target="_blank"
          rel="noreferrer"
        >
          Unicode CLDR
        </a>
        .
      </p>
      <h2>Share a wishlist or give hardware</h2>
      <p>
        Publish your missing parts or a free offer with a general pickup area. Posts, photos and
        notes are public for up to 30 days. Keep names, addresses and contact details out of posts
        and photos. If your needs change, choose Update wishlist to refresh the public list.
      </p>
      <h2>Get replies and arrange pickup</h2>
      <p>
        Check your{' '}
        <a href="/inbox" className="text">
          inbox
        </a>{' '}
        for messages. There are no email alerts. Reserve an offer from the chat, meet at a
        supervised public location, and close the listing after pickup. If you are under 18, involve
        a trusted adult.
      </p>
      <p>
        Never send payment for a FindHardware offer. Report inappropriate content or block someone
        in chat. For unusable devices, look for a local e-waste collection service.
        {country === 'SG' && (
          <>
            {' '}
            <a
              href="https://www.nea.gov.sg/our-services/waste-management/3r-programmes-and-resources/e-waste-management/where-to-recycle-e-waste"
              target="_blank"
              rel="noreferrer"
              className="text"
            >
              Singapore e-waste collection options
            </a>
            .
          </>
        )}
      </p>
      <h2>Accounts, guest access, and privacy</h2>
      <p>
        You can browse and use FindHardware as a guest or create an optional account to sync your
        saved projects, listings, and inbox across devices. If you stay in guest mode, save a
        private copy of your browser key before switching devices — anyone with that key can read
        your chats and manage your posts, and we cannot recover a lost guest key.
      </p>
      <div className="horizontal" style={{ gap: 12, flexWrap: 'wrap' }}>
        <a className="outline" href="/login">
          Sign in or create account
        </a>
        <Access />
      </div>
      <p>
        Messages are stored on the server and hidden from other guests. Moderators can review
        reported conversations. Posts and linked messages are scheduled for deletion within a day of
        expiry or seven days after closing, whichever comes first. A daily network identifier helps
        limit spam. A record of confirmed handoffs is kept for up to 90 days.
      </p>
      <a className="text" href="/">
        Explore projects <ArrowRight />
      </a>
    </div>
  )
}
