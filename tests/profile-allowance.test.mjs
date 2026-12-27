import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const listen = server => new Promise(r=>server.listen(0,'127.0.0.1',()=>r(`http://127.0.0.1:${server.address().port}`)));
test('profile allowances count only successful imports and keep guest data separate',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'signal-public-')); let child; let logs='';
 const mock=http.createServer(async(req,res)=>{let raw=''; for await(const c of req)raw+=c;const body=JSON.parse(raw||'{}');let rows=[];
  if(req.url.includes('instagram-reel-scraper')){assert.equal(body.resultsLimit,5); const name=body.username[0];rows=Array.from({length:4},(_,i)=>({ownerUsername:name,url:`https://www.instagram.com/reel/${name}${i}/`,caption:`${name} education tip ${i}`,timestamp:'2026-11-20T12:00:00Z',videoPlayCount:(name==='second'?2000:1000)+i*200,likesCount:(name==='second'?200:100)+i*2,commentsCount:4}));rows.push({ownerUsername:'wrong',url:'https://www.instagram.com/reel/other/',caption:'unrelated',likesCount:20});}
  if(body.username?.[0]==='noresults') rows=[];
  if(body.username?.[0]==='failed') rows=[{error:'Unavailable'}];
  res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(rows));});
 const proxy=await listen(mock);const temp=http.createServer();const origin=await listen(temp);await new Promise(r=>temp.close(r));
 try{child=spawn(process.execPath,[resolve('src/server.mjs')],{env:{...process.env,SIGNAL_STUDIO_SKIP_DOTENV:'true',NODE_ENV:'test',PORT:new URL(origin).port,BASE_URL:origin,DATA_FILE:join(dir,'data.json'),SQLITE_FILE:join(dir,'data.sqlite'),DB_DRIVER:'sqlite',DEV_EMAIL_MODE:'true',GROQ_API_KEY:'',APIFY_API_TOKEN:'mock-only',SIGNAL_TEST_PROVIDER_PROXY:proxy,SIGNAL_TEST_RELAX_RATE_LIMITS:'false',SOCIAL_OAUTH_ENABLED:'false',SYNC_SCHEDULER:'off'}});child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;if(ready)break;}catch{}await new Promise(r=>setTimeout(r,50));}assert.ok(ready,logs);
 async function call(path,{cookie,body,method=body?'POST':'GET'}={}){const r=await fetch(origin+path,{method,headers:{...(cookie?{cookie}:{}),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
 async function register(name){const r=await call('/api/auth/register',{body:{name,username:name,password:'validpassword1',profileType:'creator'}});assert.equal(r.status,201,JSON.stringify(r.data));return r.cookie;}
 const a=await register('profileowner'),b=await register('profileother');

 const scrape=(target,cookie=a)=>call('/api/integrations/scrape',{cookie,body:{platform:'instagram',target,limit:10}});
 const reel='https://www.instagram.com/reel/abc/';
 assert.equal((await scrape(reel)).status,400);
 assert.equal((await scrape('@noresults')).data.resultCount,0);
 assert.ok((await scrape('@failed')).status>=400);
 const result=await scrape('@example');
 assert.equal(result.status,200);
 assert.equal(result.data.resultCount,4);
 assert.equal(result.data.requested,5);
 const second=await scrape('@second');
 assert.equal(second.status,200,JSON.stringify(second.data));
 assert.equal(second.data.resultCount,4);
 assert.equal(second.data.requested,5);
 assert.equal((await scrape('@third')).status,429);
 const race=await Promise.all([scrape('@another',b),scrape('@another2',b),scrape('@another3',b)]);
 assert.deepEqual(race.map(r=>r.status).sort(),[200,200,429]);
 const guest=target=>call('/api/instagram-preview',{body:{target}});
 assert.equal((await guest(reel)).status,400);
 assert.equal((await guest('@noresults')).status,404);
 const sample=await guest('@sample');
 assert.equal(sample.status,200,JSON.stringify(sample.data));
 assert.equal(sample.data.count,4);
 assert.deepEqual(sample.data.stats.views,{count:4,mean:1300});
 assert.equal(sample.data.items,undefined);
 assert.equal((await guest('@sample')).status,429);
 const summary=await call('/api/v3/profile-comparison',{cookie:a});
 assert.equal(summary.status,200,JSON.stringify(summary.data));
 assert.deepEqual(summary.data.profiles.map(p=>p.name).sort(),['example','second']);
 assert.deepEqual(summary.data.profiles.find(p=>p.name==='example').averages,[1300,103,4]);
 assert.deepEqual(summary.data.profiles.find(p=>p.name==='second').averages,[2300,203,4]);
 }finally{if(child&&child.exitCode===null){child.kill('SIGTERM');await new Promise(r=>child.once('exit',r));}await new Promise(r=>mock.close(r));rmSync(dir,{recursive:true,force:true});}
});
