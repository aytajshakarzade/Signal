import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preservesFacts} from '../src/ai/facts.mjs';
import {profileNotes,makeJobs} from '../src/insights.mjs';
import {funnel,studioPlus} from '../src/studio-plus.mjs';
test('preserve material, place, conditions and calendar across languages',()=>{
  for(const [src,bad] of [
    ['Gil qiymətə daxildir.','Keramika dərsi qiymətə daxildir.'],
    ['Şənbə Bakıda dərs.','Bazar Bakıda dərs.'],
    ['Clay is included.','The lesson is included.'],
    ['Глина входит в стоимость.','Урок входит в стоимость.'],
    ['12 yanvar dərs.','13 yanvar dərs.']
  ]){
    assert.equal(preservesFacts(src,src),true);
    assert.equal(preservesFacts(src,bad),false);
  }
});
const rows=Array.from({length:4},(_,i)=>({views:(i+1)*20,comments:i+1,metricAvailability:{views:true,comments:true},details:{caption:i<2?'Why now?':'New topic',url:'reel'+i},platform:'Instagram',title:'New topic',publishedAt:new Date().toISOString()}));
test('only compare visible metrics with a sufficient sample',()=>{
  const r=profileNotes(rows,'en');
  assert.match(r.findings.join(' '),/1.5 \/ 3.5/);
  assert.equal(r.ideas.length,3);
  assert.ok(r.ideas[0].includes('New topic'));assert.ok(r.ideas[1].includes('Why now?'));
  assert.equal(profileNotes(rows.slice(0,1),'ru').findings.length,1);
});
test('guest transfer is one time and review publication requires approval',async()=>{
  const db={studioRecords:[],metrics:[]};
  const plus=studioPlus({db,base:'https://example.org',json:(_,status,data)=>({status,data}),bodyJson:r=>r.body,rateLimited:()=>false,normalizeText:x=>x||'',requireUser:req=>req.user,isSuperAdmin:u=>u.id==='admin',persist(){},v3:{ensurePersonalWorkspace:()=>({id:'personal'})}});
  const call=(op,body,user='test')=>plus.handle({user:{id:user},body,method:op==='public'?'GET':'POST'},{},{pathname:'/api/plus/'+op});
  const {ticket}=plus.preview('studio',rows,'en');
  assert.equal((await call('claim',{ticket})).status,200);
  assert.equal((await call('claim',{ticket},'other')).status,410);
  assert.equal(db.metrics.length,4);
  assert.ok(db.metrics.every(r=>r.workspaceId==='personal'&&r.userId==='test'));
  await call('review',{text:'My review',name:'Name',consent:true});
  const {id} = (await call('admin',{},'admin')).data.messages[0];
  await call('admin',{id,approved:true},'admin');
  assert.equal((await call('public')).data.reviews.length,1);
  await call('review',{remove:true});
  assert.equal((await call('public')).data.reviews.length,0);
});
test('weekly jobs run only when due and report only the owner workspace',async()=>{
  const me={id:'u',recoveryEmail:'u@example.test'};
  const db={users:[me],metrics:rows.map(r=>({...r,userId:'u',workspaceId:'ws'})).concat({...rows[0],userId:'other',workspaceId:'ws',platform:'Other'}),
    studioRecords:['weekly','watch'].map(kind=>({kind,userId:'u',ws:'ws',next:0,history:[],email:me.recoveryEmail,lang:'en'}))};
  const sent=[];
  const jobs=makeJobs({db,send:async(_,m)=>{sent.push(m.text);return {ok:true};},scan:async()=>rows,persist(){}});
  await jobs();await jobs();
  assert.equal(sent.length,1);assert.match(sent[0],/4 posts/);assert.doesNotMatch(sent[0],/Other/);
  assert.equal(db.studioRecords[1].history[0].views,50);
});
test('exit count requires inactivity, groups repeated stages by visit',()=>{
  const hits=['visit','profile','visit'].map((stage,i)=>({kind:'visit',stage,key:'a',at:i}));
  assert.equal(funnel(hits,100)[0].exits,0);
  assert.deepEqual(funnel(hits,1900000)[0],{stage:'visit',visits:1,exits:1});
});

test('only saved support messages reach Formspree, without the private lookup key',async t=>{
  const db={studioRecords:[]}, requests=[];
  let flushed=false,limited=false;
  const info=t.mock.method(console,'info',()=>{});
  const warn=t.mock.method(console,'warn',()=>{});
  const plus=studioPlus({db,base:'https://example.org',json:(_,status,data)=>({status,data}),
    bodyJson:r=>r.body,rateLimited:()=>limited,normalizeText:x=>x||'',persist(){flushed=false;},
    async flush(){flushed=true;},requireUser:()=>({id:'test'}),v3:{},
    supportFetch:async(url,options)=>{
      requests.push({url,options,flushed});
      return Response.json({ok:requests.length===1},{status:requests.length===1?200:422});
    }});
  const call=(op,body)=>plus.handle({body,method:'POST'},{},{pathname:'/api/plus/'+op});
  const text='Hesabatımı necə yükləyim?';
  await call('ticket',{text:'short'});
  limited=true;
  await call('ticket',{text});
  limited=false;
  await call('review',{text,consent:true,name:'Test'});
  assert.equal(requests.length,0);
  for(let i=0;i<2;i++){
    const {data:{key}}=await call('ticket',{text,lang:'az'});
    assert.ok(key);
    assert.equal((await call('lookup',{key})).data.reply,'');
    const req=requests[i];
    assert.ok(req.flushed);
    assert.equal(req.url,'https://formspree.io/f/mnpvlwyq');
    assert.equal(req.options.method,'POST');
    assert.equal(req.options.headers.Referer,'https://signalstudio.social/');
    assert.deepEqual(JSON.parse(req.options.body),{
      subject:'Signal Studio – Customer Support',message:text,language:'az',reference:db.studioRecords.at(-1).id
    });
  }
  assert.equal(requests.length,2);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(info.mock.callCount(),1);
  assert.equal(warn.mock.callCount(),1);
});
