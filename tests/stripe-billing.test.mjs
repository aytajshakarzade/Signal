import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHmac} from 'node:crypto';
const listen=async server=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));return `http://127.0.0.1:${server.address().port}`;};
test('Stripe mocked checkout, signed webhook, upgrade and cancellation; no synthetic customer email', async()=>{
 let checkoutParams,portalParams,uid,subStatus='active',priceId='price_go',paid=false;
 const subscription=()=>({id:'sub_demo',customer:'cus_demo',status:subStatus,metadata:{userId:uid,plan:'go'},items:{data:[{id:'si_demo',price:{id:priceId}}]}});
 const mock=createServer(async(req,res)=>{let body='';for await(const c of req)body+=c;const path=req.url.split('?')[0].replace('/api.stripe.com/v1','');let result;const params=new URLSearchParams(body);
 if(path.startsWith('/prices/')){const id=path.split('/').at(-1);result={id,active:true,currency:'usd',unit_amount:id==='price_go'?900:1900,recurring:{interval:'month',interval_count:1}};}
 else if(path==='/checkout/sessions'){checkoutParams=params;uid=params.get('client_reference_id');result={id:'cs_test_demo123',url:'https://checkout.stripe.com/test'};}
 else if(path==='/checkout/sessions/cs_test_demo123')result={client_reference_id:uid,metadata:{userId:uid,plan:'go'},mode:'subscription',status:'complete',payment_status:paid?'paid':'unpaid',subscription:'sub_demo'};
 else if(path==='/subscriptions/sub_demo')result=subscription();
 else if(path==='/billing_portal/sessions'){portalParams=params;result={url:'https://billing.stripe.com/test'};}
 else {res.statusCode=404;result={error:'not_found'};}
 res.setHeader('content-type','application/json');res.end(JSON.stringify(result));});
 const proxy=await listen(mock),reserve=createServer(),origin=await listen(reserve);await new Promise(r=>reserve.close(r));const temp=mkdtempSync(join(tmpdir(),'signal-stripe-'));
 const child=spawn(process.execPath,[resolve('src/server.mjs')],{env:{...process.env,SIGNAL_STUDIO_SKIP_DOTENV:'true',NODE_ENV:'test',PORT:origin.split(':').at(-1),BASE_URL:origin,DATA_FILE:join(temp,'data.json'),DB_DRIVER:'json',STRIPE_SECRET_KEY:'sk_test_mock',STRIPE_PRICE_GO:'price_go',STRIPE_PRICE_PRO:'price_pro',STRIPE_WEBHOOK_SECRET:'whsec_mock',SIGNAL_TEST_PROVIDER_PROXY:proxy,GROQ_API_KEY:'',APIFY_API_TOKEN:'',ONE_ACCOUNT_PER_IP:'false'},stdio:'ignore'});
 let cookie='';const request=async(path,method='GET',data,headers={})=>{const response=await fetch(origin+path,{method,headers:{'content-type':'application/json',cookie,...headers},...(data===undefined?{}:{body:typeof data==='string'?data:JSON.stringify(data)})});return [response,await response.json()];};
 try{for(let i=0;i<80;i++){try{if((await fetch(origin+'/api/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,50));}
 const [reg]=await request('/api/auth/register','POST',{name:'Billing User',username:'billing_user',password:'password123'});assert.equal(reg.status,201);cookie=reg.headers.get('set-cookie').split(';')[0];
 assert.equal((await request('/api/billing/checkout','POST',{plan:'go'}))[0].status,200);assert.equal(checkoutParams.get('line_items[0][price]'),'price_go');assert.equal(checkoutParams.has('customer_email'),false);
 assert.equal((await request('/api/billing/confirm','POST',{sessionId:'cs_test_demo123'}))[0].status,402);paid=true;
 assert.equal((await request('/api/billing/confirm','POST',{sessionId:'cs_test_demo123'}))[1].plan,'go');
 assert.equal((await request('/api/billing/checkout','POST',{plan:'pro'}))[0].status,200);assert.equal(portalParams.get('flow_data[subscription_update_confirm][items][0][price]'),'price_pro');
 const webhook=async(sign=true)=>{const raw=JSON.stringify({type:'customer.subscription.updated',data:{object:subscription()}});const t=Math.floor(Date.now()/1000);const hash=createHmac('sha256','whsec_mock').update(`${t}.${raw}`).digest('hex');return request('/api/stripe/webhook','POST',raw,{'stripe-signature':`t=${t},v1=${sign?hash:'0'.repeat(64)}`});};
 priceId='price_pro';assert.equal((await webhook(false))[0].status,400);assert.equal((await webhook())[0].status,200);assert.equal((await request('/api/billing/status'))[1].plan,'pro');
 subStatus='canceled';assert.equal((await webhook())[0].status,200);assert.equal((await request('/api/billing/status'))[1].plan,'free');
 }finally{child.kill();await new Promise(r=>child.once('exit',r));mock.closeAllConnections();await new Promise(r=>mock.close(r));rmSync(temp,{recursive:true,force:true});}
});
