import { reasons, lifetime } from '../shared/rules.mjs'
import { isCountry } from '../shared/regions.mjs'
import {
  Problem,
  insist,
  choose,
  clean,
  photo,
  listing,
  support,
  username,
  password,
  displayName,
  optionalEmail,
  loginIdentifier,
  libraryPayload,
  forumPost,
  forumReply,
  seededForumIds,
} from './validate.mjs'
import { setup } from './schema.mjs'
import {
  SESSION_TTL,
  DUMMY_SALT,
  DUMMY_HASH,
  sha256Hex,
  hashPassword,
  verifyPassword,
  generateSessionToken,
  hashSessionToken,
} from './auth.mjs'

const day = 86400000
const missing = 'This listing is closed, expired or unavailable.'
export class Exchange {
  constructor(ctx) {
    this.store = ctx.storage
    this.sql = ctx.storage.sql
    setup(this.sql)
  }
  all(q, ...args) {
    return this.sql.exec(q, ...args).toArray()
  }
  one(q, ...args) {
    return this.all(q, ...args)[0]
  }
  run(q, ...args) {
    return this.sql.exec(q, ...args).rowsWritten
  }
  cleanup(now) {
    this.run('DELETE FROM listings WHERE created<=? OR closed<=?', now - lifetime, now - 7 * day)
    this.run(
      'DELETE FROM reports WHERE created<=? OR (target NOT IN (SELECT id FROM listings) AND target NOT IN (SELECT id FROM conversations))',
      now - lifetime,
    )
    this.run('DELETE FROM throttles WHERE expires<=?', now)
    this.run('DELETE FROM handoffs WHERE completed<=?', now - 90 * day)
    this.run('DELETE FROM tickets WHERE created<=?', now - lifetime)
    this.run('DELETE FROM sessions WHERE expires<=?', now)
  }
  limit(key, max, duration = 60000) {
    const now = Date.now()
    const { n } = this.one(
      `INSERT INTO throttles VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET n=CASE WHEN expires<=? THEN 1 ELSE n+1 END,
    expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING n`,
      key,
      now + duration,
      now,
      now,
    )
    insist(n <= max, 429, 'Too many requests. Wait a little before trying again.')
  }
  publicUser(row) {
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      email: row.email || null,
      created: row.created,
    }
  }
  purgeIdentity(me, now) {
    this.run(
      'UPDATE listings SET reserved=NULL,updated=? WHERE reserved IN (SELECT id FROM conversations WHERE peer=?)',
      now,
      me,
    )
    this.run(
      `DELETE FROM reports WHERE reporter=?
       OR target IN (SELECT id FROM listings WHERE owner=?)
       OR target IN (SELECT id FROM conversations WHERE owner=? OR peer=?)`,
      me,
      me,
      me,
      me,
    )
    this.run('DELETE FROM handoffs WHERE listing IN (SELECT id FROM listings WHERE owner=?)', me)
    this.run('DELETE FROM conversations WHERE owner=? OR peer=?', me, me)
    this.run('DELETE FROM messages WHERE sender=?', me)
    this.run('DELETE FROM photos WHERE listing IN (SELECT id FROM listings WHERE owner=?)', me)
    this.run('DELETE FROM listings WHERE owner=?', me)
    this.run('DELETE FROM blocks WHERE owner=? OR peer=?', me, me)
    this.run('DELETE FROM tickets WHERE owner=?', me)
    this.run('DELETE FROM forum_votes WHERE voter=? OR post_id IN (SELECT id FROM forum_posts WHERE owner=?)', me, me)
    this.run('DELETE FROM forum_replies WHERE owner=? OR post_id IN (SELECT id FROM forum_posts WHERE owner=?)', me, me)
    this.run('DELETE FROM forum_posts WHERE owner=?', me)
  }
  migrateGuest(guestId, accountId) {
    if (!guestId || guestId === accountId || guestId.startsWith('acct:')) return false
    let moved = 0
    moved += this.run('UPDATE listings SET owner=? WHERE owner=?', accountId, guestId)
    moved += this.run('UPDATE conversations SET owner=? WHERE owner=?', accountId, guestId)
    moved += this.run('UPDATE conversations SET peer=? WHERE peer=?', accountId, guestId)
    moved += this.run('UPDATE messages SET sender=? WHERE sender=?', accountId, guestId)
    moved += this.run('UPDATE OR IGNORE reports SET reporter=? WHERE reporter=?', accountId, guestId)
    this.run('DELETE FROM reports WHERE reporter=?', guestId)
    moved += this.run('UPDATE OR IGNORE blocks SET owner=? WHERE owner=?', accountId, guestId)
    moved += this.run('UPDATE OR IGNORE blocks SET peer=? WHERE peer=?', accountId, guestId)
    this.run('DELETE FROM blocks WHERE owner=? OR peer=?', guestId, guestId)
    moved += this.run('UPDATE tickets SET owner=? WHERE owner=?', accountId, guestId)
    moved += this.run('UPDATE forum_posts SET owner=? WHERE owner=?', accountId, guestId)
    moved += this.run('UPDATE forum_replies SET owner=? WHERE owner=?', accountId, guestId)
    moved += this.run('UPDATE OR IGNORE forum_votes SET voter=? WHERE voter=?', accountId, guestId)
    this.run('DELETE FROM forum_votes WHERE voter=?', guestId)
    return moved > 0
  }
  async register(input, guestId, network, local) {
    this.limit('net:' + network, local ? 1000 : 100)
    this.limit('reg:' + network, local ? 100 : 10, 3600000)
    const user = username(input.username)
    const pass = password(input.password)
    const name = displayName(input.displayName, user)
    const mail = optionalEmail(input.email)
    insist(!this.one('SELECT 1 FROM accounts WHERE username=?', user), 409, 'That username is already taken.')
    if (mail) {
      insist(
        !this.one('SELECT 1 FROM accounts WHERE email=?', mail),
        409,
        'An account with that email already exists.',
      )
    }
    const { salt, hash } = await hashPassword(pass)
    const sessionToken = generateSessionToken()
    const tokenHash = await hashSessionToken(sessionToken)
    const now = Date.now()
    const accountId = 'acct:' + crypto.randomUUID()
    const migrated = this.store.transactionSync(() => {
      insist(!this.one('SELECT 1 FROM accounts WHERE username=?', user), 409, 'That username is already taken.')
      if (mail) {
        insist(
          !this.one('SELECT 1 FROM accounts WHERE email=?', mail),
          409,
          'An account with that email already exists.',
        )
      }
      this.run(
        'INSERT INTO accounts(id,username,display_name,email,pw_hash,pw_salt,created,updated) VALUES(?,?,?,?,?,?,?,?)',
        accountId,
        user,
        name,
        mail,
        hash,
        salt,
        now,
        now,
      )
      this.run(
        'INSERT INTO sessions(token_hash,account_id,created,expires,last_seen) VALUES(?,?,?,?,?)',
        tokenHash,
        accountId,
        now,
        now + SESSION_TTL,
        now,
      )
      return this.migrateGuest(guestId, accountId)
    })
    return {
      token: sessionToken,
      user: { id: accountId, username: user, displayName: name, email: mail, created: now },
      migrated,
    }
  }
  async login(input, network, local) {
    this.limit('net:' + network, local ? 1000 : 100)
    this.limit('login-net:' + network, local ? 300 : 30, 15 * 60000)
    const ident = loginIdentifier(input.identifier)
    const pass = typeof input.password === 'string' ? input.password : ''
    insist(pass.length >= 1 && pass.length <= 128, 400, 'Enter your password.')
    const idKey = await sha256Hex(ident.toLowerCase())
    this.limit('login-id:' + idKey, local ? 100 : 10, 15 * 60000)
    const account = this.one('SELECT * FROM accounts WHERE username=? OR email=?', ident, ident)
    const ok = account
      ? await verifyPassword(pass, account.pw_salt, account.pw_hash)
      : await verifyPassword(pass, DUMMY_SALT, DUMMY_HASH)
    insist(account && ok, 401, 'Incorrect username/email or password.')
    const sessionToken = generateSessionToken()
    const tokenHash = await hashSessionToken(sessionToken)
    const now = Date.now()
    this.store.transactionSync(() => {
      this.run('DELETE FROM sessions WHERE account_id=? AND expires<=?', account.id, now)
      this.run(
        'INSERT INTO sessions(token_hash,account_id,created,expires,last_seen) VALUES(?,?,?,?,?)',
        tokenHash,
        account.id,
        now,
        now + SESSION_TTL,
        now,
      )
    })
    return { token: sessionToken, user: this.publicUser(account) }
  }
  async dispatch({ input, identity = '', sessionHash = '', guestIdentity = '', network, admin, local }) {
    try {
      const { action } = input
      const now = Date.now()
      let account = null
      let sessionExpired = false
      if (sessionHash) {
        const row = this.one(
          `SELECT s.token_hash, s.account_id, s.expires, s.last_seen,
                  a.id, a.username, a.display_name, a.email, a.pw_hash, a.pw_salt, a.created, a.updated
           FROM sessions s JOIN accounts a ON a.id = s.account_id
           WHERE s.token_hash = ?`,
          sessionHash,
        )
        if (row && row.expires > now) {
          account = row
          identity = row.account_id
          if (now - row.last_seen > 300000) {
            this.run('UPDATE sessions SET last_seen=? WHERE token_hash=?', now, sessionHash)
          }
        } else {
          if (row) this.run('DELETE FROM sessions WHERE token_hash=?', sessionHash)
          sessionExpired = true
          identity = ''
        }
      }
      if (action === 'me') {
        return { result: { user: account ? this.publicUser(account) : null, expired: sessionExpired } }
      }
      if (action === 'register') {
        const fallbackGuest = !account && !sessionHash ? identity : ''
        return { result: await this.register(input, guestIdentity || fallbackGuest, network, local) }
      }
      if (action === 'login') {
        return { result: await this.login(input, network, local) }
      }
      if (action === 'browse' || action === 'read') return { result: this.read(input, identity) }
      if (action === 'forumList') return { result: this.forumList(identity) }
      if (action === 'forumRead') return { result: this.forumRead(input.id, identity) }
      if (action === 'admin' && admin) return { result: this.moderate(input) }
      insist(
        identity,
        401,
        sessionExpired
          ? 'Your session has expired. Sign in again.'
          : 'Restore your access key, sign in, or enable browser storage to continue.',
      )
      if (action === 'logout') {
        insist(account, 401, 'Sign in to your account to continue.')
        this.run('DELETE FROM sessions WHERE token_hash=?', sessionHash)
        return { result: { ok: true } }
      }
      if (action === 'logoutAll') {
        insist(account, 401, 'Sign in to your account to continue.')
        if (input.keepCurrent) {
          this.run(
            'DELETE FROM sessions WHERE account_id=? AND token_hash<>?',
            account.id,
            sessionHash,
          )
        } else {
          this.run('DELETE FROM sessions WHERE account_id=?', account.id)
        }
        return { result: { ok: true } }
      }
      if (action === 'getLibrary') {
        insist(account, 401, 'Sign in to your account to continue.')
        const row = this.one('SELECT data, updated FROM user_library WHERE account_id=?', account.id)
        return { result: { library: row ? JSON.parse(row.data) : null, updated: row?.updated || 0 } }
      }
      if (action === 'inbox') return { result: this.inbox(identity) }
      if (action === 'thread') return { result: this.thread(input.id, identity) }
      this.limit('net:' + network, local ? 1000 : 100)
      this.limit('user:' + identity, local ? 350 : 35)
      if (action === 'saveLibrary') {
        insist(account, 401, 'Sign in to your account to continue.')
        const serialized = libraryPayload(input.library)
        this.run(
          `INSERT INTO user_library(account_id,data,updated) VALUES(?,?,?)
           ON CONFLICT(account_id) DO UPDATE SET data=excluded.data, updated=excluded.updated`,
          account.id,
          serialized,
          now,
        )
        return { result: { updated: now } }
      }
      if (action === 'updateProfile') {
        insist(account, 401, 'Sign in to your account to continue.')
        const name = displayName(input.displayName, account.username)
        const mail = optionalEmail(input.email)
        const updated = this.store.transactionSync(() => {
          if (mail) {
            insist(
              !this.one('SELECT 1 FROM accounts WHERE email=? AND id<>?', mail, account.id),
              409,
              'An account with that email already exists.',
            )
          }
          this.run(
            'UPDATE accounts SET display_name=?, email=?, updated=? WHERE id=?',
            name,
            mail,
            now,
            account.id,
          )
          return this.one('SELECT * FROM accounts WHERE id=?', account.id)
        })
        return { result: { user: this.publicUser(updated) } }
      }
      if (action === 'changePassword') {
        insist(account, 401, 'Sign in to your account to continue.')
        const cur = typeof input.currentPassword === 'string' ? input.currentPassword : ''
        insist(cur.length >= 1 && cur.length <= 128, 400, 'Enter your current password.')
        const ok = await verifyPassword(cur, account.pw_salt, account.pw_hash)
        insist(ok, 401, 'Current password is incorrect.')
        const nextPass = password(input.newPassword)
        const { salt, hash } = await hashPassword(nextPass)
        this.store.transactionSync(() => {
          this.run(
            'UPDATE accounts SET pw_hash=?, pw_salt=?, updated=? WHERE id=?',
            hash,
            salt,
            now,
            account.id,
          )
          this.run(
            'DELETE FROM sessions WHERE account_id=? AND token_hash<>?',
            account.id,
            sessionHash,
          )
        })
        return { result: { ok: true } }
      }
      if (action === 'deleteAccount' || (action === 'deleteGuest' && account)) {
        insist(account, 401, 'Sign in to your account to continue.')
        insist(input.confirm === 'DELETE', 400, 'Confirm deletion with "DELETE".')
        const pass = typeof input.password === 'string' ? input.password : ''
        insist(pass.length >= 1 && pass.length <= 128, 400, 'Enter your password to confirm deletion.')
        const ok = await verifyPassword(pass, account.pw_salt, account.pw_hash)
        insist(ok, 401, 'Incorrect password.')
        this.store.transactionSync(() => {
          this.purgeIdentity(account.id, now)
          this.run('DELETE FROM accounts WHERE id=?', account.id)
        })
        return { result: { deleted: true } }
      }
      if (action === 'forumCreate') {
        this.limit('forum:' + network, local ? 100 : 12, 3600000)
        insist(
          this.one('SELECT count(*) AS n FROM forum_posts WHERE owner=?', identity).n < 30,
          409,
          'You have reached the 30 forum post limit.',
        )
        const data = forumPost(input)
        const id = 'fp-' + crypto.randomUUID()
        const author = account ? '@' + account.username : data.author
        this.run(
          'INSERT INTO forum_posts(id,owner,author,category,title,body,created,updated) VALUES(?,?,?,?,?,?,?,?)',
          id,
          identity,
          author,
          data.category,
          data.title,
          data.body,
          now,
          now,
        )
        return {
          result: {
            id,
            author,
            category: data.category,
            title: data.title,
            body: data.body,
            created: now,
            updated: now,
            replies: 0,
            votes: 0,
            voted: false,
            mine: true,
          },
        }
      }
      if (action === 'forumReply') {
        this.limit('forum:' + network, local ? 200 : 25, 3600000)
        const data = forumReply(input)
        const validPost =
          seededForumIds.has(data.postId) ||
          !!this.one('SELECT 1 FROM forum_posts WHERE id=?', data.postId)
        insist(validPost, 404, 'This forum thread does not exist.')
        insist(
          this.one('SELECT count(*) AS n FROM forum_replies WHERE post_id=?', data.postId).n < 200,
          409,
          'This thread has reached the 200 reply limit.',
        )
        const id = 'fr-' + crypto.randomUUID()
        const author = account ? '@' + account.username : data.author
        this.store.transactionSync(() => {
          this.run(
            'INSERT INTO forum_replies(id,post_id,owner,author,body,created) VALUES(?,?,?,?,?,?)',
            id,
            data.postId,
            identity,
            author,
            data.body,
            now,
          )
          this.run('UPDATE forum_posts SET updated=? WHERE id=?', now, data.postId)
        })
        return { result: { id, postId: data.postId, author, body: data.body, created: now, mine: true } }
      }
      if (action === 'forumVote') {
        const postId = typeof input.postId === 'string' ? input.postId.trim() : ''
        insist(postId.length >= 2 && postId.length <= 80, 400, 'Invalid thread.')
        const validPost =
          seededForumIds.has(postId) || !!this.one('SELECT 1 FROM forum_posts WHERE id=?', postId)
        insist(validPost, 404, 'This forum thread does not exist.')
        const exists = this.one('SELECT 1 FROM forum_votes WHERE post_id=? AND voter=?', postId, identity)
        if (exists) {
          this.run('DELETE FROM forum_votes WHERE post_id=? AND voter=?', postId, identity)
        } else {
          this.run('INSERT OR IGNORE INTO forum_votes(post_id,voter) VALUES(?,?)', postId, identity)
        }
        const votes = this.one('SELECT count(*) AS n FROM forum_votes WHERE post_id=?', postId).n
        return { result: { votes, voted: !exists } }
      }
      if (action === 'create') this.limit('new:' + network, local ? 500 : 25, 3600000)
      if (action === 'report') this.limit('report:' + identity, local ? 100 : 10, 3600000)
      if (action === 'support') this.limit('support:' + identity, local ? 50 : 5, 3600000)
      const result = this.store.transactionSync(() => this.write(input, identity))
      return { result }
    } catch (e) {
      if (e instanceof Problem) return { status: e.status, error: e.message }
      throw e
    }
  }
  photo(id) {
    return this.one(
      'SELECT jpeg FROM photos p JOIN listings l ON p.listing=l.id WHERE l.id=? AND closed IS NULL AND created>?',
      id,
      Date.now() - lifetime,
    )?.jpeg
  }
  forumList(me) {
    const posts = this.all(
      `SELECT p.*,
        (SELECT count(*) FROM forum_replies r WHERE r.post_id=p.id) AS replies,
        (SELECT count(*) FROM forum_votes v WHERE v.post_id=p.id) AS votes,
        (SELECT count(*) FROM forum_votes v WHERE v.post_id=p.id AND v.voter=?) AS voted
       FROM forum_posts p ORDER BY p.updated DESC LIMIT 100`,
      me || '',
    )
    const extraReplies = this.all(
      'SELECT post_id, count(*) AS n FROM forum_replies WHERE post_id NOT IN (SELECT id FROM forum_posts) GROUP BY post_id',
    )
    const extraVotes = this.all(
      `SELECT post_id, count(*) AS n, SUM(CASE WHEN voter=? THEN 1 ELSE 0 END) AS mine
       FROM forum_votes WHERE post_id NOT IN (SELECT id FROM forum_posts) GROUP BY post_id`,
      me || '',
    )
    return {
      posts: posts.map((p) => ({
        id: p.id,
        author: p.author,
        category: p.category,
        title: p.title,
        body: p.body,
        created: p.created,
        updated: p.updated,
        replies: p.replies,
        votes: p.votes,
        voted: !!p.voted,
        mine: p.owner === me,
      })),
      extraReplies: Object.fromEntries(extraReplies.map((r) => [r.post_id, r.n])),
      extraVotes: Object.fromEntries(
        extraVotes.map((v) => [v.post_id, { n: v.n, voted: !!v.mine }]),
      ),
    }
  }
  forumRead(id, me) {
    const postId = String(id || '')
    const replies = this.all(
      'SELECT id, post_id, owner, author, body, created FROM forum_replies WHERE post_id=? ORDER BY created ASC LIMIT 200',
      postId,
    )
    const votes = this.one('SELECT count(*) AS n FROM forum_votes WHERE post_id=?', postId).n
    const voted = !!this.one('SELECT 1 FROM forum_votes WHERE post_id=? AND voter=?', postId, me || '')
    return {
      replies: replies.map((r) => ({
        id: r.id,
        author: r.author,
        body: r.body,
        created: r.created,
        mine: r.owner === me,
      })),
      votes,
      voted,
    }
  }
  visible(l, me) {
    const mine = l.owner === me
    return {
      id: l.id,
      ...JSON.parse(l.data),
      created: l.created,
      updated: l.updated,
      mine,
      photo: !!l.image,
      reserved: !!l.reserved,
      closed: !!l.closed,
      reservation: mine ? l.reserved : undefined,
    }
  }
  read({ action, id, cursor, country }, me) {
    const cutoff = Date.now() - lifetime
    if (action === 'read') {
      const l = this.one('SELECT * FROM listings WHERE id=? AND created>?', String(id), cutoff)
      insist(l && (!l.closed || l.owner === me), 404, missing)
      return this.visible(l, me)
    }
    const before = cursor?.created || Date.now() + 1
    insist(Number.isSafeInteger(before))
    insist(country === undefined || isCountry(country), 400, 'Choose a supported country or region.')
    const rows = this.all(
      `SELECT * FROM listings WHERE closed IS NULL AND created>? AND (created<? OR (created=? AND id<?))
    AND (? IS NULL OR COALESCE(json_extract(data, '$.country'), 'SG')=? OR owner=?)
    AND owner NOT IN (SELECT peer FROM blocks WHERE owner=?)
    AND owner NOT IN (SELECT owner FROM blocks WHERE peer=?)
    AND id NOT IN (SELECT target FROM reports WHERE reporter=?)
    ORDER BY created DESC,id DESC LIMIT 61`,
      cutoff,
      before,
      before,
      String(cursor?.id || ''),
      country ?? null,
      country ?? null,
      me,
      me,
      me,
      me,
    )
    return {
      list: rows.slice(0, 60).map((l) => this.visible(l, me)),
      cursor: rows.length > 60 ? { created: rows[59].created, id: rows[59].id } : null,
    }
  }
  inbox(me) {
    const cutoff = Date.now() - lifetime
    const threads = this.all(
      `SELECT c.*,l.data,l.closed,l.reserved,
    (SELECT body FROM messages WHERE thread=c.id ORDER BY id DESC LIMIT 1) AS last,
    (SELECT count(*) FROM messages WHERE thread=c.id AND sender<>? AND id>CASE WHEN c.owner=? THEN c.seenOwner ELSE c.seenPeer END) AS unread
    FROM conversations c JOIN listings l ON l.id=c.listing
    WHERE (c.peer=? OR c.owner=?) AND l.created>? ORDER BY c.changed DESC LIMIT 200`,
      me,
      me,
      me,
      me,
      cutoff,
    )
    const posts = this.all(
      'SELECT * FROM listings WHERE owner=? AND closed IS NULL AND created>? ORDER BY created DESC',
      me,
      cutoff,
    )
    return {
      list: posts.map((l) => this.visible(l, me)),
      threads: threads.map((t) => {
        const { title, kind, template } = JSON.parse(t.data)
        return {
          id: t.id,
          listing: t.listing,
          title,
          kind,
          template,
          at: t.changed,
          last: t.last,
          unread: t.unread,
          mine: t.owner === me,
          closed: !!t.closed,
        }
      }),
    }
  }
  conversation(id, me) {
    const thread = this.one(
      'SELECT * FROM conversations WHERE id=? AND (peer=? OR owner=?)',
      String(id),
      me,
      me,
    )
    insist(thread, 404, 'This conversation is unavailable.')
    return thread
  }
  blocked(a, b) {
    return !!this.one(
      'SELECT 1 FROM blocks WHERE (owner=? AND peer=?) OR (owner=? AND peer=?)',
      a,
      b,
      b,
      a,
    )
  }
  thread(id, me) {
    const t = this.conversation(id, me)
    const l = this.one(
      'SELECT * FROM listings WHERE id=? AND created>?',
      t.listing,
      Date.now() - lifetime,
    )
    insist(l, 404, missing)
    const messages = this.all('SELECT id,body,sent,sender FROM messages WHERE thread=? ORDER BY id', id)
    const mine = me === l.owner
    const latest = messages.at(-1)?.id || 0
    if (latest > (mine ? t.seenOwner : t.seenPeer)) {
      this.run(
        'UPDATE conversations SET ' + (mine ? 'seenOwner' : 'seenPeer') + '=? WHERE id=?',
        latest,
        id,
      )
    }
    return {
      id,
      listing: this.visible(l, me),
      selected: l.reserved === id,
      blocked: this.blocked(t.owner, t.peer),
      blockedByMe: !!this.one(
        'SELECT 1 FROM blocks WHERE owner=? AND peer=?',
        me,
        mine ? t.peer : t.owner,
      ),
      messages: messages.map((m) => ({ id: m.id, text: m.body, at: m.sent, mine: m.sender === me })),
    }
  }
  write(d, me) {
    const now = Date.now(),
      id = String(d.id)
    if (d.action === 'create' || d.action === 'edit') {
      const data = listing(d),
        edit = d.action === 'edit'
      const old =
        edit &&
        this.one(
          'SELECT * FROM listings WHERE owner=? AND id=? AND closed IS NULL AND created>?',
          me,
          id,
          now - lifetime,
        )
      if (edit) {
        insist(old, 403, 'Only the original poster can edit an open listing.')
        insist(data.kind === JSON.parse(old.data).kind)
        insist(old.updated === d.updated, 409, 'This listing has changed. Reload it before editing.')
      } else {
        insist(
          this.one(
            'SELECT count(*) AS n FROM listings WHERE owner=? AND closed IS NULL AND created>?',
            me,
            now - lifetime,
          ).n < 25,
          409,
          'Close an old post first. You can have 25 active posts.',
        )
      }
      const key = edit ? id : crypto.randomUUID()
      const jpeg = data.kind === 'offer' ? photo(d.jpeg) : null
      const image = jpeg ? 1 : edit && d.keepPhoto ? old.image : 0
      if (edit) {
        this.run(
          'UPDATE listings SET updated=?,data=?,image=? WHERE id=?',
          Math.max(now, old.updated + 1),
          JSON.stringify(data),
          image,
          key,
        )
      } else {
        this.run(
          'INSERT INTO listings(id,owner,created,updated,data,image) VALUES(?,?,?,?,?,?)',
          key,
          me,
          now,
          now,
          JSON.stringify(data),
          image,
        )
      }
      if (jpeg) this.run('INSERT OR REPLACE INTO photos VALUES(?,?)', key, jpeg)
      else if (!image) this.run('DELETE FROM photos WHERE listing=?', key)
      return this.read({ action: 'read', id: key }, me)
    }
    if (d.action === 'report') {
      const reason = choose(d.reason, reasons)
      if (d.thread) {
        const t = this.conversation(id, me)
        insist(
          this.one('SELECT 1 FROM listings WHERE id=? AND created>?', t.listing, now - lifetime),
          404,
          missing,
        )
      } else
        insist(
          this.one(
            'SELECT 1 FROM listings WHERE id=? AND owner<>? AND closed IS NULL AND created>?',
            id,
            me,
            now - lifetime,
          ),
          404,
          missing,
        )
      this.run(
        'INSERT OR IGNORE INTO reports VALUES(?,?,?,?,?)',
        crypto.randomUUID(),
        id,
        me,
        reason,
        now,
      )
      return {}
    }
    if (d.action === 'block') {
      insist(typeof d.blocked === 'boolean')
      const t = this.conversation(id, me)
      const other = t.owner === me ? t.peer : t.owner
      if (d.blocked) {
        this.run('INSERT OR IGNORE INTO blocks VALUES(?,?)', me, other)
        this.run(
          'UPDATE listings SET reserved=NULL,updated=? WHERE reserved IN (SELECT id FROM conversations WHERE (owner=? AND peer=?) OR (owner=? AND peer=?))',
          now,
          me,
          other,
          other,
          me,
        )
      } else this.run('DELETE FROM blocks WHERE owner=? AND peer=?', me, other)
      return {}
    }
    if (d.action === 'support') {
      const { message, email } = support(d)
      const ticketId = crypto.randomUUID()
      this.run(
        'INSERT INTO tickets(id,owner,message,email,created) VALUES(?,?,?,?,?)',
        ticketId,
        me,
        message,
        email,
        now,
      )
      return { id: ticketId }
    }
    if (d.action === 'deleteGuest') {
      insist(d.confirm === 'DELETE', 400, 'Confirm deletion with "DELETE".')
      this.purgeIdentity(me, now)
      return { deleted: true }
    }
    const l = this.one(
      'SELECT * FROM listings WHERE id=? AND closed IS NULL AND created>?',
      id,
      now - lifetime,
    )
    insist(l, 404, missing)
    const data = JSON.parse(l.data)
    if (d.action === 'send') {
      const body = clean(d.text, 600)
      let t = d.thread
        ? this.conversation(d.thread, me)
        : this.one('SELECT * FROM conversations WHERE listing=? AND peer=?', id, me)
      insist(t ? t.listing === id : l.owner !== me)
      if (!t) {
        insist(!l.reserved, 409, 'This item has already been reserved.')
        t = { id: crypto.randomUUID(), listing: id, peer: me, owner: l.owner }
        this.run(
          'INSERT INTO conversations(id,listing,owner,peer,changed) VALUES(?,?,?,?,?)',
          t.id,
          id,
          l.owner,
          me,
          now,
        )
      }
      insist(!this.blocked(t.owner, t.peer), 403, 'Messages are disabled for this conversation.')
      insist(
        this.one('SELECT count(*) AS n FROM messages WHERE thread=?', t.id).n < 200,
        409,
        'This conversation has reached the 200 message limit.',
      )
      this.run('INSERT INTO messages(thread,sender,body,sent) VALUES(?,?,?,?)', t.id, me, body, now)
      this.run('UPDATE conversations SET changed=? WHERE id=?', now, t.id)
      return { id: t.id }
    }
    insist(l.owner === me, 403, 'Only the original poster can do that.')
    if (d.action === 'reserve') {
      insist(data.kind === 'offer' && typeof d.reserve === 'boolean')
      const t = this.conversation(d.thread, me)
      insist(t.listing === id && !this.blocked(t.owner, t.peer))
      insist(!l.reserved || l.reserved === t.id, 409, 'Already reserved in another chat.')
      this.run('UPDATE listings SET reserved=?,updated=? WHERE id=?', d.reserve ? t.id : null, now, id)
      return {}
    }
    if (d.action === 'close') {
      this.run('UPDATE listings SET closed=?,updated=?,image=0,reserved=NULL WHERE id=?', now, now, id)
      this.run('DELETE FROM photos WHERE listing=?', id)
      if (d.completed) this.run('INSERT INTO handoffs VALUES(?,?,?)', crypto.randomUUID(), id, now)
      return {}
    }
    throw new Problem(400, 'Unknown action.')
  }
  moderate(d) {
    if (d.kind === 'support') {
      return this.all(
        'SELECT id,message,email,created FROM tickets WHERE resolved IS NULL AND created>? ORDER BY created LIMIT 100',
        Date.now() - lifetime,
      )
    }
    if (d.decision === 'resolve') {
      return this.store.transactionSync(() => {
        const ticket = this.one(
          'SELECT id FROM tickets WHERE id=? AND resolved IS NULL AND created>?',
          String(d.ticket),
          Date.now() - lifetime,
        )
        insist(ticket, 404, 'Ticket not found.')
        this.run('UPDATE tickets SET resolved=? WHERE id=?', Date.now(), ticket.id)
        return {}
      })
    }
    if (d.decision) {
      return this.store.transactionSync(() => {
        const report = this.one('SELECT * FROM reports WHERE id=?', String(d.report))
        insist(report, 404, 'Report not found.')
        if (d.decision === 'remove') {
          const thread = this.one('SELECT * FROM conversations WHERE id=?', report.target)
          if (thread) {
            this.run(
              'UPDATE listings SET reserved=NULL,updated=? WHERE reserved=?',
              Date.now(),
              thread.id,
            )
            this.run('DELETE FROM conversations WHERE id=?', thread.id)
          } else this.run('DELETE FROM listings WHERE id=?', report.target)
        } else insist(d.decision === 'dismiss')
        this.run('DELETE FROM reports WHERE target=?', report.target)
        return {}
      })
    }
    return this.all('SELECT id,target,reason,created FROM reports ORDER BY created LIMIT 100').map(
      (r) => {
        const thread = this.one('SELECT listing FROM conversations WHERE id=?', r.target)
        const raw = this.one(
          'SELECT data FROM listings WHERE id=?',
          thread ? thread.listing : r.target,
        )?.data
        return {
          ...r,
          kind: thread ? 'thread' : 'listing',
          listing: raw ? JSON.parse(raw) : null,
          flaggedThread: thread
            ? this.all('SELECT sent,body FROM messages WHERE thread=? ORDER BY id', r.target)
            : [],
        }
      },
    )
  }
}
