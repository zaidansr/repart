const stop = new Set([
  'the',
  'a',
  'an',
  'with',
  'and',
  'or',
  'for',
  'of',
  'to',
  'my',
  'in',
  'using',
  'i',
  'want',
  'make',
  'build',
  'parts',
  'project',
  'diy',
  'some',
  'need',
  'kit',
  'old',
  'used',
  'broken',
  'spoilt',
  'spoiled',
  'spare',
  'free',
  'dead',
  'working',
  'unused',
  'faulty',
  'damaged',
  'unwanted',
  'extra',
  'junk',
  'salvage',
  'scrap',
  'giveaway',
])
const dictionary = {
  motors: 'motor',
  switches: 'switch',
  arduinos: 'arduino',
  boards: 'board',
  sensors: 'sensor',
  robotic: 'robot',
  robotics: 'robot',
  wires: 'wire',
  fans: 'fan',
  robots: 'robot',
  servos: 'servo',
  speakers: 'speaker',
  wheels: 'wheel',
  keycaps: 'keycap',
  leds: 'led',
  raspi: 'raspberry',
  hdds: 'hdd',
  cables: 'cable',
  printers: 'printer',
  drives: 'drive',
  computers: 'computer',
  batteries: 'battery',
  scanners: 'scanner',
  keyboards: 'keyboard',
  gamepads: 'gamepad',
  controllers: 'controller',
  cars: 'car',
  toys: 'toy',
  steppers: 'stepper',
  screws: 'screw',
  rails: 'rail',
  gears: 'gear',
  buttons: 'button',
  displays: 'display',
  screens: 'screen',
  adapters: 'adapter',
  pumps: 'pump',
  desktops: 'desktop',
  pcs: 'pc',
  dvds: 'dvd',
  cds: 'cd',
}
export function words(s) {
  return String(s)
    .toLowerCase()
    .replace(/esp[- ]?32/g, 'esp32')
    .replace(/raspberrypi/g, 'raspberry pi')
    .replace(/\brpi\b/g, 'raspberry pi')
    .replace(/wi-fi/g, 'wifi')
    .replace(/\brc\b/g, 'remote control')
    .split(/[^a-z0-9\p{L}]+/u)
    .filter((x) => x && !stop.has(x))
    .map((x) => (Object.hasOwn(dictionary, x) ? dictionary[x] : x))
}
export function matches(q, source) {
  const terms = words(q),
    hay = words(source)
  if (!terms.length) return !q.trim() || source.toLowerCase().includes(q.toLowerCase().trim())
  return terms.every((t) => hay.some((w) => w === t || (t.length >= 4 && w.startsWith(t))))
}
const aliases = {
  servo: [['servo'], ['mg996r'], ['sg90'], ['mg90s']],
  uno: [
    ['arduino', 'uno'],
    ['maker', 'uno'],
  ],
  esp: [['esp32']],
  pwm: [['pca9685']],
  humidity: [['humidity', 'sensor'], ['dht11'], ['dht22'], ['bme280']],
  pico: [['pico', 'raspberry'], ['rp2040']],
  speaker: [['speaker']],
  pi: [['raspberry', 'pi', '4']],
  oled: [['oled'], ['ssd1306']],
  wires: [['jumper', 'wire'], ['dupont']],
  board: [['breadboard']],
  dc: [
    ['gear', 'motor'],
    ['dc', 'motor'],
  ],
  switch: [
    ['mx', 'switch'],
    ['keyboard', 'switch'],
  ],
  fan: [
    ['case', 'fan'],
    ['pc', 'fan'],
  ],
  ssd: [['ssd']],
  driver: [['stepper', 'driver']],
  stepper: [
    ['stepper', 'rail'],
    ['linear', 'stepper'],
  ],
  dual: [['tb6612fng']],
  display: [
    ['hdmi', 'display'],
    ['hdmi', 'screen'],
  ],
  sd: [['microsd']],
  encoder: [['rotary', 'encoder']],
  matrix: [['max7219']],
  soil: [['soil', 'sensor']],
  lan: [['ethernet', 'cable'], ['cat6']],
}
const deviceAliases = {
  printer: [['printer']],
  computer: [['desktop'], ['computer'], ['pc', 'tower'], ['pc', 'case']],
  keyboard: [['keyboard']],
  stereo: [
    ['passive', 'speaker'],
    ['bookshelf', 'speaker'],
    ['stereo', 'speaker'],
    ['hifi', 'speaker'],
  ],
  drive: [['dvd'], ['cd', 'drive'], ['optical', 'drive'], ['disc', 'drive']],
  toy: [
    ['remote', 'control', 'car'],
    ['toy', 'car'],
  ],
  gamepad: [['gamepad'], ['game', 'controller'], ['usb', 'controller'], ['joystick']],
  scanner: [['scanner']],
}
function deviceMatches(device, source) {
  if (matches(device.title, source)) return true
  const tokens = words(source)
  const sets = Object.hasOwn(deviceAliases, device.id) ? deviceAliases[device.id] : []
  return sets.some((a) => a.length && a.every((x) => tokens.includes(x)))
}
export function direct(item, title) {
  const tokens = words(title)
  const sets = Object.hasOwn(aliases, item.key) ? aliases[item.key] : [words(item.name)]
  return sets.some((a) => a.length && a.every((x) => tokens.includes(x)))
}
// Only offer reclaimed supplies for the input type in the guide. High current,
// multi-rail and model-specific supplies need individual checks.
const supplyTypes = {
  weather: 'supply5', plant: 'supply5', clock: 'supply5', 'pan-tilt': 'supply5',
  feeder: 'supply5', 'ir-blaster': 'supply5', 'rfid-lock': 'supply5',
  'internet-radio': 'supply5', 'white-noise': 'supply5', turntable: 'supply5',
  plotter: 'supply12', fan: 'supply12', 'smart-blinds': 'supply12', 'fume-extractor': 'supply12',
  'bench-psu': 'supply19',
}
export function recoveryKey(key, template) {
  if (key === 'power') return supplyTypes[template] || ''
  if (key === 'display') return template === 'magic-mirror' ? 'monitor' : ''
  if (key === 'case' && template === 'speaker') return 'cabinet'
  if (key === 'pack' && !['rover', 'obstacle-bot', 'bt-car', 'sumo-bot'].includes(template)) return ''
  return key
}
export function sourcesFor(item, devices, template) {
  const key = recoveryKey(item.key, template)
  return key ? devices.filter((d) => d.finds.some((f) => f[2].includes(key))) : []
}
export function offersFor(item, posts, devices, template) {
  const candidates = sourcesFor(item, devices, template)
  return posts
    .filter((p) => p.kind === 'offer' && !p.closed && !p.reserved && !p.mine)
    .map((post) => {
      const source = post.title + ' ' + post.description
      const type = direct(item, post.title)
        ? 'Title match'
        : direct(item, source)
          ? 'Mentioned in details'
          : candidates.some((d) => deviceMatches(d, source))
            ? 'Possible salvage'
            : ''
      return { post, type }
    })
    .filter((x) => x.type)
    .sort((a, b) => Number(b.type === 'Title match') - Number(a.type === 'Title match'))
}
export { marketplace, validatedLink } from './shops.mjs'
export function total(plan) {
  let cost = 0,
    quoted = 0
  for (const item of plan.items) {
    const selected = plan.links[item.key]?.find((l) => l.chosen)
    if (selected && item.qty > item.have) {
      cost += Math.round(selected.price * 100) * (item.qty - item.have)
      quoted++
    }
  }
  return { cost: cost / 100, quoted }
}
