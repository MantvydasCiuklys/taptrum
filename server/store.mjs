import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes } from 'node:crypto'

// Every query for saved groups lives here. Rooms stay in memory and never
// depend on this file being present, writable or fast.
const hour = 60 * 60_000
export const nightGap = 6 * hour
export const keepUnused = 548 * 24 * hour
export const groupLimit = 20
export const memberLimit = 200
const nightsShown = 30

const migrations = [`
  CREATE TABLE groups (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL,
    created_at INTEGER NOT NULL, used_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX groups_owner ON groups (owner, used_at);
  CREATE TABLE members (
    id TEXT PRIMARY KEY, group_id TEXT NOT NULL REFERENCES groups ON DELETE CASCADE,
    name TEXT NOT NULL, avatar INTEGER NOT NULL, created_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX members_group ON members (group_id);
  CREATE TABLE devices (
    hash TEXT NOT NULL, group_id TEXT NOT NULL REFERENCES groups ON DELETE CASCADE,
    member_id TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
    PRIMARY KEY (hash, group_id)
  ) STRICT;
  CREATE INDEX devices_member ON devices (member_id);
  CREATE TABLE nights (
    id TEXT PRIMARY KEY, group_id TEXT NOT NULL REFERENCES groups ON DELETE CASCADE,
    started_at INTEGER NOT NULL, last_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX nights_group ON nights (group_id, last_at);
  CREATE TABLE results (
    id TEXT PRIMARY KEY, night_id TEXT NOT NULL REFERENCES nights ON DELETE CASCADE,
    game TEXT NOT NULL, played_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX results_night ON results (night_id);
  CREATE TABLE players (
    result_id TEXT NOT NULL REFERENCES results ON DELETE CASCADE,
    member_id TEXT NOT NULL REFERENCES members ON DELETE CASCADE,
    won INTEGER NOT NULL,
    PRIMARY KEY (result_id, member_id)
  ) STRICT;
  CREATE INDEX players_member ON players (member_id);
`]

const newId = () => randomBytes(12).toString('hex')
// A leaked database must not let anyone pose as somebody's phone.
const hash = device => createHash('sha256').update(device).digest('hex')

export function openStore(path) {
  const db = new DatabaseSync(path, { timeout: 2000 })
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON')

  // A transaction inside another joins it, and only the outer one commits.
  function transaction(run) {
    if (db.isTransaction) return run()
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = run()
      db.exec('COMMIT')
      return result
    } catch (error) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw error
    }
  }

  const { user_version: version } = db.prepare('PRAGMA user_version').get()
  if (Number(version) > migrations.length) throw Error('The database is newer than this server.')
  for (let next = Number(version); next < migrations.length; next++) {
    transaction(() => db.exec(migrations[next] + `PRAGMA user_version = ${next + 1}`))
  }

  const sql = Object.fromEntries(Object.entries({
    groups: 'SELECT id, name, used_at AS usedAt FROM groups WHERE owner = ? ORDER BY used_at DESC, rowid DESC',
    group: 'SELECT id, name FROM groups WHERE id = ? AND owner = ?',
    addGroup: 'INSERT INTO groups (id, owner, name, created_at, used_at) VALUES (?, ?, ?, ?, ?)',
    touch: 'UPDATE groups SET used_at = ? WHERE id = ?',
    renameGroup: 'UPDATE groups SET name = ? WHERE id = ? AND owner = ?',
    removeGroup: 'DELETE FROM groups WHERE id = ? AND owner = ?',
    prune: 'DELETE FROM groups WHERE used_at < ?',
    members: 'SELECT id, name, avatar FROM members WHERE group_id = ? ORDER BY name COLLATE NOCASE, created_at',
    countMembers: 'SELECT count(*) AS total FROM members WHERE group_id = ?',
    addMember: 'INSERT INTO members (id, group_id, name, avatar, created_at) VALUES (?, ?, ?, ?, ?)',
    removeMember: 'DELETE FROM members WHERE id = ?',
    removeIfEmpty: 'DELETE FROM members WHERE id = ? AND NOT EXISTS (SELECT 1 FROM players WHERE member_id = ?)',
    device: 'SELECT member_id AS id FROM devices WHERE hash = ? AND group_id = ?',
    bind: `INSERT INTO devices (hash, group_id, member_id) VALUES (?, ?, ?)
      ON CONFLICT (hash, group_id) DO UPDATE SET member_id = excluded.member_id`,
    unbind: 'DELETE FROM devices WHERE hash = ? AND group_id = ?',
    moveDevices: 'UPDATE devices SET member_id = ? WHERE member_id = ?',
    night: 'SELECT id, last_at AS lastAt FROM nights WHERE group_id = ? ORDER BY last_at DESC LIMIT 1',
    addNight: 'INSERT INTO nights (id, group_id, started_at, last_at) VALUES (?, ?, ?, ?)',
    extendNight: 'UPDATE nights SET last_at = max(last_at, ?) WHERE id = ?',
    addResult: 'INSERT OR IGNORE INTO results (id, night_id, game, played_at) VALUES (?, ?, ?, ?)',
    addPlayer: 'INSERT OR IGNORE INTO players (result_id, member_id, won) VALUES (?, ?, ?)',
    withdrawWin: 'UPDATE players SET won = 0 WHERE result_id = ? AND member_id = ?',
    removePlay: 'DELETE FROM players WHERE result_id = ? AND member_id = ?',
    movePlays: `INSERT INTO players (result_id, member_id, won) SELECT result_id, ?, won FROM players WHERE member_id = ?
      ON CONFLICT (result_id, member_id) DO UPDATE SET won = max(won, excluded.won)`,
    movePlay: `UPDATE OR IGNORE players SET member_id = ? WHERE result_id = ? AND member_id = ?`,
    nights: `SELECT id, started_at AS startedAt FROM nights WHERE group_id = ?
      AND EXISTS (SELECT 1 FROM results r JOIN players p ON p.result_id = r.id WHERE r.night_id = nights.id)
      ORDER BY last_at DESC LIMIT ?`,
    nightPlays: `SELECT r.id, r.game, p.member_id AS member, p.won, m.name FROM results r
      JOIN players p ON p.result_id = r.id JOIN members m ON m.id = p.member_id
      WHERE r.night_id = ? ORDER BY r.played_at, r.rowid, m.name COLLATE NOCASE`,
    standings: `SELECT m.id, m.name, m.avatar, count(p.result_id) AS games,
        coalesce(sum(p.won), 0) AS wins, count(DISTINCT r.night_id) AS nights
      FROM members m LEFT JOIN players p ON p.member_id = m.id LEFT JOIN results r ON r.id = p.result_id
      WHERE m.group_id = ? GROUP BY m.id ORDER BY wins DESC, games DESC, m.name COLLATE NOCASE`,
  }).map(([name, query]) => [name, db.prepare(query)]))

  const prune = (now = Date.now()) => Number(sql.prune.run(now - keepUnused).changes)

  return {
    prune,
    transaction,
    close: () => db.close(),
    groups: owner => sql.groups.all(owner),
    group: (id, owner) => sql.group.get(id, owner),
    createGroup(owner, name, now = Date.now()) {
      const id = newId()
      sql.addGroup.run(id, owner, name, now, now)
      return { id, name }
    },
    touch: (id, now = Date.now()) => { sql.touch.run(now, id) },
    deleteGroup: (id, owner) => Number(sql.removeGroup.run(id, owner).changes) > 0,
    members: group => sql.members.all(group),
    isFull: group => Number(sql.countMembers.get(group).total) >= memberLimit,
    addMember(group, { name, avatar }, now = Date.now()) {
      const id = newId()
      sql.addMember.run(id, group, name, avatar, now)
      return id
    },
    removeMember: id => { sql.removeMember.run(id) },
    removeIfEmpty: id => { sql.removeIfEmpty.run(id, id) },
    deviceMember: (device, group) => sql.device.get(hash(device), group)?.id,
    bindDevice: (device, group, member) => { sql.bind.run(hash(device), group, member) },
    forgetDevice: (device, group) => { sql.unbind.run(hash(device), group) },
    merge: (from, into) => transaction(() => {
      sql.movePlays.run(into, from)
      sql.moveDevices.run(into, from)
      sql.removeMember.run(from)
    }),
    // Repeating a result is harmless: the game's own ID is its key.
    record: (group, { id, game, at, players }) => transaction(() => {
      const last = sql.night.get(group)
      let night = last?.id
      if (!last || at - Number(last.lastAt) >= nightGap) {
        night = newId()
        sql.addNight.run(night, group, at, at)
      } else sql.extendNight.run(at, night)
      sql.addResult.run(id, night, game, at)
      for (const { member, won } of players) sql.addPlayer.run(id, member, won ? 1 : 0)
      sql.touch.run(Date.now(), group)
    }),
    withdrawWins: (result, members) => transaction(() => {
      for (const id of members) sql.withdrawWin.run(result, id)
    }),
    standings: group => sql.standings.all(group),
    renameGroup: (id, owner, name) => { sql.renameGroup.run(name, id, owner) },
    reassign: (results, from, into) => transaction(() => {
      for (const id of results) sql.movePlay.run(into, id, from)
    }),
    forgetPlays: (results, member) => transaction(() => {
      for (const id of results) sql.removePlay.run(id, member)
    }),
    nights: (group, limit = nightsShown) => sql.nights.all(group, limit).map(({ id, startedAt }) => {
      const games = new Map(), people = new Map()
      for (const play of sql.nightPlays.all(id)) {
        const game = games.get(play.id) ?? { game: play.game, winners: [] }
        games.set(play.id, game)
        const person = people.get(play.member) ?? { name: play.name, wins: 0 }
        people.set(play.member, person)
        if (!play.won) continue
        game.winners.push(play.name)
        person.wins++
      }
      const played = [...people.values()].sort((a, b) => b.wins - a.wins)
      return { id, startedAt, people: played, games: [...games.values()] }
    }).filter(night => night.games.length),
  }
}
