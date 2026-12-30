import { DurableObject } from 'cloudflare:workers'
export class LegacyBoard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS posts(id TEXT PRIMARY KEY, secret TEXT, created INTEGER, content TEXT)',
    )
    this.sql.exec('CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY, n INTEGER, expires INTEGER)')
  }
  list() {
    return this.sql
      .exec(
        'SELECT content FROM posts WHERE created>? ORDER BY created DESC LIMIT 100',
        Date.now() - 30 * 86400000,
      )
      .toArray()
      .map((row) => JSON.parse(row.content))
  }
  write(data, key) {
    const now = Date.now(),
      sql = this.sql
    sql.exec('DELETE FROM limits WHERE expires<=?', now)
    sql.exec('DELETE FROM posts WHERE created<?', now - 30 * 86400000)
    if (!data || typeof data !== 'object') return { status: 400 }
    const { action, id, secret } = data
    const valid = (s, n) => typeof s === 'string' && s.trim() && s.length <= n
    if (action === 'close') {
      const deleted = sql.exec('DELETE FROM posts WHERE id=? AND secret=?', String(id), String(secret))
      return { status: deleted.rowsWritten ? 200 : 403 }
    }
    if (
      sql
        .exec(
          'INSERT INTO limits VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 RETURNING n',
          key,
          now + 60000,
        )
        .one().n > 10
    )
      return { status: 429 }
    if (action === 'post') {
      const { wanted, item, area, details } = data
      if (typeof wanted !== 'boolean' || !valid(item, 75) || !valid(area, 50) || !valid(details, 450))
        return { status: 400 }
      const row = { id: crypto.randomUUID(), wanted, item, area, details, replies: [] }
      const token = crypto.randomUUID()
      sql.exec('INSERT INTO posts VALUES(?,?,?,?)', row.id, token, now, JSON.stringify(row))
      return { id: row.id, secret: token }
    }
    if (action !== 'reply' || !valid(data.text, 300)) return { status: 400 }
    const post = sql.exec('SELECT * FROM posts WHERE id=?', String(id)).toArray()[0]
    if (!post) return { status: 404 }
    const row = JSON.parse(post.content)
    if (row.replies.length >= 30) return { status: 409 }
    row.replies.push({ text: data.text, author: secret === post.secret })
    sql.exec('UPDATE posts SET content=? WHERE id=?', JSON.stringify(row), String(id))
    return {}
  }
}
