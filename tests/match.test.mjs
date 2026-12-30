import test from 'node:test'
import assert from 'node:assert/strict'
import { matches, offersFor, sourcesFor, words } from '../shared/match.mjs'

const devices = [
  {
    id: 'printer',
    title: 'Inkjet printer',
    note: 'Print carriage and paper feed.',
    finds: [
      ['Carriage rails', 'Check travel', ['stepper']],
      ['Gears and DC motors', 'Gearbox', ['dc']],
    ],
  },
  {
    id: 'computer',
    title: 'Desktop PC',
    note: 'Removable accessories.',
    finds: [
      ['Case fan', '12V', ['fan']],
      ['Storage drive', 'Wiped SSD', ['ssd']],
    ],
  },
  {
    id: 'keyboard',
    title: 'Mechanical keyboard',
    note: 'Discrete switches.',
    finds: [['Mechanical switches', 'MX footprint', ['switch']]],
  },
  {
    id: 'stereo',
    title: 'Passive speakers',
    note: 'Passive only.',
    finds: [['Speaker driver', 'Check impedance', ['speaker']]],
  },
  {
    id: 'drive',
    title: 'CD or DVD drive',
    note: 'Avoid laser.',
    finds: [['Linear stepper assembly', 'Stepper rail', ['stepper']]],
  },
  {
    id: 'toy',
    title: 'Remote control car',
    note: 'Hobby models.',
    finds: [['Steering servo', 'Positional servo', ['servo']]],
  },
  {
    id: 'gamepad',
    title: 'Wired gamepad',
    note: 'USB controller.',
    finds: [['USB game controller', 'USB', ['pad']]],
  },
  {
    id: 'scanner',
    title: 'Flatbed scanner',
    note: 'Long straight travel.',
    finds: [['Carriage and motor', 'Belt and motor', ['stepper']]],
  },
]

const offer = (id, title, description = '') => ({
  id,
  kind: 'offer',
  title,
  description,
  closed: false,
  reserved: false,
  mine: false,
})

test('words strips condition filler words and normalizes common terms', () => {
  assert.deepEqual(words('old printer'), ['printer'])
  assert.deepEqual(words('broken RC cars'), ['remote', 'control', 'car'])
  assert.deepEqual(words('spare ESP-32 boards'), ['esp32', 'board'])
})

test('matches handles natural salvage queries without false positives', () => {
  assert.equal(matches('old printer', 'Inkjet printer'), true)
  assert.equal(matches('broken scanner', 'Flatbed scanner'), true)
  assert.equal(matches('rc car', 'Remote control car'), true)
  assert.equal(matches('prin', 'Inkjet printer'), true)

  assert.equal(matches('old printer', 'Desktop PC'), false)
  assert.equal(matches('car', 'microSD card'), false)
  assert.equal(matches('car', 'Carriage rails'), false)
  assert.equal(matches('old', 'Inkjet printer'), false)
  assert.equal(matches('', 'Inkjet printer'), true)
})

test('offersFor matches salvageable devices like old printer and avoids unrelated posts', () => {
  const stepper = { key: 'stepper', name: 'Linear stepper assembly' }
  const posts = [
    offer('1', 'Old printer', 'Free to collect, no ink left'),
    offer('2', 'Broken flatbed scanner', 'Giving away at Tampines'),
    offer('3', 'Old DVD drive', 'From a desktop'),
    offer('4', 'Linear stepper rail', 'Pulled from optical drive'),
    offer('5', 'Ceramic coffee mug', 'Clean and unused'),
  ]
  const found = offersFor(stepper, posts, devices)
  assert.deepEqual(
    found.map((x) => [x.post.id, x.type]),
    [
      ['4', 'Title match'],
      ['1', 'Possible salvage'],
      ['2', 'Possible salvage'],
      ['3', 'Possible salvage'],
    ],
  )
})

test('sourcesFor finds devices by item key without false positives', () => {
  const fan = { key: 'fan', name: 'PC case fan' }
  assert.deepEqual(
    sourcesFor(fan, devices).map((d) => d.id),
    ['computer'],
  )
})
