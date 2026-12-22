// Signal Studio 4.0 — unit tests for the sync engine, migrations, AI provider
// router, insight layer and agent intent detection.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSyncEngine } from '../src/v4/sync-engine.mjs';
import { runMigrations, MIGRATIONS, V4_COLLECTIONS } from '../src/v4/migrations.mjs';
import { createAiRouter } from '../src/ai/providers.mjs';
import { sufficiency, periodComparison, recommendationBasis, dailyBrief, followerGrowth, fingerprint, initialAnalysis } from '../src/v4/insights.mjs';
import { detectIntent } from '../src/v4/agent.mjs';

let n = 0; const id = () => `id${++n}`;
const providers = { youtube: { contentSupport: 'supported' }, linkedin: { contentSupport: 'approval_required' } };
const idle = engine => new Promise(ok => { const t = setInterval(() => { if (engine.idle()) { clearInterval(t); ok(); } }, 5); });

test('sync engine retries transient provider errors with backoff, not permanent ones', async () => {
  const data = { syncJobs: [], socialConnections: [{ id: 'c1', platform: 'youtube', status: 'connected', workspaceId: 'w', userId: 'u' }] };
  let calls = 0; const waits = [];
  const runSync = async job => { calls++; if (calls < 3) Object.assign(job, { status: 'failed', error: 'provider_rate_limited' }); else Object.assign(job, { status: 'done' }); };
  const engine = createSyncEngine({ db: () => data, persist: () => {}, runSync, providers, randomId: id, sleep: async ms => { waits.push(ms); }, options: { platformGapMs: 0, backoffBaseMs: 100 } });
  const job = engine.request(data.socialConnections[0], { reason: 'manual', limit: 10 });
  await idle(engine);
  assert.equal(job.status, 'done'); assert.equal(job.attempts, 3); assert.deepEqual(waits, [100, 200]);
  let permanent = 0;
  const engine2 = createSyncEngine({ db: () => data, persist: () => {}, runSync: async j => { permanent++; Object.assign(j, { status: 'failed', error: 'reauth_required' }); }, providers, randomId: id, sleep: async () => {}, options: { platformGapMs: 0 } });
  engine2.request(data.socialConnections[0], { limit: 5 }); await idle(engine2);
  assert.equal(permanent, 1);
});

test('sync engine refuses duplicates, skips unsupported platforms and recovers interrupted jobs once', async () => {
  const data = { syncJobs: [{ id: 'old', connectionId: 'c1', status: 'running', requested: 30 }], socialConnections: [{ id: 'c1', platform: 'youtube', status: 'connected', workspaceId: 'w' }, { id: 'c2', platform: 'linkedin', status: 'connected', workspaceId: 'w' }] };
  const ran = [];
  const engine = createSyncEngine({ db: () => data, persist: () => {}, runSync: async job => { ran.push(job.reason); job.status = 'done'; }, providers, randomId: id, sleep: async () => {}, options: { platformGapMs: 0 } });
  assert.equal(engine.request(data.socialConnections[1]), null, 'LinkedIn content sync needs approval');
  assert.equal(engine.recover(), 1);
  assert.equal(data.syncJobs.find(j => j.id === 'old').status, 'interrupted');
  assert.equal(engine.request(data.socialConnections[0]), null, 'no second job while one is queued');
  await idle(engine);
  assert.deepEqual(ran, ['recovery']);
  assert.equal(engine.recover(), 0, 'nothing left to recover');
});

test('scheduler picks only stale, connected, auto-sync connections', () => {
  const now = Date.now();
  const data = { syncJobs: [], socialConnections: [
    { id: 'fresh', platform: 'youtube', status: 'connected', lastSyncAt: new Date(now - 3600e3).toISOString() },
    { id: 'stale', platform: 'youtube', status: 'connected', lastSyncAt: new Date(now - 13 * 3600e3).toISOString() },
    { id: 'never', platform: 'youtube', status: 'connected' },
    { id: 'off', platform: 'youtube', status: 'connected', autoSync: false },
    { id: 'expired', platform: 'youtube', status: 'expired' }
  ] };
  const engine = createSyncEngine({ db: () => data, persist: () => {}, runSync: async () => {}, providers, randomId: id, options: { intervalHours: 12 } });
  assert.deepEqual(engine.due(now).map(c => c.id), ['stale', 'never']);
});

test('migrations are idempotent and only add data', () => {
  const db = { syncJobs: [{ id: 'j', connectionId: 'c', status: 'done' }], socialConnections: [{ id: 'c', platform: 'youtube' }], calendar: [{ id: 'k', status: 'published' }, { id: 'l', status: 'draft' }] };
  const first = runMigrations(db, { persist: () => {}, log: {} });
  assert.equal(first.length, MIGRATIONS.length);
  for (const k of V4_COLLECTIONS) assert.ok(Array.isArray(db[k]));
  assert.equal(db.syncJobs[0].reason, 'manual'); assert.equal(db.syncJobs[0].platform, 'youtube');
  assert.equal(db.calendar[0].publishState, 'published'); assert.equal(db.calendar[1].publishState, 'planned');
  assert.equal(db.socialConnections[0].autoSync, true);
  assert.deepEqual(runMigrations(db, { persist: () => {}, log: {} }), []);
});

test('AI router: groq by default, OpenAI-compatible fallback only on retryable errors', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push(url); if (url.startsWith('https://groq')) return { ok: false, status: 503, json: async () => ({}) }; return { ok: true, status: 200, json: async () => ({ model: 'm2', choices: [{ message: { content: '{"a":1}' } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) }; };
  const router = createAiRouter({ env: { GROQ_API_KEY: 'k', GROQ_BASE_URL: 'https://groq/v1', AI_FALLBACK_PROVIDER: 'openai_compatible', AI_BASE_URL: 'https://other/v1', AI_API_KEY: 'k2', AI_MODEL: 'm2' }, fetchImpl });
  assert.equal(router.primary, 'groq'); assert.equal(router.fallback, 'openai_compatible');
  const r = await router.chat({ messages: [], json: true });
  assert.deepEqual(r.parsed, { a: 1 }); assert.equal(calls.length, 2);
  const none = createAiRouter({ env: {}, fetchImpl });
  assert.equal(none.configured, false);
  await assert.rejects(none.chat({ messages: [] }), /əlçatan deyil/);
});

const item = (i, extra = {}) => ({ id: `m${i}`, platform: 'Instagram', source: 'csv:Instagram', publishedAt: new Date(Date.now() - i * 86400000).toISOString(), title: i % 2 ? `Niyə? #edu ${i}` : `Vlog ${i}`, views: 1000, likes: i % 2 ? 120 : 20, comments: 5, shares: 1, saves: 1, metricAvailability: { views: true, likes: true, comments: true, shares: true, saves: true }, details: { caption: i % 2 ? `Niyə? #edu ${i}` : `Vlog ${i}`, durationSeconds: i % 2 ? 30 : 400 }, ...extra });

test('insights: sufficiency levels, honest insufficient states, per-platform comparison', () => {
  assert.equal(sufficiency(2).level, 'insufficient'); assert.equal(sufficiency(12).level, 'medium'); assert.equal(sufficiency(40).level, 'high');
  assert.equal(recommendationBasis([item(1)]).status, 'insufficient');
  assert.equal(initialAnalysis([item(1)]).status, 'insufficient');
  const items = Array.from({ length: 20 }, (_, i) => item(i + 1)).concat([{ ...item(2), id: 'tt', platform: 'TikTok' }]);
  const cmp = periodComparison(items, { period: 'week' });
  assert.deepEqual(cmp.platforms.map(p => p.platform), ['Instagram', 'TikTok']);
  const basis = recommendationBasis(items);
  assert.equal(basis.status, 'ok'); assert.ok(basis.best.format); assert.ok(basis.examples.length);
  const brief = dailyBrief({ items, calendar: [], connections: [{ id: 'c', platform: 'instagram', status: 'expired', name: 'x' }], syncJobs: [] });
  assert.ok(brief.items.some(x => x.type === 'sync_problem'));
  assert.ok(brief.items.some(x => x.type === 'performance'));
  assert.ok(dailyBrief({}).items.some(x => x.type === 'no_data'));
});

test('insights: fingerprint changes with data; follower growth ignores missing counts', () => {
  const first = item(1);
  const a = fingerprint({ items: [first] }), b = fingerprint({ items: [first, item(2)] });
  assert.notEqual(a, b); assert.equal(a, fingerprint({ items: [{ ...first }] }));
  for (const change of [{comments:999}, {saves:99}, {shares:100}, {publishedAt:'2026-01-02'}, {title:'Changed'}, {interactions:42}]) {
    assert.notEqual(a, fingerprint({items:[{...first,...change}]}));
  }
  const g = followerGrowth([{ connectionId: 'c', platform: 'youtube', capturedAt: new Date(Date.now() - 5 * 86400000).toISOString(), followers: 100 }, { connectionId: 'c', platform: 'youtube', capturedAt: new Date().toISOString(), followers: 130 }, { connectionId: 'd', platform: 'tiktok', capturedAt: new Date().toISOString(), followers: null }]);
  assert.equal(g.length, 1); assert.equal(g[0].change, 30);
});

test('agent intent detection (AZ/EN/RU); "why/how" questions stay conversational', () => {
  assert.equal(detectIntent('Həftəlik kontent planı hazırla').tool, 'content_plan');
  assert.equal(detectIntent('Make a monthly content plan').options.period, 'month');
  assert.equal(detectIntent('Сделай отчёт за месяц').tool, 'build_report');
  assert.equal(detectIntent('Reels üçün ssenari yaz').tool, 'write_script');
  assert.equal(detectIntent('Ən zəif paylaşımlarım hansılardır').tool, 'weak_content');
  assert.equal(detectIntent('Niyə bu video zəif oldu?'), null);
  assert.equal(detectIntent('salam'), null);
});

test('draft feedback verifies source quotes and drops unrelated tips and fabricated numeric claims', async () => {
  const {draftFeedback} = await import('../src/v4/evidence.mjs');
  const draft = 'CV-ni necə hazırlayırsan? Öz layihələrindən nümunə göstər.';
  const edits = [
    {before:'Başqa mətn',after:'Başqa cümlə',why:'Sınaq'},
    {before:'CV-ni',after:'90% uğurlu CV',why:'Yeni rəqəm'},
    {before:'CV-ni necə hazırlayırsan?',after:'CV-də layihələrini necə göstərirsən?',why:'Mövzunu ilk cümlədə dəqiqləşdirir.'}
  ];
  const {recommendations: answer, engine} = draftFeedback(draft,'az',edits,[]);
  assert.equal(engine,'groq');
  assert.equal(answer.length,1);
  assert.match(answer[0],/CV-ni necə hazırlayırsan.*→.*CV-də layihələrini/);
  assert.match(draftFeedback(draft,'az',[],[]).recommendations[0],/CV-ni necə hazırlayırsan/);
});

test('superficial changes and invented corrections fall back to a labelled structural review', async () => {
  const {draftFeedback} = await import('../src/v4/evidence.mjs');
  const before = 'CV-ni göndərməzdən əvvəl nəyi yoxlayırsan?';
  for (const [after,why] of [
    ['CV-ni göndərmədən əvvəl nəyi yoxlayırsan?', 'Fikri sadələşdirir.'],
    ['CV-ni göndərməzdən əvvəl nəyi yoxlayırsan?!', 'Sualı vurğulayır.'],
    ['CV-ni göndərməzdən əvvəl nəyi mütləq yoxlayırsan?', 'Vurğu yaradır.'],
    ['CV-də nəyi yoxlamaq lazımdır?', 'Yazım səhvini düzəltdik.'],
    ['CV-də nəyi yoxlamaq lazımdır?', 'Baxışlar 90% artacaq.']
  ]) {
    const answer = draftFeedback(before,'az',[{before,after,why}],[]);
    assert.equal(answer.engine,'rule_based');
    assert.doesNotMatch(answer.recommendations[0], /→/);
  }
});
