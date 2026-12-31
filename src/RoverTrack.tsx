import type { CSSProperties } from 'react'
import './rovers.css'

const MAX_ROVERS = 24

const palettes = [
  { body: '#1b7a3d', stroke: '#114d26', visor: '#7dd3fc', led: '#4ade80' },
  { body: '#0077af', stroke: '#0c4a6e', visor: '#bae6fd', led: '#38bdf8' },
  { body: '#d97706', stroke: '#78350f', visor: '#fef08a', led: '#facc15' },
  { body: '#dc2626', stroke: '#7f1d1d', visor: '#fecaca', led: '#fb7185' },
  { body: '#0f766e', stroke: '#134e4a', visor: '#99f6e4', led: '#2dd4bf' },
  { body: '#6d28d9', stroke: '#4c1d95', visor: '#ddd6fe', led: '#a78bfa' },
]

function roverMotion(index: number, total: number): CSSProperties {
  // Deterministic spread so rovers start distributed across the line and pass each other naturally.
  const duration = 17 + ((index * 7) % 13)
  const phase = ((index + 0.35) / Math.max(total, 1) + ((index * 19) % 100) / 310) % 1
  const delay = -(phase * duration)
  const parked = 8 + ((index + 0.5) / Math.max(total, 1)) * 78
  return {
    '--rover-duration': `${duration}s`,
    '--rover-delay': `${delay.toFixed(2)}s`,
    '--rover-parked': `${parked.toFixed(1)}%`,
  } as CSSProperties
}

function RoverSprite({ index }: { index: number }) {
  const colors = palettes[index % palettes.length]
  return (
    <svg
      className="rover-svg"
      width="34"
      height="21"
      viewBox="0 0 34 21"
      aria-hidden="true"
      focusable="false"
    >
      {/* Antenna + blinking beacon */}
      <path d="M9 8 L7 3" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="6.8" cy="2.6" r="1.7" fill={colors.led} />

      {/* Sensor turret / Ultrasonic eye */}
      <rect
        x="18"
        y="4.5"
        width="8"
        height="4.5"
        rx="1.4"
        fill="#1e293b"
        stroke="#0f172a"
        strokeWidth="1"
      />
      <circle cx="24" cy="6.7" r="1.35" fill={colors.visor} />

      {/* Main PCB rover chassis */}
      <rect
        x="4"
        y="8.5"
        width="25"
        height="7.5"
        rx="2.6"
        fill={colors.body}
        stroke={colors.stroke}
        strokeWidth="1.3"
      />
      {/* Top highlight & PCB traces */}
      <path d="M7.5 11.2 H15 M18 11.2 H22" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      {/* Front headlight */}
      <rect x="27.2" y="10.4" width="2.4" height="3" rx="0.8" fill="#fef08a" />

      {/* Rear TT robot wheel */}
      <g className="rover-wheel rover-wheel-rear">
        <circle cx="10" cy="16.5" r="4" fill="#111827" stroke="#020617" strokeWidth="1" />
        <circle cx="10" cy="16.5" r="2.3" fill="#facc15" />
        <path d="M10 14.3 V18.7 M7.8 16.5 H12.2" stroke="#a16207" strokeWidth="0.9" />
      </g>

      {/* Front TT robot wheel */}
      <g className="rover-wheel rover-wheel-front">
        <circle cx="23.5" cy="16.5" r="4" fill="#111827" stroke="#020617" strokeWidth="1" />
        <circle cx="23.5" cy="16.5" r="2.3" fill="#facc15" />
        <path d="M23.5 14.3 V18.7 M21.3 16.5 H25.7" stroke="#a16207" strokeWidth="0.9" />
      </g>
    </svg>
  )
}

export function RoverTrack({ count }: { count: number | null }) {
  if (count === null || count < 1) return null
  const rendered = Math.min(count, MAX_ROVERS)
  const label = `${count} ${count === 1 ? 'person' : 'people'} online`

  return (
    <div className="rover-track" aria-label={label}>
      <div className="rover-lane" aria-hidden="true">
        {Array.from({ length: rendered }, (_, i) => (
          <span
            key={i}
            className={i % 2 === 0 ? 'rover rover-right' : 'rover rover-left'}
            style={roverMotion(i, rendered)}
          >
            <RoverSprite index={i} />
          </span>
        ))}
      </div>
      <div className="wrap rover-hud">
        <span className="rover-badge" role="status" aria-live="polite">
          <span className="rover-dot" aria-hidden="true" />
          <span>
            <strong>{count}</strong> {count === 1 ? 'person online' : 'people online'}
          </span>
        </span>
      </div>
    </div>
  )
}
