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

  await checkCreatorTools(cookie);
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

test('username registration starts a session without email verification',async()=>{
  const created=await call('/api/auth/register',{method:'POST',body:{username:'no_email_test',name:'Test account',password:'InitialPass123'}});
  const cookie=created.response.headers.get('set-cookie')?.split(';')[0];
  assert.equal(created.response.status,201);
  assert.equal((await call('/api/me',{cookie})).payload.user.recoveryEmail,'');
  for(const path of ['/api/account/recovery-email','/api/account/recovery-email/confirm'])
    assert.equal((await call(path,{method:'POST',cookie,body:{}})).response.status,404);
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

test('dashboard, text review, recommendations, reports and Mimo agree on measurable posts without AI', async () => {
  const registration = await call('/api/auth/register',{method:'POST',body:{name:'Dashboard Test',username:'dashboard_test',password:'Validtestpass1',profileType:'creator'}});
  const cookie = registration.response.headers.get('set-cookie').split(';')[0];
  const request = async (path,body,headers) => {
    const r = await call(path,{method:body?'POST':'GET',cookie,headers,body});
    assert.ok(r.response.ok,JSON.stringify(r.payload));
    return r.payload;
  };
  const day = i => new Date(Date.now()-i*86400000).toISOString().slice(0,10);
  const items = [
    ['Niyə CV seçilmir?', 'carousel', 1000,120],
    ['Müsahibəyə necə hazırlaşım?', 'carousel',1000,140],
    ['CV üçün 3 addım','Reel',4000,80],
    ['İş elanını oxu','Reel',2000,60],
    ['Missing views','image',0,9999],
    ['Old result','image',1000,995]
  ].map(([title,format,views,interactions],i) => ({title,format,platform:'Instagram',date:day(i===5?10:i),views,interactions,durationSeconds:format==='Reel'?22:undefined}));
  await request('/api/metrics/import',{items});
  const snapshot=await request('/api/v3/metrics/snapshot?period=week&export=1');
  assert.equal(snapshot.platforms[0].medianEngagementRate,7.5);
  assert.equal(snapshot.platforms[0].erCount,4);
  assert.equal(snapshot.best.title,items[1].title);
  const report=await request('/api/v3/analytics/explain',{period:'week',platform:'Instagram'});
  assert.equal(report.tokensUsed,0);
  assert.match(report.explanation,/7.5%/);
  assert.match(report.explanation,/13%/);
  assert.doesNotMatch(report.explanation,/Old result|Missing views/);
  const ask = message => request('/api/v3/mimo/agent',{message});
  const ranked=await ask('Bu həftə Instagram üzrə ən yüksək ER olan paylaşımın adını, baxış sayını və ER faizini yaz.');
  assert.match(ranked.reply,/Müsahibəyə.*14%.*1000 baxış/);
  assert.doesNotMatch(ranked.reply,/4000|Old result|Missing views/);
  const format = await ask('Bu həftə hansı format daha yaxşı nəticə göstərib?');
  assert.match(format.reply,/karusel.*13%.*qısa video.*2.5%/);
  assert.match(format.reply,/10.5 faiz bəndi/);
  assert.equal(format.source.sufficiency.sample,5);
  const views=await ask('en cox baxisi olan paylasim hansidir?');
  assert.equal(views.data.Instagram[0].title,items[2].title);
  const weak=await ask('Ən zəif paylaşımlarım hansılardır?');
  assert.doesNotMatch(weak.reply,/Missing views/);
  const weekly=await ask('Həftəlik hesabat');
  assert.doesNotMatch(weekly.reply,/Old result/);
  const next=await request('/api/v3/recommendations/next',{});
  assert.equal(next.recommendation.content.format,'carousel');
  assert.match(next.recommendation.content.reason,/13%/);
  assert.ok(next.recommendation.content.hook.includes(items[1].title));
  assert.doesNotMatch(next.recommendation.content.postingTime,/UTC|[0-9]/);
  assert.equal((await request('/api/v3/recommendations/next?language=en')).fresh,false);
  const lab=await request('/api/analyze',{platform:'Instagram',text:'Niyə iş axtarırsan?'});
  assert.equal(lab.accountContext.medianEngagementRate,12);
  assert.equal(lab.accountContext.erCount,5);
  const blank=await request('/api/analyze',{platform:'YouTube',text:'Niyə iş axtarırsan?'});
  assert.equal(blank.accountContext.medianEngagementRate,null);
  assert.equal(blank.accountContext.averageViews,null);
  assert.match(blank.recommendations[0],/tarixçə yoxdur/);
  const studio=await request('/api/studio/generate',{platform:'Instagram',brief:'Yeni videoda CV üçün struktur'});
  assert.match(studio.generated.notes,/Median ER 12%/);
  await checkWorkspaceLanguages(cookie);
});

test('agency client switch never combines source counts or tool and lab statistics', async () => {
  const signup=await call('/api/auth/register',{method:'POST',body:{name:'Agency tester',username:'agency_test2',password:'Validtestpass1',profileType:'agency'}});
  const cookie=signup.response.headers.get('set-cookie').split(';')[0];
  const send=(path,body,id) => call(path,{cookie,method:body?'POST':'GET',body,headers:id?{'x-client-id':id}:{}});
  const ids=[];
  for(const [name,rate] of [['First client',20],['Second client',50]]){
    const {payload}=await send('/api/v3/clients',{name});
    ids.push(payload.item.id);
    await send('/api/metrics/import',{items:[1,2,3].map(n=>({title:name+n,date:new Date().toISOString(),platform:'Instagram',views:100,likes:rate}))},payload.item.id);
  }
  const sources=await send('/api/v3/content/sources',undefined,ids[0]);
  assert.equal(sources.payload.items[0].itemCount,3);
  const ctx=await send('/api/v3/mimo/contexts',{source:'csv:Instagram'},ids[0]);
  assert.equal(ctx.payload.context.itemCount,3);
  const ask=await send('/api/v3/mimo/agent',{message:'en yaxsi postum'},ids[1]);
  assert.match(ask.payload.reply,/Second client/);
  assert.doesNotMatch(ask.payload.reply,/First client/);
  const stale=await send('/api/v3/mimo/agent',{message:'en yaxsi postum',contextId:ctx.payload.context.id},ids[1]);
  assert.equal(stale.response.status,409);
  const review=await send('/api/analyze',{text:'İlk giriş necə qurulur?',platform:'Instagram'},ids[0]);
  assert.equal(review.payload.accountContext.medianEngagementRate,20);
});

async function checkWorkspaceLanguages(cookie) {
  for (const language of ['ru','en']) {
    const post=async (path,body)=>{
      const r=await call('/api/'+path,{cookie,method:'POST',body:{...body,language},headers:{'x-ui-language':language}});
      assert.equal(r.response.status,200,JSON.stringify(r.payload));return r.payload;
    };
    const text=language==='ru'?'Как снять видео? Добавь пример.':'How to make a video? Add an example.';
    const review=await post('analyze',{text});
    const publicReview=await post('analyze-preview',{text});
    const studio=await post('studio/generate',{brief:text,format:'carousel'});
    const campaign=await post('campaigns/generate',{brief:text});
    const competitor=await call('/api/competitors',{cookie,method:'POST',body:{platform:'Instagram',name:'Brand'}});
    const report=await post('competitors/'+competitor.payload.item.id+'/analyze',{});
    const output=JSON.stringify([review.recommendations,publicReview.recommendations,review.scoreLabel,review.confidenceLabel,studio.generated,campaign.plan,report.insights]);
    assert.doesNotMatch(output,/[əƏşŞıİçÇğĞ]/);
    assert.equal(/[а-яА-Я]/.test(output),language==='ru');
    assert.equal(review.score,publicReview.score);
  }
}

async function checkCreatorTools(cookie){
  const op=(path,body={},session=cookie)=>call('/api/plus/'+path,{method:'POST',body,cookie:session});
  assert.equal((await op('admin')).response.status,403);
  assert.equal((await op('settings',{},'')).response.status,401);
  assert.equal((await op('settings')).payload.mail,false);
  assert.equal((await op('weekly',{enable:true})).response.status,409);
  const series=await op('series',{text:'Bakıda keramika dərsi. Gil qiymətə daxildir.'});
  assert.equal(series.response.status,200);
  assert.equal(new Set(series.payload.items).size,10);
  assert.ok(series.payload.items.every(x=>x.includes('Gil qiymətə daxildir.')));
  assert.equal((await op('roast')).payload.code,'profile');
  assert.equal((await op('claim',{ticket:'missing'})).response.status,410);
  const learned=await op('voice',{text:'Where shall we begin? Let us review your first idea. '.repeat(4)});
  assert.equal(learned.payload.style.questions,4);
  assert.equal((await op('settings')).payload.voice.questions,4);
  await op('voice',{remove:true});
  assert.equal((await op('settings')).payload.voice,undefined);
  const {key}= (await op('ticket',{text:'Please help me with a draft.'},'')).payload;
  assert.ok(key);
  assert.equal((await op('lookup',{key},'')).payload.reply,'');
  assert.equal((await op('lookup',{key:'bad'},'')).response.status,404);
  const review={name:'QA',text:'Example'};
  assert.equal((await op('review',review)).response.status,400);
  assert.equal((await op('review',{...review,consent:true})).response.status,200);
  assert.deepEqual((await call('/api/plus/public')).payload.reviews,[]);
  assert.equal((await op('review',{remove:true})).response.status,200);
  const text='Şənbə Bakıda keramika dərsi. Gil qiymətə daxildir. Qiymət 25 AZN.';
  const audit=await call('/api/analyze-preview',{method:'POST',body:{text,language:'az',platform:'Instagram'}});
  assert.match(audit.payload.review.revised,/Gil qiymətə daxildir/);
  assert.match(audit.payload.review.revised,/25 AZN/);
}
