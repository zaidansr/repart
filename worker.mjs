import { LegacyBoard } from './server/v1.mjs'
import { Exchange } from './server/board.mjs'
import { api } from './server/api.mjs'
export { Presence } from './server/presence.mjs'
export { Chat } from './server/chat.mjs'

export default { fetch: api }

// Retain the original class name, binding and object ID across the rollout.
// Legacy public replies are never exposed as private messages.
export class Board extends LegacyBoard {
  constructor(ctx, env) {
    super(ctx, env)
    this.exchange = new Exchange(ctx)
  }
  async handle(request) {
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 86400000)
    return this.exchange.dispatch(request)
  }
  image(id) {
    return this.exchange.photo(id)
  }
  redeemChat(ticket) {
    return this.exchange.redeemChat(ticket)
  }
  async alarm() {
    this.exchange.cleanup(Date.now())
    this.sql.exec('DELETE FROM posts WHERE created<=?', Date.now() - 30 * 86400000)
    this.sql.exec('DELETE FROM limits WHERE expires<=?', Date.now())
    if (
      this.sql.exec('SELECT 1 FROM listings LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM reports LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM tickets LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM sessions LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM chat_tickets LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM handoffs LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM posts LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM throttles LIMIT 1').toArray().length ||
      this.sql.exec('SELECT 1 FROM limits LIMIT 1').toArray().length
    )
      await this.ctx.storage.setAlarm(Date.now() + 86400000)
  }
}
