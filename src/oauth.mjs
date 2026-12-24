import {createHash,randomBytes} from 'node:crypto';
import {issuer,resource,site,scope,accountTools,result} from './account.mjs';
import {signalRpc} from './mcp.mjs';
const random=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('base64url');
const clients=new Map([['signal-site',site+'/callback'],['signal-chatgpt',process.env.SIGNAL_CHATGPT_CALLBACK||'https://chatgpt.com/connector_platform_oauth_redirect']]);
const pending=new Map();
const accepted=s=>typeof s==='string'&&/^[\w-]{43}$/.test(s);
export async function connector(req,res,url,ctx){
 const {db,json,bodyJson,readRawBody,getSessionUser,persist,rateLimited,instagram,configured}=ctx;
 const path=url.pathname,post=req.method==='POST',send=(status,data,h)=>json(res,status,data,h);
 const fail=(error='invalid_request')=>send(400,{error});
 if(path==='/.well-known/oauth-protected-resource/mcp'||path==='/.well-known/oauth-protected-resource')return send(200,{resource,authorization_servers:[issuer],scopes_supported:scope.split(' ')});
 if(path==='/.well-known/oauth-authorization-server')return send(200,{issuer,authorization_endpoint:issuer+'/oauth/authorize',token_endpoint:issuer+'/oauth/token',response_types_supported:['code'],grant_types_supported:['authorization_code'],token_endpoint_auth_methods_supported:['none'],code_challenge_methods_supported:['S256'],scopes_supported:scope.split(' ')});
 if(rateLimited(req,'signal-connector',180,60000))return send(429,{error:'rate_limit'});
 const now=Date.now();
 for(const [k,v] of pending)if(v.until<now)pending.delete(k);
 if(path==='/oauth/authorize'||path==='/oauth/disconnect'){
  const revoke=path.endsWith('disconnect'),p=Object.fromEntries(url.searchParams);
  if(!revoke&&(!clients.has(p.client_id)||clients.get(p.client_id)!==p.redirect_uri||!/^https:\/\/(chatgpt\.com|signal-studio-mimo\.aytaj-shakar-8053\.chatgpt\.site)\//.test(p.redirect_uri)||p.response_type!=='code'||p.code_challenge_method!=='S256'||!accepted(p.code_challenge)||!p.state||p.state.length>1024||p.resource!==resource||scope.split(' ').some(s=>!p.scope?.split(' ').includes(s))))return fail();
  const user=getSessionUser(req);
  const page=html=>{res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});return res.end('<meta name="viewport" content="width=device-width"><title>Signal Studio · ChatGPT</title><body style="background:#17132b;color:white;font:18px/1.6 system-ui;max-width:520px;margin:12vh auto;padding:24px"><b style="color:#baf9e2">SIGNAL STUDIO × CHATGPT</b>'+html+'</body>')};
  if(!user)return page('<h1>Signal hesabına daxil ol</h1><a style="color:white" href="/?auth=login" target="_blank" rel="noopener">Giriş səhifəsini aç ↗</a><p>Girişdən sonra bu səhifəyə qayıt və yenilə.</p>');
  if(!post){
   if(pending.size>3000)return send(503,{error:'busy'});
   const nonce=random();pending.set(nonce,{user:user.id,path:req.url,until:now+300000});
   const label=revoke?'Bütün ChatGPT bağlantılarını ləğv et':'İcazə ver';
   return page('<h1>'+String(user.username||user.name||'Signal').replace(/[<>&"]/g,'')+'</h1>'+(revoke?'':'<p>ChatGPT 7 gün ərzində istifadəçi adını və planını görə, sorğunla Apify vasitəsilə açıq Instagram paylaşımlarını iş məkanına yaza və nəticələri oxuya bilər. Profil limitin istifadə olunur.</p>')+'<form method="post"><input type="hidden" name="nonce" value="'+nonce+'"><button style="padding:14px;border-radius:20px">'+label+'</button></form><a href="/" style="color:white">İmtina et</a>');
  }
  if(req.headers.origin!==issuer)return fail();
  const n=new URLSearchParams(String(await readRawBody(req,2048))).get('nonce'),entry=pending.get(n);
  if(!entry||entry.path!==req.url||entry.user!==user.id)return fail();
  pending.delete(n);
  if(revoke){db.sessions=db.sessions.filter(s=>!(s.mcp&&s.userId===user.id));for(const [k,v] of pending)if(v.user===user.id)pending.delete(k);persist();return page('<h1>Bağlantılar ləğv edildi</h1>')}
  const code=random();pending.set(hash(code),{user:user.id,p,until:now+90000});
  const redirect=new URL(p.redirect_uri);
  for(const [k,v] of Object.entries({code,state:p.state,iss:issuer}))redirect.searchParams.set(k,v);
  res.writeHead(303,{Location:redirect.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});return res.end();
 }
 if(!post)return send(405,{}, {Allow:'POST'});
 if(path==='/oauth/token'){
  const p=Object.fromEntries(new URLSearchParams(String(await readRawBody(req,8192)))),key=hash(p.code||''),grant=pending.get(key);
  if(!grant?.p||p.grant_type!=='authorization_code'||p.resource!==resource||p.client_id!==grant.p.client_id||p.redirect_uri!==grant.p.redirect_uri||!/^[-._~\w]{43,128}$/.test(p.code_verifier||'')||hash(p.code_verifier)!==grant.p.code_challenge)return fail('invalid_grant');
  pending.delete(key);
  const token=random(),ttl=604800;
  db.sessions.push({id:random(),mcp:true,userId:grant.user,createdAt:now,expiresAt:now+ttl*1000,tokenHash:'mcp:'+hash(token)});persist();
  return send(200,{token_type:'Bearer',access_token:token,expires_in:ttl,scope});
 }
 if(req.headers.origin&&![issuer,'https://chatgpt.com'].includes(req.headers.origin))return send(403,{});
 let q;try{q=await bodyJson(req,150000)}catch{return send(400,{jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}})}
 const base=signalRpc(q);
 if(!base){res.writeHead(202);return res.end()}
 if(base.result?.tools)base.result.tools.push(...accountTools);
 if(q.method!=='tools/call'||!accountTools.some(t=>t.name===q.params?.name)||q.jsonrpc!=='2.0')return send(200,base);
 const token=req.headers.authorization?.match(/^Bearer ([\w-]{43})$/i)?.[1];
 const key=token&&'mcp:'+hash(token),grant=key&&db.sessions.find(s=>s.mcp&&s.tokenHash===key&&s.expiresAt>now);
 const user=grant&&db.users.find(u=>u.id===grant.userId&&u.verified);
 if(!user||user.ownerAccount&&!ctx.isOwner(user))return send(401,{error:'invalid_token'},{'WWW-Authenticate':'Bearer resource_metadata="'+issuer+'/.well-known/oauth-protected-resource/mcp", scope="'+scope+'"'});
 if(q.params.name==='signal_account')return send(200,result(q.id,{connected:true,username:user.username,plan:user.plan||'free',instagramConfigured:configured,revoke:issuer+'/oauth/disconnect'}));
 const a=q.params.arguments;
 if(typeof a?.username!=='string'||!/^@?[A-Za-z0-9_.]{1,30}$/.test(a.username)||!Number.isInteger(a.limit??5)||(a.limit??5)<1||(a.limit??5)>25)return send(200,result(q.id,{error:'invalid_profile'},true));
 return instagram(user,{platform:'instagram',target:a.username.replace(/^@/,''),limit:a.limit??5},(status,data)=>send(200,result(q.id,data.ok?{target:data.target,imported:data.imported,updated:data.duplicates,fetchedAt:data.fetchedAt,posts:data.items.map(i=>({url:i.details?.url,title:String(i.title||i.details?.caption||'').slice(0,300),views:i.views,likes:i.likes,comments:i.comments,publishedAt:i.publishedAt,metricAvailability:i.metricAvailability}))}:{error:data.code||'import_failed'},status>=400)));
}
