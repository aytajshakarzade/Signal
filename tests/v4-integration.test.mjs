// Signal Studio 4.0 — end-to-end flow against a real server process.
// Official provider hosts are routed (NODE_ENV=test only) to a local MOCK
// server, so this proves our OAuth/sync/AI/publishing code paths — it does NOT
// prove that live platform credentials work. Live-provider testing needs real
// developer apps (see SOCIAL-API-SETUP.md).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

let child, origin, tempDir, mock, mockOrigin, logs = '', port;
const seen = []; // provider calls observed by the mock
let videosCalls = 0;
async function freePort() { const s = createServer(); await new Promise((ok, no) => s.once('error', no).listen(0, '127.0.0.1', ok)); const p = s.address().port; await new Promise(ok => s.close(ok)); return p; }
async function call(path, { method = 'GET', body, cookie, headers = {}, redirect = 'follow' } = {}) {
  const init = { method, redirect, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers } };
  if (body !== undefined) init.body = JSON.stringify(body);
  const response = await fetch(`${origin}${path}`, init);
  const text = await response.text(); let payload = {}; try { payload = JSON.parse(text); } catch { payload = { raw: text }; }
  return { response, payload, text };
}
async function register(username, profileType = 'creator') {
  const { response, payload } = await call('/api/auth/register', { method: 'POST', body: { name: `User ${username}`, username, password: 'validpassword1', profileType } });
  assert.equal(response.status, 201, JSON.stringify(payload));
  return response.headers.get('set-cookie').split(';')[0];
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitJob(cookie, id) { for (let i = 0; i < 100; i++) { const { payload } = await call(`/api/v3/sync-jobs/${id}`, { cookie }); if (['done', 'failed'].includes(payload.job?.status)) return payload.job; await sleep(100); } throw new Error('sync timeout'); }

// ------------------------------------------------------------ mock providers
const VIDEO_IDS = Array.from({ length: 12 }, (_, i) => `vid${i + 1}`);
function aiReply(body) {
  const sys = body.messages.map(m => m.content).join('\n');
  if (sys.includes('Recommend ONE next piece')) return { topic: 'Təqaüd müraciəti', platform: 'YouTube', format: 'short_video', hook: 'Müraciətin niyə 10 saniyədə rədd olunur?', caption: 'Ən çox edilən 3 səhv.', script: [{ scene: '0–3', visual: 'Yaxın plan', voiceover: 'Hook', onScreenText: 'Sual' }], durationSeconds: 35, visualConcept: 'Üz kameraya', cta: 'Saxla', hashtags: ['təqaüd'], postingTime: 'thu · 18-24', goal: 'engagement', reason: 'Qısa videolar median ER-də önə keçir.' };
  if (sys.includes('keys: items')) return { items: [{ title: 'Təqaüd FAQ', platform: 'YouTube', format: 'Short', dayOffset: 1, time: '18:00', hook: 'Sual?', caption: 'Cavab' }, { title: 'CV səhvləri', platform: 'YouTube', format: 'Short', dayOffset: 3, time: '19:30', hook: 'Səhv 1', caption: 'İzah' }] };
  return { title: 'Test', caption: 'Mətn', hashtags: ['a'], cta: 'CTA' };
}
function startMock() {
  return new Promise(ok => {
    mock = http.createServer(async (req, res) => {
      const chunks = []; for await (const c of req) chunks.push(c); const raw = Buffer.concat(chunks).toString();
      const url = new URL(req.url, 'http://mock'); seen.push(`${req.method} ${url.pathname}`);
      const send = (status, obj, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json', ...headers }); res.end(JSON.stringify(obj)); };
      const p = url.pathname;
      if (p === '/ai/chat/completions') { const body = JSON.parse(raw); return send(200, { model: 'mock-model', choices: [{ message: { content: JSON.stringify(aiReply(body)) } }], usage: { prompt_tokens: 500, completion_tokens: 200 } }); }
      if (p === '/oauth2.googleapis.com/token') {
        const f = new URLSearchParams(raw);
        if (f.get('grant_type') === 'refresh_token') return send(200, { access_token: 'yt-access-2', expires_in: 3600, scope: 'youtube.readonly yt-analytics.readonly' });
        assert.ok(f.get('code_verifier'), 'PKCE verifier must be sent');
        return send(200, { access_token: 'yt-access-1', refresh_token: 'yt-refresh-1', expires_in: 30, scope: 'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly' });
      }
      if (p === '/www.googleapis.com/youtube/v3/channels') return send(200, { items: [{ id: 'UC123', snippet: { title: 'Test Kanal', customUrl: '@testkanal', thumbnails: { default: { url: 'https://img.test/a.png' } } }, contentDetails: { relatedPlaylists: { uploads: 'UU123' } }, statistics: { subscriberCount: '1234', videoCount: '12' } }] });
      if (p === '/www.googleapis.com/youtube/v3/playlistItems') return send(200, { items: VIDEO_IDS.map(v => ({ contentDetails: { videoId: v } })) });
      if (p === '/www.googleapis.com/youtube/v3/videos') {
        videosCalls++;
        if (videosCalls === 1) return send(429, { error: { message: 'rate limited' } }, { 'retry-after': '0' }); // proves retry/backoff
        const ids = url.searchParams.get('id').split(',');
        return send(200, { items: ids.map((v, i) => ({ id: v, snippet: { title: i % 2 ? `Niyə təqaüd rədd olunur? #təqaüd ${v}` : `Vlog ${v}`, description: '', publishedAt: new Date(Date.now() - (i + 1) * 3 * 86400000).toISOString(), thumbnails: { medium: { url: '' } } }, statistics: { viewCount: String(1000 + i * 100), likeCount: String(i % 2 ? 150 : 20), commentCount: '5' }, contentDetails: { duration: i % 2 ? 'PT35S' : 'PT8M' } })) });
      }
      if (p === '/youtubeanalytics.googleapis.com/v2/reports') return send(200, { columnHeaders: [{ name: 'day' }, { name: 'views' }], rows: [['2026-12-01', 100], ['2026-12-02', 140]] });
      if (p === '/www.linkedin.com/oauth/v2/accessToken') return send(200, { access_token: 'li-access-1', expires_in: 5184000, scope: 'openid,profile,w_member_social' });
      if (p === '/api.linkedin.com/v2/userinfo') return send(200, { sub: 'abc123', name: 'Test LinkedIn', picture: '' });
      if (p === '/api.linkedin.com/rest/posts') { assert.equal(req.headers.authorization, 'Bearer li-access-1'); assert.ok(req.headers['linkedin-version']); const body = JSON.parse(raw); assert.equal(body.author, 'urn:li:person:abc123'); res.writeHead(201, { 'x-restli-id': 'urn:li:share:999' }); return res.end(); }
      send(404, { error: { message: `mock: no route ${p}` } });
    }).listen(0, '127.0.0.1', () => { mockOrigin = `http://127.0.0.1:${mock.address().port}`; ok(); });
  });
}
function startServer() {
  child = spawn(process.execPath, [resolve('src/server.mjs')], { cwd: resolve('.'), env: { ...process.env, SIGNAL_STUDIO_SKIP_DOTENV: 'true', PORT: String(port), BASE_URL: origin, NODE_ENV: 'test', SOCIAL_OAUTH_ENABLED: 'true', SIGNAL_TEST_RELAX_RATE_LIMITS: 'true', DB_DRIVER: 'sqlite', DATA_FILE: join(tempDir, 'app-data.json'), SQLITE_FILE: join(tempDir, 'signal.sqlite'), GOOGLE_CLIENT_ID: 'gid', GOOGLE_CLIENT_SECRET: 'gsecret-test', LINKEDIN_CLIENT_ID: 'lid', LINKEDIN_CLIENT_SECRET: 'lsecret-test', LINKEDIN_PUBLISHING: 'true', GROQ_API_KEY: 'test-ai-key', GROQ_BASE_URL: `${mockOrigin}/ai`, SIGNAL_TEST_PROVIDER_PROXY: mockOrigin, SUPER_ADMIN_USERNAMES: 'rootadmin', SYNC_SCHEDULER: 'off', DEV_EMAIL_MODE: 'true' } });
  child.stdout.on('data', d => { logs += d; }); child.stderr.on('data', d => { logs += d; });
}
async function waitUp() { for (let i = 0; i < 120; i++) { try { if ((await fetch(`${origin}/api/health`)).ok) return; } catch {} await sleep(80); } throw new Error(`server did not start\n${logs}`); }
async function stopServer() { if (child?.exitCode === null) { child.kill('SIGTERM'); await new Promise(ok => child.once('exit', ok)); } }

before(async () => {
  await startMock();
  port = await freePort(); origin = `http://127.0.0.1:${port}`;
  tempDir = mkdtempSync(join(tmpdir(), 'signal-v4-test-'));
  startServer(); await waitUp();
});
after(async () => { await stopServer(); mock?.close(); if (tempDir) rmSync(tempDir, { recursive: true, force: true }); });

const state = {};
test('OAuth (PKCE) → callback → automatic initial sync with retry, token refresh and follower snapshot', async () => {
  state.a = await register('ownera');
  const start = await call('/api/v3/connections/youtube/start', { method: 'POST', cookie: state.a, body: {} });
  assert.equal(start.response.status, 200);
  const url = new URL(start.payload.authorizeUrl);
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  const cb = await call(`/api/oauth/youtube/callback?state=${encodeURIComponent(url.searchParams.get('state'))}&code=good-code`, { cookie: state.a, redirect: 'manual' });
  assert.equal(cb.response.status, 303);
  const loc = new URL(cb.response.headers.get('location'), origin);
  assert.equal(loc.searchParams.get('status'), 'connected');
  const jobId = loc.searchParams.get('job'); assert.ok(jobId, 'initial sync job is created automatically');
  const job = await waitJob(state.a, jobId);
  assert.equal(job.status, 'done', JSON.stringify(job)); assert.equal(job.reason, 'initial'); assert.equal(job.imported, 12);
  assert.ok(videosCalls >= 2, 'a 429 from the provider is retried');
  const conns = await call('/api/v3/connections', { cookie: state.a });
  const c = conns.payload.connections.find(x => x.platform === 'youtube');
  state.yt = c.id;
  assert.equal(c.followers, 1234); assert.ok(c.tokenRefreshedAt, 'short-lived token was refreshed before syncing');
  assert.doesNotMatch(conns.text, /yt-access|yt-refresh/, 'tokens never leave the server');
  const hist = await call(`/api/v3/connections/${c.id}/sync-jobs`, { cookie: state.a });
  assert.equal(hist.payload.items[0].reason, 'initial'); assert.equal(hist.payload.snapshots.at(-1).followers, 1234);
});

test('duplicate prevention on re-sync and sync history', async () => {
  const s = await call(`/api/v3/connections/${state.yt}/sync`, { method: 'POST', cookie: state.a, body: { limit: 20 } });
  assert.equal(s.response.status, 202);
  const job = await waitJob(state.a, s.payload.job.id);
  assert.equal(job.imported, 0); assert.equal(job.updated, 12);
  const hist = await call(`/api/v3/connections/${state.yt}/sync-jobs`, { cookie: state.a });
  assert.deepEqual(hist.payload.items.map(j => j.reason).slice(0, 2), ['manual', 'initial']);
});

test('Mimo creates the first analysis automatically and notifies', async () => {
  const n = await call('/api/v3/notifications', { cookie: state.a });
  const types = n.payload.items.map(x => x.type);
  assert.ok(types.includes('sync_done') && types.includes('initial_analysis'));
  const convs = await call('/api/v3/mimo/conversations', { cookie: state.a });
  const analysis = convs.payload.items.find(x => x.kind === 'analysis'); assert.ok(analysis);
  const msgs = await call(`/api/v3/mimo/conversations/${analysis.id}`, { cookie: state.a });
  assert.match(msgs.payload.messages[0].content, /Mənbə: YouTube, 12 kontent/);
  assert.equal(n.payload.unread > 0, true);
  await call('/api/v3/notifications/read', { method: 'POST', cookie: state.a, body: {} });
  assert.equal((await call('/api/v3/notifications', { cookie: state.a })).payload.unread, 0);
});

test('Daily Brief is deterministic and cached (no AI tokens)', async () => {
  const b1 = await call('/api/v3/brief', { cookie: state.a });
  assert.equal(b1.payload.tokensUsed, 0); assert.ok(b1.payload.items.length > 0); assert.equal(b1.payload.cached, false);
  const b2 = await call('/api/v3/brief', { cookie: state.a });
  assert.equal(b2.payload.cached, true);
  const before = seen.filter(x => x.includes('/ai/')).length;
  await call('/api/v3/brief', { cookie: state.a });
  assert.equal(seen.filter(x => x.includes('/ai/')).length, before, 'brief never calls the AI provider');
});

test('Next Best Content: AI recommendation grounded in data, cached by data fingerprint', async () => {
  const r1 = await call('/api/v3/recommendations/next', { method: 'POST', cookie: state.a, body: { language: 'az' } });
  assert.equal(r1.response.status, 201, JSON.stringify(r1.payload));
  const rec = r1.payload.recommendation;
  assert.equal(rec.source, 'groq'); assert.ok(rec.content.hook); assert.equal(rec.content.platform, 'YouTube');
  assert.equal(rec.basis.platform, 'YouTube'); assert.ok(rec.basis.examples.length > 0); assert.ok(rec.basis.sufficiency.level);
  const r2 = await call('/api/v3/recommendations/next', { method: 'POST', cookie: state.a, body: {} });
  assert.equal(r2.payload.cached, true); assert.equal(r2.payload.tokensUsed, 0);
  const get = await call('/api/v3/recommendations/next', { cookie: state.a });
  assert.equal(get.payload.fresh, true);
  state.rec = rec.id;
});

test('Mimo agent: read tools answer from data; write tools need confirmation', async () => {
  const top = await call('/api/v3/mimo/agent', { method: 'POST', cookie: state.a, body: { message: 'Ən uğurlu kontentlərim hansılardır?' } });
  assert.equal(top.payload.tool, 'top_content'); assert.match(top.payload.reply, /YouTube/); assert.equal(top.payload.readOnly, true);
  const chat = await call('/api/v3/mimo/agent', { method: 'POST', cookie: state.a, body: { message: 'Niyə bu video zəif oldu?' } });
  assert.equal(chat.payload.kind, 'chat');
  const plan = await call('/api/v3/mimo/agent', { method: 'POST', cookie: state.a, body: { message: 'Həftəlik kontent planı hazırla' } });
  assert.equal(plan.payload.tool, 'content_plan'); assert.equal(plan.payload.proposal.type, 'add_to_calendar');
  const before = (await call('/api/calendar', { cookie: state.a })).payload.items.length;
  assert.equal(before, 0, 'nothing is written before confirmation');
  const b = await register('otheruser');
  const steal = await call(`/api/v3/mimo/actions/${plan.payload.proposal.id}/confirm`, { method: 'POST', cookie: b, body: {} });
  assert.equal(steal.response.status, 404, 'another user cannot confirm');
  const ok = await call(`/api/v3/mimo/actions/${plan.payload.proposal.id}/confirm`, { method: 'POST', cookie: state.a, body: {} });
  assert.equal(ok.response.status, 200); assert.equal(ok.payload.created.length, 2);
  const again = await call(`/api/v3/mimo/actions/${plan.payload.proposal.id}/confirm`, { method: 'POST', cookie: state.a, body: {} });
  assert.equal(again.response.status, 409);
  const cal = await call('/api/calendar', { cookie: state.a });
  assert.equal(cal.payload.items.length, 2); assert.equal(cal.payload.items[0].publishState, 'planned');
  state.b = b;
});

test('workspace isolation for 4.0 resources', async () => {
  const rec = await call('/api/v3/recommendations/next', { cookie: state.b });
  assert.equal(rec.payload.recommendation, null);
  const hist = await call(`/api/v3/connections/${state.yt}/sync-jobs`, { cookie: state.b });
  assert.equal(hist.response.status, 404);
  const patch = await call(`/api/v3/recommendations/${state.rec}`, { method: 'PATCH', cookie: state.b, body: { status: 'dismissed' } });
  assert.equal(patch.response.status, 404);
  const n = await call('/api/v3/notifications', { cookie: state.b });
  assert.equal(n.payload.items.length, 0);
});

test('publishing: export for platforms without an API, explicit confirmation for LinkedIn', async () => {
  const start = await call('/api/v3/connections/linkedin/start', { method: 'POST', cookie: state.a, body: {} });
  const u = new URL(start.payload.authorizeUrl);
  assert.match(u.searchParams.get('scope'), /w_member_social/);
  const cb = await call(`/api/oauth/linkedin/callback?state=${encodeURIComponent(u.searchParams.get('state'))}&code=li-code`, { cookie: state.a, redirect: 'manual' });
  assert.equal(new URL(cb.response.headers.get('location'), origin).searchParams.get('status'), 'connected');
  const caps = await call('/api/v3/publishing/capabilities', { cookie: state.a });
  const li = caps.payload.connections.find(x => x.platform === 'linkedin'); const yt = caps.payload.connections.find(x => x.platform === 'youtube');
  assert.equal(li.canPublish, true); assert.equal(yt.canPublish, false); assert.equal(yt.mode, 'export');
  const item = (await call('/api/calendar', { method: 'POST', cookie: state.a, body: { title: 'LinkedIn post', caption: 'Salam LinkedIn', platform: 'LinkedIn', scheduledAt: new Date(Date.now() + 86400000).toISOString(), status: 'scheduled' } })).payload.item;
  const ytPrev = await call('/api/v3/publishing/preview', { method: 'POST', cookie: state.a, body: { calendarItemId: item.id, connectionId: yt.connectionId } });
  assert.equal(ytPrev.payload.job, null); assert.equal(ytPrev.payload.capability.mode, 'export');
  const prev = await call('/api/v3/publishing/preview', { method: 'POST', cookie: state.a, body: { calendarItemId: item.id, connectionId: li.connectionId } });
  assert.equal(prev.response.status, 201); assert.equal(prev.payload.preview.caption, 'Salam LinkedIn');
  assert.ok(!seen.includes('POST /api.linkedin.com/rest/posts'), 'preview does not post');
  const noConfirm = await call(`/api/v3/publishing/${prev.payload.job.id}/confirm`, { method: 'POST', cookie: state.a, body: {} });
  assert.equal(noConfirm.response.status, 400);
  const done = await call(`/api/v3/publishing/${prev.payload.job.id}/confirm`, { method: 'POST', cookie: state.a, body: { confirm: true } });
  assert.equal(done.response.status, 200, JSON.stringify(done.payload)); assert.equal(done.payload.job.status, 'published');
  const cal = (await call('/api/calendar', { cookie: state.a })).payload.items.find(x => x.id === item.id);
  assert.equal(cal.status, 'published'); assert.equal(cal.externalId, 'urn:li:share:999');
  const exp = await call('/api/v3/publishing/export', { method: 'POST', cookie: state.a, body: { calendarItemId: item.id } });
  assert.match(exp.payload.text, /Salam LinkedIn/);
});

test('smart analytics compares periods per platform and never sums platforms', async () => {
  const s = await call('/api/v3/analytics/smart?period=month', { cookie: state.a });
  assert.equal(s.response.status, 200);
  assert.ok(s.payload.comparison.platforms.find(p => p.platform === 'YouTube'));
  assert.ok(s.payload.byPlatform.YouTube.formats.length > 0);
  assert.equal(s.payload.followers[0].current, 1234);
  assert.match(s.payload.note, /not summed/);
});

test('super-admin dashboard is restricted and exposes no secrets', async () => {
  const denied = await call('/api/v3/admin/dashboard', { cookie: state.a });
  assert.equal(denied.response.status, 403);
  const admin = await register('rootadmin');
  const d = await call('/api/v3/admin/dashboard', { cookie: admin });
  assert.equal(d.response.status, 200, JSON.stringify(d.payload));
  assert.ok(d.payload.users.total >= 3); assert.ok(d.payload.ai.requests30d >= 1); assert.ok(d.payload.connections.byPlatform.youtube >= 1);
  assert.doesNotMatch(d.text, /yt-access|li-access|passwordHash|tokenHash|test-ai-key|gsecret-test/);
});

test('onboarding profile is optional and feeds the brand kit', async () => {
  const skip = await call('/api/v3/onboarding/profile', { method: 'PUT', cookie: state.b, body: { skip: true } });
  assert.equal(skip.payload.profile.skippedAt !== undefined, true);
  const set = await call('/api/v3/onboarding/profile', { method: 'PUT', cookie: state.a, body: { sector: 'Təhsil', audience: 'Tələbələr', goal: 'engagement', voice: 'səmimi', platforms: ['youtube', 'myspace'], complete: true } });
  assert.deepEqual(set.payload.profile.platforms, ['youtube']);
  const kit = await call('/api/brand-kit', { cookie: state.a });
  assert.equal(kit.payload.kit?.sector || kit.payload.brandKit?.sector || kit.payload.item?.sector, 'Təhsil');
});

test('data persists across a restart; migrations are applied once', async () => {
  await stopServer();
  logs = '';
  startServer(); await waitUp();
  const conns = await call('/api/v3/connections', { cookie: state.a });
  assert.ok(conns.payload.connections.some(c => c.id === state.yt));
  const rec = await call('/api/v3/recommendations/next', { cookie: state.a });
  assert.equal(rec.payload.recommendation.id, state.rec);
  assert.doesNotMatch(logs, /Migrations applied/, 'migrations are not re-applied after restart');
});
