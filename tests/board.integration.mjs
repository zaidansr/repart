import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
const base = 'http://127.0.0.1:8791'
const api = base + '/v2'
const origin = 'http://127.0.0.1:5190'
const [builder, giver, other] = Array.from({ length: 3 }, () => randomBytes(32).toString('hex'))
async function call(key, action, body = {}, status = 200) {
  const res = await fetch(api, {
    method: 'POST',
    headers: {
      origin,
      'Content-Type': 'application/json',
      ...(key ? { Authorization: 'Bearer ' + key } : {}),
    },
    body: JSON.stringify({ ...body, action }),
  })
  const data = await res.text()
  assert.equal(res.status, status, action + ' ' + data.slice(0, 200))
  return JSON.parse(data)
}
const health = await fetch(api + '/health')
assert.equal(health.status, 200)
assert.equal((await health.json()).version, 2)
const badJson = await fetch(api, {
  method: 'POST',
  headers: { origin, 'Content-Type': 'application/json' },
  body: '{bad',
})
assert.equal(badJson.status, 400)
const wish = {
  kind: 'wish',
  area: 'Jurong East',
  title: 'My robot',
  template: 'arm',
  description: 'Pickup near the library',
  parts: [
    { name: 'Servo', qty: 2 },
    { name: 'Arduino', qty: 1 },
  ],
}
const offer = {
  kind: 'offer',
  area: 'Bishan',
  title: 'Spare board',
  category: 'Boards',
  condition: 'Working',
  description: 'Boxed',
}
const list = await call('', 'browse')
assert.ok(Array.isArray(list.list))
await call('', 'browse', { cursor: { created: 'bad' } }, 400)
await call('', 'create', wish, 401)
await call(builder, 'create', { ...wish, title: 'test@bad.example' }, 400)
await call(builder, 'create', { ...wish, parts: [] }, 400)
await call(builder, 'create', { ...wish, parts: [{ name: 'servo', qty: 0 }] }, 400)
await call(builder, 'create', { ...offer, quantity: 0 }, 400)
await call(builder, 'create', { ...offer, jpeg: 12345 }, 400)
await call(builder, 'create', { ...offer, jpeg: 'YXNkZmdo' }, 400)
await call(builder, 'create', { ...offer, area: 'not-listed' }, 400)
const created = await call(builder, 'create', wish)
const { id } = created
try {
  const visible = await call('', 'read', { id })
  assert.equal(visible.mine, false)
  assert.equal(visible.owner, undefined)
  assert.equal(visible.parts[0].qty, 2)
  await call(other, 'edit', { ...created }, 403)
  await call(other, 'close', { id }, 403)
  const edited = await call(builder, 'edit', { ...created, area: 'Sengkang' })
  assert.equal(edited.area, 'Sengkang')
  await call(builder, 'edit', created, 409)
  const { id: thread } = await call(giver, 'send', { id, text: 'I have one servo.' })
  const inbox = await call(builder, 'inbox')
  assert.equal(inbox.threads[0].unread, 1)
  assert.equal((await call(other, 'inbox')).threads.length, 0)
  await call(other, 'thread', { id: thread }, 404)
  await call(other, 'send', { id, thread, text: 'no' }, 404)
  assert.equal((await call(builder, 'thread', { id: thread })).messages[0].text, 'I have one servo.')
  assert.equal((await call(builder, 'inbox')).threads[0].unread, 0)
  await call(builder, 'send', { id, thread, text: 'Meet at the library?' })
  assert.equal((await call(giver, 'thread', { id: thread })).messages.length, 2)
  assert.ok(!JSON.stringify(await call(other, 'browse')).includes('one servo.'))
  await call(builder, 'block', { id: thread, blocked: 'yes' }, 400)
  await call(builder, 'block', { id: thread, blocked: true })
  assert.ok(!(await call(giver, 'browse')).list.some((x) => x.id === id))
  await call(giver, 'send', { id, thread, text: 'test' }, 403)
  await call(builder, 'block', { id: thread, blocked: false })
  await call(other, 'report', { id, reason: 'Spam or sales' })
  assert.ok(!(await call(other, 'browse')).list.some((x) => x.id === id))
  await call(other, 'admin', {}, 403)
} finally {
  await call(builder, 'close', { id })
}
await call(other, 'read', { id }, 404)
const jpeg = (await sharp('public/images/arm.webp').jpeg().toBuffer()).toString('base64')
const post = await call(giver, 'create', { ...offer, jpeg })
try {
  const image = await fetch(api + '/photos/' + post.id)
  assert.equal(image.status, 200)
  assert.equal(image.headers.get('Content-Type'), 'image/jpeg')
  assert.equal(Buffer.from(await image.arrayBuffer()).toString('base64'), jpeg)
  const a = await call(builder, 'send', { id: post.id, text: 'Can I pick this up?' })
  const b = await call(other, 'send', { id: post.id, text: 'Interested too' })
  await call(builder, 'reserve', { id: post.id, thread: a.id, reserve: true }, 403)
  await call(giver, 'reserve', { id: post.id, thread: a.id, reserve: 'yes' }, 400)
  await call(giver, 'reserve', { id: post.id, thread: a.id, reserve: true })
  await call(giver, 'reserve', { id: post.id, thread: b.id, reserve: true }, 409)
  assert.equal((await call(builder, 'thread', { id: a.id })).selected, true)
  assert.equal((await call(other, 'thread', { id: b.id })).selected, false)
  assert.equal((await call(other, 'read', { id: post.id })).reservation, undefined)
  await call(builder, 'block', { id: a.id, blocked: true })
  assert.equal((await call(giver, 'read', { id: post.id })).reserved, false)
  await call(builder, 'block', { id: a.id, blocked: false })
  await call(giver, 'reserve', { id: post.id, thread: a.id, reserve: true })
  await call(giver, 'reserve', { id: post.id, thread: a.id, reserve: false })
} finally {
  await call(giver, 'close', { id: post.id, completed: true })
}
assert.equal((await fetch(api + '/photos/' + post.id)).status, 404)

// v1 compatibility check
const v1PostRes = await fetch(base + '/', {
  method: 'POST',
  headers: { origin, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    action: 'post',
    wanted: false,
    item: 'Old fan',
    area: 'Bishan',
    details: 'Still spins',
  }),
})
assert.equal(v1PostRes.status, 200)
const v1Post = await v1PostRes.json()
try {
  const v1List = await (await fetch(base + '/', { headers: { origin } })).json()
  assert.ok(v1List.some((x) => x.id === v1Post.id))
  const v1Reply = await fetch(base + '/', {
    method: 'POST',
    headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'reply', id: v1Post.id, text: 'Interested' }),
  })
  assert.equal(v1Reply.status, 200)
} finally {
  const v1Close = await fetch(base + '/', {
    method: 'POST',
    headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'close', id: v1Post.id, secret: v1Post.secret }),
  })
  assert.equal(v1Close.status, 200)
}

// CORS check on local API
for (const allowedOrigin of [
  'https://localhost',
  'capacitor://localhost',
  'https://findhardware.xyz',
  'https://www.findhardware.xyz',
  'https://zaidansr.github.io',
  origin,
]) {
  const preflight = await fetch(api, {
    method: 'OPTIONS',
    headers: { Origin: allowedOrigin },
  })
  assert.equal(preflight.status, 200, 'should allow origin ' + allowedOrigin)
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), allowedOrigin)
}
for (const rogueOrigin of [
  'https://evil.example',
  'https://localhost:5190',
  'capacitor://evil.example',
  'http://localhost:9999',
]) {
  const rejected = await fetch(api, {
    method: 'OPTIONS',
    headers: { Origin: rogueOrigin },
  })
  assert.equal(rejected.status, 403, 'should reject rogue origin ' + rogueOrigin)
  assert.equal(rejected.headers.get('Access-Control-Allow-Origin'), null)
}

// Support ticket flow
await call('', 'support', { message: 'Need help with my listing' }, 401)
await call(builder, 'support', { message: 'too short' }, 400)
await call(builder, 'support', { message: 'x'.repeat(2001) }, 400)
await call(builder, 'support', { message: 'Valid support message', email: 'bad-email' }, 400)
await call(
  builder,
  'support',
  { message: 'Valid support message', email: `${'a'.repeat(245)}@example.com` },
  400,
)
const ticketNoEmail = await call(builder, 'support', {
  message: 'App crashed when opening photo picker.',
})
assert.ok(typeof ticketNoEmail.id === 'string' && ticketNoEmail.id.length > 0)
const ticketWithEmail = await call(builder, 'support', {
  message: 'Please help me recover a listing.',
  email: 'builder@example.com',
})
assert.ok(typeof ticketWithEmail.id === 'string' && ticketWithEmail.id.length > 0)
assert.ok(!JSON.stringify(await call(other, 'browse')).includes('App crashed when opening'))

// deleteGuest flow: atomic removal while protecting other owners
const victim = randomBytes(32).toString('hex')
const keeper = randomBytes(32).toString('hex')
await call('', 'deleteGuest', { confirm: 'DELETE' }, 401)
await call(victim, 'deleteGuest', {}, 400)
await call(victim, 'deleteGuest', { confirm: 'delete' }, 400)
const victimOffer = await call(victim, 'create', { ...offer, title: 'Victim board', jpeg })
const victimWish = await call(victim, 'create', { ...wish, title: 'Victim wish' })
const keeperOffer = await call(keeper, 'create', { ...offer, title: 'Keeper board', jpeg })
try {
  const threadOnKeeper = await call(victim, 'send', {
    id: keeperOffer.id,
    text: 'Can I reserve this?',
  })
  await call(keeper, 'reserve', {
    id: keeperOffer.id,
    thread: threadOnKeeper.id,
    reserve: true,
  })
  const threadOnVictim = await call(keeper, 'send', {
    id: victimWish.id,
    text: 'I have your parts',
  })
  await call(victim, 'block', { id: threadOnVictim.id, blocked: true })
  await call(victim, 'block', { id: threadOnVictim.id, blocked: false })
  await call(victim, 'report', { id: keeperOffer.id, reason: 'Other' })
  await call(victim, 'support', {
    message: 'Support ticket that should be deleted with guest.',
    email: 'victim@example.com',
  })

  const deleted = await call(victim, 'deleteGuest', { confirm: 'DELETE' })
  assert.deepEqual(deleted, { deleted: true })

  // Victim's listings, photos, threads and inbox are gone
  await call(keeper, 'read', { id: victimOffer.id }, 404)
  await call(keeper, 'read', { id: victimWish.id }, 404)
  assert.equal((await fetch(api + '/photos/' + victimOffer.id)).status, 404)
  await call(victim, 'thread', { id: threadOnKeeper.id }, 404)
  await call(keeper, 'thread', { id: threadOnVictim.id }, 404)
  assert.deepEqual(await call(victim, 'inbox'), { list: [], threads: [] })

  // Keeper's listing and photo are preserved, and reservation to victim's thread is cleared
  const keeperView = await call(keeper, 'read', { id: keeperOffer.id })
  assert.equal(keeperView.id, keeperOffer.id)
  assert.equal(keeperView.reserved, false)
  assert.equal((await fetch(api + '/photos/' + keeperOffer.id)).status, 200)
  assert.equal((await call(keeper, 'inbox')).threads.length, 0)
} finally {
  await call(keeper, 'close', { id: keeperOffer.id })
}

// Operator CLI check without secret and missing ticket id
for (const args of [['list'], ['support'], ['resolve', 'abc']]) {
  let cliFailed = false
  try {
    execFileSync(process.execPath, ['tools/moderate.mjs', ...args], {
      env: { ...process.env, REPART_MODERATOR: '' },
      stdio: 'pipe',
    })
  } catch (e) {
    cliFailed = e.status === 1 && String(e.stderr).includes('REPART_MODERATOR')
  }
  assert.ok(cliFailed, `moderate CLI ${args[0]} should fail cleanly when REPART_MODERATOR is unset`)
}
let resolveMissingId = false
try {
  execFileSync(process.execPath, ['tools/moderate.mjs', 'resolve'], {
    env: { ...process.env, REPART_MODERATOR: 'dummy-test-secret' },
    stdio: 'pipe',
  })
} catch (e) {
  resolveMissingId = e.status === 1 && String(e.stderr).includes('<ticket-id>')
}
assert.ok(resolveMissingId, 'moderate CLI resolve should require <ticket-id>')

console.log(
  'Passed guest posting, privacy, editing, conflict handling, inbox, reporting, blocking, photos, reservations, CORS, support tickets, deleteGuest, v1 compatibility, CLI and removal.',
)
