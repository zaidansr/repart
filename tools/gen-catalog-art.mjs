import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const catalogSrc = await readFile('src/catalog.ts', 'utf8')

// Preserve the 12 curated real-build photographs and original 8 device photos
const KEEP_EXISTING = new Set([
  'arm',
  'weather',
  'speaker',
  'server',
  'rover',
  'plant',
  'arcade',
  'keypad',
  'plotter',
  'clock',
  'synth',
  'fan',
  'printer',
  'computer',
  'keyboard',
  'stereo',
  'drive',
  'toy',
  'gamepad',
  'scanner',
  'bench',
])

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

function drawHardwareScene(id, cat, mcu) {
  // Authentic colored electronics illustrations on sky-blue & white studio canvas
  if (/bot|car|mecanum|sumo|balancer/.test(id)) {
    return `
      <!-- Yellow-rim black-tire TT wheels + acrylic rover chassis + ultrasonic eyes + blue Arduino -->
      <ellipse cx="381" cy="316" rx="185" ry="18" fill="#0284c7" fill-opacity="0.12"/>
      <rect x="242" y="168" width="38" height="104" rx="12" fill="#111827" stroke="#020617" stroke-width="4"/>
      <rect x="250" y="182" width="22" height="76" rx="6" fill="#facc15"/>
      <rect x="482" y="168" width="38" height="104" rx="12" fill="#111827" stroke="#020617" stroke-width="4"/>
      <rect x="490" y="182" width="22" height="76" rx="6" fill="#facc15"/>
      <rect x="282" y="150" width="198" height="140" rx="18" fill="#ffffff" stroke="#0284c7" stroke-width="5"/>
      <!-- Blue Arduino / ESP board on chassis -->
      <rect x="314" y="182" width="134" height="84" rx="8" fill="#0284c7" stroke="#0c4a6e" stroke-width="3.5"/>
      <rect x="364" y="206" width="36" height="36" rx="4" fill="#0f172a"/>
      <rect x="322" y="190" width="118" height="8" rx="2" fill="#111827"/>
      <!-- HC-SR04 Ultrasonic sensor mounted in front -->
      <rect x="324" y="122" width="114" height="44" rx="8" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="3.5"/>
      <circle cx="352" cy="144" r="16" fill="#e2e8f0" stroke="#475569" stroke-width="3.5"/>
      <circle cx="352" cy="144" r="8" fill="#334155"/>
      <circle cx="410" cy="144" r="16" fill="#e2e8f0" stroke="#475569" stroke-width="3.5"/>
      <circle cx="410" cy="144" r="8" fill="#334155"/>
      <!-- Jumper wires -->
      <path d="M350 166 Q348 176 344 186" stroke="#ef4444" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M380 166 Q380 176 380 186" stroke="#facc15" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M410 166 Q412 176 416 186" stroke="#22c55e" stroke-width="4" fill="none" stroke-linecap="round"/>
    `
  }
  if (/hexapod|pan-tilt|feeder/.test(id)) {
    return `
      <!-- Blue SG90 servos + metal brackets + PCA9685 board -->
      <ellipse cx="381" cy="316" rx="170" ry="16" fill="#0284c7" fill-opacity="0.12"/>
      <path d="M294 204 L216 162 L192 224 M294 246 L216 286 L192 232 M468 204 L546 162 L570 224 M468 246 L546 286 L570 232" stroke="#64748b" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <rect x="294" y="160" width="174" height="122" rx="16" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="4"/>
      <rect x="336" y="186" width="90" height="70" rx="10" fill="#0f172a"/>
      <circle cx="381" cy="221" r="22" fill="#38bdf8" stroke="#bae6fd" stroke-width="4"/>
      <circle cx="381" cy="221" r="8" fill="#0c4a6e"/>
      <!-- SG90 servo accents -->
      <rect x="272" y="186" width="28" height="36" rx="5" fill="#2563eb" stroke="#1e3a8a" stroke-width="3"/>
      <rect x="462" y="186" width="28" height="36" rx="5" fill="#2563eb" stroke="#1e3a8a" stroke-width="3"/>
      <circle cx="286" cy="204" r="6" fill="#ffffff"/>
      <circle cx="476" cy="204" r="6" fill="#ffffff"/>
    `
  }
  if (cat === 'Audio' || /midi|sound|radio|drum|guitar|noise/.test(id)) {
    return `
      <!-- Speaker cone + rotary knobs + audio waveform OLED -->
      <ellipse cx="381" cy="316" rx="185" ry="16" fill="#0284c7" fill-opacity="0.12"/>
      <rect x="218" y="128" width="326" height="176" rx="20" fill="#ffffff" stroke="#0c4a6e" stroke-width="4.5"/>
      <!-- Left speaker cone -->
      <circle cx="304" cy="216" r="56" fill="#1e293b" stroke="#0f172a" stroke-width="4"/>
      <circle cx="304" cy="216" r="38" fill="#334155"/>
      <circle cx="304" cy="216" r="16" fill="#0f172a" stroke="#64748b" stroke-width="2.5"/>
      <!-- Right OLED waveform + 3 potentiometer knobs -->
      <rect x="384" y="152" width="136" height="62" rx="8" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
      <path d="M398 183 Q414 156 430 183 T462 183 T494 183 T510 183" fill="none" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="406" cy="256" r="18" fill="#0284c7" stroke="#0c4a6e" stroke-width="3.5"/>
      <line x1="406" y1="256" x2="406" y2="241" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="452" cy="256" r="18" fill="#f59e0b" stroke="#92400e" stroke-width="3.5"/>
      <line x1="452" y1="256" x2="462" y2="246" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="498" cy="256" r="18" fill="#0284c7" stroke="#0c4a6e" stroke-width="3.5"/>
      <line x1="498" y1="256" x2="508" y2="262" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
    `
  }
  if (cat === 'Wearables & LEDs' || /pomodoro|bike|lamp|badge|glove|word|step|mirror/.test(id)) {
    return `
      <!-- Authentic WS2812B 16-LED NeoPixel ring with glowing rainbow LEDs + dark PCB -->
      <ellipse cx="381" cy="316" rx="140" ry="15" fill="#0284c7" fill-opacity="0.12"/>
      <circle cx="381" cy="212" r="94" fill="none" stroke="#0f172a" stroke-width="26"/>
      <circle cx="381" cy="212" r="94" fill="none" stroke="#334155" stroke-width="2"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2
        const x = (381 + Math.cos(a) * 94).toFixed(1)
        const y = (212 + Math.sin(a) * 94).toFixed(1)
        const colors = ['#38bdf8', '#22d3ee', '#34d399', '#a3e635', '#facc15', '#fb923c', '#f87171', '#f472b6', '#c084fc', '#818cf8', '#60a5fa', '#38bdf8']
        return `<rect x="${Number(x) - 8}" y="${Number(y) - 8}" width="16" height="16" rx="3" fill="${colors[i]}" stroke="#ffffff" stroke-width="2"/>`
      }).join('')}
      <circle cx="381" cy="212" r="46" fill="#ffffff" stroke="#bae6fd" stroke-width="4"/>
      <text x="381" y="220" text-anchor="middle" fill="#0c4a6e" font-family="ui-monospace, Consolas, monospace" font-size="22" font-weight="800">RGB</text>
    `
  }
  if (cat === 'Computing' || /pihole|cyberdeck|magic-mirror|print-server|status-screen|photo-frame|laptop|monitor|router/.test(id)) {
    return `
      <!-- Authentic green Raspberry Pi + compact IPS display -->
      <ellipse cx="381" cy="316" rx="185" ry="16" fill="#0284c7" fill-opacity="0.12"/>
      <rect x="216" y="130" width="212" height="156" rx="14" fill="#1b7a3d" stroke="#114d26" stroke-width="4.5"/>
      <rect x="234" y="140" width="150" height="14" rx="2" fill="#111827"/>
      <rect x="268" y="176" width="60" height="60" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="3"/>
      <text x="298" y="213" text-anchor="middle" fill="#334155" font-family="ui-monospace, Consolas, monospace" font-size="20" font-weight="800">Pi</text>
      <rect x="394" y="156" width="44" height="32" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="3"/>
      <rect x="394" y="200" width="44" height="32" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="3"/>
      <!-- Mini display beside it -->
      <rect x="448" y="146" width="114" height="136" rx="12" fill="#0f172a" stroke="#0284c7" stroke-width="4"/>
      <rect x="460" y="160" width="90" height="82" rx="6" fill="#0c4a6e"/>
      <path d="M474 188 L490 200 L474 212 M498 212 H532" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <circle cx="505" cy="262" r="8" fill="#38bdf8"/>
    `
  }
  if (cat === 'Sensors & Lab' || /scale|heart|solar|uv|gps|water|seismic|lora|air/.test(id)) {
    return `
      <!-- Blue sensor breakout + OLED live waveform + jumper wires -->
      <ellipse cx="381" cy="316" rx="185" ry="16" fill="#0284c7" fill-opacity="0.12"/>
      <rect x="218" y="140" width="196" height="148" rx="14" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="4"/>
      <rect x="234" y="156" width="164" height="116" rx="8" fill="#0f172a"/>
      <polyline points="248,236 276,236 292,182 312,250 336,196 356,222 384,222" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="384" cy="222" r="6" fill="#facc15"/>
      <!-- Rainbow jumper wires connecting to purple/blue sensor module -->
      <path d="M414 196 H462" stroke="#ef4444" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M414 214 H462" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M414 232 H462" stroke="#22c55e" stroke-width="4.5" stroke-linecap="round"/>
      <rect x="462" y="168" width="90" height="92" rx="12" fill="#7c3aed" stroke="#4c1d95" stroke-width="4"/>
      <rect x="488" y="196" width="38" height="38" rx="6" fill="#e2e8f0" stroke="#475569" stroke-width="3"/>
      <circle cx="507" cy="215" r="7" fill="#0f172a"/>
    `
  }
  if (cat === 'Tools' || /fume|psu|tester|turntable|logic|drill/.test(id)) {
    return `
      <!-- Lab bench instrument with voltage display + banana jacks + dial -->
      <ellipse cx="381" cy="316" rx="185" ry="16" fill="#0284c7" fill-opacity="0.12"/>
      <rect x="228" y="134" width="306" height="166" rx="18" fill="#ffffff" stroke="#0c4a6e" stroke-width="4.5"/>
      <rect x="252" y="158" width="160" height="72" rx="10" fill="#0f172a" stroke="#334155" stroke-width="3"/>
      <text x="332" y="206" text-anchor="middle" fill="#38bdf8" font-family="ui-monospace, Consolas, monospace" font-size="34" font-weight="800">5.00V</text>
      <circle cx="472" cy="194" r="32" fill="#0284c7" stroke="#0c4a6e" stroke-width="4"/>
      <line x1="472" y1="194" x2="492" y2="176" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Red & black 4mm banana terminals -->
      <circle cx="282" cy="264" r="16" fill="#ef4444" stroke="#991b1b" stroke-width="3.5"/>
      <circle cx="282" cy="264" r="6" fill="#ffffff"/>
      <circle cx="332" cy="264" r="16" fill="#1e293b" stroke="#020617" stroke-width="3.5"/>
      <circle cx="332" cy="264" r="6" fill="#ffffff"/>
      <rect x="382" y="252" width="122" height="24" rx="12" fill="#e0f2fe" stroke="#7dd3fc" stroke-width="2.5"/>
    `
  }
  // Smart home / ESP32 module + white breadboard
  return `
    <ellipse cx="381" cy="316" rx="185" ry="16" fill="#0284c7" fill-opacity="0.12"/>
    <rect x="218" y="142" width="326" height="148" rx="16" fill="#ffffff" stroke="#94a3b8" stroke-width="4"/>
    <line x1="234" y1="164" x2="528" y2="164" stroke="#ef4444" stroke-width="3"/>
    <line x1="234" y1="268" x2="528" y2="268" stroke="#3b82f6" stroke-width="3"/>
    <!-- Black ESP32 DevKit plugged into breadboard -->
    <rect x="266" y="176" width="156" height="80" rx="8" fill="#1e293b" stroke="#0f172a" stroke-width="3.5"/>
    <rect x="282" y="190" width="54" height="52" rx="4" fill="#cbd5e1" stroke="#64748b" stroke-width="2.5"/>
    <text x="309" y="222" text-anchor="middle" fill="#334155" font-family="ui-monospace, Consolas, monospace" font-size="14" font-weight="800">ESP</text>
    <!-- Sensor breakout beside ESP32 -->
    <rect x="444" y="182" width="76" height="68" rx="8" fill="#0284c7" stroke="#0c4a6e" stroke-width="3"/>
    <circle cx="482" cy="216" r="16" fill="#e0f2fe"/>
    <path d="M422 200 H444 M422 216 H444 M422 232 H444" stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"/>
  `
}

function makeSvg({ id, title, badge, sub, category, mcu }) {
  const scene = drawHardwareScene(id, category, mcu)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="762" height="506" viewBox="0 0 762 506">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0f9ff"/>
      <stop offset="100%" stop-color="#dbeafe"/>
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#0284c7" stroke-opacity="0.08" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="762" height="506" fill="url(#bg)"/>
  <rect width="762" height="506" fill="url(#grid)"/>
  <g stroke="#0284c7" stroke-opacity="0.22" stroke-width="2">
    <path d="M28 40 H44 M36 32 V48 M718 40 H734 M726 32 V48"/>
  </g>
  ${scene}
  <rect x="42" y="384" width="678" height="78" rx="16" fill="#ffffff" fill-opacity="0.94" stroke="#bae6fd" stroke-width="2"/>
  <text x="66" y="420" fill="#0c4a6e" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="25" font-weight="800">${esc(title)}</text>
  <text x="66" y="446" fill="#475569" font-family="ui-monospace, Consolas, monospace" font-size="15" font-weight="600">${esc(sub)}</text>
  <rect x="524" y="403" width="174" height="38" rx="19" fill="#0284c7"/>
  <text x="611" y="427" text-anchor="middle" fill="#ffffff" font-family="ui-monospace, Consolas, monospace" font-size="14" font-weight="700">${esc(badge)}</text>
</svg>`
}

const projRe = /project\(\s*'([^']+)',\s*'([^']+)',\s*(\d+),\s*(\d+),[\s\S]*?\[([\s\S]*?)\]\s*(?:,\s*\[[\s\S]*?\])?\s*,?\s*\)/g
let created = 0
for (const m of catalogSrc.matchAll(projRe)) {
  const [, id, title, catIdx, , itemsBlock] = m
  if (KEEP_EXISTING.has(id)) continue
  const out = `public/images/${id}.webp`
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
    mcu,
    sub: `${cat.toUpperCase()}  ·  ${count} PARTS`,
  })
  await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(out)
  created++
}

const devSection = catalogSrc.slice(catalogSrc.indexOf('export const devices'))
const devRe = /id:\s*'([^']+)',\s*title:\s*'([^']+)'/g
for (const m of devSection.matchAll(devRe)) {
  const [, id, title] = m
  if (KEEP_EXISTING.has(id)) continue
  const out = `public/images/${id}.webp`
  const svg = makeSvg({
    id,
    title,
    category: 'Device',
    badge: 'SALVAGE',
    mcu: 'SALVAGE',
    sub: 'REUSABLE PARTS  ·  LOW-VOLTAGE CHECK',
  })
  await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(out)
  created++
}

console.log(`Regenerated ${created} sky-blue authentic-hardware images in public/images/.`)
