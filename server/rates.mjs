import { rateSnapshot, ratesUrl } from '../shared/regions.mjs'

// One public price conversion table per isolate, independent of the visitor.
// Fetch the same URL without forwarding any client headers or country.
let last = null
let nextRefresh = 0
let pending
export async function exchangeRates() {
  if (Date.now() < nextRefresh) return last
  if (!pending) {
    pending = fetch(ratesUrl, {
      cf: { cacheEverything: true, cacheTtl: 21600 },
      signal: AbortSignal.timeout(4500),
    })
      .then(async (r) => r.ok && rateSnapshot(await r.json()))
      .then((snapshot) => {
        if (snapshot) last = snapshot
        nextRefresh = Date.now() + (snapshot ? 6 * 3600000 : 300000)
      })
      .catch(() => {
        nextRefresh = Date.now() + 300000
      })
      .finally(() => {
        pending = undefined
      })
  }
  await pending
  return last
}
