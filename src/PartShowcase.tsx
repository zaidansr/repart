import { Component, lazy, type ReactNode, Suspense, useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Cpu, Pause, Play } from 'lucide-react'
import { SHOWCASE } from './showcase'
import './showcase.css'

const PartStage = lazy(() => import('./PartStage'))
const holdMs = 9000

/** The facts still work if the 3D download fails. */
class Guard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function PartShowcase() {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [held, setHeld] = useState(false)
  const [failed, setFailed] = useState(false)
  const fail = useCallback(() => setFailed(true), [])
  const part = SHOWCASE[index]
  const step = (by: number) => setIndex((i) => (i + by + SHOWCASE.length) % SHOWCASE.length)

  useEffect(() => {
    if (!playing || held) return
    const timer = window.setTimeout(() => {
      if (document.visibilityState === 'visible') step(1)
    }, holdMs)
    return () => window.clearTimeout(timer)
  }, [playing, held, index])

  const blank = (
    <div className="showcase-canvas showcase-blank">
      <Cpu aria-hidden="true" />
    </div>
  )
  return (
    <section
      className="showcase"
      aria-label="Get to know the parts"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {failed ? (
        blank
      ) : (
        <Guard fallback={blank}>
          <Suspense fallback={<div className="showcase-canvas" />}>
            <PartStage part={part.id} name={part.name} spin={playing} onFail={fail} />
          </Suspense>
        </Guard>
      )}
      {/* Every card shares one grid cell, so the hero never changes height between parts. */}
      <div className="showcase-cards" aria-live={playing ? 'off' : 'polite'}>
        {SHOWCASE.map((p, i) => (
          <div key={p.id} className="showcase-card" data-on={i === index || undefined}>
            <strong>{p.name}</strong>
            <ul>
              {p.facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="showcase-controls">
        <button type="button" aria-label="Previous part" onClick={() => step(-1)}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button type="button" aria-label={playing ? 'Pause parts' : 'Play parts'} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
        </button>
        <button type="button" aria-label="Next part" onClick={() => step(1)}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <span>
          {index + 1} / {SHOWCASE.length}
        </span>
      </div>
    </section>
  )
}
