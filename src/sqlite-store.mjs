import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

// Compatibility adapter: keep existing application collections and persist changed
// records transactionally. One application process owns this database.
export function openSqliteStore(path, legacyPath, blank) {
  const { DatabaseSync } = require('node:sqlite');
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const sql = new DatabaseSync(path);
  sql.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS app_records (collection TEXT NOT NULL, position INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload)), PRIMARY KEY(collection,position)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);`);
  const upsert = sql.prepare('INSERT INTO app_records VALUES (?,?,?) ON CONFLICT(collection,position) DO UPDATE SET payload=excluded.payload');
  const remove = sql.prepare('DELETE FROM app_records WHERE collection=? AND position>=?');
  const current = blank();
  const previous = new Map(Object.keys(current).map(k=>[k,[]]));
  for (const r of sql.prepare('SELECT collection,position,payload FROM app_records ORDER BY collection,position').all()) {
    if (!Object.hasOwn(current,r.collection)) continue;
    if (r.position !== current[r.collection].length) throw new Error('SQLite record sequence invalid');
    current[r.collection].push(JSON.parse(r.payload)); previous.get(r.collection).push(r.payload);
  }
  function save(data) {
    const next = new Map();
    sql.exec('BEGIN IMMEDIATE');
    try {
      for (const [k,old] of previous) {
        if (!Array.isArray(data[k])) throw new Error(`Invalid collection: ${k}`);
        const rows = data[k].map(row=>JSON.stringify(row));
        for (let i=0;i<rows.length;i++) if(rows[i]!==old[i]) upsert.run(k,i,rows[i]);
        if(rows.length<old.length) remove.run(k,rows.length);
        next.set(k,rows);
      }
      sql.prepare("INSERT OR IGNORE INTO app_meta VALUES ('initialized','1')").run();
      sql.exec('COMMIT');
      for(const [k,v] of next) previous.set(k,v);
    } catch(e) { sql.exec('ROLLBACK'); throw e; }
  }
  if (!sql.prepare("SELECT value FROM app_meta WHERE key='initialized'").get()) {
    if (existsSync(legacyPath)) {
      const old = JSON.parse(readFileSync(legacyPath,'utf8'));
      if(!old || typeof old!=='object' || Array.isArray(old)) throw new Error('Invalid legacy database');
      for(const k of Object.keys(current)) if(Object.hasOwn(old,k)) {
        if(!Array.isArray(old[k])) throw new Error(`Invalid legacy collection: ${k}`);
        current[k]=old[k];
      }
    }
    save(current);
  }
  return { data:current, save, close:()=>sql.close() };
}
