import {inspectDraft,outline} from './ai/editor.mjs';
import {computeContentAnalytics,forecastPerformance} from './v3/analytics.mjs';
const str=maxLength=>({type:'string',minLength:1,maxLength});
const obj=(properties,required)=>({type:'object',properties,required,additionalProperties:false});
const metric={type:'integer',minimum:0,maximum:1e12};
const platform={type:'string',enum:['Instagram','TikTok','YouTube','LinkedIn','Facebook']};
const posts={type:'array',minItems:1,maxItems:60,items:obj({platform,title:str(500),views:metric,likes:metric,comments:metric,saves:metric,shares:metric},['platform','views'])};
const draft={text:str(3500),platform,goal:str(60),audience:str(120),language:{type:'string',enum:['az','en','ru']}};
const specs=[
 ['review_draft','Review supplied social copy with Signal Studio. Score is editorial, not a performance prediction.',obj(draft,['text']),a=>inspectDraft(a)],
 ['prepare_post','Turn supplied copy into a draft caption, reel, carousel or story. Never publishes.',obj({...draft,format:{type:'string',enum:['caption','reel','carousel','story']}},['text','format']),a=>outline(inspectDraft(a),a.format)],
 ['analyze_posts','Analyze user-provided metrics by platform. Omit unavailable counts. No live account access.',obj({posts},['posts']),a=>computeContentAnalytics(a.posts.map((p,i)=>({...p,id:String(i+1)})))],
 ['forecast_post','Estimate ranges from supplied historical posts on the same platform. Do not invent history.',obj({posts,text:str(1500),platform},['posts','text','platform']),a=>forecastPerformance({platform:a.platform,caption:a.text,text:a.text},a.posts)]
];
function valid(s,v){
 if(s.enum)return s.enum.includes(v);
 if(s.type==='object')return !!v&&typeof v==='object'&&!Array.isArray(v)&&s.required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>Object.hasOwn(s.properties,k)&&valid(s.properties[k],v[k]));
 if(s.type==='array')return Array.isArray(v)&&v.length>=s.minItems&&v.length<=s.maxItems&&v.every(x=>valid(s.items,x));
 if(s.type==='integer')return Number.isSafeInteger(v)&&v>=0&&v<=s.maximum;
 return typeof v==='string'&&!!v.trim()&&v.length<=s.maxLength;
}
export function signalRpc(q){
 const id=q?.id??null,reply={jsonrpc:'2.0',id};
 const error=(code,message)=>({...reply,error:{code,message}});
 if(q?.jsonrpc!=='2.0'||typeof q.method!=='string')return error(-32600,'Invalid Request');
 if(!Object.hasOwn(q,'id'))return null;
 const ok=result=>({...reply,result});
 const capabilities={tools:{}},serverInfo={name:'signal-studio',version:'1.0.0'};
 switch(q.method){
 case 'server/discover':return ok({supportedVersions:['2026-07-28'],capabilities,serverInfo});
 case 'initialize':return ok({protocolVersion:['2025-03-26','2025-06-18','2025-11-25'].includes(q.params?.protocolVersion)?q.params.protocolVersion:'2025-11-25',capabilities,serverInfo});
 case 'ping':return ok({});
 case 'tools/list':return ok({tools:specs.map(([name,description,inputSchema])=>({name,description,inputSchema,annotations:{readOnlyHint:true,openWorldHint:false,destructiveHint:false}}))});
 case 'tools/call':{
 const tool=specs.find(t=>t[0]===q.params?.name),a=q.params?.arguments;
 if(!tool)return error(-32602,'Unknown tool');
 if(valid(tool[2],a))try{return ok({content:[{type:'text',text:JSON.stringify(tool[3](a))}]})}catch{}
 return ok({isError:true,content:[{type:'text',text:'Check the supplied data against the tool schema.'}]});
 }
 default:return error(-32601,'Method not found');
 }
}
