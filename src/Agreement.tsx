import { useState } from 'react'
import { token } from './api'
import { isNative, PUBLIC_URL } from './native'

export const termsKey = (key: string) => 'repart-terms-v1-' + key.slice(0, 16)

// Keep explicit agreement local to this guest. Reading never requires agreement.
export function useAgreement() {
  const [accepted, setAccepted] = useState(() => {
    try {
      return localStorage.getItem(termsKey(token())) === 'yes'
    } catch {
      return false
    }
  })
  const [checked, setChecked] = useState(false)
  const prefix = isNative ? PUBLIC_URL.replace(/\/$/, '') : ''
  return {
    ready: accepted || checked,
    remember() {
      if (!checked) return
      try {
        localStorage.setItem(termsKey(token()), 'yes')
      } catch {
        /* prompt again next visit */
      }
      setAccepted(true)
    },
    control: accepted ? null : (
      <label className="agree-rules">
        <input
          type="checkbox"
          checked={checked}
          required
          onChange={(e) => setChecked(e.target.checked)}
        />
        <span>
          I agree to FindHardware’s{' '}
          <a href={prefix + '/terms'} target="_blank" rel="noopener noreferrer">
            terms and community rules
          </a>{' '}
          and have read the{' '}
          <a href={prefix + '/privacy'} target="_blank" rel="noopener noreferrer">
            privacy notice
          </a>
          .
        </span>
      </label>
    ),
  }
}
