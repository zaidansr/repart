import credits from './credits.json'
import { projects } from './catalog'
import { img } from './model'
import { Back } from './ui'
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
      <h1>Project photography</h1>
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
      {projects.map((p) => (
        <div key={p.id} className="rowlink">
          <a href={'#/plan/' + p.id}>
            <img src={img(p.id)} alt={p.title} />
          </a>
          <div>
            <b>{p.title}</b>
            <Credit id={p.id} />
          </div>
        </div>
      ))}
      <p>
        The search banner and device guide images are AI illustrations. Photographs attached to free
        offers are supplied by the people posting them.
      </p>
    </div>
  )
}
