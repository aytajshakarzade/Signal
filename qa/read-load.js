import http from 'k6/http';
import { sleep } from 'k6';
const base = __ENV.LOAD_BASE || 'http://127.0.0.1:4365';
if (!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(base)) throw Error('Loopback only');
const vus = Number(__ENV.LOAD_VUS || 10);
export const options = {scenarios:{reads:{executor:'per-vu-iterations',vus,iterations:4,maxDuration:'60s'}},discardResponseBodies:true};
const routes = ['/api/health/ready','/','/assets/styles.css?v=v60','/assets/app.js?v=v60'];
export default function () { http.get(base+routes[(__VU+__ITER)%routes.length]); sleep(0.05); }
export function handleSummary(data) {
  const m=data.metrics;
  return {stdout: JSON.stringify({vus,requests:m.http_reqs.values.count,rps:m.http_reqs.values.rate,
    failureRate:m.http_req_failed.values.rate,p95ms:m.http_req_duration.values['p(95)']})+'\n'};
}
