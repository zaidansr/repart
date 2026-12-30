import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const catalogSrc = await readFile('src/catalog.ts', 'utf8')

// Parse project IDs, titles, categories, levels, and first few parts cleanly via regex
// (keeps script zero-dependency without needing tsx)
const palettes = {
  Robotics: ['#0c352e', '#155449', '#5be5b4', '#b8f7df'],
  'Smart home': ['#102e3a', '#1b4b5c', '#6adcf0', '#c4f1fa'],
  Audio: ['#1b1f38', '#2c335c', '#8bf0cb', '#d4fced'],
  Computing: ['#142024', '#22363d', '#6ee8b8', '#c7fae6'],
  Tools: ['#1b2c26', '#2c473d', '#f2c879', '#fae9c3'],
  'Sensors & Lab': ['#0f2836', '#1a4257', '#73e4d0', '#c6f7ee'],
  'Wearables & LEDs': ['#221a35', '#372957', '#8cf5ce', '#f5c77e'],
  Device: ['#192624', '#293d39', '#7ae0bc', '#d0f5e8'],
}

const groupNames = [
  'All projects',
  'Robotics',
  'Smart home',
  'Audio',
  'Computing',
  'Tools',
  'Sensors & Lab',
  'Wearables & LEDs',
]

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function glyphFor(id, cat, accent, soft) {
  if (/bot|car|mecanum|sumo|balancer/.test(id)) {
    return `
      <rect x="276" y="168" width="210" height="118" rx="18" fill="none" stroke="${accent}" stroke-width="5"/>
      <rect x="242" y="182" width="24" height="86" rx="8" fill="${accent}" opacity="0.85"/>
      <rect x="496" y="182" width="24" height="86" rx="8" fill="${accent}" opacity="0.85"/>
      <circle cx="348" cy="227" r="24" fill="none" stroke="${soft}" stroke-width="4"/>
      <circle cx="414" cy="227" r="24" fill="none" stroke="${soft}" stroke-width="4"/>
      <path d="M356 144 Q381 118 406 144 M336 126 Q381 86 426 126" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
    `
  }
  if (/hexapod|feeder|pan-tilt/.test(id)) {
    return `
      <rect x="316" y="165" width="130" height="110" rx="16" fill="none" stroke="${accent}" stroke-width="5"/>
      <circle cx="381" cy="220" r="28" fill="none" stroke="${soft}" stroke-width="4"/>
      <circle cx="381" cy="220" r="9" fill="${accent}"/>
      <path d="M316 190 L256 155 L234 195 M316 250 L256 285 L234 245 M446 190 L506 155 L528 195 M446 250 L506 285 L528 245" fill="none" stroke="${accent}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    `
  }
  if (cat === 'Audio' || /synth|midi|radio|drum|guitar|sound|noise/.test(id)) {
    return `
      <rect x="248" y="148" width="266" height="156" rx="18" fill="none" stroke="${accent}" stroke-width="4.5"/>
      <path d="M278 226 Q304 172 330 226 T382 226 T434 226 T484 226" fill="none" stroke="${soft}" stroke-width="5" stroke-linecap="round"/>
      <circle cx="305" cy="272" r="13" fill="none" stroke="${accent}" stroke-width="3.5"/>
      <circle cx="381" cy="272" r="13" fill="none" stroke="${accent}" stroke-width="3.5"/>
      <circle cx="457" cy="272" r="13" fill="none" stroke="${accent}" stroke-width="3.5"/>
    `
  }
  if (cat === 'Wearables & LEDs' || /led|lamp|mirror|pomodoro|bike|badge|clock|glove|step/.test(id)) {
    return `
      <circle cx="381" cy="222" r="82" fill="none" stroke="${accent}" stroke-width="5" stroke-dasharray="16 12"/>
      <circle cx="381" cy="222" r="52" fill="none" stroke="${soft}" stroke-width="4"/>
      <circle cx="381" cy="222" r="16" fill="${accent}" opacity="0.9"/>
      <path d="M381 116 V130 M381 314 V328 M275 222 H289 M473 222 H487" stroke="${soft}" stroke-width="4.5" stroke-linecap="round"/>
    `
  }
  if (cat === 'Sensors & Lab' || /scale|heart|solar|uv|gps|water|seismic|lora|air/.test(id)) {
    return `
      <rect x="262" y="148" width="238" height="154" rx="16" fill="none" stroke="${accent}" stroke-width="4.5"/>
      <polyline points="288,256 324,256 344,186 368,274 396,204 422,238 474,238" fill="none" stroke="${soft}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="474" cy="238" r="7" fill="${accent}"/>
      <line x1="288" y1="184" x2="322" y2="184" stroke="${accent}" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>
    `
  }
  if (cat === 'Computing' || /pihole|cyberdeck|mirror|server|screen|frame|laptop|monitor|router/.test(id)) {
    return `
      <rect x="256" y="146" width="250" height="156" rx="14" fill="none" stroke="${accent}" stroke-width="5"/>
      <rect x="278" y="168" width="206" height="98" rx="6" fill="${accent}" opacity="0.14" stroke="${soft}" stroke-width="3"/>
      <path d="M300 202 L322 218 L300 234 M336 234 H378" fill="none" stroke="${soft}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="342" y1="302" x2="420" y2="302" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
    `
  }
  if (cat === 'Tools' || /psu|tester|fume|turntable|logic|drill/.test(id)) {
    return `
      <rect x="266" y="152" width="230" height="146" rx="16" fill="none" stroke="${accent}" stroke-width="5"/>
      <circle cx="332" cy="225" r="34" fill="none" stroke="${soft}" stroke-width="4.5"/>
      <line x1="332" y1="225" x2="352" y2="205" stroke="${accent}" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="394" y="190" width="76" height="26" rx="6" fill="${accent}" opacity="0.25" stroke="${accent}" stroke-width="3"/>
      <circle cx="412" cy="248" r="10" fill="${accent}"/>
      <circle cx="452" cy="248" r="10" fill="none" stroke="${soft}" stroke-width="3.5"/>
    `
  }
  // Smart home / default PCB module
  return `
    <rect x="276" y="150" width="210" height="148" rx="16" fill="none" stroke="${accent}" stroke-width="5"/>
    <rect x="328" y="190" width="106" height="68" rx="8" fill="${accent}" opacity="0.16" stroke="${soft}" stroke-width="3.5"/>
    <path d="M306 150 V132 M356 150 V132 M406 150 V132 M456 150 V132 M306 298 V316 M356 298 V316 M406 298 V316 M456 298 V316" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="381" cy="224" r="14" fill="${accent}" opacity="0.85"/>
  `
}

function makeSvg({ id, title, badge, sub, category }) {
  const [c1, c2, accent, soft] = palettes[category] || palettes.Device
  const glyph = glyphFor(id, category, accent, soft)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="762" height="506" viewBox="0 0 762 506">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${c1}"/>
      <stop offset="100%" stop-color="${c2}"/>
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#ffffff" stroke-opacity="0.065" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="762" height="506" fill="url(#bg)"/>
  <rect width="762" height="506" fill="url(#grid)"/>
  <g stroke="${accent}" stroke-opacity="0.22" stroke-width="2" fill="none">
    <path d="M 32 96 H 138 L 166 124 H 224"/>
    <path d="M 730 398 H 612 L 584 370 H 522"/>
    <circle cx="224" cy="124" r="5" fill="${accent}" fill-opacity="0.35"/>
    <circle cx="522" cy="370" r="5" fill="${accent}" fill-opacity="0.35"/>
  </g>
  <g stroke="#ffffff" stroke-opacity="0.25" stroke-width="2">
    <path d="M28 40 H44 M36 32 V48 M718 40 H734 M726 32 V48 M28 466 H44 M36 458 V474 M718 466 H734 M726 458 V474"/>
  </g>
  ${glyph}
  <rect x="44" y="388" width="674" height="72" rx="14" fill="#071311" fill-opacity="0.46" stroke="#ffffff" stroke-opacity="0.14"/>
  <text x="68" y="422" fill="#ffffff" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="25" font-weight="700">${esc(title)}</text>
  <text x="68" y="446" fill="${soft}" font-family="ui-monospace, Consolas, monospace" font-size="15" font-weight="600">${esc(sub)}</text>
  <rect x="524" y="405" width="174" height="36" rx="18" fill="${accent}" fill-opacity="0.18" stroke="${accent}" stroke-opacity="0.65"/>
  <text x="611" y="428" text-anchor="middle" fill="${soft}" font-family="ui-monospace, Consolas, monospace" font-size="14" font-weight="700">${esc(badge)}</text>
</svg>`
}

// Parse projects
const projRe = /project\(\s*'([^']+)',\s*'([^']+)',\s*(\d+),\s*(\d+),[\s\S]*?\[([\s\S]*?)\]\s*(?:,\s*\[[\s\S]*?\])?\s*,?\s*\)/g
let created = 0
for (const m of catalogSrc.matchAll(projRe)) {
  const [, id, title, catIdx, , itemsBlock] = m
  const out = `public/images/${id}.webp`
  if (existsSync(out)) continue
  const cat = groupNames[Number(catIdx)] || 'Tools'
  const count = (itemsBlock.match(/\bp\(/g) || []).length
  const mcu =
    /\bp\('esp'/.test(itemsBlock)
      ? 'ESP32'
      : /\bp\('esp8266'/.test(itemsBlock)
        ? 'ESP8266'
        : /\bp\('pico'/.test(itemsBlock)
          ? 'PI PICO'
          : /\bp\('pi'|'pizero'/.test(itemsBlock)
            ? 'RASPBERRY PI'
            : /\bp\('uno'|'nano'/.test(itemsBlock)
              ? 'ARDUINO'
              : 'DIRECT DC'
  const svg = makeSvg({
    id,
    title,
    category: cat,
    badge: mcu,
    sub: `${cat.toUpperCase()}  ·  ${count} PARTS`,
  })
  await sharp(Buffer.from(svg)).webp({ quality: 86 }).toFile(out)
  created++
}

// Parse devices
const devSection = catalogSrc.slice(catalogSrc.indexOf('export const devices'))
const devRe = /id:\s*'([^']+)',\s*title:\s*'([^']+)'/g
for (const m of devSection.matchAll(devRe)) {
  const [, id, title] = m
  const out = `public/images/${id}.webp`
  if (existsSync(out)) continue
  const svg = makeSvg({
    id,
    title,
    category: 'Device',
    badge: 'SALVAGE GUIDE',
    sub: 'REUSABLE PARTS  ·  LOW-VOLTAGE CHECK',
  })
  await sharp(Buffer.from(svg)).webp({ quality: 86 }).toFile(out)
  created++
}

console.log(`Generated ${created} blueprint images in public/images/.`)
