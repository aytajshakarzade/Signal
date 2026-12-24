import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {connector} from '../src/oauth.mjs';
import {site,scope,issuer,resource} from '../src/account.mjs';
const verifier=randomBytes(32).toString('base64url');
const user={username:'demo',verified:true,id:'one'},db={users:[user],sessions:[]};
const ctx={db,json:(_,status,body)=>({status,body}),bodyJson:r=>r.body,readRawBody:r=>r.body,getSessionUser:()=>user,persist(){},rateLimited:()=>false,configured:true,instagram:(u,input,done)=>{assert.equal(u.id,user.id);assert.equal(input.target,'demo');return done(200,{ok:true,items:[],imported:0})}};
async function run(path,body,token){
 const res={writeHead(status,h){this.status=status;this.h=h},end(body){return {body,status:this.status,h:this.h}}};
 return connector({headers:{origin:issuer,authorization:'Bearer '+token},url:path,method:body?'POST':'GET',body},res,new URL(path,issuer),ctx);
}
const p={client_id:'signal-site',resource,scope,redirect_uri:site+'/callback',response_type:'code',code_challenge_method:'S256',state:'abc',code_challenge:createHash('sha256').update(verifier).digest('base64url')};
const path='/oauth/authorize?'+new URLSearchParams(p);
assert.equal((await run(path+'&redirect_uri=https://example.org')).status,400);
async function approve(url){
 const nonce=(await run(url)).body.match(/value="([\w-]+)"/)[1];
 return run(url,'nonce='+nonce);
}
const code=new URL((await approve(path)).h.Location).searchParams.get('code');
const args=new URLSearchParams({...p,grant_type:'authorization_code',code,code_verifier:verifier});
assert.equal((await run('/oauth/token',args+'&code_verifier=bad')).status,400);
const token=(await run('/oauth/token',args)).body.access_token;
assert.ok(token);assert.equal((await run('/oauth/token',args)).status,400);
const rpc={jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'signal_account'}};
assert.equal((await run('/mcp',rpc)).status,401);
assert.equal((await run('/mcp',rpc,token)).status,200);
rpc.params={name:'import_instagram',arguments:{username:'@demo'}};
assert.equal((await run('/mcp',rpc,token)).body.result.isError,false);
await approve('/oauth/disconnect');
assert.equal((await run('/mcp',rpc,token)).status,401);
console.log('Account consent, PKCE, replay, permissions, mock import and revocation passed');
