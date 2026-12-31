import { areas, isLocality } from '../shared/rules.mjs'
import { isCountry } from '../shared/regions.mjs'
import { countryName, regionOptions } from './location'

export type Pickup = { country: string; area: string }

export function validPickup({ country, area }: Pickup) {
  return isCountry(country) && (country === 'SG' ? areas.includes(area) : isLocality(area.trim()))
}

export function PickupFields({
  value,
  change,
  disabled = false,
}: {
  value: Pickup
  change: (next: Pickup) => void
  disabled?: boolean
}) {
  const { country, area } = value
  return (
    <div className="pickup-fields">
      <label>
        Pickup country or region
        <select
          name="country"
          required
          value={country}
          disabled={disabled}
          onChange={(e) => change({ country: e.target.value, area: '' })}
        >
          <option value="" disabled>
            Choose country or region
          </option>
          {regionOptions.map((code) => (
            <option key={code} value={code}>
              {countryName(code)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Pickup area
        {country === 'SG' ? (
          <select
            name="area"
            required
            disabled={disabled}
            value={area}
            onChange={(e) => change({ country, area: e.target.value })}
          >
            <option value="" disabled>
              Select area
            </option>
            {areas.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ) : (
          <input
            name="area"
            required
            disabled={disabled || !country}
            maxLength={64}
            placeholder="Town or city only"
            value={area}
            autoComplete="off"
            onChange={(e) => change({ country, area: e.target.value })}
          />
        )}
      </label>
      <small>Shown publicly. Leave out your street address and contact details.</small>
    </div>
  )
}
