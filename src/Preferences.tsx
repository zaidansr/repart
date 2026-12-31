import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ChevronDown, Globe2, Moon, Sun } from 'lucide-react'
import { base } from './api'
import { Modal } from './ui'
import { currencyFor, isCountry } from '../shared/regions.mjs'
import { createBudget } from '../shared/budget.mjs'
import { marketplace, shopLabel } from '../shared/shops.mjs'
import { browserCountry, countryName, regionOptions } from './location'
import offline from './rates.json'

const key = 'fh-country'
function preference() {
  try {
    const code = localStorage.getItem(key)
    if (code === 'world' || (code && isCountry(code))) return code
  } catch {}
  return 'auto'
}
type Budget = ReturnType<typeof createBudget>
type Preferences = {
  country: string
  budget: Budget
  asOf: string
  choose: () => void
}
const Context = createContext<Preferences | null>(null)
export function useRegion() {
  return useContext(Context)!
}

async function settingsData(path: string) {
  const r = await fetch(base + '/' + path, {
    credentials: 'omit',
    signal: AbortSignal.timeout(6000),
  })
  if (!r.ok) return null
  return r.json()
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [choice, set] = useState(preference)
  const [hint, detect] = useState(() =>
    browserCountry(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.languages),
  )
  const [snapshot, refresh] = useState(offline)
  const [editing, edit] = useState(false)
  const [draft, change] = useState(choice)
  const country = choice === 'auto' ? hint : choice === 'world' ? '' : choice
  const budget = useMemo(() => createBudget(country, snapshot.rates), [country, snapshot])
  useEffect(() => {
    if (choice !== 'auto') return
    let live = true
    settingsData('region')
      .then((result) => {
        if (live && isCountry(result?.country)) detect(result.country)
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [choice])
  useEffect(() => {
    settingsData('rates')
      .then((data) => {
        if (
          !data?.rates ||
          !/^\d{4}-\d\d-\d\d$/.test(data.date) ||
          data.date < offline.date ||
          data.rates.USD !== 1
        )
          return
        // Fill rare gaps from the packaged table. Only accept finite positive FX values.
        const rates = { ...offline.rates }
        for (const code of Object.keys(rates) as (keyof typeof rates)[]) {
          const rate = data.rates[code]
          if (Number.isFinite(rate) && rate > 0 && rate < 1e9) rates[code] = rate
        }
        refresh({ rates, date: data.date })
      })
      .catch(() => {})
    const stored = (e: StorageEvent) => {
      if (e.key === key || e.key === null) set(preference())
    }
    window.addEventListener('storage', stored)
    return () => window.removeEventListener('storage', stored)
  }, [])
  function choose() {
    change(choice)
    edit(true)
  }
  function apply() {
    try {
      if (draft === 'auto') localStorage.removeItem(key)
      else localStorage.setItem(key, draft)
    } catch {}
    set(draft)
    edit(false)
  }
  const preview = draft === 'auto' ? hint : draft === 'world' ? '' : draft
  return (
    <Context.Provider value={{ country, budget, asOf: snapshot.date, choose }}>
      {children}
      {editing && (
        <Modal title="Location & prices" close={() => edit(false)}>
          <form
            className="stack region-form"
            onSubmit={(e) => {
              e.preventDefault()
              apply()
            }}
          >
            <label>
              Country or region
              <select value={draft} onChange={(e) => change(e.target.value)}>
                <option value="auto">Automatic ({countryName(hint)})</option>
                <option value="world">Worldwide · USD</option>
                {regionOptions.map((c) => (
                  <option key={c} value={c}>
                    {countryName(c)} · {currencyFor(c)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Automatic uses your network’s country, then your browser settings. We never request
              precise location.
            </p>
            <div className="store-preview">
              <strong>{currencyFor(preview)} estimates</strong>
              <p>
                {Object.entries(marketplace('parts', preview))
                  .map(([k, url]) => shopLabel(k, url))
                  .join(' · ')}
              </p>
              <small>
                Free offers follow this region. Check delivery and taxes with each seller.
              </small>
            </div>
            <button type="submit" className="primary">
              Apply location
            </button>
          </form>
        </Modal>
      )}
    </Context.Provider>
  )
}

export function LocationButton({ full = false }: { full?: boolean }) {
  const { country, budget, choose } = useRegion()
  const label = countryName(country) + ' · ' + budget.currency
  return (
    <button
      type="button"
      className="location-button"
      title={label}
      aria-label={
        (full ? label : (country || 'World') + ' · ' + budget.currency) +
        ', change location and currency, ' +
        countryName(country)
      }
      onClick={choose}
    >
      <Globe2 size={17} />
      {full ? (
        label
      ) : (
        <>
          <span className="country-code">{country || 'World'} · </span>
          {budget.currency}
        </>
      )}
      <ChevronDown size={14} />
    </button>
  )
}

export function ThemeButton() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    const update = () => setDark(document.documentElement.dataset.theme === 'dark')
    window.addEventListener('fh-theme-applied', update)
    return () => window.removeEventListener('fh-theme-applied', update)
  }, [])
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button
      type="button"
      className="icon theme-switch"
      title={label}
      aria-label={label}
      onClick={() =>
        window.dispatchEvent(new CustomEvent('fh-theme', { detail: dark ? 'light' : 'dark' }))
      }
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  )
}
