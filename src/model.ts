import { isNative, PUBLIC_URL } from './native'
export type Part = { name: string; qty: number }
export type Item = Part & { key: string; spec: string; have: number; term: string }
export type Project = {
  id: string
  title: string
  category: string
  level: string
  desc: string
  tags: string
  items: Item[]
  reference?: [string, string]
}
export type Device = {
  id: string
  title: string
  note: string
  finds: [string, string, string[]][]
  reference?: [string, string]
}
export type Lead = { url: string; price: number; label: string; chosen: boolean }
export type Plan = {
  id: string
  template: string | null
  title: string
  items: Item[]
  updated: number
  links: Record<string, Lead[]>
  post?: string
}
export type Library = { plans: Record<string, Plan>; saved: string[]; offers: string[] }
export type User = {
  id: string
  username: string
  displayName: string
  email: string | null
  created: number
}
export type Draft = {
  kind: 'offer' | 'wish'
  title: string
  description: string
  area: string
  category?: string | null
  condition?: string | null
  quantity?: number
  template?: string | null
  parts: Part[]
}
export type Listing = Draft & {
  id: string
  created: number
  updated: number
  mine: boolean
  photo: boolean
  reserved: boolean
  reservation?: string | null
  closed: boolean
}
export type ThreadSummary = Pick<Listing, 'kind' | 'title' | 'template' | 'mine' | 'closed'> & {
  id: string
  listing: string
  at: number
  last: string
  unread: number
}
export type Inbox = { list: Listing[]; threads: ThreadSummary[] }
export type Thread = {
  id: string
  listing: Listing
  blocked: boolean
  blockedByMe: boolean
  selected: boolean
  messages: { id: number; text: string; at: number; mine: boolean }[]
}
// Bump the photo revision when replacing images at the same public paths.
export const img = (id: string) => import.meta.env.BASE_URL + 'images/' + id + '.webp?v=2'
export const uid = () => crypto.randomUUID()
export const money = (n: number) => 'S$' + n.toFixed(2)
export const date = (t: number) =>
  new Intl.DateTimeFormat('en-SG', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Singapore',
  }).format(t)
export const time = (t: number) =>
  new Intl.DateTimeFormat('en-SG', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Singapore',
  }).format(t)
export const href = (path: string) => '/' + path.replace(/^\/+/, '')
export const go = (path: string) => {
  const next = href(path)
  if (location.pathname !== next || location.hash) {
    history.pushState(null, '', next)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }
}
export const shareUrl = (path: string) =>
  (isNative ? PUBLIC_URL.replace(/\/$/, '') : location.origin) + href(path)
export const pending = (plan: Plan) =>
  plan.items.filter((i) => i.have < i.qty).map((i) => ({ name: i.name, qty: i.qty - i.have }))
export const planFor = (p: Project): Plan => ({
  id: p.id,
  title: p.title,
  template: p.id,
  items: p.items,
  links: {},
  updated: 0,
})
export const labelOf = (err: unknown) =>
  err instanceof Error ? err.message : 'Something went wrong. Please try again.'
