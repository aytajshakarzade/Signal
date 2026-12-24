import assert from 'node:assert/strict';
import {signalRpc} from '../src/mcp.mjs';
const call=(method,params)=>signalRpc({id:1,jsonrpc:'2.0',method,params}).result;
assert.ok(call('initialize').capabilities.tools);
assert.ok(call('server/discover').supportedVersions.length);
const tools=call('tools/list').tools;
assert.equal(tools.length,4);
const text='Yeni kolleksiyamızı kəşf edin!',platform='Instagram',posts=Array.from({length:12},(_,i)=>({platform,views:100+i,likes:i}));
for(const [i,args] of [{text},{text,format:'reel'},{posts},{posts,platform,text}].entries()){
 const run=a=>call('tools/call',{name:tools[i].name,arguments:a});
 assert.ok(run({}).isError);
 const result=run(args);assert.ok(!result.isError);
 const data=JSON.parse(result.content[0].text);
 console.log(tools[i].name,JSON.stringify(data).slice(0,125));
 assert.ok([data.score,data.script?.length,data.sampleSize===12,data.estimate?.views][i]);
}
