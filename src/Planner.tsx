import { useAgreement } from './Agreement'
import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import { areas, contactInfo, maxLines } from '../shared/rules.mjs'
import {
  type Plan,
  type Item,
  type Listing,
  type Lead,
  img,
  uid,
  pending,
  shareUrl,
  labelOf,
  money,
} from './model'
import { Sources } from './Sources'
import { total } from '../shared/match.mjs'
import { projects, part } from './catalog'
import { projectInstructions } from './instructions'
import { Back, Modal, CopyLink, Save } from './ui'
import { Credit, photoAlt } from './Photos'
import { api } from './api'
import './planner.css'

type RemovedEntry = { item: Item; index: number; links?: Lead[] }

const normalizeName = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase()

function instructionItem(text: string) {
  return (
    <li key={text}>
      {text.split(/(`[^`]+`|\*\*.+?\*\*)/g).map((piece, index) => {
        if (piece.startsWith('`') && piece.endsWith('`')) {
          return <code key={index}>{piece.slice(1, -1)}</code>
        }
        if (piece.startsWith('**') && piece.endsWith('**')) {
          return <strong key={index}>{piece.slice(2, -2)}</strong>
        }
        return piece
      })}
    </li>
  )
}

function QtyControl({
  label,
  value,
  min,
  max,
  onCommit,
  itemName,
}: {
  label: string
  value: number
  min: number
  max: number
  onCommit: (next: number) => void
  itemName: string
}) {
  const [draft, setDraft] = useState(String(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(String(value))
  }, [value, focused])

  const clamp = (n: number) => Math.max(min, Math.min(max, Math.floor(n)))

  function commit(raw: string) {
    const trimmed = raw.trim()
    if (!trimmed) {
      setDraft(String(value))
      return
    }
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) {
      setDraft(String(value))
      return
    }
    const next = clamp(parsed)
    setDraft(String(next))
    if (next !== value) onCommit(next)
  }

  return (
    <div className="planner-qty-field">
      <span>{label}</span>
      <div className="planner-stepper">
        <button
          type="button"
          aria-label={'Decrease ' + label.toLowerCase() + ' for ' + itemName}
          disabled={value <= min}
          onClick={() => onCommit(clamp(value - 1))}
        >
          <Minus size={15} aria-hidden="true" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={label + ' for ' + itemName}
          value={draft}
          onFocus={(e) => {
            setFocused(true)
            e.currentTarget.select()
          }}
          onBlur={() => {
            setFocused(false)
            commit(draft)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit(draft)
              e.currentTarget.blur()
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              onCommit(clamp(value + 1))
            } else if (e.key === 'ArrowDown') {
              e.preventDefault()
              onCommit(clamp(value - 1))
            } else if (e.key === 'Escape') {
              setDraft(String(value))
              e.currentTarget.blur()
            }
          }}
          onChange={(e) => {
            const cleaned = e.target.value.replace(/[^0-9]/g, '').slice(0, 3)
            setDraft(cleaned)
            if (cleaned !== '') {
              const parsed = Number(cleaned)
              if (Number.isFinite(parsed) && parsed >= min && parsed <= max) onCommit(parsed)
            }
          }}
        />
        <button
          type="button"
          aria-label={'Increase ' + label.toLowerCase() + ' for ' + itemName}
          disabled={value >= max}
          onClick={() => onCommit(clamp(value + 1))}
        >
          <Plus size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function PartCheckbox({ item, onToggle }: { item: Item; onToggle: () => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const partial = item.have > 0 && item.have < item.qty
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = partial
  }, [partial])
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={
        item.have === item.qty
          ? 'Mark ' + item.name + ' as not collected'
          : 'Mark ' + item.name + ' as collected'
      }
      checked={item.have === item.qty}
      onChange={onToggle}
    />
  )
}

export default function Planner({
  plan,
  save,
  posts,
  toggle,
  saved,
}: {
  plan: Plan
  save: (plan: Plan) => void
  posts: Listing[]
  toggle: () => void
  saved: boolean
}) {
  const p = projects.find((x) => x.id === plan.template)
  const instructions = p && projectInstructions[p.id]
  const [open, setOpen] = useState('')
  const [name, setName] = useState('')
  const [addError, setAddError] = useState('')
  const [removed, setRemoved] = useState<RemovedEntry | null>(null)
  const [resetting, setResetting] = useState(false)

  const [share, setShare] = useState(false)
  const [area, setArea] = useState(areas[0])
  const [desc, setDesc] = useState('')
  const agreement = useAgreement()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [link, setLink] = useState('')
  const [posted, setPosted] = useState<Listing>()

  const needs = pending(plan)
  const matched = posted || posts.find((l) => l.id === plan.post && l.mine)
  const active = matched && !matched.closed ? matched : undefined
  const staleClosed = Boolean(matched && matched.closed)
  const { cost, quoted } = total(plan)

  const collectedCount = plan.items.filter((i) => i.have === i.qty).length
  const partialCount = plan.items.filter((i) => i.have > 0 && i.have < i.qty).length
  const isComplete = plan.items.length > 0 && needs.length === 0
  const canReset = p
    ? plan.items.length !== p.items.length ||
      plan.items.some(
        (it, idx) =>
          !p.items[idx] || it.key !== p.items[idx].key || it.qty !== p.items[idx].qty || it.have !== 0,
      ) ||
      Object.keys(plan.links).length > 0
    : plan.items.some((i) => i.have > 0) || Object.keys(plan.links).length > 0

  const change = (item: Item, patch: Partial<Item>) =>
    save({
      ...plan,
      items: plan.items.map((i) => (i.key === item.key ? { ...i, ...patch } : i)),
    })

  function removeItem(item: Item) {
    const index = plan.items.findIndex((x) => x.key === item.key)
    if (index < 0) return
    const nextLinks = { ...plan.links }
    const savedLinks = nextLinks[item.key]
    delete nextLinks[item.key]
    setRemoved({ item, index, links: savedLinks })
    if (open === item.key) setOpen('')
    save({ ...plan, items: plan.items.filter((x) => x.key !== item.key), links: nextLinks })
  }

  function undoRemove() {
    if (!removed) return
    const exists = plan.items.some(
      (i) => i.key === removed.item.key || normalizeName(i.name) === normalizeName(removed.item.name),
    )
    if (exists) {
      setRemoved(null)
      return
    }
    const items = [...plan.items]
    const at = Math.min(removed.index, items.length)
    items.splice(at, 0, removed.item)
    const links = removed.links ? { ...plan.links, [removed.item.key]: removed.links } : plan.links
    save({ ...plan, items, links })
    setOpen(removed.item.key)
    setRemoved(null)
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim().replace(/\s+/g, ' ')
    if (!trimmed) return
    if (plan.items.length >= maxLines) {
      setAddError(`You can have up to ${maxLines} parts in one list.`)
      return
    }
    const existing = plan.items.find((i) => normalizeName(i.name) === normalizeName(trimmed))
    if (existing) {
      setAddError(`"${existing.name}" is already in your parts list.`)
      setOpen(existing.key)
      return
    }
    const created = part(uid(), 1, trimmed)
    save({ ...plan, items: [...plan.items, created] })
    setName('')
    setAddError('')
  }

  function confirmReset() {
    if (p) {
      save({ ...plan, items: p.items.map((i) => ({ ...i })), links: {} })
    } else {
      save({ ...plan, items: plan.items.map((i) => ({ ...i, have: 0 })), links: {} })
    }
    setOpen('')
    setRemoved(null)
    setResetting(false)
  }

  function openShareModal() {
    setLink('')
    setError('')
    if (active?.area && areas.includes(active.area)) setArea(active.area)
    else if (!areas.includes(area)) setArea(areas[0])
    if (active) setDesc(active.description || '')
    setShare(true)
  }

  async function publish() {
    if (busy || !needs.length || !agreement.ready) return
    const cleanDesc = desc.trim()
    if (cleanDesc && contactInfo(cleanDesc)) {
      setError(
        'Remove phone numbers, emails, links or unit numbers from the notes. Use FindHardware inbox to coordinate.',
      )
      return
    }
    setBusy(true)
    setError('')
    try {
      const existing = plan.post
        ? await api<Listing>('read', { id: plan.post }).catch((e) => {
            const msg = labelOf(e).toLowerCase()
            if (msg.includes('expired') || msg.includes('not found') || msg.includes('404')) return null
            throw e
          })
        : null
      const canEdit = Boolean(existing && existing.mine && !existing.closed)
      const payload = {
        ...(canEdit ? existing : {}),
        title: plan.title,
        area,
        kind: 'wish' as const,
        description: cleanDesc,
        parts: needs,
        template: plan.template,
      }
      const result = await api<Listing>(canEdit ? 'edit' : 'create', payload)
      agreement.remember()
      setPosted(result)
      save({ ...plan, post: result.id })
      setLink('listing/' + result.id)
    } catch (e) {
      setError(labelOf(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="wrap page">
      <Back />
      <div className="split">
        <div>
          <div className="feature">
            {p && <img className="cover" src={img(p.id)} alt={photoAlt(p.id)} />}
            <div className="between">
              <h1>{plan.title}</h1>
              {p && <Save active={saved} onClick={toggle} name={p.title} />}
            </div>
            <p>
              {p?.desc ||
                'Add each part you need, track what you already have, and share your missing parts with local makers.'}
            </p>
            {p && (
              <div className="photo-note">
                <Credit id={p.id} />
                <small>Example build. Parts may differ from this plan.</small>
              </div>
            )}
            {p?.reference && (
              <a className="text" href={p.reference[1]} target="_blank" rel="noreferrer">
                {p.reference[0]} <ExternalLink aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <div className="parts">
          <div className="planner-head">
            <h2>Parts list</h2>
            <div className="planner-actions">
              <button
                type="button"
                className="primary"
                disabled={!needs.length}
                onClick={openShareModal}
              >
                <Share2 aria-hidden="true" />
                {active ? 'Update wishlist' : 'Share wishlist'}
              </button>
            </div>
          </div>

          {quoted > 0 && (
            <div className="estimate" aria-live="polite">
              <b>{money(cost)} estimated</b> · {quoted} of {needs.length} missing part{' '}
              {needs.length === 1 ? 'type' : 'types'} priced
            </div>
          )}

          {plan.items.length > 0 && (
            <>
              <div className="planner-summary">
                <span>
                  <strong>
                    {collectedCount} of {plan.items.length}
                  </strong>{' '}
                  parts collected{partialCount > 0 ? ` · ${partialCount} in progress` : ''}
                </span>
                {needs.length > 0 && (
                  <span>
                    {needs.length} missing {needs.length === 1 ? 'type' : 'types'}
                  </span>
                )}
              </div>
              <progress
                value={collectedCount}
                max={plan.items.length}
                aria-label={`${collectedCount} of ${plan.items.length} parts collected`}
              />
            </>
          )}

          {isComplete && (
            <div className="planner-complete" role="status">
              <CheckCircle2 size={20} aria-hidden="true" />
              <div>
                <strong>All parts collected</strong>
                <p>Your parts list is complete. Nothing is missing to share right now.</p>
              </div>
            </div>
          )}

          {removed && (
            <div className="planner-undo" role="status" aria-live="polite">
              <span>
                Removed <strong>{removed.item.name}</strong>
              </span>
              <div className="planner-undo-actions">
                <button type="button" className="undo-btn" onClick={undoRemove}>
                  <Undo2 size={15} aria-hidden="true" /> Undo
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-label="Dismiss undo notice"
                  onClick={() => setRemoved(null)}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {plan.items.length === 0 && (
            <div className="empty planner-empty">
              <h3>No parts in this list yet</h3>
              <p>
                {p
                  ? 'Add custom parts below or restore the default parts for this project.'
                  : 'Add the first part you need below to start tracking and sourcing.'}
              </p>
              {p && (
                <button type="button" className="outline" onClick={confirmReset}>
                  <RotateCcw size={16} aria-hidden="true" />
                  Restore default parts
                </button>
              )}
            </div>
          )}

          {plan.items.map((i) => {
            const isDone = i.have === i.qty
            const isPartial = i.have > 0 && i.have < i.qty
            const isOpen = open === i.key
            return (
              <div className="line" key={i.key}>
                <div className="part">
                  <PartCheckbox item={i} onToggle={() => change(i, { have: isDone ? 0 : i.qty })} />
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? '' : i.key)}
                  >
                    <span>
                      {i.name} <small>{isPartial ? `${i.have} / ${i.qty}` : `× ${i.qty}`}</small>
                      {isPartial && <span className="planner-badge partial">Partial</span>}
                      {isDone && <span className="planner-badge done">Done</span>}
                    </span>
                    <span className="text">
                      {isOpen ? 'Less' : 'Find'}
                      <ChevronDown aria-hidden="true" />
                    </span>
                  </button>
                </div>
                {isOpen && (
                  <div className="details stack">
                    {i.spec && <p>{i.spec}</p>}
                    <div className="planner-qty-bar">
                      <QtyControl
                        label="Need"
                        value={i.qty}
                        min={1}
                        max={999}
                        itemName={i.name}
                        onCommit={(qty) => change(i, { qty, have: Math.min(qty, i.have) })}
                      />
                      <QtyControl
                        label="Have"
                        value={i.have}
                        min={0}
                        max={i.qty}
                        itemName={i.name}
                        onCommit={(have) => change(i, { have })}
                      />
                      <button
                        type="button"
                        className="icon planner-remove"
                        aria-label={'Remove ' + i.name}
                        title={'Remove ' + i.name}
                        onClick={() => removeItem(i)}
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    </div>
                    <Sources key={i.key} item={i} plan={plan} save={save} posts={posts} />
                  </div>
                )}
              </div>
            )
          })}

          <div className="planner-add-wrap">
            <form className="horizontal add" onSubmit={handleAdd}>
              <input
                maxLength={70}
                aria-label="Part name"
                placeholder="Add a part"
                value={name}
                disabled={plan.items.length >= maxLines}
                onChange={(e) => {
                  setName(e.target.value)
                  if (addError) setAddError('')
                }}
              />
              <button
                type="submit"
                disabled={!name.trim() || plan.items.length >= maxLines}
                className="outline"
              >
                <Plus aria-hidden="true" /> Add
              </button>
            </form>
            {plan.items.length >= maxLines && (
              <p className="planner-add-hint">Maximum of {maxLines} parts reached.</p>
            )}
            {addError && (
              <p className="error planner-add-error" role="alert">
                {addError}
              </p>
            )}
          </div>

          {(active || canReset) && (
            <div className="planner-footer-links">
              {active ? (
                <a className="text" href={'/listing/' + active.id}>
                  View shared wishlist <ArrowRight aria-hidden="true" />
                </a>
              ) : (
                <span />
              )}
              {canReset && (
                <button type="button" className="planner-reset-btn" onClick={() => setResetting(true)}>
                  <RotateCcw size={15} aria-hidden="true" />
                  Reset project
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {instructions && (
        <section className="build-guide" aria-labelledby="build-title">
          <h2 id="build-title">Build instructions</h2>
          <div className="build-supplies">
            <div>
              <h3>What you need</h3>
              <ul>{instructions.whatYouNeed.map(instructionItem)}</ul>
            </div>
            <div>
              <h3>Tools</h3>
              <ul>{instructions.tools.map(instructionItem)}</ul>
            </div>
          </div>
          <div className="build-steps">
            <h3>How to build</h3>
            <ol>{instructions.howToBuild.map(instructionItem)}</ol>
          </div>
          <aside className="build-safety" aria-labelledby="safety-title">
            <h3 id="safety-title">
              <AlertTriangle size={21} aria-hidden="true" />
              Safety precautions
            </h3>
            <ul>{instructions.safetyPrecautions.map(instructionItem)}</ul>
          </aside>
        </section>
      )}

      {share && (
        <Modal
          title={link ? 'Wishlist published' : active ? 'Update your wishlist' : 'Share your wishlist'}
          close={() => {
            if (!busy) setShare(false)
          }}
        >
          {link ? (
            <div className="stack">
              <p>Anyone with the link can offer parts. Check your inbox for replies.</p>
              <CopyLink url={shareUrl(link)} />
              <a className="text" href={'/' + link}>
                View wishlist <ArrowRight aria-hidden="true" />
              </a>
            </div>
          ) : (
            <div className="stack" aria-busy={busy}>
              <p>
                Only missing quantities will appear on the public exchange for 30 days. Collected parts
                and saved price comparisons stay private on your device.
              </p>
              {staleClosed && (
                <p className="planner-stale">
                  Your previous wishlist was closed. Publishing now will create a fresh wishlist link.
                </p>
              )}
              <div className="planner-preview" aria-label="Public wishlist preview">
                <div className="planner-preview-head">
                  <b>{plan.title}</b>
                  <small>
                    {needs.length} missing {needs.length === 1 ? 'part' : 'parts'}
                  </small>
                </div>
                <div className="planner-preview-list">
                  {needs.map((i) => (
                    <div key={i.name} className="planner-preview-row">
                      <span>{i.name}</span>
                      <b>× {i.qty}</b>
                    </div>
                  ))}
                </div>
                <span className="planner-preview-note">Showing remaining needed quantity only.</span>
              </div>
              <label>
                Pickup area
                <select value={area} disabled={busy} onChange={(e) => setArea(e.target.value)}>
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Notes for makers (optional)
                <textarea
                  maxLength={500}
                  disabled={busy}
                  value={desc}
                  onChange={(e) => {
                    setDesc(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="e.g. Flexible on brand, can meet near MRT on weekends"
                />
              </label>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              {agreement.control}
              <button
                type="button"
                className="primary"
                disabled={busy || !needs.length || !agreement.ready}
                onClick={publish}
              >
                <Share2 aria-hidden="true" />
                {busy
                  ? active
                    ? 'Updating…'
                    : 'Publishing…'
                  : active
                    ? 'Update wishlist'
                    : 'Publish and get link'}
              </button>
            </div>
          )}
        </Modal>
      )}

      {resetting && (
        <Modal title="Reset project?" close={() => setResetting(false)}>
          <div className="stack">
            <p>
              {p
                ? 'This will restore the default parts list for this project and clear your collected progress and saved price comparisons.'
                : 'This will clear your collected progress and saved price comparisons for this project.'}
            </p>
            <div className="between">
              <button type="button" className="outline" onClick={() => setResetting(false)}>
                Cancel
              </button>
              <button type="button" className="primary" onClick={confirmReset}>
                <RotateCcw size={16} aria-hidden="true" />
                Reset project
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
