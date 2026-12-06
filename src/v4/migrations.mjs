// Signal Studio 4.0 — data migrations.
// The store (SQLite app_records or the JSON file) keeps one array per
// collection. Migrations run once at start-up, in order, and are recorded in
// the `schemaMigrations` collection so they are never applied twice. They only
// add or backfill data; nothing existing is deleted.

export const V4_COLLECTIONS = ['accountSnapshots', 'aiRecommendations', 'aiBriefs', 'publishingJobs', 'notifications', 'mimoActions', 'schemaMigrations', 'userProfiles'];

export const MIGRATIONS = [
  {
    id: '2026-12-01-v4-collections',
    description: 'Create 4.0 collections (snapshots, recommendations, briefs, publishing, notifications, agent actions, onboarding profiles).',
    up(db) { for (const key of V4_COLLECTIONS) if (!Array.isArray(db[key])) db[key] = []; }
  },
  {
    id: '2026-12-02-sync-job-fields',
    description: 'Backfill reason/attempts/platform on existing sync jobs so sync history renders consistently.',
    up(db) {
      for (const job of db.syncJobs || []) {
        if (!job.reason) job.reason = 'manual';
        if (job.attempts === undefined) job.attempts = job.status === 'queued' ? 0 : 1;
        if (!job.platform) job.platform = (db.socialConnections || []).find(c => c.id === job.connectionId)?.platform || '';
      }
    }
  },
  {
    id: '2026-12-03-calendar-publishing-fields',
    description: 'Calendar items gain a publishing state (planned → ready → published) without changing their status values.',
    up(db) { for (const item of db.calendar || []) if (!item.publishState) item.publishState = item.status === 'published' ? 'published' : 'planned'; }
  },
  {
    id: '2026-12-04-connection-sync-settings',
    description: 'Social connections get auto-sync on by default and a per-connection scheduled sync size.',
    up(db) { for (const c of db.socialConnections || []) { if (c.autoSync === undefined) c.autoSync = true; if (!c.syncLimit) c.syncLimit = 50; } }
  }
];

export function runMigrations(db, { persist, log = console, now = () => new Date().toISOString() } = {}) {
  if (!Array.isArray(db.schemaMigrations)) db.schemaMigrations = [];
  const done = new Set(db.schemaMigrations.map(m => m.id));
  const applied = [];
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    m.up(db);
    db.schemaMigrations.push({ id: m.id, description: m.description, appliedAt: now() });
    applied.push(m.id);
  }
  if (applied.length) { persist?.(); log.log?.(`Migrations applied: ${applied.join(', ')}`); }
  return applied;
}
