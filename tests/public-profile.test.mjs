import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
const listen = server => new Promise(r=>server.listen(0,'127.0.0.1',()=>r(`http://127.0.0.1:${server.address().port}`)));
test('public username → scoped posts → next content; OAuth off; refresh and tenant isolation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'signal-public-')); let child; let logs='';
 const mock=http.createServer(async(req,res)=>{let raw=''; for await(const c of req)raw+=c;const body=JSON.parse(raw||'{}');let rows=[];
  if(req.url.includes('instagram-reel-scraper')){const name=body.username[0];rows=Array.from({length:4},(_,i)=>({ownerUsername:name,url:`https://www.instagram.com/reel/${name}${i}/`,caption:`${name} education tip ${i}`,timestamp:'2026-11-20T12:00:00Z',videoPlayCount:1000+i*200,likesCount:100+i*2,commentsCount:4}));rows.push({ownerUsername:'wrong',url:'https://www.instagram.com/reel/other/',caption:'unrelated',likesCount:20});}
  else if(req.url.includes('linkedin-profile-posts-scraper')){assert.equal(body.profileUrls[0],'https://www.linkedin.com/in/demo-user/');rows=Array.from({length:4},(_,i)=>({type:'post',authorPublicId:'demo-user',authorName:'Demo User',url:`https://www.linkedin.com/posts/demo-${i}`,text:`LinkedIn career tip ${i}`,postedAt:'2026-11-20T12:00:00Z',reactionsCount:30+i,commentsCount:5}));}
  res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(rows));});
 const proxy=await listen(mock);const temp=http.createServer();const origin=await listen(temp);await new Promise(r=>temp.close(r));
 try{child=spawn(process.execPath,[resolve('src/server.mjs')],{env:{...process.env,SIGNAL_STUDIO_SKIP_DOTENV:'true',NODE_ENV:'test',PORT:new URL(origin).port,BASE_URL:origin,DATA_FILE:join(dir,'data.json'),SQLITE_FILE:join(dir,'data.sqlite'),DB_DRIVER:'sqlite',DEV_EMAIL_MODE:'true',GROQ_API_KEY:'',APIFY_API_TOKEN:'mock-only',SIGNAL_TEST_PROVIDER_PROXY:proxy,SIGNAL_TEST_RELAX_RATE_LIMITS:'true',SOCIAL_OAUTH_ENABLED:'false',SYNC_SCHEDULER:'off'}});child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 let ready=false;for(let i=0;i<100;i++){try{ready=(await fetch(origin+'/api/health')).ok;if(ready)break;}catch{}await new Promise(r=>setTimeout(r,50));}assert.ok(ready,logs);
 async function call(path,{cookie,body,method=body?'POST':'GET'}={}){const r=await fetch(origin+path,{method,headers:{...(cookie?{cookie}:{}),...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
 async function register(name){const r=await call('/api/auth/register',{body:{name,username:name,password:'validpassword1',profileType:'creator'}});assert.equal(r.status,201,JSON.stringify(r.data));return r.cookie;}
 const a=await register('profileowner'),b=await register('profileother');
 const start=await call('/api/v3/connections/youtube/start',{cookie:a,body:{}});assert.equal(start.status,410);
 const scrape=(platform,target)=>call('/api/integrations/scrape',{cookie:a,body:{platform,target,limit:5}});
 const ig=await scrape('instagram','@example');assert.equal(ig.status,200,JSON.stringify(ig.data));assert.equal(ig.data.resultCount,4);assert.equal(ig.data.sourceKey,'public:Instagram:example');assert.equal(ig.data.items[0].metricAvailability.saves,false);assert.equal(ig.data.items[0].sourceData,undefined);
 const li=await scrape('linkedin','https://www.linkedin.com/in/demo-user/');assert.equal(li.status,200,JSON.stringify(li.data));assert.equal(li.data.resultCount,4);assert.equal(li.data.items[0].likes,30);assert.equal(li.data.items[0].metricAvailability.views,false);
 const fresh=await scrape('instagram','https://www.instagram.com/example/');assert.equal(fresh.data.imported,0);assert.equal(fresh.data.duplicates,4);
 const sources=await call('/api/v3/content/sources',{cookie:a});assert.ok(sources.data.items.some(s=>s.key===ig.data.sourceKey&&s.itemCount===4));
 const rec=await call('/api/v3/recommendations/next',{cookie:a,body:{source:ig.data.sourceKey,language:'az'}});assert.equal(rec.status,201,JSON.stringify(rec.data));assert.equal(rec.data.recommendation.basis.sampleSize,4);assert.equal(rec.data.recommendation.basis.platform,'Instagram');assert.equal(rec.data.recommendation.source,'template');
 const foreign=await call('/api/v3/recommendations/next?source='+encodeURIComponent(ig.data.sourceKey),{cookie:b});assert.equal(foreign.status,404);
 const bad=await scrape('instagram','https://www.instagram.com/reel/abc/');assert.equal(bad.status,400);
 }finally{if(child&&child.exitCode===null){child.kill('SIGTERM');await new Promise(r=>child.once('exit',r));}await new Promise(r=>mock.close(r));rmSync(dir,{recursive:true,force:true});}
});
