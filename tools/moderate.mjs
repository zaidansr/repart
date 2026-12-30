#!/usr/bin/env node
// Operator CLI for authenticated report review.
// Reads REPART_MODERATOR from the environment and never prints it.

const [cmd = 'list', targetId] = process.argv.slice(2)

if (
  cmd === '--help' ||
  cmd === '-h' ||
  !['list', 'remove', 'dismiss', 'support', 'resolve'].includes(cmd)
) {
  console.log(`Usage:
  REPART_MODERATOR=<secret> node tools/moderate.mjs list
  REPART_MODERATOR=<secret> node tools/moderate.mjs remove <report-id>
  REPART_MODERATOR=<secret> node tools/moderate.mjs dismiss <report-id>
  REPART_MODERATOR=<secret> node tools/moderate.mjs support
  REPART_MODERATOR=<secret> node tools/moderate.mjs resolve <ticket-id>

Environment:
  REPART_MODERATOR  Required moderator bearer secret (never printed)
  REPART_API        Optional API endpoint (default: http://127.0.0.1:8791/v2)`)
  process.exit(cmd === '--help' || cmd === '-h' ? 0 : 1)
}

const secret = process.env.REPART_MODERATOR
if (!secret) {
  console.error('Set REPART_MODERATOR in your environment.')
  process.exit(1)
}

if ((cmd === 'remove' || cmd === 'dismiss' || cmd === 'resolve') && !targetId) {
  console.error(`Missing <${cmd === 'resolve' ? 'ticket-id' : 'report-id'}> for "${cmd}".`)
  process.exit(1)
}

const endpoint = process.env.REPART_API || 'http://127.0.0.1:8791/v2'
const payload =
  cmd === 'list'
    ? { action: 'admin' }
    : cmd === 'support'
      ? { action: 'admin', kind: 'support' }
      : cmd === 'resolve'
        ? { action: 'admin', ticket: targetId, decision: 'resolve' }
        : { action: 'admin', report: targetId, decision: cmd }

let res
try {
  res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + secret,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  })
} catch {
  console.error('Could not reach ' + endpoint)
  process.exit(1)
}

const data = await res.json().catch(() => null)
if (!res.ok) {
  console.error(`Request failed (${res.status}): ${data?.error || 'Unauthorized or unavailable.'}`)
  process.exit(1)
}

if (cmd === 'resolve') {
  console.log(`Ticket ${targetId}: resolved.`)
  process.exit(0)
}

if (cmd === 'support') {
  if (!Array.isArray(data) || data.length === 0) {
    console.log('No open support tickets.')
    process.exit(0)
  }
  for (const t of data) {
    const when = new Date(t.created).toISOString()
    const contact = t.email ? ` | ${t.email}` : ''
    console.log(`[${t.id}] ${when}${contact}`)
    console.log(`  ${t.message}`)
  }
  process.exit(0)
}

if (cmd !== 'list') {
  console.log(`Report ${targetId}: ${cmd}d.`)
  process.exit(0)
}

if (!Array.isArray(data) || data.length === 0) {
  console.log('No pending reports.')
  process.exit(0)
}

for (const r of data) {
  const when = new Date(r.created).toISOString()
  const title = r.listing?.title
    ? `${r.listing.title} (${r.listing.area || 'unknown'})`
    : 'unavailable listing'
  console.log(`[${r.id}] ${r.kind || 'listing'} | ${r.reason} | ${when}`)
  console.log(`  target: ${r.target} | listing: ${title}`)
  if (Array.isArray(r.flaggedThread) && r.flaggedThread.length > 0) {
    console.log(`  messages (${r.flaggedThread.length}):`)
    for (const m of r.flaggedThread.slice(-5)) {
      console.log(`    - ${new Date(m.sent).toISOString()}: ${m.body}`)
    }
  }
}
