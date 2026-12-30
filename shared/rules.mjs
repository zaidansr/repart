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
]
export const siteOrigin = 'https://findhardware.xyz'
export const wwwOrigin = 'https://www.findhardware.xyz'
export const legacyOrigin = 'https://zaidansr.github.io'
