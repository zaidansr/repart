import { Recycle, ChevronRight } from 'lucide-react'
import { devices } from './catalog'
import { recoveryKey } from '../shared/match.mjs'
import { useRegion } from './Preferences'
import type { Item, Plan, Project } from './model'

// Use explicit guide mappings for reuse hints. A text search hit is not proof of a match.
const recoverable = new Map<string, string[]>()
for (const device of devices) {
  for (const key of new Set(device.finds.flatMap((entry) => entry[2]))) {
    recoverable.set(key, [...(recoverable.get(key) || []), device.title])
  }
}
function reuseSource(item: Item, plan: Project | Plan) {
  return recoverable.get(recoveryKey(item.key, 'template' in plan ? plan.template : plan.id))?.[0]
}
export function reuseCount(plan: Project | Plan) {
  return plan.items.filter((item) => item.have < item.qty && reuseSource(item, plan)).length
}

export function ProjectCost({ plan }: { plan: Project | Plan }) {
  const { budget } = useRegion()
  const { cost, owned, priced, unpriced } = budget.estimate(plan)
  return (
    <span className="project-cost">
      {unpriced && !priced ? (
        'Price needed'
      ) : (
        <>
          {owned > 0 ? 'Est. left' : 'Est.'}{' '}
          <strong>
            {budget.money(cost)}
            {unpriced ? '+' : ''}
          </strong>
        </>
      )}
    </span>
  )
}
export function PartCost({ item, plan }: { item: Item; plan: Plan }) {
  const { budget } = useRegion()
  const { cost, quote } = budget.line(item, plan.template, plan.links)
  return (
    <span className="part-price">
      {cost === null
        ? 'Add a price'
        : (quote === null ? 'Est. ' : 'Your price ') + budget.money(cost)}
      {reuseSource(item, plan) && (
        <span>
          <Recycle size={13} /> Reuse option
        </span>
      )}
    </span>
  )
}

export function CostSummary({ plan, openPart }: { plan: Plan; openPart: (id: string) => void }) {
  const { budget, asOf, choose } = useRegion()
  const { cost, owned, quoted, unpriced, priced } = budget.estimate(plan)
  const best = plan.items
    .filter((i) => i.have < i.qty && reuseSource(i, plan))
    .map((item) => ({ item, cost: budget.line(item, plan.template, plan.links).price || 0 }))
    .filter((row) => row.cost > 0)
    .sort((a, b) => b.cost - a.cost)[0]
  function inspect(item: Item) {
    openPart(item.key)
    requestAnimationFrame(() => {
      const el = document.getElementById('part-' + item.key)
      el?.querySelector<HTMLButtonElement>('button[aria-expanded]')?.focus({ preventScroll: true })
      el?.scrollIntoView({ block: 'start' })
    })
  }
  return (
    <div className="budget-summary">
      <div className="budget-head">
        <div aria-live="polite">
          <span>{unpriced ? 'Estimated subtotal' : 'Estimated cost left'}</span>
          <strong>{unpriced && !priced ? 'Add prices' : budget.money(cost)}</strong>
        </div>
        <button
          className="text"
          type="button"
          aria-label={budget.currency + ', change estimate currency and location'}
          onClick={choose}
        >
          {budget.currency} <ChevronRight size={15} />
        </button>
      </div>
      {owned > 0 && (
        <p className="reuse-value">{budget.money(owned)} worth of parts already on hand.</p>
      )}
      {unpriced > 0 && (
        <p>
          {unpriced} {unpriced === 1 ? 'part needs' : 'parts need'} a price. Choose Find to add one.
        </p>
      )}
      {best && (
        <button className="reuse-tip" type="button" onClick={() => inspect(best.item)}>
          <Recycle size={19} />
          <span>
            <b>
              {best.item.name} · {budget.money(best.cost)} each
            </b>
            <small>Possible source · {reuseSource(best.item, plan)}</small>
          </span>
          <ChevronRight size={17} />
        </button>
      )}
      <details>
        <summary>How costs are estimated</summary>
        <p>
          We use local shop prices for selected parts. Other prices are budget estimates in US
          dollars{budget.currency !== 'USD' && ' converted to ' + budget.currency}.
          {quoted
            ? ' Your selected prices replace estimates for ' +
              quoted +
              (quoted === 1 ? ' part.' : ' parts.')
            : ' Choose Find to enter a local price.'}{' '}
          We don’t add tools, delivery, taxes or extras outside this checklist.
        </p>
        <p>
          These are planning figures. Check fit and availability before buying. Currency rates from{' '}
          <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">
            Frankfurter
          </a>{' '}
          · {asOf}.
        </p>
      </details>
    </div>
  )
}
