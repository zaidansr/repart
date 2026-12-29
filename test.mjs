import test from 'node:test'
import assert from 'node:assert/strict'
import {match,parse} from './docs/match.mjs'
test('prefers explicitly listed parts',()=>{
 const printer=match({item:'Inkjet printer',details:'unknown'},'Robot arm')
 assert.deepEqual(printer.maybe,['motor'])
 assert.ok(match({item:'Servo',details:'working'},'Robot arm').score>printer.score)
})
test('parse public drafts and ignore unrelated issues',()=>{
 assert.equal(parse({title:'[Wanted] Servo',body:'Area: Campus\r\n\r\nOne',number:3}).wanted,true)
 assert.equal(parse({title:'Bug'}),undefined)
})
