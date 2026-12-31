import { useAgreement } from './Agreement'
import { useState, useEffect } from 'react'
import {
  ArrowRight,
  Camera,
  Package,
  ClipboardList,
  Plus,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  ChevronRight,
  X,
  ImagePlus,
  CalendarDays,
} from 'lucide-react'
import './exchange.css'
import { type Listing, type Inbox, type User, go, img, labelOf, shareUrl, date } from './model'
import { api, photoUrl, preparePhoto } from './api'
import { areas, conditions, categories, lifetime, regionsFor, regions } from '../shared/rules.mjs'
import { matches } from '../shared/match.mjs'
import { Back, CopyLink } from './ui'
import { Report, ClosePost } from './actions'
import { Access } from './Account'
import { Chat, InboxPage } from './Inbox'
import { devices, projects } from './catalog'
import { countryName, locationLabel } from './location'
import { countryOf } from '../shared/regions.mjs'
import { PickupFields, type Pickup, validPickup } from './Pickup'
import { useRegion, LocationButton } from './Preferences'
import { hasPhoto } from './Photos'

function Offer({ listing }: { listing?: Listing }) {
  const deviceId = listing ? null : new URLSearchParams(location.search).get('device')
  const device = devices.find((d) => d.id === deviceId)
  const agreement = useAgreement()
  const [error, fail] = useState('')
  const [jpeg, photo] = useState('')
  const [keep, keepPhoto] = useState(!!listing?.photo)
  const [busy, wait] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [name, title] = useState(listing?.title || device?.title || '')
  const { country } = useRegion()
  const [chosen, change] = useState<Pickup | null>(listing ? { country: countryOf(listing), area: listing.area } : null)
  const pickup = chosen || { country, area: '' }
  const [condition, setCondition] = useState(listing?.condition || '')
  const image = jpeg ? 'data:image/jpeg;base64,' + jpeg : keep && listing ? photoUrl(listing) : ''
  return (
    <div className="wrap page">
      {device ? <Back to={'/guides/' + device.id} text={device.title} /> : <Back to="/exchange" text="Exchange" />}
      <div className="split form-layout">
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!agreement.ready || busy || processing) return
            if (!validPickup(pickup)) return fail('Choose a country and enter a town or city without a street address or postcode.')
            wait(true)
            fail('')
            const data = Object.fromEntries(new FormData(e.currentTarget))
            try {
              const l = await api<Listing>(listing ? 'edit' : 'create', {
                ...listing,
                kind: 'offer',
                jpeg,
                keepPhoto: keep,
                ...data,
                quantity: Number(data.quantity),
              })
              agreement.remember()
              go('listing/' + l.id)
            } catch (e) {
              fail(labelOf(e))
            } finally {
              wait(false)
            }
          }}
        >
          <h1>{listing ? 'Edit offer' : 'Give hardware'}</h1>
          <label>
            What are you giving away?
            <input
              required
              minLength={2}
              name="title"
              value={name}
              onChange={(e) => title(e.target.value)}
              maxLength={80}
              placeholder="e.g. Arduino Uno R3 with USB cable"
            />
          </label>
          <div className="pair">
            <label>
              Category
              <select name="category" defaultValue={listing?.category || (device ? 'Whole devices' : '')} required>
                <option disabled value="">
                  Select category
                </option>
                {categories.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Condition
              <select
                name="condition"
                required
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
              >
                <option disabled value="">
                  Select condition
                </option>
                {conditions.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          <PickupFields value={pickup} change={change} disabled={busy} />
          <label>
            Units in this offer
            <input type="number" min="1" max="999" required name="quantity" defaultValue={listing?.quantity || 1} />
          </label>
          <label>
            Details
            <textarea
              maxLength={600}
              name="description"
              defaultValue={listing?.description}
              placeholder="What works? Include the model, accessories and any faults."
            />
          </label>
          <label className="upload">
            <Camera />
            {processing ? 'Preparing photo…' : image ? 'Replace photo' : 'Add a photo (optional)'}
            <small>JPG, PNG or WebP · up to 15 MB</small>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={processing}
              onChange={async (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                e.target.value = ''
                setProcessing(true)
                fail('')
                try {
                  photo(await preparePhoto(file))
                  keepPhoto(false)
                } catch (e) {
                  fail(labelOf(e))
                } finally {
                  setProcessing(false)
                }
              }}
            />
          </label>
          {image && (
            <div className="horizontal upload-preview">
              <img src={image} alt="Upload preview" crossOrigin="anonymous" width="95" />
              <button
                className="text"
                type="button"
                onClick={() => {
                  keepPhoto(false)
                  photo('')
                }}
              >
                <X />
                Remove photo
              </button>
            </div>
          )}
          <p className="notice">
            <ShieldCheck />
            Free, public offers only. Remove personal data, check photos for addresses, and leave out
            damaged batteries or hazardous items.
          </p>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {agreement.control}
          <button className="primary" disabled={busy || processing || !agreement.ready}>
            {busy ? 'Saving…' : listing ? 'Save changes' : 'Post free offer'}
            <ArrowRight />
          </button>
        </form>
        <aside className="preview">
          <h3>Listing preview</h3>
          <div className="preview-image">
            {image ? <img src={image} crossOrigin="anonymous" alt="" /> : <ImagePlus />}
          </div>
          <h2>{name || 'Your hardware'}</h2>
          <p>
            {condition || 'Condition'} · {pickup.area ? locationLabel(pickup) : 'Pickup area'}
          </p>
          <hr />
          <p>
            One pickup for the whole offer. Post items separately if different people can collect them.
            Offers expire after 30 days.
          </p>
          <Access />
        </aside>
      </div>
    </div>
  )
}
function Picture({ l }: { l: Listing }) {
  return (
    <div className={'listing-image ' + (l.kind === 'wish' ? 'wish' : '')}>
      {l.photo ? (
        <img crossOrigin="anonymous" src={photoUrl(l)} alt={l.title} />
      ) : l.template && hasPhoto(l.template) ? (
        <img src={img(l.template)} alt="Example build" />
      ) : l.kind === 'wish' ? (
        <ClipboardList />
      ) : (
        <Package />
      )}
    </div>
  )
}
function Market({ posts, start, loading }: { posts: Listing[]; start: () => void; loading: boolean }) {
  const { country } = useRegion()
  const [tab, change] = useState('all')
  const [q, search] = useState('')
  const [region, filter] = useState('')
  const [cond, pick] = useState('')
  const local = country && region !== 'world'
  const data = posts.filter(
    (l) =>
      (tab === 'all' || l.kind === tab) &&
      (!local || countryOf(l) === country) &&
      (!region || region === 'world' || regionsFor(l.area) === region || l.area === areas[0]) &&
      (!cond || l.condition === cond) &&
      matches(q, [l.title, l.category, l.description, locationLabel(l), ...l.parts.map((p) => p.name)].join(' ')),
  )
  return (
    <div className="page wrap">
      <div className="between titleline">
        <h1>Community exchange</h1>
        <button className="text" onClick={start}>
          <Plus />
          Create wishlist
        </button>
      </div>
      <div className="market-intro"><p>Pass on spare hardware or find a free part for your next build.</p><LocationButton full /></div>
      <div className="market-tools">
        <div className="fieldIcon">
          <Search />
          <input
            aria-label="Search the exchange"
            placeholder="Search parts or places"
            type="search"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <select aria-label="Region" value={region} onChange={(e) => filter(e.target.value)}>
          <option value="">{countryName(country)}</option>
          {country && <option value="world">Worldwide</option>}
          {country === 'SG' && Object.keys(regions).map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <select
          aria-label="Condition"
          disabled={tab === 'wish'}
          value={cond}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="">All conditions</option>
          {conditions.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div className="categories exchange-tabs">
        {[
          ['all', 'All posts'],
          ['offer', 'Free offers'],
          ['wish', 'Wishlists'],
        ].map(([k, v]) => (
          <button
            key={k}
            onClick={() => {
              change(k)
              if (k === 'wish') pick('')
            }}
            aria-pressed={tab === k}
          >
            {v}
          </button>
        ))}
      </div>
      {loading ? (
        <p>Checking the exchange…</p>
      ) : data.length ? (
        <div className="grid">
          {data.map((l) => (
            <a className="card" key={l.id} href={'/listing/' + l.id}>
              <Picture l={l} />
              <div className="between">
                <span className="tag">
                  {l.mine ? 'Your ' : ''}
                  {l.kind === 'wish' ? 'Wishlist' : l.reserved ? 'Reserved' : 'Free offer'}
                </span>
                <small>{date(l.created)}</small>
              </div>
              <h3>{l.title}</h3>
              <p>{l.kind === 'wish' ? l.parts.map((p) => p.name).join(', ') : l.condition}</p>
              <small className="horizontal">
                <MapPin size={15} />
                {locationLabel(l)}
              </small>
            </a>
          ))}
        </div>
      ) : (
        <div className="empty">
          <Package />
          <h3>{posts.length ? 'No posts match these filters' : 'Start a local exchange'}</h3>
          <p>
            {posts.length
              ? 'Try another pickup area or search term.'
              : 'No one has posted yet. Offer something you have or share a parts list to tell local makers what you need.'}
          </p>
          {local && posts.some((post) => countryOf(post) !== country) && (
            <button className="text" onClick={() => filter('world')}>Browse worldwide</button>
          )}
          {posts.length ? (
            <button
              className="outline"
              onClick={() => {
                pick('')
                search('')
                filter('')
                change('all')
              }}
            >
              Clear filters
            </button>
          ) : (
            <div className="horizontal">
              <a href="/give" className="primary">
                Give hardware
              </a>
              <a href="/" className="outline">
                Plan a project
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
function ListingDetail({ post: l, inbox }: { post: Listing; inbox?: Inbox }) {
  const [message, text] = useState('')
  const agreement = useAgreement()
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
  const [parts, select] = useState<string[]>([])
  const chats = inbox?.threads.filter((t) => t.listing === l.id) || []
  const wish = l.kind === 'wish'
  const link = shareUrl('listing/' + l.id)
  const ownPlan = l.template && projects.some((p) => p.id === l.template)
  return (
    <div className="wrap page">
      <Back to="/exchange" text="Exchange" />
      <div className="split">
        <div className="listing-intro">
          <Picture l={l} />
          <div className="between">
            <span className="tag">
              {l.closed ? 'Closed' : wish ? 'Wishlist' : l.reserved ? 'Reserved' : 'Free offer'}
            </span>
            {wish && l.template && <small>Example build</small>}
          </div>
          <h1>{l.title}</h1>
          <p className="horizontal">
            <MapPin size={18} />
            {locationLabel(l)}
          </p>
          {!wish && (
            <p>
              {l.category} · {l.condition} · {l.quantity} {l.quantity === 1 ? 'unit' : 'units'}
            </p>
          )}
          {l.description && <p className="long">{l.description}</p>}
          <small className="horizontal">
            <CalendarDays size={16} />
            Posted {date(l.created)} · Expires {date(l.created + lifetime)}
          </small>
          {ownPlan && (
            <a className="text" href={'/plan/' + l.template}>
              Explore this project <ArrowRight />
            </a>
          )}
        </div>
        <section className="stack listing-side">
          {wish && (
            <>
              <h2>{l.mine ? 'Parts requested' : 'Which parts can you offer?'}</h2>
              <div>
                {l.parts.map((i) => (
                  <label className="wishPart" key={i.name}>
                    {!l.mine && (
                      <input
                        type="checkbox"
                        checked={parts.includes(i.name)}
                        onChange={(e) =>
                          select(
                            e.target.checked ? [...parts, i.name] : parts.filter((x) => x !== i.name),
                          )
                        }
                      />
                    )}
                    {i.name}
                    <b>× {i.qty}</b>
                  </label>
                ))}
              </div>
            </>
          )}
          {l.closed ? (
            <p>This listing has closed.</p>
          ) : l.mine ? (
            <>
              <h2>Share your {wish ? 'wishlist' : 'offer'}</h2>
              <CopyLink url={link} />
              <p>Send the link to your club or group chat. Replies will arrive in your FindHardware inbox.</p>
              {chats.map((t) => (
                <a key={t.id} className="rowlink" href={'/inbox/' + t.id}>
                  <span>
                    Conversation {t.id.slice(0, 5)}
                    <small>{t.last}</small>
                  </span>
                  <ChevronRight />
                </a>
              ))}
              <div className="horizontal chat-actions">
                {!wish && (
                  <a className="outline" href={'/edit/' + l.id}>
                    Edit offer
                  </a>
                )}
                <a href="/inbox" className="text">
                  Inbox <ArrowRight />
                </a>
                <ClosePost listing={l} />
              </div>
              <Access />
            </>
          ) : (
            <>
              {chats.length > 0 && (
                <a className="outline" href={'/inbox/' + chats[0].id}>
                  Open conversation <ArrowRight />
                </a>
              )}
              {l.reserved ? (
                <p>This item is reserved for pickup.</p>
              ) : (
                <form
                  className="stack"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    if (!agreement.ready || busy) return
                    wait(true)
                    fail('')
                    try {
                      const t = await api<{ id: string }>('send', {
                        id: l.id,
                        text: (
                          (parts.length ? 'I can offer ' + parts.join(', ') + '. ' : '') + message
                        ).trim(),
                      })
                      agreement.remember()
                      go('inbox/' + t.id)
                    } catch (e) {
                      fail(labelOf(e))
                    } finally {
                      wait(false)
                    }
                  }}
                >
                  <label>
                    Private message
                    <textarea
                      maxLength={Math.max(0, 580 - parts.join(', ').length)}
                      value={message}
                      onChange={(e) => text(e.target.value)}
                      placeholder={
                        wish
                          ? 'What condition are your parts in?'
                          : 'Tell the donor about your project and when you can collect.'
                      }
                    />
                  </label>
                  <p className="notice">
                    <ShieldCheck />
                    Meet at a supervised public location. Keep contact details and home addresses
                    private.
                  </p>
                  {error && (
                    <p role="alert" className="error">
                      {error}
                    </p>
                  )}
                  {agreement.control}
                  <button
                    className="primary"
                    disabled={busy || !agreement.ready || (!message.trim() && !parts.length)}
                  >
                    <Send />
                    {busy ? 'Sending…' : wish && parts.length ? 'Offer selected parts' : 'Send message'}
                  </button>
                </form>
              )}
              <Report id={l.id} />
            </>
          )}
        </section>
      </div>
    </div>
  )
}
export default function Exchange({
  page,
  id,
  posts,
  start,
  inbox,
  refresh,
  error,
  loading,
  user,
}: {
  page: string
  id: string
  posts: Listing[]
  start: () => void
  inbox?: Inbox
  refresh: () => void
  error: string
  loading: boolean
  user?: User | null
}) {
  const [post, set] = useState<Listing>()
  const [failure, fail] = useState('')
  useEffect(() => {
    if (page !== 'listing' && page !== 'edit') return
    let cancelled = false
    set(undefined)
    fail('')
    api<Listing>('read', { id })
      .then((l) => {
        if (!cancelled) {
          set(l)
          document.title = `${l.title} — FindHardware`
        }
      })
      .catch((e) => {
        if (!cancelled) fail(labelOf(e))
      })
    return () => {
      cancelled = true
    }
  }, [id, page])
  if (page === 'give') return <Offer />
  if (page === 'exchange') return <Market posts={posts} start={start} loading={loading} />
  if (page === 'inbox')
    return id ? (
      <Chat id={id} refresh={refresh} />
    ) : (
      <InboxPage data={inbox} error={error} user={user} />
    )
  if (
    failure ||
    !['edit', 'listing'].includes(page) ||
    (page === 'edit' && post && (!post.mine || post.kind !== 'offer'))
  )
    return (
      <div className="wrap page empty">
        <h2>{failure || 'Page unavailable'}</h2>
        <Back to="/exchange" text="Go to the exchange" />
      </div>
    )
  if (!post) return <div className="wrap page">Opening listing…</div>
  return page === 'edit' ? <Offer listing={post} /> : <ListingDetail post={post} inbox={inbox} />
}
