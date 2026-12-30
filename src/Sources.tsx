import { useState } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  BookmarkPlus,
} from 'lucide-react'
import { devices } from './catalog'
import { type Device, type Plan, type Item, type Listing, type Lead, img, money } from './model'
import { offersFor, sourcesFor } from '../shared/match.mjs'
import { marketplace, validatedLink } from '../shared/shops.mjs'
import indexed from './listings.json'
import './Sources.css'

const leads: Record<string, { title: string; url: string }[]> = indexed

export function Sources({
  item,
  plan,
  save,
  posts,
}: {
  item: Item
  plan: Plan
  save: (plan: Plan) => void
  posts: Listing[]
}) {
  const [term, query] = useState(item.term)
  const [adding, add] = useState(false)
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const [price, setPrice] = useState('')
  const [error, fail] = useState('')

  const offers: { post: Listing; type: string }[] = offersFor(item, posts, devices)
  const salvage: Device[] = sourcesFor(item, devices)
  const links = marketplace(term || item.name)
  const listings = plan.links[item.key] || []
  const missing = Math.max(0, item.qty - item.have)
  const change = (values: Lead[]) => save({ ...plan, links: { ...plan.links, [item.key]: values } })
  const results = Date.now() < Date.parse('2027-01-20T00:00:00+08:00') ? leads[item.key] : null

  function closeForm() {
    add(false)
    setUrl('')
    setLabel('')
    setPrice('')
    fail('')
  }

  return (
    <>
      {offers.length > 0 && (
        <div className="planner-sources-section">
          <h4>Free on FindHardware</h4>
          {offers.map(({ post: l, type }) => (
            <a key={l.id} className="rowlink" href={'#/listing/' + l.id}>
              <span>
                {l.title}
                <small>
                  {type} · {l.area}
                </small>
              </span>
              <ArrowRight aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
      {salvage.length > 0 && (
        <div className="planner-sources-section">
          <h4>Possible salvage</h4>
          {salvage.map((d) => (
            <a key={d.id} className="rowlink" href={'#/guides/' + d.id}>
              <img src={img(d.id)} alt="" />
              <span>
                {d.title}
                <small>{d.finds.find((f) => f[2].includes(item.key))?.[1] || d.note}</small>
              </span>
              <ArrowRight aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
      <div className="source">
        <h4>Search marketplaces</h4>
        <div className="fieldIcon">
          <Search aria-hidden="true" />
          <input
            value={term}
            maxLength={100}
            aria-label={'Marketplace search for ' + item.name}
            placeholder={item.name}
            onChange={(e) => query(e.target.value)}
          />
        </div>
        <div className="sources-shops">
          <a target="_blank" rel="noreferrer" className="sources-shop" href={links.carousell}>
            <span>Carousell</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
          <a target="_blank" rel="noreferrer" className="sources-shop" href={links.facebook}>
            <span>Facebook Marketplace</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
          <a target="_blank" rel="noreferrer" className="sources-shop" href={links.shopee}>
            <span>Shopee SG</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
          <a target="_blank" rel="noreferrer" className="sources-shop" href={links.amazon}>
            <span>Amazon.sg</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>
      {results && results.length > 0 && (
        <div className="leads">
          <h4>Carousell leads</h4>
          <small>
            Found 30 Dec 2026 via web search. Check fit, price and availability with the seller.
          </small>
          {results.map((r) => (
            <div className="between" key={r.url}>
              <a href={r.url} target="_blank" rel="noreferrer">
                {r.title} <ExternalLink size={14} aria-hidden="true" />
              </a>
              {!listings.some((l) => l.url === r.url) && (
                <button
                  type="button"
                  className="icon"
                  title="Compare this listing"
                  aria-label={'Compare ' + r.title}
                  onClick={() => {
                    setUrl(r.url)
                    setLabel(r.title)
                    setPrice('')
                    fail('')
                    add(true)
                  }}
                >
                  <BookmarkPlus aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {listings.length > 0 && (
        <div className="planner-sources-section">
          <h4>Price comparison</h4>
          <small>Select a unit price to count it towards your estimate.</small>
          {listings.map((l, j) => (
            <div className="between quote" key={l.url}>
              <button
                type="button"
                className={'outline' + (l.chosen ? ' chosen' : '')}
                aria-pressed={l.chosen}
                aria-label={
                  (l.chosen ? 'Unselect ' : 'Select ') + l.label + ' at ' + money(l.price) + ' each'
                }
                onClick={() =>
                  change(listings.map((other, n) => ({ ...other, chosen: n === j && !l.chosen })))
                }
              >
                {l.chosen && <Check aria-hidden="true" />}
                {money(l.price)}
              </button>
              <div className="planner-quote-meta">
                <a href={l.url} rel="noreferrer" target="_blank">
                  {l.label} <ExternalLink size={14} aria-hidden="true" />
                </a>
                {l.chosen && missing > 1 && (
                  <span className="planner-quote-total">
                    {money(l.price * missing)} for {missing}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="icon"
                aria-label={'Remove ' + l.label}
                onClick={() => change(listings.filter((_, n) => j !== n))}
              >
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
      {adding ? (
        <form
          className="stack"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            const safe = validatedLink(url.trim())
            if (!safe)
              return fail(
                'Paste an HTTPS Carousell, Facebook Marketplace, Shopee SG, or Amazon.sg listing link.',
              )
            if (listings.some((l) => l.url === safe)) return fail('This link is already saved.')
            const parsed = Number(price.trim())
            if (!price.trim() || !Number.isFinite(parsed) || parsed < 0 || parsed > 999999)
              return fail('Enter a valid price per unit in S$ (0 or more).')
            change([
              ...listings,
              {
                url: safe,
                label: label.trim() || new URL(safe).hostname,
                price: Math.round(parsed * 100) / 100,
                chosen: !listings.length,
              },
            ])
            closeForm()
          }}
        >
          <label>
            Listing link
            <input
              type="url"
              required
              maxLength={1500}
              placeholder="https://www.carousell.sg/p/... or shopee.sg / amazon.sg"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value)
                if (error) fail('')
              }}
            />
          </label>
          <label>
            Listing name
            <input
              maxLength={100}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Optional"
            />
          </label>
          <label>
            Price per unit (S$)
            <input
              type="number"
              inputMode="decimal"
              required
              min="0"
              step="0.01"
              max="999999"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value)
                if (error) fail('')
              }}
            />
          </label>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          <div className="between">
            <button type="button" className="outline" onClick={closeForm}>
              Cancel
            </button>
            <button type="submit" className="primary">
              Save listing
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="text"
          onClick={() => {
            fail('')
            add(true)
          }}
        >
          <Plus aria-hidden="true" />
          Compare a listing
        </button>
      )}
    </>
  )
}
