// Only build links on fixed, known storefronts. A country code never becomes a hostname.
const amazon = {
  US: 'com',
  CA: 'ca',
  MX: 'com.mx',
  BR: 'com.br',
  GB: 'co.uk',
  IE: 'ie',
  DE: 'de',
  AT: 'de',
  FR: 'fr',
  IT: 'it',
  ES: 'es',
  PT: 'es',
  NL: 'nl',
  SE: 'se',
  PL: 'pl',
  BE: 'com.be',
  TR: 'com.tr',
  AE: 'ae',
  SA: 'sa',
  EG: 'eg',
  IN: 'in',
  SG: 'sg',
  JP: 'co.jp',
  AU: 'com.au',
  ZA: 'co.za',
}
const ebay = {
  US: 'com',
  CA: 'ca',
  GB: 'co.uk',
  AU: 'com.au',
  FR: 'fr',
  DE: 'de',
  IT: 'it',
  ES: 'es',
  IE: 'ie',
  AT: 'at',
  CH: 'ch',
  NL: 'nl',
  PL: 'pl',
  BE: 'be',
  HK: 'com.hk',
  MY: 'com.my',
  SG: 'com.sg',
  PH: 'ph',
}
const carousell = { SG: 'sg', MY: 'com.my', HK: 'com.hk', PH: 'ph', TW: 'com.tw', ID: 'co.id' }
const shopee = {
  SG: 'sg',
  MY: 'com.my',
  PH: 'ph',
  TW: 'tw',
  VN: 'vn',
  TH: 'co.th',
  ID: 'co.id',
  BR: 'com.br',
}
const mercado = {
  AR: 'com.ar',
  MX: 'com.mx',
  CO: 'com.co',
  CL: 'cl',
  PE: 'com.pe',
  UY: 'com.uy',
  EC: 'com.ec',
}
const daraz = { PK: 'pk', BD: 'com.bd', NP: 'com.np', LK: 'lk' }
const jumia = {
  KE: 'co.ke',
  NG: 'com.ng',
  EG: 'com.eg',
  GH: 'com.gh',
  MA: 'ma',
  UG: 'ug',
  CI: 'ci',
}
const get = (map, code) => (Object.hasOwn(map, code) ? map[code] : '')

export const shopNames = {
  carousell: 'Carousell',
  facebook: 'Facebook Marketplace',
  shopee: 'Shopee',
  amazon: 'Amazon',
  ebay: 'eBay',
  aliexpress: 'AliExpress',
  flipkart: 'Flipkart',
  daraz: 'Daraz',
  mercadolibre: 'Mercado Libre',
  mercadolivre: 'Mercado Livre',
  jumia: 'Jumia',
  trademe: 'Trade Me',
  mercari: 'Mercari',
  taobao: 'Taobao',
  coupang: 'Coupang',
}
export function marketplace(term, country = 'SG') {
  const q = encodeURIComponent(String(term ?? '').trim())
  const slug = q.replaceAll('%20', '-')
  const stores = {}
  if (get(carousell, country))
    stores.carousell = 'https://www.carousell.' + carousell[country] + '/search/' + q + '/'
  if (country !== 'CN')
    stores.facebook =
      'https://www.facebook.com/marketplace/' +
      (country === 'SG' ? 'singapore/' : '') +
      'search/?query=' +
      q
  if (get(shopee, country))
    stores.shopee = 'https://shopee.' + shopee[country] + '/search?keyword=' + q
  if (country === 'IN') stores.flipkart = 'https://www.flipkart.com/search?q=' + q
  if (country === 'BR') stores.mercadolivre = 'https://lista.mercadolivre.com.br/' + slug
  if (get(mercado, country))
    stores.mercadolibre = 'https://listado.mercadolibre.' + mercado[country] + '/' + slug
  if (country === 'NZ')
    stores.trademe = 'https://www.trademe.co.nz/a/marketplace/search?search_string=' + q
  if (country === 'JP') stores.mercari = 'https://jp.mercari.com/search?keyword=' + q
  if (country === 'CN') stores.taobao = 'https://s.taobao.com/search?q=' + q
  if (country === 'KR') stores.coupang = 'https://www.coupang.com/np/search?q=' + q
  if (get(daraz, country)) stores.daraz = 'https://www.daraz.' + daraz[country] + '/catalog/?q=' + q
  if (get(jumia, country)) stores.jumia = 'https://www.jumia.' + jumia[country] + '/catalog/?q=' + q
  if (get(amazon, country)) stores.amazon = 'https://www.amazon.' + amazon[country] + '/s?k=' + q
  if (Object.keys(stores).length < 4 && country !== 'IN')
    stores.ebay = 'https://www.ebay.' + (get(ebay, country) || 'com') + '/sch/i.html?_nkw=' + q
  if (Object.keys(stores).length < 4 && country !== 'IN' && country !== 'CN')
    stores.aliexpress = 'https://www.aliexpress.com/wholesale?SearchText=' + q
  return stores
}

export function shopLabel(key, url) {
  const host = new URL(url).hostname.replace(/^www\./, '')
  if (key === 'amazon') return 'Amazon.' + host.slice(7)
  if (key === 'shopee') return 'Shopee ' + host.split('.').at(-1).toUpperCase()
  return shopNames[key] || host
}

const listingRules = new Map()
function register(prefix, countries, pattern) {
  for (const suffix of Object.values(countries)) listingRules.set(prefix + '.' + suffix, pattern)
}
register('carousell', carousell, /^\/p\/[^/]+\/?$/)
register('amazon', amazon, /^\/(?:[^/]+\/)?(?:dp|gp\/(?:product|aw\/d))\/[A-Z0-9]{10}(?:\/|$)/i)
register('ebay', ebay, /^\/itm\/(?:[^/]+\/)?\d{8,16}\/?$/)
register('shopee', shopee, /^\/(?:[^/]+-i\.\d+\.\d+|product\/\d+\/\d+)\/?$/)
register('s.shopee', shopee, /^\/[A-Za-z0-9_-]{4,}\/?$/)
register('daraz', daraz, /^\/products\/[^/]+-i\d+[^/]*\.html$/i)
register('jumia', jumia, /^\/[^/]+-\d+\.html$/i)
register('mercadolibre', mercado, /^(?:\/[^/]+)?\/p\/ML[A-Z]\d+\/?$/i)
register('articulo.mercadolibre', mercado, /^\/ML[A-Z]-\d+-/i)
listingRules.set('mercadolivre.com.br', /^(?:\/[^/]+)?\/p\/MLB\d+\/?$/i)
listingRules.set('produto.mercadolivre.com.br', /^\/MLB-\d+-/i)
listingRules.set('facebook.com', /^\/(?:marketplace\/item\/\d+|share\/(?:[a-z]\/)?[\w-]+)\/?$/)
listingRules.set('carousell.app.link', /^\/[\w-]{4,}\/?$/)
listingRules.set('shp.ee', /^\/[\w-]{4,}\/?$/)
listingRules.set('amzn.asia', /^\/d\/[\w-]{4,}\/?$/)
listingRules.set('a.co', /^\/d\/[\w-]{4,}\/?$/)
listingRules.set('amzn.to', /^\/[\w-]{4,}\/?$/)
listingRules.set('aliexpress.com', /^\/item\/\d+\.html$/)
listingRules.set('flipkart.com', /^\/[^/]+\/p\/[a-zA-Z0-9]+\/?$/)
listingRules.set('trademe.co.nz', /^\/a\/marketplace\/.+\/listing\/\d+\/?$/)
listingRules.set('jp.mercari.com', /^\/item\/m\d+\/?$/)
listingRules.set('coupang.com', /^\/vp\/products\/\d+\/?$/)

export function validatedLink(text) {
  if (typeof text !== 'string' || text.length > 1500) return ''
  try {
    const url = new URL(text)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return ''
    const host = url.hostname.replace(/^(?:www|m)\./, '')
    if (
      host === 'item.taobao.com' &&
      url.pathname === '/item.htm' &&
      /^\d+$/.test(url.searchParams.get('id') || '')
    )
      return url.href
    return listingRules.get(host)?.test(url.pathname) ? url.href : ''
  } catch {
    return ''
  }
}
