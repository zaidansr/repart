import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { api } from '../server/api.mjs'
import { Exchange } from '../server/board.mjs'
import { support, Problem } from '../server/validate.mjs'
import { legacyOrigin, lifetime } from '../shared/rules.mjs'

function makeExchange() {
  const db = new DatabaseSync(':memory:')
  const sql = {
    exec(query, ...args) {
      if (args.length === 0 && query.includes(';')) {
        db.exec(query)
        return { toArray: () => [], rowsWritten: 0 }
      }
      const stmt = db.prepare(query)
      if (/^\s*SELECT\b/i.test(query) || /\bRETURNING\b/i.test(query)) {
        const rows = stmt.all(...args)
        return { toArray: () => rows, rowsWritten: rows.length }
      }
      const info = stmt.run(...args)
      return { toArray: () => [], rowsWritten: Number(info.changes || 0) }
    },
  }
  const store = {
    sql,
    transactionSync(fn) {
      db.exec('BEGIN')
      try {
        const result = fn()
        db.exec('COMMIT')
        return result
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
  }
  return { db, exchange: new Exchange({ storage: store }) }
}

function makeEnv(overrides = {}) {
  return {
    BOARD: {
      getByName() {
        return {
          async list() {
            return []
          },
          async image() {
            return null
          },
          async handle() {
            return { result: { ok: true } }
          },
        }
      },
    },
    ...overrides,
  }
}

test('production CORS allows exact production and Capacitor origins', async () => {
  const env = makeEnv()
  for (const origin of [legacyOrigin, 'https://localhost', 'capacitor://localhost']) {
    const preflight = await api(
      new Request('https://api.example/v2', { method: 'OPTIONS', headers: { Origin: origin } }),
      env,
    )
    assert.equal(preflight.status, 200, `preflight should allow ${origin}`)
    assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin)
    assert.equal(preflight.headers.get('Vary'), 'Origin')

    const health = await api(
      new Request('https://api.example/v2/health', { method: 'GET', headers: { Origin: origin } }),
      env,
    )
    assert.equal(health.status, 200, `health should allow ${origin}`)
    assert.equal(health.headers.get('Access-Control-Allow-Origin'), origin)
  }
})

test('production CORS rejects rogue and local-only origins', async () => {
  const env = makeEnv()
  const rogueOrigins = [
    'https://evil.example',
    'https://localhost:5190',
    'https://localhost.evil.example',
    'capacitor://localhost:8080',
    'capacitor://evil.example',
    'http://localhost',
    'http://localhost:5190',
    'http://127.0.0.1:5190',
    legacyOrigin + '.evil.example',
    'null',
  ]
  for (const origin of rogueOrigins) {
    const res = await api(
      new Request('https://api.example/v2', { method: 'OPTIONS', headers: { Origin: origin } }),
      env,
    )
    assert.equal(res.status, 403, `production should reject ${origin}`)
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), null)
  }
})

test('LOCAL_ONLY allows local dev origins while still rejecting rogue origins', async () => {
  const env = makeEnv({ LOCAL_ONLY: 'true' })
  for (const origin of [
    'http://localhost:5190',
    'http://127.0.0.1:5190',
    'https://localhost',
    'capacitor://localhost',
    legacyOrigin,
  ]) {
    const res = await api(
      new Request('http://127.0.0.1:8791/v2', { method: 'OPTIONS', headers: { Origin: origin } }),
      env,
    )
    assert.equal(res.status, 200, `local mode should allow ${origin}`)
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), origin)
  }
  for (const origin of [
    'http://localhost:9999',
    'https://evil.example',
    'https://localhost:5190',
    'capacitor://evil',
  ]) {
    const res = await api(
      new Request('http://127.0.0.1:8791/v2', { method: 'OPTIONS', headers: { Origin: origin } }),
      env,
    )
    assert.equal(res.status, 403, `local mode should reject ${origin}`)
  }
})

test('support validation enforces message length and optional email format', () => {
  assert.deepEqual(support({ message: '1234567890' }), {
    message: '1234567890',
    email: null,
  })
  assert.deepEqual(support({ message: 'Need help with a listing.', email: '' }), {
    message: 'Need help with a listing.',
    email: null,
  })
  assert.deepEqual(
    support({ message: 'a'.repeat(2000), email: '  user+tag@sub.example.com  ' }),
    {
      message: 'a'.repeat(2000),
      email: 'user+tag@sub.example.com',
    },
  )

  const invalid = [
    { message: 'too short' },
    { message: '   123456789   ' },
    { message: 'a'.repeat(2001) },
    { message: 1234567890 },
    { message: 'Valid message text here', email: 'not-an-email' },
    { message: 'Valid message text here', email: 'a@b' },
    { message: 'Valid message text here', email: 'a b@example.com' },
    { message: 'Valid message text here', email: `${'a'.repeat(245)}@example.com` },
    { message: 'Valid message text here', email: 42 },
  ]
  for (const input of invalid) {
    assert.throws(
      () => support(input),
      (err) => err instanceof Problem && err.status === 400,
    )
  }
})

test('Exchange support tickets are private, rate-limited, moderatable, and age out at 30 days', () => {
  const { db, exchange } = makeExchange()
  const guest = 'guest-hash-1'
  const net = 'net-hash-1'

  // Unauthenticated rejected
  assert.equal(
    exchange.dispatch({
      input: { action: 'support', message: 'Cannot submit without key.' },
      identity: '',
      network: net,
      admin: false,
      local: false,
    }).status,
    401,
  )

  // 5 tickets allowed per hour in prod; 6th rate-limited
  const ids = []
  for (let i = 0; i < 5; i++) {
    const out = exchange.dispatch({
      input: {
        action: 'support',
        message: `Support request number ${i + 1}`,
        email: i === 0 ? 'user@example.com' : undefined,
      },
      identity: guest,
      network: net,
      admin: false,
      local: false,
    })
    assert.equal(out.status, undefined)
    assert.ok(out.result.id)
    ids.push(out.result.id)
  }
  const limited = exchange.dispatch({
    input: { action: 'support', message: 'Sixth support request in same hour' },
    identity: guest,
    network: net,
    admin: false,
    local: false,
  })
  assert.equal(limited.status, 429)

  // Admin lists open tickets
  const listed = exchange.dispatch({
    input: { action: 'admin', kind: 'support' },
    identity: '',
    network: net,
    admin: true,
    local: false,
  })
  assert.equal(listed.result.length, 5)
  assert.equal(listed.result[0].id, ids[0])
  assert.equal(listed.result[0].email, 'user@example.com')
  assert.equal(listed.result[0].owner, undefined)

  // Admin resolves first ticket; second resolve returns 404
  const resolved = exchange.dispatch({
    input: { action: 'admin', decision: 'resolve', ticket: ids[0] },
    identity: '',
    network: net,
    admin: true,
    local: false,
  })
  assert.deepEqual(resolved.result, {})
  const again = exchange.dispatch({
    input: { action: 'admin', decision: 'resolve', ticket: ids[0] },
    identity: '',
    network: net,
    admin: true,
    local: false,
  })
  assert.equal(again.status, 404)

  // Only 4 open tickets remain
  const afterResolve = exchange.dispatch({
    input: { action: 'admin', kind: 'support' },
    identity: '',
    network: net,
    admin: true,
    local: false,
  })
  assert.equal(afterResolve.result.length, 4)

  // 30-day cleanup ages out tickets
  exchange.cleanup(Date.now() + lifetime + 1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM tickets').get().n, 0)
})

test('Exchange deleteGuest atomically removes guest data, protects other owners, and keeps throttles', () => {
  const { db, exchange } = makeExchange()
  const victim = 'victim-hash'
  const keeper = 'keeper-hash'
  const net = 'net-hash-2'

  const baseOffer = {
    action: 'create',
    kind: 'offer',
    area: 'Bishan',
    title: 'Spare board',
    category: 'Boards',
    condition: 'Working',
    description: 'Boxed',
  }

  const vOffer = exchange.dispatch({
    input: { ...baseOffer, title: 'Victim offer' },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  }).result
  const kOffer = exchange.dispatch({
    input: { ...baseOffer, title: 'Keeper offer' },
    identity: keeper,
    network: net,
    admin: false,
    local: true,
  }).result

  // Insert photo rows directly for both listings
  db.prepare('INSERT INTO photos(listing,jpeg) VALUES(?,?)').run(vOffer.id, new Uint8Array([1, 2, 3]))
  db.prepare('INSERT INTO photos(listing,jpeg) VALUES(?,?)').run(kOffer.id, new Uint8Array([4, 5, 6]))

  // Victim messages keeper and keeper reserves to victim's thread
  const tOnKeeper = exchange.dispatch({
    input: { action: 'send', id: kOffer.id, text: 'I want this' },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  }).result.id
  exchange.dispatch({
    input: { action: 'reserve', id: kOffer.id, thread: tOnKeeper, reserve: true },
    identity: keeper,
    network: net,
    admin: false,
    local: true,
  })

  // Keeper messages victim on victim's listing
  const tOnVictim = exchange.dispatch({
    input: { action: 'send', id: vOffer.id, text: 'Is this available?' },
    identity: keeper,
    network: net,
    admin: false,
    local: true,
  }).result.id

  // Victim blocks keeper, reports keeper's listing, and opens a support ticket
  exchange.dispatch({
    input: { action: 'block', id: tOnVictim, blocked: true },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  })
  exchange.dispatch({
    input: { action: 'report', id: kOffer.id, reason: 'Other' },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  })
  exchange.dispatch({
    input: { action: 'support', message: 'Please delete my account data.' },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  })
  exchange.dispatch({
    input: { action: 'support', message: 'Keeper support ticket stays intact.' },
    identity: keeper,
    network: net,
    admin: false,
    local: true,
  })

  // Wrong confirmation fails
  assert.equal(
    exchange.dispatch({
      input: { action: 'deleteGuest', confirm: 'YES' },
      identity: victim,
      network: net,
      admin: false,
      local: true,
    }).status,
    400,
  )

  const throttlesBefore = db.prepare('SELECT count(*) AS n FROM throttles').get().n
  assert.ok(throttlesBefore > 0)

  // Atomic deleteGuest
  const res = exchange.dispatch({
    input: { action: 'deleteGuest', confirm: 'DELETE' },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  })
  assert.deepEqual(res.result, { deleted: true })

  // Victim's data is completely gone
  assert.equal(db.prepare('SELECT count(*) AS n FROM listings WHERE owner=?').get(victim).n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM photos WHERE listing=?').get(vOffer.id).n, 0)
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM conversations WHERE owner=? OR peer=?').get(victim, victim)
      .n,
    0,
  )
  assert.equal(db.prepare('SELECT count(*) AS n FROM messages WHERE sender=?').get(victim).n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM reports WHERE reporter=?').get(victim).n, 0)
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM blocks WHERE owner=? OR peer=?').get(victim, victim).n,
    0,
  )
  assert.equal(db.prepare('SELECT count(*) AS n FROM tickets WHERE owner=?').get(victim).n, 0)

  // Keeper's data is protected and reservation to deleted thread is cleared
  const keeperRow = db.prepare('SELECT * FROM listings WHERE id=?').get(kOffer.id)
  assert.ok(keeperRow)
  assert.equal(keeperRow.reserved, null)
  assert.equal(db.prepare('SELECT count(*) AS n FROM photos WHERE listing=?').get(kOffer.id).n, 1)
  assert.equal(db.prepare('SELECT count(*) AS n FROM tickets WHERE owner=?').get(keeper).n, 1)

  // Short-lived anonymized rate limits are preserved
  assert.ok(db.prepare('SELECT count(*) AS n FROM throttles').get().n >= throttlesBefore)
})
