import test from 'node:test'
import assert from 'node:assert/strict'
import {match} from './docs/match.mjs'
test('prefers explicitly listed parts',()=>{
 const printer=match({item:'Inkjet printer',details:'unknown'},'Robot arm')
 assert.deepEqual(printer.maybe,['motor'])
 assert.ok(match({item:'Servo',details:'working'},'Robot arm').score>printer.score)
})
