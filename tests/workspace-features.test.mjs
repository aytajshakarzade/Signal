import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';

let child, origin, port, tempDir, logs = '';
async function freePort() {
  const server = createServer();
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const value = server.address().port;
  await new Promise(ok => server.close(ok));
  return value;
}
async function ready() {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(`Server exited early:\n${logs}`);
    try { const r = await fetch(`${origin}/api/health`); if (r.ok) return; } catch {}
    await new Promise(ok => setTimeout(ok, 80));
  }
  throw new Error(`Server did not start:\n${logs}`);
}
function waitForMatch(regex) {
  return new Promise((resolveMatch, reject) => {
    const started = Date.now();
    const poll = () => {
      const match = logs.match(regex);
      if (match) return resolveMatch(match[1]);
      if (Date.now() - started > 4000) return reject(new Error(`Expected log pattern ${regex}; logs:\n${logs}`));
      setTimeout(poll, 40);
    };
    poll();
  });
}
async function call(path, { method = 'GET', body, cookie, headers = {} } = {}) {
  const response = await fetch(`${origin}${path}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...(cookie ? { cookie } : {}), ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const payload = await response.json().catch(() => ({}));
  return { response, payload };
}

before(async () => {
  port = await freePort(); origin = `http://127.0.0.1:${port}`;
  tempDir = mkdtempSync(join(tmpdir(), 'signal-studio-workspace-test-'));
  child = spawn(process.execPath, [resolve('src/server.mjs')], {
    cwd: resolve('.'),
    env: { ...process.env, SIGNAL_STUDIO_SKIP_DOTENV: 'true', PORT: String(port), BASE_URL: origin, NODE_ENV: 'development', DEV_EMAIL_MODE: 'true', RESEND_API_KEY: '', EMAIL_FROM: '', GMAIL_USER: '', GMAIL_APP_PASSWORD: '', SUPABASE_URL: '', SUPABASE_SECRET_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '', APIFY_API_TOKEN: '', GROQ_API_KEY: '', STRIPE_SECRET_KEY: '', STRIPE_PRICE_GO: '', STRIPE_PRICE_PRO: '', STRIPE_WEBHOOK_SECRET: '', DATA_FILE: join(tempDir, 'app-data.json') },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stdout.on('data', chunk => { logs += chunk.toString(); });
  child.stderr.on('data', chunk => { logs += chunk.toString(); });
  await ready();
});

after(async () => {
  if (child && child.exitCode === null) { child.kill('SIGTERM'); await new Promise(ok => child.once('exit', ok)); }
  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

test('Signal Studio 2.0 workspace APIs, password recovery, ownership and account controls', async () => {
  const registration = await call('/api/auth/register', { method: 'POST', body: { name: 'Workspace Tester', username: 'workspace_tester', email: 'workspace.tester@example.com', password: 'InitialPass123', profileType: 'creator' } });
  assert.equal(registration.response.status, 201);
  assert.equal(registration.payload.code, 'account_created');
  const cookie = registration.response.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);

  const studio = await call('/api/studio/generate', { method: 'POST', cookie, body: { brief: 'Yeni məhsul kolleksiyasının əsas üstünlüklərini auditoriyaya tanıt', platform: 'Instagram', format: 'carousel', goal: 'Awareness', tone: 'Professional', audience: 'Gənc sahibkarlar', language: 'az' } });
  assert.equal(studio.response.status, 200);
  assert.equal(studio.payload.source, 'local-template');
  assert.ok(studio.payload.generated.carouselSlides.length >= 3);

  const calendar = await call('/api/calendar', { method: 'POST', cookie, body: { title: 'Launch post', platform: 'Instagram', format: 'Carousel', scheduledAt: '2027-01-12T10:00:00.000Z', status: 'draft', caption: 'Launch caption' } });
  assert.equal(calendar.response.status, 201);
  const calendarId = calendar.payload.item.id;
  const calendarList = await call('/api/calendar', { cookie });
  assert.equal(calendarList.payload.items.length, 1);
  const calendarPatch = await call(`/api/calendar/${calendarId}`, { method: 'PATCH', cookie, body: { status: 'scheduled' } });
  assert.equal(calendarPatch.payload.item.status, 'scheduled');

  const brand = await call('/api/brand-kit', { method: 'PUT', cookie, body: { brandName: 'Signal Labs', sector: 'Technology', audience: 'Creators', voice: 'Clear and helpful', primaryColor: '#123456', accentColor: '#abcdef', website: 'https://example.com' } });
  assert.equal(brand.response.status, 200);
  const brandRead = await call('/api/brand-kit', { cookie });
  assert.equal(brandRead.payload.brandKit.brandName, 'Signal Labs');
  assert.equal(brandRead.payload.brandKit.primaryColor, '#123456');

  const competitor = await call('/api/competitors', { method: 'POST', cookie, body: { name: 'Example Competitor', platform: 'Instagram', profileUrl: 'https://instagram.com/example', followers: 12000, posts: 340, engagementRate: 3.2, notes: 'Weekly educational carousel posts' } });
  assert.equal(competitor.response.status, 201);
  const competitorAnalysis = await call(`/api/competitors/${competitor.payload.item.id}/analyze`, { method: 'POST', cookie, body: {} });
  assert.equal(competitorAnalysis.response.status, 200);
  assert.equal(competitorAnalysis.payload.engine, 'heuristic');
  assert.ok(competitorAnalysis.payload.insights.length > 0);

  const campaignPlan = await call('/api/campaigns/generate', { method: 'POST', cookie, body: { brief: 'Yeni xidmət üçün dörd həftəlik tanıtım kampaniyası', audience: 'Kiçik bizneslər', objective: 'Lead generation', channels: ['Instagram', 'LinkedIn'], duration: '4 həftə' } });
  assert.equal(campaignPlan.response.status, 200);
  assert.equal(campaignPlan.payload.engine, 'template');
  const campaign = await call('/api/campaigns', { method: 'POST', cookie, body: { title: 'Service launch', brief: 'Yeni xidmət', plan: campaignPlan.payload.plan, objective: 'Leads' } });
  assert.equal(campaign.response.status, 201);
  assert.equal((await call('/api/campaigns', { cookie })).payload.items.length, 1);

  const idea = await call('/api/content', { method: 'POST', cookie, body: { title: 'AI caption idea', body: 'Short copy' } });
  assert.equal(idea.response.status, 201);
  const longBody = 'A'.repeat(4500);
  const ideaUpdated = await call(`/api/content/${idea.payload.item.id}`, { method: 'PUT', cookie, body: { body: longBody } });
  assert.equal(ideaUpdated.response.status, 200);
  assert.equal(ideaUpdated.payload.item.body.length, 4500);
  const exported = await call('/api/account/export', { cookie });
  assert.equal(exported.response.status, 200);
  assert.equal(exported.payload.data.content.length, 1);
  assert.equal(exported.payload.data.calendar.length, 1);
  assert.equal((await call('/api/notifications', { cookie })).response.status, 200);
  const teamGate = await call('/api/teams', { cookie });
  assert.equal(teamGate.response.status, 403, 'team collaboration must be plan-gated server-side');

  // Username-only verified registrations receive referral credit immediately.
  const referrerRewards = await call('/api/rewards', { cookie });
  assert.equal(referrerRewards.response.status, 200);
  const referredSignup = await call('/api/auth/register', { method: 'POST', body: { name: 'Referred Creator', username: 'referred_creator', password: 'ReferredPass123', referralCode: referrerRewards.payload.referralCode } });
  assert.equal(referredSignup.response.status, 201);
  const referredCookie = referredSignup.response.headers.get('set-cookie')?.split(';')[0];
  assert.ok(referredCookie);
  const updatedReferrerRewards = await call('/api/rewards', { cookie });
  assert.equal(updatedReferrerRewards.payload.accepted, 1);
  assert.equal(updatedReferrerRewards.payload.earned, 100);
  const referredUserRewards = await call('/api/rewards', { cookie: referredCookie });
  assert.equal(referredUserRewards.payload.points, 25);

  const passwordChange = await call('/api/account/password', { method: 'POST', cookie, body: { currentPassword: 'InitialPass123', newPassword: 'ChangedPass123' } });
  assert.equal(passwordChange.response.status, 200);
  const loginAfterChange = await call('/api/auth/login', { method: 'POST', body: { username: 'workspace_tester', password: 'ChangedPass123' } });
  assert.equal(loginAfterChange.response.status, 200);
  const activeCookie = loginAfterChange.response.headers.get('set-cookie')?.split(';')[0];
  assert.ok(activeCookie);
  const oldLogin = await call('/api/auth/login', { method: 'POST', body: { username: 'workspace_tester', password: 'InitialPass123' } });
  assert.equal(oldLogin.response.status, 401);

  const deleteCookie = activeCookie;

  const badDelete = await call('/api/account', { method: 'DELETE', cookie: deleteCookie, body: { confirmUsername: 'wrong_name' } });
  assert.equal(badDelete.response.status, 400);
  const deleted = await call('/api/account', { method: 'DELETE', cookie: deleteCookie, body: { confirmUsername: 'workspace_tester' } });
  assert.equal(deleted.response.status, 200);
  const meAfterDelete = await call('/api/me', { cookie: deleteCookie });
  assert.equal(meAfterDelete.response.status, 401);
});

test('username-only accounts can verify a recovery email and reset their password', async () => {
  const credentials = { name: 'Recovery Tester', username: 'recovery_tester', password: 'InitialPass123' };
  const email = 'recovery-fixture@example.test';
  const register = await call('/api/auth/register', { method: 'POST', body: credentials });
  const cookie = register.response.headers.get('set-cookie')?.split(';')[0];
  const request = await call('/api/account/recovery-email', { method: 'POST', cookie, body: { email, currentPassword: credentials.password } });
  assert.equal(request.response.status, 200);
  assert.equal((await call('/api/me', { cookie })).payload.user.recoveryEmail, '');
  const token = await waitForMatch(/recovery-fixture@example\.test: https?:[^\n]*verifyRecovery=([\w-]+)/);
  const anon = await call('/api/account/recovery-email/confirm', { method: 'POST', body: { token } });
  assert.equal(anon.response.status, 401);
  const verified = await call('/api/account/recovery-email/confirm', { method: 'POST', cookie, body: { token } });
  assert.equal(verified.payload.recoveryEmail, email);
  const replay = await call('/api/account/recovery-email/confirm', { method: 'POST', cookie, body: { token } });
  assert.equal(replay.response.status, 400);
  const forgot = await call('/api/auth/forgot-password', { method: 'POST', body: { email } });
  assert.equal(forgot.response.status, 200);
  const reset = await waitForMatch(/recovery-fixture@example\.test: https?:[^\n]*[?]reset=([\w-]+)/);
  const password = 'RecoveredPass123';
  assert.equal((await call('/api/auth/reset-password', { method: 'POST', body: { token: reset, password } })).response.status, 200);
  assert.equal((await call('/api/auth/login', { method: 'POST', body: { username: credentials.username, password } })).response.status, 200);
});

test('imports distinguish agency clients and use total interactions in competitor reports', async () => {
  const register = await call('/api/auth/register', { method: 'POST', body: { name: 'Agency Fixture', username: 'agency_metrics', password: 'InitialPass123', profileType: 'agency' } });
  const cookie = register.response.headers.get('set-cookie')?.split(';')[0];
  const row = { publishedAt: new Date().toISOString(), title: 'Shared creative', platform: 'Instagram', views: 1000, interactions: 75 };
  for (const name of ['Client One', 'Client Two']) {
    const client = await call('/api/v3/clients', { method: 'POST', cookie, body: { name } });
    assert.equal(client.response.status, 201);
    const options = { method: 'POST', cookie, headers: { 'x-client-id': client.payload.item.id }, body: { items: [row] } };
    assert.equal((await call('/api/metrics/import', options)).payload.imported, 1);
    assert.equal((await call('/api/metrics/import', options)).payload.code, 'no_valid_metrics');
    const first = await call('/api/v3/metrics/snapshot', { cookie, headers: options.headers });
    assert.equal(first.response.status, 200);
    assert.equal(first.payload.count, 1);
    assert.deepEqual(first.payload.items, []);
    const exportResult = await call('/api/v3/metrics/snapshot?period=week&platform=Instagram&export=1', { cookie, headers: options.headers });
    assert.equal(exportResult.payload.items.length, 1);
    assert.equal(exportResult.payload.items[0].interactions, 75);
  }
  const forbidden = await call('/api/v3/metrics/snapshot', { cookie, headers: { 'x-client-id': 'unknown-client' } });
  assert.equal(forbidden.response.status, 403);
  const competitor = await call('/api/competitors', { method: 'POST', cookie, body: { name: 'Competitor', platform: 'Instagram' } });
  const result = await call(`/api/competitors/${competitor.payload.item.id}/analyze`, { method: 'POST', cookie, body: {} });
  assert.equal(result.payload.summary.ownAccount.postsTracked, 2);
  assert.equal(result.payload.summary.ownAccount.averageEngagementRate, 7.5);
});
