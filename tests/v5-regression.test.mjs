import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PROVIDERS } from '../src/v3/providers.mjs';
import { createSyncEngine } from '../src/v4/sync-engine.mjs';

test('Pinterest read-only adapter uses OAuth, bearer requests, pagination and null unavailable metrics', async () => {
  const p=PROVIDERS.pinterest;
  process.env.PINTEREST_APP_ID='test-id';process.env.PINTEREST_APP_SECRET='test-secret';
  assert.equal(p.configured(),true);
  const u=new URL(p.authorizeUrl({state:'state',redirectUri:'https://example.test/callback'}));
  assert.equal(u.hostname,'www.pinterest.com');assert.equal(u.searchParams.get('state'),'state');assert.equal(p.publishing.supported,false);
  let pageCount=0;
  const f=async (url,init)=>{
    if(url.endsWith('/oauth/token')) {assert.match(init.headers.Authorization,/^Basic /);return Response.json({access_token:'test-access',refresh_token:'test-refresh',expires_in:3600});}
    assert.equal(init.headers.Authorization,'Bearer test-access');
    if(url.endsWith('/user_account'))return Response.json({username:'test-account',business_name:'Test'});
    pageCount++;const query=new URL(url).searchParams;
    return Response.json({items:[{id:String(pageCount),title:'Pin',description:'Example',created_at:'2026-01-01T00:00:00Z'}],bookmark:query.get('bookmark')?null:'second'});
  };
  try {
    const tokens=await p.exchangeCode({code:'code',redirectUri:'https://example.test/callback'},f);
    assert.equal(tokens.accessToken,'test-access');assert.equal((await p.fetchProfile(tokens,f)).handle,'test-account');
    const pins=await p.fetchContent(tokens,{}, {limit:5},f);assert.equal(pins.length,2);assert.equal(pins[0].views,null);assert.equal(pins[0].metricAvailability.views,false);
    assert.equal((await p.refresh(tokens,f)).refreshToken,'test-refresh');
  } finally {delete process.env.PINTEREST_APP_ID;delete process.env.PINTEREST_APP_SECRET;}
});

test('sync exception releases the connection and persists a terminal failure', async () => {
  const c={id:'c',platform:'p',status:'connected',workspaceId:'w'};const db={syncJobs:[],socialConnections:[c]};let saves=0;let id=0;
  const e=createSyncEngine({db:()=>db,persist:()=>saves++,runSync:async()=>{throw Error('test');},providers:{p:{contentSupport:'supported'}},randomId:()=>String(++id),log:{},options:{platformGapMs:0}});
  const j=e.request(c);for(let n=0;n<100&&!e.idle();n++)await new Promise(r=>setTimeout(r,5));
  assert.equal(j.status,'failed');assert.equal(j.error,'sync_crashed');assert.equal(e.inFlight(c.id),false);assert.ok(saves>=2);
});

test('HTTP asset compression, conditional requests, HEAD and concurrent duplicate registration', async () => {
  const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r));
  const dir=await mkdtemp(join(tmpdir(),'signal-v5-'));const base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,['src/server.mjs'],{env:{...process.env,SIGNAL_STUDIO_SKIP_DOTENV:'true',NODE_ENV:'test',PORT:String(port),BASE_URL:base,DB_DRIVER:'sqlite',SQLITE_FILE:join(dir,'db.sqlite'),DATA_FILE:join(dir,'data.json'),SYNC_SCHEDULER:'off'},stdio:'ignore'});
  try {
    let ready=false;for(let i=0;i<80;i++){try{ready=(await fetch(base+'/api/health/ready')).ok;if(ready)break;}catch{}await new Promise(r=>setTimeout(r,50));}assert.ok(ready);
    const url=base+'/assets/styles.css?v=20261206-v50';const a=await fetch(url,{headers:{'Accept-Encoding':'br'}});assert.equal(a.headers.get('content-encoding'),'br');const etag=a.headers.get('etag');assert.ok(etag);assert.match(await a.text(),/v5 shared soft/);
    const b=await fetch(url,{headers:{'If-None-Match':etag}});assert.equal(b.status,304);
    const c=await fetch(url,{method:'HEAD'});assert.equal(c.status,200);assert.ok(Number(c.headers.get('content-length'))>0);assert.equal(await c.text(),'');
    assert.equal((await fetch(base+'/missing-file',{method:'HEAD'})).status,404);
    const body=JSON.stringify({name:'QA test',username:'concurrentqa',password:'localtestpassword'});const responses=await Promise.all([1,2].map(()=>fetch(base+'/api/auth/register',{method:'POST',headers:{'content-type':'application/json'},body})));
    assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
  } finally {if(child.exitCode===null){child.kill('SIGTERM');await new Promise(r=>child.once('exit',r));}await rm(dir,{recursive:true,force:true});}
});
