import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { api } from '../server/api.mjs'
import { Exchange } from '../server/board.mjs'
import { hashSessionToken } from '../server/auth.mjs'
import { support, Problem } from '../server/validate.mjs'
import { siteOrigin, wwwOrigin, legacyOrigin, lifetime } from '../shared/rules.mjs'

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

test('country filtering includes legacy posts and runs before pagination', async () => {
  const { db, exchange } = makeExchange()
  const create = async (country, area, owner) => {
    const output = await exchange.dispatch({
      identity: owner, network: 'test-network', local: true,
      input: { action: 'create', kind: 'offer', country, area, title: 'Spare parts',
        category: 'Boards', condition: 'Working', description: 'For collection' },
    })
    assert.ok(output.result?.id, JSON.stringify(output))
    return output.result.id
  }
  const old = await create('SG', 'Clementi', 'old')
  db.prepare("UPDATE listings SET data=json_remove(data, '$.country') WHERE id=?").run(old)
  const local = await create('BR', 'São Paulo', 'local')
  for (let i = 0; i < 62; i++) await create('DE', 'Berlin', 'guest-' + i)
  const read = (country, user = 'reader') => exchange.read({ action: 'browse', country }, user)
  assert.deepEqual(read('SG').list.map((p) => p.id), [old])
  assert.deepEqual(read('BR').list.map((p) => p.id), [local])
  assert.deepEqual(read('JP').list, [])
  assert.deepEqual(read('JP', 'local').list.map((p) => p.id), [local])
  assert.equal(read('DE').list.length, 60)
  const { cursor } = read('DE')
  assert.equal(exchange.read({ action: 'browse', country: 'DE', cursor }, 'reader').list.length, 2)
  assert.throws(() => read('ZZ'), Problem)
  db.close()
})

test('production CORS allows exact production and Capacitor origins', async () => {
  const env = makeEnv()
  for (const origin of [siteOrigin, wwwOrigin, legacyOrigin, 'https://localhost', 'capacitor://localhost']) {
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

test('Exchange support tickets are private, rate-limited, moderatable, and age out at 30 days', async () => {
  const { db, exchange } = makeExchange()
  const guest = 'guest-hash-1'
  const net = 'net-hash-1'

  // Unauthenticated rejected
  assert.equal(
    (
      await exchange.dispatch({
        input: { action: 'support', message: 'Cannot submit without key.' },
        identity: '',
        network: net,
        admin: false,
        local: false,
      })
    ).status,
    401,
  )

  // 5 tickets allowed per hour in prod; 6th rate-limited
  const ids = []
  for (let i = 0; i < 5; i++) {
    const out = await exchange.dispatch({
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
  const limited = await exchange.dispatch({
    input: { action: 'support', message: 'Sixth support request in same hour' },
    identity: guest,
    network: net,
    admin: false,
    local: false,
  })
  assert.equal(limited.status, 429)

  // Admin lists open tickets
  const listed = await exchange.dispatch({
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
  const resolved = await exchange.dispatch({
    input: { action: 'admin', decision: 'resolve', ticket: ids[0] },
    identity: '',
    network: net,
    admin: true,
    local: false,
  })
  assert.deepEqual(resolved.result, {})
  const again = await exchange.dispatch({
    input: { action: 'admin', decision: 'resolve', ticket: ids[0] },
    identity: '',
    network: net,
    admin: true,
    local: false,
  })
  assert.equal(again.status, 404)

  // Only 4 open tickets remain
  const afterResolve = await exchange.dispatch({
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

test('Exchange deleteGuest atomically removes guest data, protects other owners, and keeps throttles', async () => {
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

  const vOffer = (
    await exchange.dispatch({
      input: { ...baseOffer, title: 'Victim offer' },
      identity: victim,
      network: net,
      admin: false,
      local: true,
    })
  ).result
  const kOffer = (
    await exchange.dispatch({
      input: { ...baseOffer, title: 'Keeper offer' },
      identity: keeper,
      network: net,
      admin: false,
      local: true,
    })
  ).result

  // Insert photo rows directly for both listings
  db.prepare('INSERT INTO photos(listing,jpeg) VALUES(?,?)').run(vOffer.id, new Uint8Array([1, 2, 3]))
  db.prepare('INSERT INTO photos(listing,jpeg) VALUES(?,?)').run(kOffer.id, new Uint8Array([4, 5, 6]))

  // Victim messages keeper and keeper reserves to victim's thread
  const tOnKeeper = (
    await exchange.dispatch({
      input: { action: 'send', id: kOffer.id, text: 'I want this' },
      identity: victim,
      network: net,
      admin: false,
      local: true,
    })
  ).result.id
  await exchange.dispatch({
    input: { action: 'reserve', id: kOffer.id, thread: tOnKeeper, reserve: true },
    identity: keeper,
    network: net,
    admin: false,
    local: true,
  })

  // Keeper messages victim on victim's listing
  const tOnVictim = (
    await exchange.dispatch({
      input: { action: 'send', id: vOffer.id, text: 'Is this available?' },
      identity: keeper,
      network: net,
      admin: false,
      local: true,
    })
  ).result.id

  // Victim blocks keeper, reports keeper's listing, and opens a support ticket
  await exchange.dispatch({
    input: { action: 'block', id: tOnVictim, blocked: true },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  })
  await exchange.dispatch({
    input: { action: 'report', id: kOffer.id, reason: 'Other' },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  })
  await exchange.dispatch({
    input: { action: 'support', message: 'Please delete my account data.' },
    identity: victim,
    network: net,
    admin: false,
    local: true,
  })
  await exchange.dispatch({
    input: { action: 'support', message: 'Keeper support ticket stays intact.' },
    identity: keeper,
    network: net,
    admin: false,
    local: true,
  })

  // Wrong confirmation fails
  assert.equal(
    (
      await exchange.dispatch({
        input: { action: 'deleteGuest', confirm: 'YES' },
        identity: victim,
        network: net,
        admin: false,
        local: true,
      })
    ).status,
    400,
  )

  const throttlesBefore = db.prepare('SELECT count(*) AS n FROM throttles').get().n
  assert.ok(throttlesBefore > 0)

  // Atomic deleteGuest
  const res = await exchange.dispatch({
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

test('Account auth supports signup, guest migration, login, library sync, password rotation, and deletion', async () => {
  const { db, exchange } = makeExchange()
  const guest = 'guest-before-signup'
  const net = 'net-auth'

  // Create a listing as a guest first
  const guestListing = (
    await exchange.dispatch({
      input: {
        action: 'create',
        kind: 'offer',
        area: 'Bishan',
        title: 'Guest spare servo',
        category: 'Motors',
        condition: 'Working',
        description: 'Works fine',
      },
      identity: guest,
      network: net,
      admin: false,
      local: true,
    })
  ).result
  assert.ok(guestListing.id)

  // Register account with guestIdentity migration
  const reg = await exchange.dispatch({
    input: {
      action: 'register',
      username: 'kai_maker',
      displayName: 'Kai Maker',
      email: 'kai@example.com',
      password: 'correct-horse-battery',
    },
    guestIdentity: guest,
    network: net,
    admin: false,
    local: true,
  })
  assert.equal(reg.status, undefined)
  assert.ok(reg.result.token.startsWith('s_'))
  assert.equal(reg.result.user.username, 'kai_maker')
  assert.equal(reg.result.user.email, 'kai@example.com')
  assert.equal(reg.result.migrated, true)

  const s1Hash = await hashSessionToken(reg.result.token)

  // Guest listing is now owned by the new account, and old guest key no longer owns it
  const acctInbox = (
    await exchange.dispatch({
      input: { action: 'inbox' },
      sessionHash: s1Hash,
      network: net,
      admin: false,
      local: true,
    })
  ).result
  assert.equal(acctInbox.list.length, 1)
  assert.equal(acctInbox.list[0].id, guestListing.id)
  const oldGuestInbox = (
    await exchange.dispatch({
      input: { action: 'inbox' },
      identity: guest,
      network: net,
      admin: false,
      local: true,
    })
  ).result
  assert.equal(oldGuestInbox.list.length, 0)

  // Duplicate username / email rejected case-insensitively
  assert.equal(
    (
      await exchange.dispatch({
        input: { action: 'register', username: 'KAI_MAKER', password: 'another-password-1' },
        network: net,
        admin: false,
        local: true,
      })
    ).status,
    409,
  )
  assert.equal(
    (
      await exchange.dispatch({
        input: {
          action: 'register',
          username: 'other_user',
          email: 'KAI@EXAMPLE.COM',
          password: 'another-password-1',
        },
        network: net,
        admin: false,
        local: true,
      })
    ).status,
    409,
  )

  // Login works by email and rejects wrong password
  assert.equal(
    (
      await exchange.dispatch({
        input: { action: 'login', identifier: 'kai@example.com', password: 'wrong-password' },
        network: net,
        admin: false,
        local: true,
      })
    ).status,
    401,
  )
  const login2 = await exchange.dispatch({
    input: { action: 'login', identifier: 'KAI@EXAMPLE.COM', password: 'correct-horse-battery' },
    network: net,
    admin: false,
    local: true,
  })
  assert.equal(login2.status, undefined)
  const s2Hash = await hashSessionToken(login2.result.token)

  // Cloud library sync
  const libPayload = { saved: ['arm'], plans: {}, offers: [] }
  await exchange.dispatch({
    input: { action: 'saveLibrary', library: libPayload },
    sessionHash: s1Hash,
    network: net,
    admin: false,
    local: true,
  })
  const loadedLib = (
    await exchange.dispatch({
      input: { action: 'getLibrary' },
      sessionHash: s2Hash,
      network: net,
      admin: false,
      local: true,
    })
  ).result
  assert.deepEqual(loadedLib.library, libPayload)

  // Update profile
  const updated = (
    await exchange.dispatch({
      input: { action: 'updateProfile', displayName: 'Kai SG', email: 'kai.sg@example.com' },
      sessionHash: s1Hash,
      network: net,
      admin: false,
      local: true,
    })
  ).result
  assert.equal(updated.user.displayName, 'Kai SG')
  assert.equal(updated.user.email, 'kai.sg@example.com')

  // Change password revokes other sessions (s2) while keeping current session (s1)
  assert.equal(
    (
      await exchange.dispatch({
        input: {
          action: 'changePassword',
          currentPassword: 'wrong',
          newPassword: 'new-strong-password',
        },
        sessionHash: s1Hash,
        network: net,
        admin: false,
        local: true,
      })
    ).status,
    401,
  )
  await exchange.dispatch({
    input: {
      action: 'changePassword',
      currentPassword: 'correct-horse-battery',
      newPassword: 'new-strong-password',
    },
    sessionHash: s1Hash,
    network: net,
    admin: false,
    local: true,
  })
  const s2Me = (
    await exchange.dispatch({
      input: { action: 'me' },
      sessionHash: s2Hash,
      network: net,
      admin: false,
      local: true,
    })
  ).result
  assert.equal(s2Me.user, null)
  assert.equal(s2Me.expired, true)

  // Delete account requires password + DELETE and purges all data
  assert.equal(
    (
      await exchange.dispatch({
        input: { action: 'deleteAccount', confirm: 'DELETE', password: 'wrong' },
        sessionHash: s1Hash,
        network: net,
        admin: false,
        local: true,
      })
    ).status,
    401,
  )
  const del = await exchange.dispatch({
    input: { action: 'deleteAccount', confirm: 'DELETE', password: 'new-strong-password' },
    sessionHash: s1Hash,
    network: net,
    admin: false,
    local: true,
  })
  assert.deepEqual(del.result, { deleted: true })
  assert.equal(db.prepare('SELECT count(*) AS n FROM accounts').get().n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM sessions').get().n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM user_library').get().n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM listings').get().n, 0)
})

test('Security hardening: weak passwords, chat names, one-time tickets, retired forum and erasure', async () => {
  const { db, exchange } = makeExchange()
  const guest = 'guest-sec-1'
  const net = 'net-sec-1'
  const call = (input, extra = {}) =>
    exchange.dispatch({ input, identity: guest, network: net, admin: false, local: true, ...extra })

  // Weak password rejected on register
  assert.equal(
    (await call({ action: 'register', username: 'sec_user', password: 'password123' }, { identity: '' })).status,
    400,
  )

  // Guests cannot impersonate @handles or reserved names in chat
  const reserved = await call({ action: 'chatTicket', name: '@admin' })
  assert.equal(reserved.status, undefined)
  assert.equal(reserved.result.name, 'Maker1')
  assert.equal(reserved.result.verified, false)
  const stripped = await call({ action: 'chatTicket', name: '@real_user' })
  assert.equal(stripped.result.name, 'real_user')
  assert.match(stripped.result.ticket, /^c_[a-f0-9]{64}$/)
  assert.equal((await call({ action: 'chatTicket', name: 'call 91234567' })).status, 400)

  // Every guest has a unique name that sticks to them and can't be copied
  const named = async (identity, name) => (await call({ action: 'chatTicket', name }, { identity })).result.name
  assert.equal(await named('guest-2'), 'Maker2')
  assert.equal(await named('guest-3', 'maker 2'), 'Maker3')
  assert.equal(await named('guest-2'), 'Maker2')
  assert.equal(await named('guest-2', 'Priya'), 'Priya')
  assert.equal(await named('guest-3', 'priya'), 'priya2')
  assert.equal(await named('guest-2', 'Ben'), 'Ben')
  assert.equal(await named('guest-3', 'priya'), 'priya2')
  assert.equal(await named('guest-2', ''), 'Maker2')
  const crowd = new Set()
  for (let i = 0; i < 30; i++) crowd.add(await named('crowd-' + i, 'Sam'))
  assert.equal(crowd.size, 30)
  await call({ action: 'deleteGuest', confirm: 'DELETE' }, { identity: 'guest-3' })
  assert.equal(await named('guest-4'), 'Maker34')

  // Tickets are stored hashed, redeem once, and expire
  assert.equal(db.prepare('SELECT count(*) AS n FROM chat_tickets WHERE hash=?').get(stripped.result.ticket).n, 0)
  assert.deepEqual(await exchange.redeemChat(stripped.result.ticket), {
    identity: guest,
    name: 'real_user',
    verified: false,
  })
  assert.equal(await exchange.redeemChat(stripped.result.ticket), null)
  assert.equal(await exchange.redeemChat('not-a-ticket'), null)
  const late = await call({ action: 'chatTicket', name: 'Late' })
  db.prepare('UPDATE chat_tickets SET expires=?').run(Date.now() - 1)
  assert.equal(await exchange.redeemChat(late.result.ticket), null)

  // A ticket needs an identity
  assert.equal((await call({ action: 'chatTicket' }, { identity: '' })).status, 401)

  // Signed-in tickets carry the verified @username
  const reg = await call({ action: 'register', username: 'kai_chat', password: 'correct-horse-battery' }, { identity: '' })
  const sessionHash = await hashSessionToken(reg.result.token)
  const verified = await call({ action: 'chatTicket', name: 'ignored' }, { identity: '', sessionHash })
  assert.equal(verified.result.name, '@kai_chat')
  assert.equal(verified.result.verified, true)
  assert.equal((await exchange.redeemChat(verified.result.ticket)).identity, reg.result.user.id)

  // The thread forum endpoints are retired
  for (const action of ['forumList', 'forumRead', 'forumCreate', 'forumReply', 'forumVote']) {
    const r = await call({ action, postId: 'seed-sg90-twitch', title: 'x', body: 'y' })
    assert.ok(r.status >= 400, action + ' should no longer be served')
  }

  // deleteGuest erases old forum rows and unused tickets, and asks the Worker to purge chat
  db.prepare("INSERT INTO forum_posts VALUES('fp-1',?,'Maker','Show & Tell','Old post','Old body',1,1)").run(guest)
  await call({ action: 'chatTicket', name: 'Again' })
  const del = await call({ action: 'deleteGuest', confirm: 'DELETE' })
  assert.deepEqual(del.result, { deleted: true })
  assert.equal(del.purged, guest)
  assert.equal(db.prepare('SELECT count(*) AS n FROM forum_posts WHERE owner=?').get(guest).n, 0)
  assert.equal(db.prepare('SELECT count(*) AS n FROM chat_tickets WHERE identity=?').get(guest).n, 0)

  // Security headers present on API responses
  const env = makeEnv()
  const res = await api(
    new Request('https://api.example/v2/health', {
      method: 'GET',
      headers: { Origin: siteOrigin },
    }),
    env,
  )
  assert.equal(res.headers.get('X-Frame-Options'), 'DENY')
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff')
  assert.ok(res.headers.get('Strict-Transport-Security')?.includes('max-age=31536000'))
  assert.ok(res.headers.get('Permissions-Policy')?.includes('camera=()'))
})
