export function setup(sql) {
  sql.exec(`
 PRAGMA foreign_keys = ON;
 CREATE TABLE IF NOT EXISTS listings(
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
  data TEXT NOT NULL, image INTEGER NOT NULL, closed INTEGER, reserved TEXT
 );
 CREATE INDEX IF NOT EXISTS active_list ON listings(closed,created DESC);
 CREATE INDEX IF NOT EXISTS maker_list ON listings(owner,created DESC);
 CREATE TABLE IF NOT EXISTS photos(listing TEXT PRIMARY KEY REFERENCES listings(id) ON DELETE CASCADE, jpeg BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS conversations(
  id TEXT PRIMARY KEY, listing TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  peer TEXT NOT NULL, owner TEXT NOT NULL, changed INTEGER NOT NULL, seenOwner INTEGER DEFAULT 0,
  seenPeer INTEGER DEFAULT 0, UNIQUE(listing,peer)
 );
 CREATE INDEX IF NOT EXISTS by_peer ON conversations(peer,changed DESC);
 CREATE INDEX IF NOT EXISTS by_author ON conversations(owner,changed DESC);
 CREATE TABLE IF NOT EXISTS messages(
  id INTEGER PRIMARY KEY AUTOINCREMENT, thread TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender TEXT NOT NULL, body TEXT NOT NULL, sent INTEGER NOT NULL
 );
 CREATE INDEX IF NOT EXISTS by_thread ON messages(thread,id);
 CREATE TABLE IF NOT EXISTS reports(
  id TEXT PRIMARY KEY, target TEXT NOT NULL, reporter TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL,
  UNIQUE(target,reporter)
 );
 CREATE TABLE IF NOT EXISTS blocks(owner TEXT NOT NULL,peer TEXT NOT NULL,PRIMARY KEY(owner,peer));
 CREATE TABLE IF NOT EXISTS throttles(bucket TEXT PRIMARY KEY,n INTEGER NOT NULL,expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS by_expiry ON throttles(expires);
 CREATE TABLE IF NOT EXISTS handoffs(id TEXT PRIMARY KEY, listing TEXT, completed INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tickets(
  id TEXT PRIMARY KEY, owner TEXT NOT NULL, message TEXT NOT NULL, email TEXT,
  created INTEGER NOT NULL, resolved INTEGER
 );
 CREATE INDEX IF NOT EXISTS open_tickets ON tickets(resolved,created);
 CREATE INDEX IF NOT EXISTS tickets_by_owner ON tickets(owner);
 `)
}
