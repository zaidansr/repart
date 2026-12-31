export const regions = {
  Central: [
    'Bishan',
    'Buona Vista',
    'City Hall',
    'Clementi',
    'Dhoby Ghaut',
    'HarbourFront',
    'Lavender',
    'Novena',
    'Orchard',
    'Queenstown',
    'Toa Payoh',
  ],
  East: ['Bedok', 'Changi', 'Eunos', 'Kembangan', 'Pasir Ris', 'Paya Lebar', 'Simei', 'Tampines'],
  North: ['Admiralty', 'Khatib', 'Marsiling', 'Sembawang', 'Woodlands', 'Yishun'],
  'North-East': ['Ang Mo Kio', 'Hougang', 'Punggol', 'Sengkang', 'Serangoon'],
  West: [
    'Boon Lay',
    'Bukit Batok',
    'Bukit Panjang',
    'Choa Chu Kang',
    'Jurong East',
    'Jurong West',
    'Pioneer',
    'Tuas',
  ],
}
export const areas = ['Anywhere in Singapore', ...Object.values(regions).flat().sort()]
// Only a general locality is public. Allow non-Latin place names and punctuation,
// excluding house numbers, contact details and links.
export const isLocality = (value) =>
  typeof value === 'string' &&
  value.length <= 64 &&
  /^[\p{L}][\p{L}\p{M} ,.'’()\-·]*$/u.test(value) &&
  !/\.[\p{L}]{2,}(?:\s|$)/u.test(value)
export const conditions = ['Working', 'Partly working', 'Untested', 'For parts']
export const categories = [
  'Boards',
  'Motors',
  'Sensors',
  'Audio',
  'Computers',
  'Tools',
  'Whole devices',
  'Other',
]
export const reasons = ['Spam or sales', 'Unsafe item', 'Personal information', 'Harassment', 'Other']
export const lifetime = 30 * 86400000
export const maxLines = 24
export const regionsFor = (area) =>
  Object.entries(regions).find(([, names]) => names.includes(area))?.[0]
export const contactInfo = (s) =>
  /(?:^|[^\p{L}\d])(?:\+\s*)?\(?(?:\d[(). -]{0,3}){8,14}\d(?![\p{L}\d])/u.test(s) ||
  /(?:https?:\/\/|www\.|[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[a-z]{2,}|(?:^|\D)(?:\+?65[ -]?)?[689]\d{3}[ -]?\d{4}(?!\d)|#\d{1,3}[-–]\d{2,5})/iu.test(
    s,
  )
export const projectIds = [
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
  'obstacle-bot',
  'balancer',
  'hexapod',
  'pan-tilt',
  'sumo-bot',
  'mecanum',
  'bt-car',
  'feeder',
  'air-quality',
  'ir-blaster',
  'door-sensor',
  'motion-light',
  'rfid-lock',
  'bus-display',
  'smart-blinds',
  'midi-deck',
  'sound-meter',
  'internet-radio',
  'drum-pad',
  'guitar-pedal',
  'white-noise',
  'pihole',
  'cyberdeck',
  'magic-mirror',
  'print-server',
  'status-screen',
  'photo-frame',
  'fume-extractor',
  'bench-psu',
  'component-tester',
  'turntable',
  'logic-probe',
  'smart-scale',
  'heart-monitor',
  'solar-logger',
  'uv-index',
  'gps-tracker',
  'water-tds',
  'seismic-node',
  'lora-pager',
  'pomodoro',
  'bike-tail',
  'ambient-lamp',
  'name-badge',
  'gesture-glove',
  'word-clock',
  'step-counter',
  'infinity-mirror',
]
export const siteOrigin = 'https://findhardware.xyz'
export const wwwOrigin = 'https://www.findhardware.xyz'
export const legacyOrigin = 'https://zaidansr.github.io'
// Live chat rooms. Keep ids stable: stored messages and links refer to them.
export const chatRooms = ['general', 'wiring', 'code', 'salvage', 'cad', 'show']
