import { useState, type FormEvent } from 'react'
import { ArrowRight, Check, Plus, X } from 'lucide-react'
import { projects } from './catalog'
import { type Item, type Plan, type Project, go, img, planFor } from './model'
import { matches } from '../shared/match.mjs'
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
      ['bme', 'Temp / humidity'],
      ['pot', 'Potentiometer'],
      ['buttons', 'Push buttons'],
      ['encoder', 'Rotary encoder'],
      ['wires', 'Jumper wires'],
      ['board', 'Breadboard'],
      ['power', 'Power adapter'],
      ['pack', 'Battery holder'],
      ['usb', 'USB cable'],
      ['sd', 'microSD card'],
    ],
  ],
]

const PRESET_LABELS = Object.fromEntries(PRESET_GROUPS.flatMap(([, list]) => list))

function itemMatchesOwned(item: Item, owned: string[]): boolean {
  for (const token of owned) {
    if (token === item.key) return true
    if (token === 'bme' && (item.key === 'humidity' || item.key === 'bme')) return true
    if (token === 'uno' && item.key === 'nano') return true
    if (token === 'pi' && item.key === 'pizero') return true
    const label = PRESET_LABELS[token] || token
    if (matches(label, `${item.name} ${item.term} ${item.key}`)) return true
  }
  return false
}

export default function Matcher({
  save,
  existingPlans,
}: {
  save: (plan: Plan) => void
  existingPlans: Record<string, Plan>
}) {
  const [owned, setOwned] = useState<string[]>([])
  const [custom, setCustom] = useState('')

  function togglePart(key: string) {
    setOwned((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  function addCustom(e: FormEvent) {
    e.preventDefault()
    const clean = custom.trim()
    if (!clean) return
    if (!owned.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      setOwned((prev) => [...prev, clean])
    }
    setCustom('')
  }

  function openWithPreTicked(p: Project) {
    const base = existingPlans[p.id] || planFor(p)
    const updated: Plan = {
      ...base,
      items: base.items.map((item) =>
        itemMatchesOwned(item, owned) ? { ...item, have: item.qty } : item,
      ),
    }
    save(updated)
    go('plan/' + p.id)
  }

  const ranked = owned.length
    ? projects
        .map((p) => {
          const haveItems = p.items.filter((i) => itemMatchesOwned(i, owned))
          const missingItems = p.items.filter((i) => !itemMatchesOwned(i, owned))
          const ratio = p.items.length ? haveItems.length / p.items.length : 0
          return { p, haveItems, missingItems, ratio, pct: Math.round(ratio * 100) }
        })
        .filter((r) => r.haveItems.length > 0)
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
            Pick or type the parts you already have in your drawer or salvaged from old electronics.
            We’ll rank all {projects.length} projects by how ready you are to build them.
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
            placeholder="Type any part you own (e.g. ESP32, SG90 servo, OLED, speaker, printer motor)…"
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
                {PRESET_LABELS[k] || k}
                <button
                  type="button"
                  aria-label={`Remove ${PRESET_LABELS[k] || k}`}
                  onClick={() => togglePart(k)}
                >
                  <X size={14} />
                </button>
              </span>
            ))}
            <button type="button" className="text" onClick={() => setOwned([])}>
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
            <h2>{ranked.length} projects you can build</h2>
            <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
              Sorted by highest % of parts you already own
            </span>
          </div>
          <div className="match-results">
            {ranked.map(({ p, haveItems, missingItems, pct }) => (
              <article key={p.id} className="match-card">
                <div className="match-card-top">
                  <img className="match-thumb" src={img(p.id)} alt="" loading="lazy" />
                  <div className="match-card-title">
                    <h3>{p.title}</h3>
                    <span className={'match-pct' + (missingItems.length === 0 ? ' ready' : '')}>
                      {missingItems.length === 0
                        ? '100% ready to build!'
                        : `${haveItems.length}/${p.items.length} parts · ${pct}% match`}
                    </span>
                  </div>
                </div>
                <div className="match-card-body">
                  <div className="match-parts-row">
                    {haveItems.map((i) => (
                      <span key={i.key} className="match-have">
                        <Check size={12} />
                        {i.name}
                      </span>
                    ))}
                    {missingItems.slice(0, 4).map((i) => (
                      <span key={i.key} className="match-need">
                        Missing: {i.name}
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
                    onClick={() => openWithPreTicked(p)}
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
