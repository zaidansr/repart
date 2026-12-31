import { useState } from 'react'
import { ArrowUpRight, BookOpen, Play, Search } from 'lucide-react'
import { Mascot } from './Mascot'
import './tutorials.css'
import { STAGES, TUTORIALS } from './tutorials-data'


export default function Tutorials() {
  const [stage, setStage] = useState('')
  const [q, setQ] = useState('')
  const query = q.trim().toLowerCase()

  const filtered = TUTORIALS.filter(
    (t) =>
      (!stage || t.stage === stage) &&
      (!query || `${t.title} ${t.summary} ${t.source} ${t.level}`.toLowerCase().includes(query)),
  )

  const visibleStages = STAGES.filter((s) => filtered.some((t) => t.stage === s.id))

  return (
    <div className="wrap page tut-page">
      <div className="tut-head">
        <div>
          <h1>Robotics tutorials</h1>
          <p>
            Learn to wire, program and test a robot with free videos and hands-on guides.
          </p>
        </div>
        <Mascot size={78} />
      </div>

      <div className="tut-controls">
        <label className="tut-search">
          <Search />
          <input
            type="search"
            aria-label="Search tutorials"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tutorials"
          />
        </label>
        <div className="tut-tabs" role="group" aria-label="Filter by robotics stage">
          <button type="button" aria-pressed={stage === ''} onClick={() => setStage('')}>
            All ({TUTORIALS.length})
          </button>
          {STAGES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={stage === s.id}
              onClick={() => setStage(s.id)}
            >
              {s.short}
            </button>
          ))}
        </div>
      </div>

      {visibleStages.map((s) => {
        const items = filtered.filter((t) => t.stage === s.id)
        return (
          <section key={s.id} className="tut-group">
            <div className="tut-group-head">
              <h2>{s.label}</h2>
              <span>{items.length} resources</span>
            </div>
            <div className="tut-list">
              {items.map((t) => (
                <article key={t.id} className="tut-row">
                  <div className="tut-row-main">
                    <div className="tut-icon" aria-hidden="true">
                      {t.format === 'YouTube' ? <Play size={16} /> : <BookOpen size={16} />}
                    </div>
                    <div className="tut-row-body">
                      <a
                        className="tut-row-title"
                        href={t.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {t.title}
                      </a>
                      <p>{t.summary}</p>
                      <div className="tut-row-meta">
                        <span>{t.source}</span>
                        <span>·</span>
                        <span>{t.level}</span>
                        {t.project && (
                          <>
                            <span>·</span>
                            <a href={'/plan/' + t.project[0]}>Try with {t.project[1]} →</a>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <a className="tut-go" href={t.url} target="_blank" rel="noopener noreferrer">
                    {t.format === 'YouTube' ? 'Watch' : 'Read'}
                    <ArrowUpRight size={14} />
                  </a>
                </article>
              ))}
            </div>
          </section>
        )
      })}

      {!filtered.length && (
        <div className="empty">
          <Mascot size={84} />
          <h3>No tutorials match</h3>
          <p>Try a simpler term like Arduino, CAD, KiCad or PID.</p>
          <button
            className="outline"
            onClick={() => {
              setStage('')
              setQ('')
            }}
          >
            Reset search
          </button>
        </div>
      )}
    </div>
  )
}
