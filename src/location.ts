import { countries, isCountry } from '../shared/regions.mjs'
import zones from './zone-countries.json' with { type: 'json' }

const names = new Intl.DisplayNames(['en'], { type: 'region' })
export const countryName = (code: string) =>
  isCountry(code) ? names.of(code) || code : 'Worldwide'
export const regionOptions = [...countries].sort((a, b) =>
  countryName(a).localeCompare(countryName(b), 'en'),
)
export function browserCountry(zone: string, languages: readonly string[]) {
  if (Object.hasOwn(zones, zone)) return zones[zone as keyof typeof zones]
  for (const language of languages) {
    try {
      const code = new Intl.Locale(language).region
      if (code && isCountry(code)) return code
    } catch {
      /* Skip invalid language tags. */
    }
  }
  return ''
}
export function locationLabel(post: { country?: string; area: string }) {
  const name = countryName(post.country || 'SG')
  return post.area === 'Anywhere in Singapore' ? post.area : post.area + ', ' + name
}
