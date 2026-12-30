import credits from './credits.json'
import { devices, projects } from './catalog'
import { img } from './model'
import { Back } from './ui'

export function photoAlt(id: string) {
  const credit = credits[id as keyof typeof credits]
  return credit && 'alt' in credit ? credit.alt : ''
}

export function Credit({ id }: { id: string }) {
  const c = credits[id as keyof typeof credits]
  if (!c) return null
  return (
    <small className="credit">
      Photo by{' '}
      <a href={c.source} target="_blank" rel="noreferrer">
        {c.author}
      </a>{' '}
      ·{' '}
      <a href={c.link} target="_blank" rel="noreferrer">
        {c.license}
      </a>
    </small>
  )
}
export function Photos() {
  return (
    <div className="wrap page help">
      <Back />
      <h1>Photo credits</h1>
      <p>
        These are real builds from other makers. Each parts list suggests one way to build a similar
        project. The exact components in a photo may differ.
      </p>
      <p>
        Photos are resized, converted to WebP and cropped to fit on screen. Each stays under its
        original licence.{' '}
        <a className="text" href={import.meta.env.BASE_URL + 'photo-licenses.txt'}>
          Read photo licences
        </a>
      </p>
      {[
        { title: 'Projects', path: '/plan/', items: projects },
        { title: 'Device guides', path: '/guides/', items: devices },
      ].map(({ title, path, items }) => (
        <section key={path}>
          <h2>{title}</h2>
          {items.map(({ id, title }) => (
            <div key={id} className="rowlink">
              <a href={path + id}>
                <img src={img(id)} alt={title} loading="lazy" width="70" height="60" />
              </a>
              <div>
                <b>{title}</b>
                <Credit id={id} />
              </div>
            </div>
          ))}
        </section>
      ))}
      <p>
        People posting free offers supply their own photos.
      </p>
    </div>
  )
}
