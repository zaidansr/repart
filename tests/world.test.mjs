import test from 'node:test'
import assert from 'node:assert/strict'
import { projects, devices } from '../src/catalog.ts'
import { browserCountry, countryName, locationLabel } from '../src/location.ts'
import { createBudget, convert } from '../shared/budget.mjs'
import { countries, currencyFor, isCountry, rateSnapshot } from '../shared/regions.mjs'
import { marketplace, validatedLink } from '../shared/shops.mjs'
import { sourcesFor } from '../shared/match.mjs'
import { listing } from '../server/validate.mjs'
import { api } from '../server/api.mjs'
import table from '../src/rates.json' with { type: 'json' }

test('every project has a complete, usable parts budget in every region', () => {
  assert.ok(countries.length >= 249)
  for (const code of [...countries, '']) {
    const budget = createBudget(code, table.rates)
    assert.ok(countryName(code))
    assert.equal(budget.currency, currencyFor(code))
    assert.ok(table.rates[budget.currency] > 0)
    assert.ok(Object.keys(marketplace('servo', code)).length >= 2)
    for (const project of projects) {
      const estimate = budget.estimate(project)
      assert.equal(estimate.priced, project.items.length, project.id + ' ' + code)
      assert.equal(estimate.unpriced, 0)
      assert.ok(estimate.cost > 0 && Number.isFinite(estimate.cost))
      assert.doesNotMatch(budget.money(estimate.cost), /NaN|∞/)
    }
  }
})

test('local reference, selected quote, free part and partial quantities each affect the remaining cost', () => {
  const rates = { USD: 1, GBP: 0.75, SGD: 1.5, JPY: 160 }
  const gb = createBudget('GB', rates)
  const jp = createBudget('JP', rates)
  const pico = { key: 'pico', qty: 4, have: 1 }
  assert.equal(gb.line(pico).price, 3.8)
  assert.equal(gb.line(pico).cost, 11.4)
  assert.equal(jp.line(pico).cost, 1920)
  assert.equal(jp.digits, 0)
  const servo = createBudget('SG', table.rates).line({ key: 'servo', qty: 4, have: 0 })
  assert.equal(servo.cost, servo.price * 4)
  const quote = { chosen: true, price: 6 }
  const plan = { items: [pico], links: { pico: [{ chosen: false, price: 99 }, quote] } }
  assert.equal(gb.estimate(plan).cost, 9, 'pre-global quotes default to SGD')
  quote.currency = 'USD'
  assert.equal(gb.estimate(plan).cost, 13.5)
  assert.equal(jp.estimate(plan).cost, 2880)
  quote.price = 0
  assert.deepEqual(gb.estimate(plan), { cost: 0, owned: 3.8, quoted: 1, unpriced: 0, priced: 1 })
  plan.items.push({ key: 'custom', qty: 2, have: 0 })
  assert.equal(gb.estimate(plan).unpriced, 1)
  plan.items[1].have = 2
  assert.equal(gb.estimate(plan).unpriced, 0)
  assert.equal(convert(12, 'XYZ', 'USD', rates), null)
  assert.equal(convert(-1, 'USD', 'GBP', rates), null)
  assert.equal(convert(12, 'USD', 'GBP', { USD: 1, GBP: 0 }), null)
})

test('incomplete, invalid, stale and future rate feeds do not displace the packaged table', () => {
  const day = Date.parse(table.date)
  const rows = Object.entries(table.rates).map(([quote, rate]) => ({
    base: 'USD',
    quote,
    rate,
    date: table.date,
  }))
  assert.equal(rateSnapshot(rows.slice(0, 10), day), null)
  assert.equal(rateSnapshot(rows, day + 15 * 86400000), null)
  assert.equal(rateSnapshot(rows, day - 4 * 86400000), null)
  for (const rate of [null, 0, -2, NaN, Infinity, 1e10]) {
    assert.equal(
      rateSnapshot(
        rows.map((r) => ({ ...r, rate })),
        day,
      ),
      null,
    )
  }
  assert.deepEqual(rateSnapshot(rows, day), table)
})

test('country hints use time zone before locale and the network endpoint returns only a country', async () => {
  assert.equal(browserCountry('Asia/Tokyo', ['en-US']), 'JP')
  assert.equal(browserCountry('Asia/Calcutta', ['en-GB']), 'IN')
  assert.equal(browserCountry('UTC', ['bad locale', 'en-CA']), 'CA')
  assert.equal(browserCountry('UTC', ['en']), '')
  assert.equal(currencyFor(''), 'USD')
  assert.equal(isCountry('constructor'), false)
  const request = new Request('https://example.org/v2/region', {
    headers: { 'CF-IPCountry': 'US' },
  })
  assert.deepEqual(await (await api(request, {})).json(), { country: null })
  Object.defineProperty(request, 'cf', { value: { country: 'JP', city: 'Tokyo', latitude: 35 } })
  const response = await api(request, {})
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), { country: 'JP' })
  assert.deepEqual(await (await api(request, { LOCAL_ONLY: 'true' })).json(), { country: null })
})

test('shop searches use known regional storefronts and support real product links', () => {
  const examples = [
    ['US', 'amazon', 'www.amazon.com'],
    ['GB', 'amazon', 'www.amazon.co.uk'],
    ['BR', 'shopee', 'shopee.com.br'],
    ['SG', 'carousell', 'www.carousell.sg'],
    ['IN', 'flipkart', 'www.flipkart.com'],
    ['DE', 'ebay', 'www.ebay.de'],
    ['ID', 'shopee', 'shopee.co.id'],
    ['JP', 'mercari', 'jp.mercari.com'],
    ['NG', 'jumia', 'www.jumia.com.ng'],
    ['PK', 'daraz', 'www.daraz.pk'],
    ['MX', 'mercadolibre', 'listado.mercadolibre.com.mx'],
    ['NZ', 'trademe', 'www.trademe.co.nz'],
  ]
  for (const [code, key, hostname] of examples) {
    const url = marketplace('A+B&C', code)[key]
    assert.equal(new URL(url).hostname, hostname)
    assert.ok(url.includes('A%2BB%26C'))
    assert.equal(validatedLink(url), '')
  }
  for (const href of [
    'https://www.amazon.co.uk/dp/B0TEST1234',
    'https://www.ebay.de/itm/123456789012',
    'https://shopee.com.br/product/878/787',
    'https://jp.mercari.com/item/m123456789',
    'https://www.aliexpress.com/item/123456789.html',
    'https://www.flipkart.com/pico/p/itmb123',
  ])
    assert.equal(validatedLink(href), href)
  assert.ok(!marketplace('servo', '').carousell)
  assert.ok(!marketplace('servo', 'GB').shopee)
  assert.ok(!marketplace('servo', 'constructor').amazon)
})

test('a device must supply the right type of component for the specific build', () => {
  const sources = (key, id) => sourcesFor({ key }, devices, id).map((d) => d.id)
  assert.deepEqual(sources('power', 'weather'), ['usbhub'])
  assert.deepEqual(sources('power', 'bench-psu'), ['laptop'])
  assert.deepEqual(sources('power', 'fan'), ['router'])
  assert.deepEqual(sources('power', 'hexapod'), [])
  assert.deepEqual(sources('display', 'magic-mirror'), ['monitor'])
  assert.deepEqual(sources('display', 'cyberdeck'), [])
  assert.deepEqual(sources('antenna', 'lora-pager'), [])
})

test('pickup works in local scripts but excludes addresses and contact details', () => {
  const base = {
    kind: 'offer',
    title: 'Free Arduino',
    category: 'Boards',
    condition: 'Working',
    description: 'Boxed',
  }
  for (const [country, area] of [
    ['BR', 'São Paulo'],
    ['JP', '大阪市'],
    ['IN', 'मुंबई'],
    ['CH', 'Zürich'],
    ['CA', 'St. John’s'],
  ]) {
    const post = listing({ ...base, country, area })
    assert.equal(post.country, country)
    assert.equal(post.area, area)
  }
  assert.equal(locationLabel({ area: 'Bedok' }), 'Bedok, Singapore')
  assert.equal(listing({ ...base, area: 'Bedok' }).country, 'SG')
  for (const area of ['123 Pine Street', 'user@mail.com', 'www.example.com', '90001', '']) {
    assert.throws(() => listing({ ...base, country: 'US', area }))
  }
  for (const description of [
    'Call +1 (415) 555-0123',
    'Phone 020 7946 0101',
    'SMS +44 7700 900123',
  ]) {
    assert.throws(() => listing({ ...base, country: 'GB', area: 'London', description }))
  }
  assert.throws(() => listing({ ...base, country: 'XX', area: 'London' }))
})
