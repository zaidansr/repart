import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const UA = 'FindHardware/1.0 (https://findhardware.xyz; contact@findhardware.xyz)'

const QUERIES = {
  mecanum: ['mecanum', 'robot wheel', 'Arduino robot'],
  'air-quality': ['ESP32', 'Arduino sensor', 'DHT22'],
  'motion-light': ['LED strip', 'RGB LED', 'WS2812B'],
  'sound-meter': ['VU meter', 'LED bar', 'audio amplifier'],
  'internet-radio': ['ESP32 devkit', 'OLED display', 'microcontroller'],
  'drum-pad': ['Roland electronic drum', 'Akai MPC', 'drum machine'],
  'white-noise': ['Raspberry Pi Pico', 'small speaker', 'loudspeaker'],
  'photo-frame': ['digital photo frame', 'tablet screen', 'e-reader'],
  'logic-probe': ['oscilloscope', 'breadboard', 'multimeter'],
  'solar-logger': ['solar panel', 'photovoltaic', 'solar cell'],
  'water-tds': ['DS18B20', 'waterproof sensor', 'breadboard sensor'],
  'gesture-glove': ['LilyPad Arduino', 'wearable electronics', 'Arduino Nano'],
  'word-clock': ['LED matrix', '8x8 LED', 'digital clock LED'],
  camera: ['digital camera', 'Canon camera', 'Nikon camera'],
  drill: ['cordless drill', 'electric drill', 'Makita drill'],
  'tv-remote': ['television remote', 'remote control', 'Samsung remote'],
}

const credits = JSON.parse(await readFile('src/credits.json', 'utf8'))
const usedUrls = new Set(Object.values(credits).map((c) => c.source).filter(Boolean))

function stripHtml(s = '') {
  return String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
}

function allowedLicense(shortName = '') {
  const s = shortName.toLowerCase()
  return (
    s.includes('cc0') ||
    s.includes('public domain') ||
    s === 'pd' ||
    s.includes('cc by') ||
    s.includes('cc-by')
  )
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

async function fetchWithRetry(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.status === 429 || res.status === 503) {
      await sleep(3000 * (i + 1))
      continue
    }
    return res
  }
  return fetch(url, { headers: { 'User-Agent': UA } })
}

async function searchCommons(query) {
  const url =
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({
      action: 'query',
      format: 'json',
      generator: 'search',
      gsrnamespace: '6',
      gsrsearch: query,
      gsrlimit: '40',
      prop: 'imageinfo',
      iiprop: 'url|mime|size|extmetadata',
      iiurlwidth: '800',
    })
  const res = await fetchWithRetry(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  const pages = Object.values(data?.query?.pages || {})
  pages.sort((a, b) => (a.index || 0) - (b.index || 0))
  for (const p of pages) {
    const info = p.imageinfo?.[0]
    if (!info) continue
    if (!['image/jpeg', 'image/png'].includes(info.mime)) continue
    if ((info.width || 0) < 350 || (info.height || 0) < 240) continue
    const title = p.title || ''
    if (
      /diagram|schematic|logo|icon|symbol|pinout|chart|graph|curve|map|flag|drawing|svg|screenshot|poster|patent|book|page|washing_machine|fish|shark|pristis/i.test(
        title,
      )
    )
      continue
    const meta = info.extmetadata || {}
    const lic = stripHtml(meta.LicenseShortName?.value || '')
    if (!allowedLicense(lic)) continue
    const pageUrl =
      info.descriptionurl ||
      `https://commons.wikimedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
    if (usedUrls.has(pageUrl)) continue
    const thumbUrl = info.thumburl || info.url
    const origUrl = info.url
    const author = stripHtml(
      meta.Artist?.value || meta.Credit?.value || 'Wikimedia Commons contributor',
    ).slice(0, 80)
    const licUrl = stripHtml(meta.LicenseUrl?.value || 'https://creativecommons.org/licenses/')
    return { thumbUrl, origUrl, pageUrl, author, license: lic, link: licUrl }
  }
  return null
}

let ok = 0
const missed = []

for (const [id, terms] of Object.entries(QUERIES)) {
  let found = null
  for (const q of terms) {
    try {
      found = await searchCommons(q)
      if (found) break
    } catch (e) {
      console.error(`Search error for ${id} (${q}):`, e.message)
    }
    await sleep(400)
  }
  if (!found) {
    missed.push(id)
    console.log(`MISS: ${id}`)
    continue
  }
  try {
    let imgRes = await fetchWithRetry(found.thumbUrl)
    if (!imgRes.ok && found.origUrl && found.origUrl !== found.thumbUrl) {
      await sleep(1200)
      imgRes = await fetchWithRetry(found.origUrl)
    }
    if (!imgRes.ok) throw new Error(`Image HTTP ${imgRes.status}`)
    const buf = Buffer.from(await imgRes.arrayBuffer())
    await sharp(buf)
      .resize(762, 506, { fit: 'cover', position: 'attention' })
      .webp({ quality: 82 })
      .toFile(`public/images/${id}.webp`)
    usedUrls.add(found.pageUrl)
    credits[id] = {
      author: found.author || 'Wikimedia Commons contributor',
      source: found.pageUrl,
      license: found.license,
      link: found.link,
    }
    ok++
    console.log(`OK (${ok}/${Object.keys(QUERIES).length}): ${id} <- ${found.pageUrl}`)
  } catch (e) {
    missed.push(id)
    console.error(`Download failed for ${id}:`, e.message)
  }
  await sleep(900)
}

await writeFile('src/credits.json', JSON.stringify(credits, null, 2) + '\n')
console.log(`\nFinal pass done! Fetched ${ok}/${Object.keys(QUERIES).length}. Missed (${missed.length}):`, missed.join(', '))
