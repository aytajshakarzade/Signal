// Signal Studio 4.0 — sync engine.
// One in-process queue for every social sync (manual, initial, scheduled,
// recovery). It limits concurrency, spaces requests per platform, retries
// transient provider failures with exponential backoff, and recovers jobs that
// were interrupted by a restart. The provider calls themselves live in
// src/v3/providers.mjs; this module only decides *when* they run.

const DEFAULTS = {
  concurrency: 2,             // parallel syncs across all accounts
  platformGapMs: 1500,        // minimum gap between two syncs on the same platform
  maxAttempts: 3,             // provider-level transient errors (429/5xx/network)
  backoffBaseMs: 2000,
  intervalHours: 12,          // scheduled sync cadence per connection
  tickMs: 10 * 60 * 1000,     // scheduler wake-up
  scheduledLimit: 50
};
const RETRYABLE = new Set(['provider_rate_limited', 'provider_unreachable', 'provider_error']);

export function createSyncEngine({ db, persist, runSync, providers, now = () => new Date().toISOString(), randomId, log = console, options = {}, sleep = ms => new Promise(r => setTimeout(r, ms)) }) {
  const cfg = { ...DEFAULTS, ...options };
  const queue = [];               // { job, connection, opts }
  let active = 0;
  const lastStart = new Map();    // platform → timestamp
  let timer = null;

  const inFlight = connectionId => db().syncJobs.some(j => j.connectionId === connectionId && ['queued', 'running', 'retrying'].includes(j.status));

  function createJob(connection, { limit, from = '', to = '', reason = 'manual', userId }) {
    const job = { id: randomId(), connectionId: connection.id, workspaceId: connection.workspaceId, userId: userId || connection.userId, platform: connection.platform, reason, status: 'queued', requested: limit, from, to, fetched: 0, imported: 0, updated: 0, progress: 0, attempts: 0, createdAt: now() };
    db().syncJobs.push(job);
    return job;
  }

  function enqueue(job, connection, opts) {
    queue.push({ job, connection, opts });
    persist();
    setImmediate(pump);
    return job;
  }

  // Convenience used by OAuth callback, scheduler and recovery.
  function request(connection, { limit = cfg.scheduledLimit, reason = 'manual', from = '', to = '', userId } = {}) {
    if (providers[connection.platform]?.contentSupport !== 'supported') return null;
    if (connection.status !== 'connected' || inFlight(connection.id)) return null;
    const job = createJob(connection, { limit, from, to, reason, userId });
    return enqueue(job, connection, { limit, from, to });
  }

  async function execute(entry) {
    const { job, connection, opts } = entry;
    const startAt = Math.max(Date.now(), (lastStart.get(connection.platform) || 0) + cfg.platformGapMs);
    lastStart.set(connection.platform, startAt); // reserve the slot before awaiting
    const gap = startAt - Date.now();
    if (gap > 0) await sleep(gap);
    for (;;) {
      job.attempts = (job.attempts || 0) + 1;
      await runSync(job, connection, opts);
      if (job.status !== 'failed' || !RETRYABLE.has(job.error) || job.attempts >= cfg.maxAttempts) break;
      const wait = cfg.backoffBaseMs * 2 ** (job.attempts - 1);
      Object.assign(job, { status: 'retrying', nextAttemptAt: new Date(Date.now() + wait).toISOString() });
      persist();
      await sleep(wait);
    }
  }

  function pump() {
    while (active < cfg.concurrency && queue.length) {
      const entry = queue.shift();
      active++;
      execute(entry).catch(error => { Object.assign(entry.job,{status:'failed',error:'sync_crashed',finishedAt:now()}); persist(); log.error?.('Sync job crashed:', error?.code || 'error'); })
        .finally(() => { active--; setImmediate(pump); });
    }
  }

  // Jobs that were queued/running when the process stopped are marked
  // "interrupted" and re-queued once (never duplicated).
  function recover() {
    let resumed = 0;
    let changed = false;
    for (const job of db().syncJobs.filter(j => ['queued', 'running', 'retrying'].includes(j.status))) {
      changed = true;
      Object.assign(job, { status: 'interrupted', finishedAt: now(), error: 'process_restarted' });
      const connection = db().socialConnections.find(c => c.id === job.connectionId);
      if (connection && connection.status === 'connected' && !inFlight(connection.id)) {
        const next = createJob(connection, { limit: job.requested || cfg.scheduledLimit, from: job.from, to: job.to, reason: 'recovery', userId: job.userId });
        next.recoveredFrom = job.id;
        queue.push({ job: next, connection, opts: { limit: next.requested, from: next.from, to: next.to } });
        resumed++;
      }
    }
    if (changed) persist();
    if (resumed) setImmediate(pump);
    return resumed;
  }

  // Connections whose last sync is older than the interval get a scheduled job.
  function due(at = Date.now()) {
    const cutoff = at - cfg.intervalHours * 3600 * 1000;
    return db().socialConnections.filter(c => c.status === 'connected' && c.autoSync !== false
      && providers[c.platform]?.contentSupport === 'supported'
      && (!c.lastSyncAt || Date.parse(c.lastSyncAt) < cutoff) && !inFlight(c.id));
  }
  function tick() {
    let started = 0;
    for (const c of due()) if (request(c, { reason: 'scheduled', limit: c.syncLimit || cfg.scheduledLimit })) started++;
    return started;
  }
  function start() {
    if (timer) return;
    timer = setInterval(() => { try { tick(); } catch (error) { log.error?.('Scheduler tick failed:', error?.message || error); } }, cfg.tickMs);
    timer.unref?.();
  }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  const idle = () => active === 0 && queue.length === 0;

  return { request, enqueue, createJob, recover, tick, due, start, stop, idle, inFlight, config: cfg, stats: () => ({ active, queued: queue.length }) };
}
