import { ExternalLink } from 'lucide-react'
import { useRegion } from './Preferences'
import { countryName } from './location'

// Prefer collection programmes. A map search is only opened when the visitor clicks.
const collection: Record<string, string> = {
  US: 'https://www.epa.gov/recycle/electronics-donation-and-recycling',
  GB: 'https://www.recycleyourelectricals.org.uk/electrical-recycling-near-me/',
  AU: 'https://recyclingnearyou.com.au/electrical',
  CA: 'https://recyclemyelectronics.ca/',
  SG: 'https://www.nea.gov.sg/our-services/waste-management/3r-programmes-and-resources/e-waste-management/where-to-recycle-e-waste',
  DE: 'https://www.e-schrott-entsorgen.org/',
}

export function RecyclingLink() {
  const { country } = useRegion()
  const directory = collection[country]
  const query = 'electronics recycling ' + (country ? countryName(country) : 'near me')
  const href =
    directory || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query)
  return (
    <a className="text recycling-link" href={href} target="_blank" rel="noreferrer">
      {directory
        ? 'E-waste collection in ' + countryName(country)
        : 'Find e-waste recycling on Maps'}
      <ExternalLink size={15} aria-hidden="true" />
    </a>
  )
}
