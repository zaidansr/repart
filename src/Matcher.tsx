import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Minus, Plus, X } from 'lucide-react'
import { projects } from './catalog'
import { type Plan, type Project, go, planFor } from './model'
import { ProjectImage } from './Photos'
import { ProjectCost } from './Costs'
import { matches, recoveryKey } from '../shared/match.mjs'
import { Mascot } from './Mascot'
import './matcher.css'

const PRESET_GROUPS: [string, [string, string][]][] = [
  [
    'Controllers',
    [
      ['uno', 'Arduino Uno'],
      ['nano', 'Arduino Nano'],
      ['esp', 'ESP32'],
      ['esp8266', 'ESP8266'],
      ['pico', 'Raspberry Pi Pico'],
      ['pi', 'Raspberry Pi 4'],
      ['pizero', 'Pi Zero 2 W'],
    ],
  ],
  [
    'Motors & movement',
    [
      ['servo', 'Servo motor'],
      ['dc', 'DC gear motor'],
      ['wheel', 'Robot wheels'],
      ['dual', 'Motor driver'],
      ['stepper', 'Stepper / DVD rail'],
      ['nema', 'NEMA 17 stepper'],
      ['fan', 'PC case fan'],
    ],
  ],
  [
    'Displays, LEDs & audio',
    [
      ['oled', 'OLED display'],
      ['matrix', 'LED matrix'],
      ['leds', 'WS2812B LED strip'],
      ['epaper', 'E-paper display'],
      ['speaker', 'Speaker driver'],
      ['buzzer', 'Piezo buzzer'],
    ],
  ],
  [
    'Sensors & basics',
    [
      ['ultrasonic', 'Ultrasonic sensor'],
      ['imu', 'IMU (MPU6050)'],
      ['pir', 'PIR motion'],
      ['bme', 'BME280'],
      ['humidity', 'DHT22'],
      ['pot', 'Potentiometer'],
      ['buttons', 'Push buttons'],
      ['encoder', 'Rotary encoder'],
      ['wires', 'Jumper wires'],
      ['board', 'Breadboard'],
      ['supply5', '5 V adapter'],
      ['supply12', '12 V adapter'],
      ['supply19', '19 V adapter'],
      ['pack', 'Battery holder'],
      ['usb', 'USB cable'],
      ['sd', 'microSD card'],
    ],
  ],
]

const PRESET_LABELS = Object.fromEntries(PRESET_GROUPS.flatMap(([, list]) => list))

function labelFor(key: string) {
  return Object.hasOwn(PRESET_LABELS, key) ? PRESET_LABELS[key] : key
}

export default function Matcher({
  save,
  existingPlans,
}: {
  save: (plan: Plan) => void
  existingPlans: Record<string, Plan>
}) {
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const owned = Object.keys(quantities)
  const [custom, setCustom] = useState('')

  function setAmount(key: string, qty: number) {
    setQuantities((prev) => {
      const next = { ...prev, [key]: Math.min(qty, 999) }
      if (qty <= 0) delete next[key]
      return next
    })
  }

  function togglePart(key: string) {
    setAmount(key, owned.includes(key) ? 0 : 1)
  }

  function addCustom(e: FormEvent) {
    e.preventDefault()
    const clean = custom.trim()
    if (!clean) return
    const query = clean.toLowerCase()
    const key =
      Object.keys(PRESET_LABELS).find((k) => labelFor(k).toLowerCase() === query || k === query) ||
      owned.find((k) => k.toLowerCase() === query) ||
      clean
    setAmount(key, owned.includes(key) ? quantities[key] + 1 : 1)
    setCustom('')
  }

  function withOwned(p: Project) {
    const base = existingPlans[p.id] || planFor(p)
    const counts = new Map<string, number>()
    for (const token of owned) {
      let part = base.items.find((i) =>
        i.key === 'power' ? recoveryKey(i.key, base.template) === token : i.key === token,
      )
      if (!part && !Object.hasOwn(PRESET_LABELS, token)) {
        const results = base.items.filter(
          (i) => i.key !== 'power' && matches(token, `${i.name} ${i.term} ${i.key}`),
        )
        // A broad description such as “board” cannot fill two unrelated rows.
        if (results.length === 1) part = results[0]
      }
      if (part) counts.set(part.key, Math.max(counts.get(part.key) || 0, quantities[token]))
    }
    if (!counts.size) return null
    return {
      ...base,
      items: base.items.map((item) => ({
        ...item,
        have: Math.max(item.have, Math.min(item.qty, counts.get(item.key) || 0)),
      })),
    }
  }
  function openWithPreTicked(plan: Plan) {
    save(plan)
    go('plan/' + plan.id)
  }

  const ranked = owned.length
    ? projects
        .flatMap((p) => {
          const plan = withOwned(p)
          if (!plan) return []
          const haveItems = plan.items.filter((i) => i.have > 0)
          const missingItems = plan.items.filter((i) => i.have < i.qty)
          const have = plan.items.reduce((n, i) => n + i.have, 0)
          const total = plan.items.reduce((n, i) => n + i.qty, 0)
          const ratio = have / total
          return [
            { p, plan, have, total, haveItems, missingItems, ratio, pct: Math.floor(ratio * 100) },
          ]
        })
        .sort(
          (a, b) =>
            b.ratio - a.ratio ||
            a.missingItems.length - b.missingItems.length ||
            b.haveItems.length - a.haveItems.length,
        )
    : []

  return (
    <div className="wrap page match-page">
      <div className="match-head">
        <div>
          <h1>Plan a project from your parts</h1>
          <p>
            Pick what you have and set the quantities. We’ll estimate what’s left to buy. Check each
            part’s specifications before using it.
          </p>
        </div>
        <Mascot size={78} />
      </div>

      <div className="match-box">
        <form className="match-input-row" onSubmit={addCustom}>
          <input
            type="text"
            aria-label="Add a part you own"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="e.g. ESP32"
            maxLength={80}
          />
          <button type="submit" className="primary" disabled={!custom.trim()}>
            <Plus size={17} />
            Add part
          </button>
        </form>

        {owned.length > 0 && (
          <div className="match-selected">
            {owned.map((k) => (
              <span key={k} className="match-selected-chip">
                <span>{labelFor(k)}</span>
                <button
                  type="button"
                  disabled={quantities[k] <= 1}
                  aria-label={'Decrease ' + labelFor(k)}
                  onClick={() => setAmount(k, quantities[k] - 1)}
                >
                  <Minus size={14} />
                </button>
                <strong>{quantities[k]}</strong>
                <button
                  type="button"
                  disabled={quantities[k] >= 999}
                  aria-label={'Increase ' + labelFor(k)}
                  onClick={() => setAmount(k, quantities[k] + 1)}
                >
                  <Plus size={14} />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${labelFor(k)}`}
                  onClick={() => togglePart(k)}
                >
                  <X size={14} />
                </button>
              </span>
            ))}
            <button type="button" className="text" onClick={() => setQuantities({})}>
              Clear all
            </button>
          </div>
        )}

        <div className="match-groups">
          {PRESET_GROUPS.map(([groupName, list]) => (
            <div key={groupName}>
              <div className="match-group-label">{groupName}</div>
              <div className="match-chips">
                {list.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className="match-chip"
                    aria-pressed={owned.includes(key)}
                    onClick={() => togglePart(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {!owned.length ? (
        <div className="empty">
          <h3>Select at least one part above</h3>
          <p>
            Tap a couple of parts (like <b>ESP32</b> + <b>OLED display</b> or <b>Arduino Uno</b> +{' '}
            <b>Servo motor</b>) to see matching projects immediately.
          </p>
        </div>
      ) : !ranked.length ? (
        <div className="empty">
          <h3>No direct matches yet</h3>
          <p>Try adding a controller (Arduino, ESP32, Pico, Pi) or more common component names.</p>
        </div>
      ) : (
        <>
          <div className="between titleline">
            <h2>
              {ranked.length} matching {ranked.length === 1 ? 'project' : 'projects'}
            </h2>
            <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
              Sorted by highest % of parts you already own
            </span>
          </div>
          <div className="match-results">
            {ranked.map(({ p, plan, have, total, haveItems, missingItems, pct }) => (
              <article key={p.id} className="match-card">
                <div className="match-card-top">
                  <ProjectImage id={p.id} mode="thumb" />
                  <div className="match-card-title">
                    <h3>{p.title}</h3>
                    <span className={'match-pct' + (missingItems.length === 0 ? ' ready' : '')}>
                      {missingItems.length === 0
                        ? '100% ready to build!'
                        : `${have}/${total} parts · ${pct}% match`}
                    </span>
                    <ProjectCost plan={plan} />
                  </div>
                </div>
                <div className="match-card-body">
                  <div className="match-parts-row">
                    {haveItems.map((i) => (
                      <span key={i.key} className="match-have">
                        <Check size={12} />
                        {i.have > 1 && i.have + ' × '}
                        {i.name}
                      </span>
                    ))}
                    {missingItems.slice(0, 4).map((i) => (
                      <span key={i.key} className="match-need">
                        Need {i.qty - i.have} × {i.name}
                      </span>
                    ))}
                    {missingItems.length > 4 && (
                      <span className="match-need">+{missingItems.length - 4} more</span>
                    )}
                  </div>
                </div>
                <div className="match-card-foot">
                  <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                    {p.category} · {p.level}
                  </span>
                  <button
                    type="button"
                    className="outline"
                    style={{ minHeight: 36, padding: '0 12px', fontSize: '0.85rem' }}
                    onClick={() => openWithPreTicked(plan)}
                  >
                    Open plan with my parts
                    <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
