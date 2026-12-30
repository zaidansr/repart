import assert from 'node:assert/strict'
import test from 'node:test'
import { projectIds } from '../shared/rules.mjs'
import { projectInstructions } from '../src/instructions/index.ts'

test('all 60 project templates have complete build instructions', () => {
  assert.equal(projectIds.length, 60)
  assert.deepEqual(Object.keys(projectInstructions).sort(), [...projectIds].sort())
  const ranges = {
    whatYouNeed: [7, 14],
    tools: [5, 9],
    howToBuild: [6, 9],
    safetyPrecautions: [3, 5],
  }
  for (const id of projectIds) {
    for (const [section, [min, max]] of Object.entries(ranges)) {
      const items = projectInstructions[id][section]
      const label = id + '.' + section
      assert.ok(Array.isArray(items) && items.length >= min && items.length <= max, label)
      for (const item of items) {
        assert.ok(typeof item === 'string' && item.trim(), label)
        assert.doesNotMatch(item, /\uFFFD/, label)
        if (section === 'howToBuild') assert.doesNotMatch(item, /^\s*\d+\.\s/, label)
      }
    }
  }
})
