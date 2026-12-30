import { marketplace as baseMarketplace, validatedLink as baseValidatedLink } from './match.mjs'

const shopeePath = /^(?:\/.+-i\.\d+\.\d+|\/product\/\d+\/\d+)\/?$/
const shortToken = /^\/[A-Za-z0-9_-]{4,}\/?$/
const amazonPath = /^\/(?:(?:[^/]+\/)?dp|gp\/(?:product|aw\/d))\/[A-Z0-9]{10}(?:\/|$)/i
const amazonShort = /^\/d\/[A-Za-z0-9_-]{4,}\/?$/

export function marketplace(term) {
  const clean = String(term ?? '').trim()
  const q = encodeURIComponent(clean)
  return {
    ...baseMarketplace(clean),
    shopee: 'https://shopee.sg/search?keyword=' + q,
    amazon: 'https://www.amazon.sg/s?k=' + q,
  }
}

export function validatedLink(text) {
  const base = baseValidatedLink(text)
  if (base) return base
  let url
  try {
    url = new URL(text)
  } catch {
    return ''
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return ''
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '')
  if (host === 'shopee.sg' && shopeePath.test(url.pathname)) return url.href
  if ((host === 's.shopee.sg' || host === 'shp.ee') && shortToken.test(url.pathname)) return url.href
  if (host === 'amazon.sg' && amazonPath.test(url.pathname)) return url.href
  if (host === 'amzn.asia' && amazonShort.test(url.pathname)) return url.href
  return ''
}
