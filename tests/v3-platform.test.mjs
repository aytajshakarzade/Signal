// Signal Studio 3.0 — workspace isolation, RBAC, OAuth state handling, content
// analytics, Mimo context/guided flow, references and reports. Runs against a
// real server process with no external credentials; provider calls that need
// real credentials are asserted to fail honestly (no fake success).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

let child, origin, tempDir, logs = '';
async function freePort() { const s = createServer(); await new Promise((ok, no) => s.once('error', no).listen(0, '127.0.0.1', ok)); const p = s.address().port; await new Promise(ok => s.close(ok)); return p; }
async function call(path, { method = 'GET', body, cookie, headers = {}, raw, redirect = 'follow' } = {}) {
  const init = { method, redirect, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers } };
  if (body !== undefined) init.body = JSON.stringify(body); if (raw !== undefined) init.body = raw;
  const response = await fetch(`${origin}${path}`, init);
  const payload = await response.json().catch(() => ({}));
  return { response, payload };
}
async function register(username, profileType = 'creator') {
  const { response, payload } = await call('/api/auth/register', { method: 'POST', body: { name: `User ${username}`, username, password: 'validpassword1', profileType } });
  assert.equal(response.status, 201, JSON.stringify(payload));
  return response.headers.get('set-cookie').split(';')[0];
}
async function importCsv(cookie, rows, headers = {}) {
  const { response, payload } = await call('/api/metrics/import', { method: 'POST', cookie, headers, body: { items: rows } });
  assert.equal(response.status, 201, JSON.stringify(payload));
}
const day = n => new Date(Date.UTC(2026, 9, 1 + n, 15)).toISOString();
const sampleRows = Array.from({ length: 24 }, (_, i) => ({
  publishedAt: day(i), platform: 'Instagram', title: i % 3 === 0 ? `Niyə təqaüd müraciətləri rədd olunur? #təqaüd #scholarship ${i}` : i % 3 === 1 ? `5 addımda CV hazırla #karyera ${i}` : `Bir gün mən Bakıda ${i}`,
  views: 1000 + i * 150, likes: 50 + (i % 3 === 0 ? 90 : 10) + i, comments: 5 + (i % 4), shares: 2, saves: 3
}));

before(async () => {
  const port = await freePort(); origin = `http://127.0.0.1:${port}`;
  tempDir = mkdtempSync(join(tmpdir(), 'signal-v3-test-'));
  child = spawn(process.execPath, [resolve('src/server.mjs')], { cwd: resolve('.'), env: { ...process.env, SIGNAL_STUDIO_SKIP_DOTENV: 'true', PORT: String(port), BASE_URL: origin, NODE_ENV: 'test', SOCIAL_OAUTH_ENABLED: 'true', RESEND_API_KEY: '', EMAIL_FROM: '', GMAIL_USER: '', GMAIL_APP_PASSWORD: '', SUPABASE_URL: '', SUPABASE_SECRET_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '', APIFY_API_TOKEN: '', GROQ_API_KEY: '', STRIPE_SECRET_KEY: '', STRIPE_PRICE_GO: '', STRIPE_PRICE_PRO: '', STRIPE_WEBHOOK_SECRET: '', GOOGLE_CLIENT_ID: 'test-google-client.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'test-google-secret', INSTAGRAM_CLIENT_ID: '', INSTAGRAM_CLIENT_SECRET: '', TIKTOK_CLIENT_KEY: '', TIKTOK_CLIENT_SECRET: '', FACEBOOK_APP_ID: '', FACEBOOK_APP_SECRET: '', LINKEDIN_CLIENT_ID: '', LINKEDIN_CLIENT_SECRET: '', TOKEN_ENCRYPTION_KEY: 'a'.repeat(64), SIGNAL_TEST_RELAX_RATE_LIMITS: 'true', SUPER_ADMIN_USERNAMES: 'rootadmin', DATA_FILE: join(tempDir, 'app-data.json') }, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', d => { logs += d; }); child.stderr.on('data', d => { logs += d; });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(`${origin}/api/health`)).ok) return; } catch {} await new Promise(ok => setTimeout(ok, 80)); }
  throw new Error(`server did not start\n${logs}`);
});
after(async () => { if (child?.exitCode === null) { child.kill('SIGTERM'); await new Promise(ok => child.once('exit', ok)); } if (tempDir) rmSync(tempDir, { recursive: true, force: true }); });

test('health exposes 3.0 version and OAuth configuration flags without secrets', async () => {
  const { payload } = await call('/api/health');
  assert.equal(payload.version, '5.1.0'); // 4.0 release (build name stays stable for Render health checks)
  assert.equal(payload.oauthProvidersConfigured.youtube, true);
  assert.equal(payload.oauthProvidersConfigured.instagram, false);
  assert.equal(JSON.stringify(payload).includes('test-google-secret'), false);
});

test('account type persists from registration into workspace bootstrap and dashboards', async () => {
  const creator = await register('creatorone', 'creator');
  const agency = await register('agencyone', 'agency');
  const a = await call('/api/v3/bootstrap', { cookie: creator });
  assert.equal(a.payload.workspace.accountType, 'individual'); assert.equal(a.payload.role, 'owner');
  const b = await call('/api/v3/bootstrap', { cookie: agency });
  assert.equal(b.payload.workspace.accountType, 'agency'); assert.equal(b.payload.workspace.isTeam, true);
  const me = await call('/api/me', { cookie: agency });
  assert.equal(me.payload.user.accountType, 'agency');
  const reportCreator = await call('/api/v3/reports/overview', { cookie: creator });
  assert.equal(reportCreator.payload.team, false); assert.equal(reportCreator.payload.members, undefined);
  const reportAgency = await call('/api/v3/reports/overview', { cookie: agency });
  assert.equal(reportAgency.payload.team, true); assert.ok(Array.isArray(reportAgency.payload.members));
  const noAuth = await call('/api/v3/bootstrap'); assert.equal(noAuth.response.status, 401);
});

test('content analytics are computed from real rows, per platform, with unavailable metrics flagged', async () => {
  const cookie = await register('analyst', 'creator');
  await importCsv(cookie, sampleRows);
  await importCsv(cookie, [{ publishedAt: day(2), platform: 'TikTok', title: 'tt video', views: 500, likes: 20, comments: 1 }]);
  const sources = await call('/api/v3/content/sources', { cookie });
  const key = sources.payload.items.find(s => s.key === 'csv:Instagram').key;
  const r15 = await call(`/api/v3/analytics/content?source=${encodeURIComponent(key)}&limit=15`, { cookie });
  assert.equal(r15.payload.selection.selected, 15);
  const ig = r15.payload.analytics.byPlatform.Instagram;
  assert.equal(ig.sampleSize, 15);
  assert.equal(r15.payload.analytics.platforms.join(','), 'Instagram', 'other platforms must not be merged into this metric set');
  const expectedViews = sampleRows.slice(-15).reduce((s, r) => s + r.views, 0);
  assert.equal(ig.totals.views, expectedViews, 'totals are summed from stored rows');
  assert.ok(ig.top.length > 0 && ig.hooks.some(h => h.key === 'question'));
  const r10 = await call(`/api/v3/analytics/content?source=${encodeURIComponent(key)}&limit=10&from=2026-10-20`, { cookie });
  assert.ok(r10.payload.analytics.byPlatform.Instagram.sampleSize <= 10);
  const tt = await call(`/api/v3/analytics/content?source=csv%3ATikTok&limit=50`, { cookie });
  assert.equal(tt.payload.analytics.byPlatform.TikTok.availability.shares, 0, 'missing shares are unavailable, not zero');
  assert.ok(tt.payload.analytics.byPlatform.TikTok.notes.includes('shares_unavailable'));
});

test('forecast uses own history, reports confidence and refuses when data is insufficient', async () => {
  const cookie = await register('forecaster', 'creator');
  const none = await call('/api/v3/lab/forecast', { method: 'POST', cookie, body: { platform: 'Instagram', text: 'Niyə bu vacibdir?' } });
  assert.equal(none.payload.forecast.status, 'insufficient_data'); assert.equal(none.payload.forecast.estimate, null);
  await importCsv(cookie, sampleRows);
  const ok = await call('/api/v3/lab/forecast', { method: 'POST', cookie, body: { platform: 'Instagram', text: 'Niyə təqaüd müraciətləri rədd olunur? #təqaüd' } });
  assert.equal(ok.payload.forecast.status, 'estimated');
  assert.ok(['very_low', 'low', 'medium'].includes(ok.payload.forecast.confidence));
  assert.equal(ok.payload.forecast.guaranteed, false);
  assert.ok(ok.payload.forecast.estimate.views.expected > 0);
  assert.ok(ok.payload.forecast.factors.some(f => f.factor === 'hook_type'));
});

test('Mimo context, guided questions skip known answers and AI is never faked', async () => {
  const cookie = await register('mimouser', 'creator');
  await importCsv(cookie, sampleRows);
  const ctx = await call('/api/v3/mimo/contexts', { method: 'POST', cookie, body: { source: 'csv:Instagram', limit: 20, origin: 'connections' } });
  assert.equal(ctx.response.status, 201); assert.equal(ctx.payload.context.itemCount, 20);
  const g1 = await call('/api/v3/mimo/guided', { method: 'POST', cookie, body: { contextId: ctx.payload.context.id } });
  assert.equal(g1.payload.step, 'goal', 'account and history usage are already known from the context');
  let g = g1;
  for (const [step, value] of [['goal', 'engagement'], ['topic', 'təqaüd'], ['format', 'short_video']]) {
    assert.equal(g.payload.step, step);
    g = await call('/api/v3/mimo/guided', { method: 'POST', cookie, body: { conversationId: g1.payload.conversationId, answer: { step, value } } });
  }
  assert.equal(g.response.status, 503); assert.equal(g.payload.code, 'ai_not_configured');
  const chat = await call('/api/v3/mimo/chat', { method: 'POST', cookie, body: { message: 'Ən yaxşı videolarım hansılardır?', contextId: ctx.payload.context.id } });
  assert.equal(chat.response.status, 503);
  const stt = await call('/api/v3/mimo/transcribe', { method: 'POST', cookie, headers: { 'content-type': 'audio/webm' }, raw: Buffer.alloc(2000) });
  assert.equal(stt.response.status, 503); assert.equal(stt.payload.code, 'stt_unavailable');
  const other = await register('mimointruder', 'creator');
  const stolen = await call(`/api/v3/mimo/contexts/${ctx.payload.context.id}`, { cookie: other });
  assert.equal(stolen.response.status, 404, 'contexts are private per user and workspace');
});

test('OAuth start issues PKCE + state; callback rejects forged state and never marks a fake connection', async () => {
  const cookie = await register('oauthuser', 'creator');
  const notConfigured = await call('/api/v3/connections/instagram/start', { method: 'POST', cookie, body: {} });
  assert.equal(notConfigured.response.status, 409); assert.equal(notConfigured.payload.code, 'provider_not_configured');
  const start = await call('/api/v3/connections/youtube/start', { method: 'POST', cookie, body: {} });
  assert.equal(start.response.status, 200);
  const url = new URL(start.payload.authorizeUrl);
  assert.equal(url.hostname, 'accounts.google.com');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(url.searchParams.get('state').length > 30);
  assert.match(url.searchParams.get('scope'), /youtube\.readonly/);
  assert.equal(url.searchParams.get('redirect_uri'), `${origin}/api/oauth/youtube/callback`);
  const forged = await call('/api/oauth/youtube/callback?state=forged-state-value&code=abc', { cookie, redirect: 'manual' });
  assert.equal(forged.response.status, 303); assert.match(forged.response.headers.get('location'), /status=invalid_state/);
  const otherUser = await register('oauthother', 'creator');
  const mismatch = await call(`/api/oauth/youtube/callback?state=${encodeURIComponent(url.searchParams.get('state'))}&code=abc`, { cookie: otherUser, redirect: 'manual' });
  assert.match(mismatch.response.headers.get('location'), /status=session_mismatch/);
  const replay = await call(`/api/oauth/youtube/callback?state=${encodeURIComponent(url.searchParams.get('state'))}&code=abc`, { cookie, redirect: 'manual' });
  assert.match(replay.response.headers.get('location'), /status=invalid_state/, 'state is single-use');
  const list = await call('/api/v3/connections', { cookie });
  assert.equal(list.payload.connections.length, 0, 'no connection without a real token exchange');
  assert.equal(list.payload.providers.find(p => p.platform === 'linkedin').contentSupport, 'approval_required');
  const raw = readFileSync(join(tempDir, 'app-data.json'), 'utf8');
  assert.doesNotMatch(raw, /test-google-secret/);
});

test('agency RBAC: roles enforced on the server, client data isolated, cross-workspace access denied', async () => {
  const owner = await register('agencyowner', 'agency');
  const creator = await register('agencycreator', 'creator');
  const viewer = await register('agencyviewer', 'creator');
  const outsider = await register('outsideragency', 'agency');
  const c1 = await call('/api/v3/clients', { method: 'POST', cookie: owner, body: { name: 'IT Academy' } });
  const c2 = await call('/api/v3/clients', { method: 'POST', cookie: owner, body: { name: 'Scholarship Hub' } });
  assert.equal(c1.response.status, 201);
  const ownerBoot = await call('/api/v3/bootstrap', { cookie: owner }); const wsId = ownerBoot.payload.workspace.id;
  assert.equal((await call('/api/v3/workspace/members', { method: 'POST', cookie: owner, body: { username: 'agencycreator', role: 'content_creator', clientIds: [c1.payload.item.id] } })).response.status, 201);
  assert.equal((await call('/api/v3/workspace/members', { method: 'POST', cookie: owner, body: { username: 'agencyviewer', role: 'viewer' } })).response.status, 201);
  const escalate = await call('/api/v3/workspace/members', { method: 'POST', cookie: owner, body: { username: 'outsideragency', role: 'owner' } });
  assert.equal(escalate.payload.member?.role ?? 'content_creator', 'content_creator', 'owner role cannot be assigned by invite');
  await call(`/api/v3/workspace/members/${escalate.payload.member.userId}`, { method: 'DELETE', cookie: owner });
  await importCsv(owner, sampleRows.slice(0, 6), { 'x-workspace-id': wsId, 'x-client-id': c1.payload.item.id });
  await importCsv(owner, sampleRows.slice(6, 12).map(r => ({ ...r, title: `${r.title} hub` })), { 'x-workspace-id': wsId, 'x-client-id': c2.payload.item.id });
  const ws = { 'x-workspace-id': wsId };
  const creatorClients = await call('/api/v3/clients', { cookie: creator, headers: ws });
  assert.deepEqual(creatorClients.payload.items.map(c => c.name), ['IT Academy'], 'content creator sees assigned clients only');
  const creatorReport = await call('/api/v3/reports/overview', { cookie: creator, headers: ws });
  const forbidden = await call(`/api/v3/reports/overview?clientId=${c2.payload.item.id}`, { cookie: creator, headers: ws });
  assert.equal(forbidden.response.status, 403);
  assert.equal(creatorReport.payload.clients.length, 1);
  const viewerInvite = await call('/api/v3/workspace/members', { method: 'POST', cookie: viewer, headers: ws, body: { username: 'outsideragency', role: 'viewer' } });
  assert.equal(viewerInvite.response.status, 403, 'viewer cannot manage members');
  const viewerConnect = await call('/api/v3/connections/youtube/start', { method: 'POST', cookie: viewer, headers: ws, body: {} });
  assert.equal(viewerConnect.response.status, 403, 'viewer cannot connect social accounts');
  const viewerAi = await call('/api/v3/lab/optimize', { method: 'POST', cookie: viewer, headers: ws, body: { action: 'hook', text: 'Salam dünya, bu test mətnidir' } });
  assert.equal(viewerAi.response.status, 403, 'viewer has no ai.use permission');
  const ownerReport = await call('/api/v3/reports/overview', { cookie: owner });
  assert.equal(ownerReport.payload.clients.length, 2);
  assert.ok(ownerReport.payload.members.length >= 3);
  assert.ok(ownerReport.payload.access !== undefined);
  // outsider cannot select a workspace it is not a member of: header is ignored
  const outsiderView = await call('/api/v3/clients', { cookie: outsider, headers: ws });
  assert.equal(outsiderView.payload.items.length, 0, 'foreign workspace header is ignored (falls back to own workspace)');
  const outsiderSources = await call('/api/v3/content/sources', { cookie: outsider, headers: ws });
  assert.equal(outsiderSources.payload.items.length, 0);
  const activity = await call('/api/v3/activity', { cookie: owner });
  assert.ok(activity.payload.items.some(a => a.action === 'member.added'));
  const creatorActivity = await call('/api/v3/activity', { cookie: creator, headers: ws });
  assert.equal(creatorActivity.response.status, 403);
});

test('references: URL validation, SSRF-safe parsing and honest unavailable public source', async () => {
  const cookie = await register('refuser', 'creator');
  for (const bad of ['http://169.254.169.254/latest', 'https://evil.example.com/@x', 'https://vm.tiktok.com/abc', 'javascript:alert(1)']) {
    const r = await call('/api/v3/references', { method: 'POST', cookie, body: { url: bad } });
    assert.equal(r.response.status, 400, bad);
  }
  const col = await call('/api/v3/reference-collections', { method: 'POST', cookie, body: { name: 'Scholarship content' } });
  const ok = await call('/api/v3/references', { method: 'POST', cookie, body: { url: 'https://www.tiktok.com/@someone/video/7234567890123456789', collectionId: col.payload.item.id } });
  assert.equal(ok.response.status, 201); assert.equal(ok.payload.item.type, 'video'); assert.equal(ok.payload.item.platform, 'tiktok');
  const profile = await call('/api/v3/references', { method: 'POST', cookie, body: { url: 'instagram.com/some.creator/' } });
  assert.equal(profile.payload.item.type, 'profile');
  const dup = await call('/api/v3/references', { method: 'POST', cookie, body: { url: 'https://www.tiktok.com/@someone/video/7234567890123456789' } });
  assert.equal(dup.response.status, 409);
  const fetchRef = await call(`/api/v3/references/${ok.payload.item.id}/fetch`, { method: 'POST', cookie, body: {} });
  assert.equal(fetchRef.response.status, 503); assert.equal(fetchRef.payload.code, 'public_source_unavailable');
  const analyze = await call(`/api/v3/references/${ok.payload.item.id}/analyze`, { method: 'POST', cookie, body: {} });
  assert.equal(analyze.response.status, 409);
});

test('usage ledger and super-admin endpoint are scoped and protected', async () => {
  const cookie = await register('usageuser', 'creator');
  const usage = await call('/api/v3/usage', { cookie });
  assert.equal(usage.payload.scope, 'workspace'); assert.equal(usage.payload.totals.credits, 0);
  assert.match(usage.payload.creditRule, /1 kredit/);
  const denied = await call('/api/v3/admin/overview', { cookie }); assert.equal(denied.response.status, 403);
  const admin = await register('rootadmin', 'creator');
  const allowed = await call('/api/v3/admin/overview', { cookie: admin });
  assert.equal(allowed.response.status, 200); assert.ok(allowed.payload.users.total >= 1);
  assert.equal(JSON.stringify(allowed.payload).includes('passwordHash'), false);
  assert.equal(JSON.stringify(allowed.payload).includes('aiMessages'), false);
});

test('static pages allow microphone for same origin only (voice messages)', async () => {
  const response = await fetch(`${origin}/`);
  assert.match(response.headers.get('permissions-policy'), /microphone=\(self\)/);
  assert.match(response.headers.get('permissions-policy'), /camera=\(\)/);
});
