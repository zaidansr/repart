// Refresh the offline snapshot. The running app also requests recent rates from our Worker.
// CLDR currency records are covered by public/Unicode-LICENSE.txt. IANA zone.tab is public domain.
import { writeFile } from 'node:fs/promises'
const cldr = 'https://raw.githubusercontent.com/unicode-org/cldr-json/main/'
async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw new Error(url + ' returned ' + response.status)
  return response.text()
}
const write = (path, data) => writeFile(path, JSON.stringify(data, null, 2) + '\n')
const [data, licence, zones] = await Promise.all([
  get(cldr + 'cldr-json/cldr-core/supplemental/currencyData.json'),
  get(cldr + 'LICENSE'),
  get('https://data.iana.org/time-zones/tzdb/zone.tab'),
])
const region = JSON.parse(data).supplemental.currencyData.region
const codes = {}
for (const [country, history] of Object.entries(region)) {
  // ISO 3166-1 countries and territories plus Kosovo. Antarctica has no single currency.
  if (['AC', 'DG', 'EA', 'IC', 'EU', 'TA'].includes(country)) continue
  const current = history.find((entry) => {
    const value = Object.values(entry)[0]
    return (
      !value._to &&
      value._tender !== 'false' &&
      (!value._from || Date.parse(value._from) <= Date.now())
    )
  })
  if (current) codes[country] = Object.keys(current)[0]
  if (country === 'AQ') codes.AQ = 'USD'
}
if (Object.keys(codes).length < 249 || !licence.includes('UNICODE LICENSE'))
  throw Error('Check CLDR data')
const byZone = {}
for (const line of zones.split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [country, , zone] = line.split('\t')
  if (!codes[country]) continue
  byZone[zone] = country
  try {
    // Include aliases still reported by browsers with older ICU data.
    byZone[new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone] = country
  } catch {
    /* zone added after this runtime's ICU release */
  }
}
await write('shared/currencies.json', codes)
await write('src/zone-countries.json', byZone)
await writeFile('public/Unicode-LICENSE.txt', licence.trim().replace(/[ \t]+$/gm, '') + '\n')
const { rateSnapshot, ratesUrl } = await import('../shared/regions.mjs')
const snapshot = rateSnapshot(JSON.parse(await get(ratesUrl)))
if (!snapshot || Object.values(codes).some((key) => !snapshot.rates[key]))
  throw Error('Missing rate')
await write('src/rates.json', snapshot)
console.log(
  Object.keys(codes).length,
  'regions and',
  Object.keys(snapshot.rates).length,
  'currencies on',
  snapshot.date,
)
