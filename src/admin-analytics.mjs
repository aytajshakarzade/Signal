const DAY = 86400000;
export const ACTIVITY_RETENTION_DAYS = 90;
export const ACTIVITY_INTERVAL = 15000;
const views = new Set(['overview','lab','studio','calendar','trends','connections','reports','library','drafts','campaigns','brand','brandkit','competitors','team','rewards','billing','settings','admin','mimo','assistant','workspace']);
const dayKey = ms => new Date(ms).toISOString().slice(0,10);
const number = v => Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0;
const time = v => typeof v === 'number' ? v : Date.parse(v || '');
const planOf = u => ['go','pro'].includes(u.plan) ? u.plan : 'free';
export function createActivityTracker({getDb,persist,clock=Date.now}) {
  const previous = new Map();
  const rows = () => getDb().activityDays;
  function prune(at) { const cutoff=dayKey(at-(ACTIVITY_RETENTION_DAYS-1)*DAY); const d=getDb(); d.activityDays=d.activityDays.filter(r=>r.day>=cutoff); for(const [id,p] of previous) if(at-p.at>60000) previous.delete(id); }
  function consent(user, enabled) {
    user.activityConsent=enabled; user.activityConsentAt=new Date(clock()).toISOString(); previous.delete(user.id);
    if(!enabled) getDb().activityDays=rows().filter(r=>r.userId!==user.id);
    persist();
  }
  function forget(id) { previous.delete(id); getDb().activityDays=rows().filter(r=>r.userId!==id); }
  let lastPrune=0;
  function heartbeat(user, view) {
    if(user.activityConsent!==true) return {enabled:false,addedSeconds:0};
    const at=clock(); if(at-lastPrune>3600000){prune(at);lastPrune=at;}
    view=views.has(view)?view:'other';
    const p=previous.get(user.id); const gap=p?at-p.at:0;
    if(p && gap<10000) return {enabled:true,addedSeconds:0};
    previous.set(user.id,{at,view});
    const delta=p && gap<=25000 && p.view===view ? Math.min(15,Math.floor(gap/1000)) : 0;
    const day=dayKey(at); let row=rows().find(r=>r.userId===user.id&&r.day===day);
    if(!row){row={userId:user.id,day,seconds:0,lastSeenAt:null,views:{}};rows().push(row);}
    row.seconds+=delta;row.lastSeenAt=new Date(at).toISOString();const key=views.has(view)?view:'other';row.views[key]=(row.views[key]||0)+delta;
    persist();return {enabled:true,addedSeconds:delta};
  }
  function pause(id){previous.delete(id);}
  return {consent,forget,heartbeat,pause,prune};
}
export function adminReport(d, {days=30,search='',plan='all',sort='newest',page=1,limit=25,now=Date.now()}={}) {
  days=[7,30,90].includes(days)?days:30; limit=Math.min(100,Math.max(1,Math.floor(limit)||25));page=Math.max(1,Math.floor(page)||1);
  const first=dayKey(now-(days-1)*DAY), since=Date.parse(first), today=dayKey(now);
  const people=new Map(d.users.map(u=>[u.id,{id:u.id,name:String(u.name||''),username:String(u.username||''),email:u.emailOwnershipVerified!==false&&u.email&&!String(u.email).endsWith('@username.signal-studio.invalid')?u.email:null,profileType:u.profileType||'creator',plan:planOf(u),createdAt:u.createdAt||null,lastLoginAt:u.lastLoginAt||null,loginCount:number(u.analyticsLoginCount),lastSeenAt:null,activityConsent:u.activityConsent===true,activeSeconds:0,activeDays:0,viewSeconds:Object.create(null),aiFeatures:Object.create(null),aiRequests:0,aiFailed:0,inputTokens:0,outputTokens:0,tokenReportedRequests:0,content:0,analyses:0,calendar:0,campaigns:0,hasSubscription:Boolean(u.stripeSubscriptionId),billingStatus:u.stripeStatus||u.stripeSubscriptionStatus||null}])) ;
  const daily=Array.from({length:days},(_,i)=>({day:dayKey(since+i*DAY),newUsers:0,activeUsers:0,activeSeconds:0,aiRequests:0})); const byDay=new Map(daily.map(x=>[x.day,x]));
  const byPlan={free:0,go:0,pro:0},byFeature=Object.create(null),byProvider=Object.create(null),byView=Object.create(null);
  for(const u of people.values()){byPlan[u.plan]++;const t=time(u.createdAt);if(Number.isFinite(t)&&t>=since&&t<=now){const day=byDay.get(dayKey(t));if(day)day.newUsers++;}}
  for(const r of d.activityDays||[]){if(r.day<first||r.day>today)continue;const u=people.get(r.userId);if(!u||!u.activityConsent)continue;u.activeSeconds+=number(r.seconds);u.activeDays++;if(!u.lastSeenAt||time(r.lastSeenAt)>time(u.lastSeenAt))u.lastSeenAt=r.lastSeenAt;const day=byDay.get(r.day);if(day){day.activeUsers++;day.activeSeconds+=number(r.seconds);}for(const [k,v] of Object.entries(r.views||{}))if(views.has(k)||k==='other'){byView[k]=(byView[k]||0)+number(v);u.viewSeconds[k]=(u.viewSeconds[k]||0)+number(v);}}
  for(const e of d.aiUsageLog||[]){const t=time(e.createdAt);if(!Number.isFinite(t)||t<since||t>now)continue;const u=people.get(e.userId);if(!u)continue;u.aiRequests++;if(e.status==='failed')u.aiFailed++;u.inputTokens+=number(e.inputTokens);u.outputTokens+=number(e.outputTokens);if(number(e.inputTokens)+number(e.outputTokens)>0)u.tokenReportedRequests++;const f=String(e.feature||'unknown'),p=String(e.provider||'unknown');byFeature[f]=(byFeature[f]||0)+1;u.aiFeatures[f]=(u.aiFeatures[f]||0)+1;byProvider[p]=(byProvider[p]||0)+1;const day=byDay.get(dayKey(t));if(day)day.aiRequests++;}
  for(const [collection,key] of [['content','content'],['contentAnalyses','analyses'],['calendar','calendar'],['campaigns','campaigns']])for(const r of d[collection]||[]){const u=people.get(r.userId);if(u)u[key]++;}
  const all=[...people.values()];const sum=k=>all.reduce((a,u)=>a+u[k],0);const paid=all.filter(u=>u.hasSubscription&&u.plan!=='free');const q=String(search).trim().toLowerCase().slice(0,100);
  const filtered=all.filter(u=>(plan==='all'||u.plan===plan)&&(!q||[u.name,u.username,u.email,u.id].some(x=>String(x||'').toLowerCase().includes(q))));
  const sorter=({newest:(a,b)=>(time(b.createdAt)||0)-(time(a.createdAt)||0),active:(a,b)=>b.activeSeconds-a.activeSeconds,ai:(a,b)=>b.aiRequests-a.aiRequests,name:(a,b)=>a.name.localeCompare(b.name)})[['newest','active','ai','name'].includes(sort)?sort:'newest']||((a,b)=>(time(b.createdAt)||0)-(time(a.createdAt)||0));filtered.sort(sorter);const pages=Math.max(1,Math.ceil(filtered.length/limit));page=Math.min(page,pages);
  const collectionCounts=Object.fromEntries(['users','workspaces','workspaceMembers','clients','content','metrics','contentAnalyses','referenceCollections','referenceItems','aiConversations','aiMessages','aiRecommendations','aiBriefs','aiUsageLog','calendar','campaigns','competitors','brandKits','socialConnections','syncJobs','notifications','publishingJobs','auditLogs','activityDays'].map(k=>[k,Array.isArray(d[k])?d[k].length:0]));
  return {collectionCounts,generatedAt:new Date(now).toISOString(),period:{days,from:first,to:today,timezone:'UTC'},totals:{users:all.length,newUsers:daily.reduce((s,x)=>s+x.newUsers,0),trackedUsers:all.filter(u=>u.activeDays>0).length,consentedUsers:all.filter(u=>u.activityConsent).length,activeSeconds:sum('activeSeconds'),aiRequests:sum('aiRequests'),aiFailed:sum('aiFailed'),inputTokens:sum('inputTokens'),outputTokens:sum('outputTokens'),tokenReportedRequests:sum('tokenReportedRequests'),content:sum('content'),analyses:sum('analyses'),calendar:sum('calendar'),campaigns:sum('campaigns'),workspaces:(d.workspaces||[]).length,subscriptions:paid.length,estimatedMonthlyPlanValue:paid.reduce((s,u)=>s+(u.plan==='pro'?19:9),0)},byPlan,byFeature,byProvider,byView,daily,users:filtered.slice((page-1)*limit,page*limit),pagination:{page,pages,limit,total:filtered.length}};
}
