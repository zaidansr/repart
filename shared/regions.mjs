import currencies from './currencies.json' with { type: 'json' }

export function isCountry(code) {
  return typeof code === 'string' && Object.hasOwn(currencies, code)
}
export const countries = Object.keys(currencies)
export const currencyFor = (code) => (isCountry(code) ? currencies[code] : 'USD')
export const currenciesUsed = new Set(Object.values(currencies))
export const countryOf = (post) => post.country || 'SG' // Original offers were all in Singapore.
export const ratesUrl = 'https://api.frankfurter.dev/v2/rates?base=USD'

// Only expose fiat currencies in use by a supported region. An incomplete response
// must not turn a foreign price into a dollar price.
export function rateSnapshot(rows, now = Date.now()) {
  const rates = { USD: 1 }
  let date = ''
  if (!Array.isArray(rows)) return null
  for (const row of rows) {
    if (!row || row.base !== 'USD' || !currenciesUsed.has(row.quote) || row.quote === 'USD')
      continue
    const day = Date.parse(row.date)
    if (!Number.isFinite(day) || day > now + 86400000 || day < now - 14 * 86400000) continue
    if (!Number.isFinite(row.rate) || row.rate <= 0 || row.rate > 1e9) continue
    rates[row.quote] = row.rate
    if (row.date > date) date = row.date
  }
  return Object.keys(rates).length >= 100 ? { date, rates } : null
}
