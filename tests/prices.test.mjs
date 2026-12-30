import assert from 'node:assert/strict'
import test from 'node:test'
import { marketplace, validatedLink, total } from '../shared/match.mjs'
test('Singapore marketplace searches preserve punctuation in part names', () => {
  const urls = marketplace('USB C + jack & cable')
  for (const url of Object.values(urls)) assert.match(decodeURIComponent(url), /USB C \+ jack & cable/)
  assert.match(urls.facebook, /marketplace\/singapore/)
  assert.match(urls.carousell, /www.carousell.sg/)
})
test('only marketplace links can be saved', () => {
  for (const url of [
    'http://www.carousell.sg/p/example',
    'https://example.com/p/test',
    'https://facebook.com.example.com/marketplace/item/1',
  ])
    assert.equal(validatedLink(url), '')
  for (const url of [
    'https://www.carousell.sg/p/example/',
    'https://www.facebook.com/marketplace/item/12345/',
  ])
    assert.ok(validatedLink(url))
})
test('estimate excludes owned parts and unselected quotes', () => {
  const plan = {
    items: [
      { key: 'servo', qty: 4, have: 1 },
      { key: 'board', qty: 1, have: 1 },
    ],
    links: {
      servo: [
        { price: 10, chosen: false },
        { price: 3.33, chosen: true },
      ],
      board: [{ price: 21, chosen: true }],
    },
  }
  assert.deepEqual(total(plan), { cost: 9.99, quoted: 1 })
})
