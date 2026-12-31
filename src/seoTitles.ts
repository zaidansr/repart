// Page titles shared by the app and the static page builder, so the title a
// crawler reads in the HTML matches the one the app sets after it loads.
const brand = 'FindHardware'

// Keep titles near the ~60 characters search results show, adding the brand when it fits.
export const titled = (text: string) => (text.length + brand.length + 3 <= 66 ? `${text} — ${brand}` : text)

// Lower-case a leading ordinary word for use mid-sentence, keeping names and acronyms.
const proper = new Set(['Raspberry', 'Arduino', 'Bluetooth', 'NeoPixel', 'Pi-hole', 'LoRa', 'Wi-Fi'])
export const mid = (s: string) => {
  const [first, ...rest] = s.split(' ')
  return /^[A-Z][a-z]+$/.test(first) && !proper.has(first) ? [first.toLowerCase(), ...rest].join(' ') : s
}
export const deviceName = (title: string) => mid(title).replace(/^old /, '')

export const titles = {
  home: 'FindHardware — Budget electronics projects and free hardware',
  project: (title: string) => titled(`${title}: parts, cost and build guide`),
  guides: titled('Salvage guides: reuse parts from old electronics'),
  guide: (title: string) => titled(`What can you salvage from an old ${deviceName(title)}?`),
  tutorials: titled('Free robotics and electronics tutorials'),
  help: titled('How FindHardware works: FAQ'),
  chat: titled('Live maker chat for electronics help'),
  exchange: titled('Free spare electronics and parts near you'),
  build: titled('Plan a project from parts you already have'),
  privacy: titled('Privacy notice'),
  terms: titled('Terms and community rules'),
}
