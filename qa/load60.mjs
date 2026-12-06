// Local-only synthetic read workload; does not create users or hit paid APIs.
import { performance } from 'node:perf_hooks';
const base=process.env.LOAD_BASE || 'http://127.0.0.1:4300';
const u=new URL(base);if(!['127.0.0.1','localhost','[::1]'].includes(u.hostname))throw Error('Local targets only');
const routes=['/api/health/ready','/','/assets/styles.css?v=20261206-v50','/assets/app.js?v=20261206-v50'];
for(const p of routes)await (await fetch(base+p)).arrayBuffer();
for(const concurrency of [10,50,100,250,500,1000]){
 let samples=[],errors=0;const start=performance.now();
 await Promise.all(Array.from({length:concurrency},(_,worker)=> (async()=>{for(let i=0;i<4;i++){const t=performance.now();try{const r=await fetch(base+routes[(worker+i)%routes.length],{signal:AbortSignal.timeout(15000)});await r.arrayBuffer();if(!r.ok)errors++;}catch{errors++;}samples.push(performance.now()-t);}})()));
 const elapsed=performance.now()-start;samples.sort((a,b)=>a-b);const q=p=>Math.round(samples[Math.ceil(samples.length*p)-1]*10)/10;
 console.log(JSON.stringify({concurrency,requests:samples.length,errors,rps:Math.round(samples.length/elapsed*1000),p50ms:q(.5),p95ms:q(.95),p99ms:q(.99)}));
}
