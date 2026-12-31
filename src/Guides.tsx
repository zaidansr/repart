import { useState } from 'react'
import { ArrowRight, ExternalLink, Layers, Search, ShieldAlert, Wrench, X } from 'lucide-react'
import { devices, projects } from './catalog'
import { img, type Device, type Project } from './model'
import { Back } from './ui'
import { Credit, ProjectImage } from './Photos'
import { ProjectCost } from './Costs'
import { RecyclingLink } from './RecyclingLink'
import { matches, recoveryKey } from '../shared/match.mjs'
import './guides.css'

function projectsForKeys(keys: string[]): Project[] {
  return projects.filter((p) => p.items.some((i) => keys.includes(recoveryKey(i.key, p.id))))
}

function projectsForDevice(device: Device): Project[] {
  return projectsForKeys(device.finds.flatMap((f) => f[2]))
}

function deviceSearchText(device: Device, related: Project[]): string {
  return [
    device.id,
    device.title,
    device.note,
    ...device.finds.flatMap(([name, note]) => [name, note]),
    ...related.map((p) => p.title),
  ].join(' ')
}

export default function Guides({ id }: { id?: string }) {
  const [q, setQ] = useState('')

  if (id) {
    const device = devices.find((x) => x.id === id)
    if (!device) {
      return (
        <div className="wrap page guides">
          <Back text="All devices" to="/guides" />
          <div className="empty">
            <h1>Device guide not found</h1>
            <p>This salvage guide entry does not exist or has moved.</p>
            <a className="primary" href="/guides">
              Browse all devices
            </a>
          </div>
        </div>
      )
    }

    const related = projectsForDevice(device)
    return (
      <div className="wrap page guides">
        <Back text="All devices" to="/guides" />
        <div className="split guides-detail">
          <div className="feature guides-overview">
            <img className="cover" src={img(device.id)} alt="" />
            <Credit id={device.id} />
            <h1>{device.title}</h1>
            <div className="meta guides-stats">
              <span>
                <Wrench size={15} />
                {device.finds.length} useful {device.finds.length === 1 ? 'part' : 'parts'}
              </span>
              <span>
                <Layers size={15} />
                {related.length} {related.length === 1 ? 'project' : 'projects'}
              </span>
            </div>
            <div className="guide-reuse">
              <p>Still working? Another builder could use it whole.</p>
              <a className="outline" href={'/give?device=' + device.id}>
                Offer this device <ArrowRight size={16} />
              </a>
            </div>
            <section className="guides-safety" aria-label="Safety and inspection notes">
              <div className="guides-safety-head">
                <ShieldAlert size={19} />
                <h2>Safety &amp; inspection</h2>
              </div>
              <p>{device.note}</p>
              <p className="guides-safety-tip">
                Check the condition before collection. Leave mains power supplies and damaged
                batteries to qualified technicians.
              </p>
            </section>
            <RecyclingLink />
            {device.reference && (
              <a
                className="outline guides-ref"
                href={device.reference[1]}
                target="_blank"
                rel="noopener noreferrer"
              >
                {device.reference[0]}
                <ExternalLink size={16} />
              </a>
            )}
          </div>

          <div className="guides-content">
            <section aria-labelledby="parts-heading">
              <div className="guides-section-head">
                <h2 id="parts-heading">Useful parts to look for</h2>
                <p>Parts vary by model. Confirm each component before agreeing to collect.</p>
              </div>
              <div className="guides-parts">
                {device.finds.map(([name, note, keys]) => {
                  const partProjects = projectsForKeys(keys)
                  return (
                    <article className="line guides-part" key={name}>
                      <h3>{name}</h3>
                      <p>{note}</p>
                      {partProjects.length > 0 && (
                        <div className="guides-part-links" aria-label={`Projects using ${name}`}>
                          {partProjects.map((p) => (
                            <a className="guides-pill" key={p.id} href={'/plan/' + p.id}>
                              {p.title}
                              <ArrowRight size={14} />
                            </a>
                          ))}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>

            {related.length > 0 && (
              <section className="guides-projects" aria-labelledby="projects-heading">
                <div className="guides-section-head">
                  <h2 id="projects-heading">Relevant projects</h2>
                  <p>Open a project parts list to track what you salvage from this device.</p>
                </div>
                <div className="guides-project-list">
                  {related.map((p) => (
                    <a className="rowlink guides-project-row" key={p.id} href={'/plan/' + p.id}>
                      <ProjectImage id={p.id} mode="thumb" />
                      <div className="guides-project-info">
                        <span>{p.title}</span>
                        <small>
                          {p.level} · {p.items.length} parts · <ProjectCost plan={p} />
                        </small>
                      </div>
                      <ArrowRight size={18} />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    )
  }

  const query = q.trim()
  const rows = devices
    .map((device) => {
      const related = projectsForDevice(device)
      return { device, related, haystack: deviceSearchText(device, related) }
    })
    .filter(({ haystack }) => !query || matches(query, haystack))

  return (
    <div className="wrap page guides">
      <div className="guides-header">
        <div>
          <h1>Salvage guide</h1>
          <p>See which parts you could reuse, how to check them and what you can build.</p>
        </div>
        <div className="guides-search-wrap">
          <div className="guides-search" role="search">
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              aria-label="Search salvageable devices or parts"
              placeholder="Search devices or parts"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            {q && (
              <button
                type="button"
                className="icon guides-clear"
                aria-label="Clear search"
                onClick={() => setQ('')}
              >
                <X size={17} />
              </button>
            )}
          </div>
          <div className="between guides-count">
            <span>
              {query
                ? `Showing ${rows.length} of ${devices.length} devices`
                : `${devices.length} devices`}
            </span>
            {query && (
              <button type="button" className="text" onClick={() => setQ('')}>
                Reset search
              </button>
            )}
          </div>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="grid guides-grid">
          {rows.map(({ device, related }) => (
            <a className="card guides-card" key={device.id} href={'/guides/' + device.id}>
              <div className="picture">
                <img src={img(device.id)} alt="" />
              </div>
              <h3>{device.title}</h3>
              <p className="guides-finds">{device.finds.map((x) => x[0]).join(' · ')}</p>
              <div className="meta">
                <span>
                  <Wrench size={14} />
                  {device.finds.length} parts
                </span>
                <span>
                  <Layers size={14} />
                  {related.length} {related.length === 1 ? 'project' : 'projects'}
                </span>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <div className="empty">
          <h2>No matching devices</h2>
          <p>
            Try searching for a device like &ldquo;old printer&rdquo;, &ldquo;scanner&rdquo;, or a
            part like &ldquo;fan&rdquo; or &ldquo;servo&rdquo;.
          </p>
          <button type="button" className="outline" onClick={() => setQ('')}>
            Reset search
          </button>
        </div>
      )}
    </div>
  )
}
