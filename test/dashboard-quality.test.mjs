import test from 'node:test';
import assert from 'node:assert/strict';
import {forecastPerformance} from '../src/v3/analytics.mjs';
import {coverAdvice,matchesLanguage} from '../src/ai/creator-quality.mjs';
import {metricLeaders,selectMetric} from '../src/v4/evidence.mjs';
import {detectIntent} from '../src/v4/agent.mjs';
import {studioPlus} from '../src/studio-plus.mjs';

const items=[['A',12000,120],['B',2000,200],['C',0,300]].map(([title,views,likes])=>({title,views,likes,platform:'TikTok'}));
test('ER leaders use the requested rate even when views are requested too',()=>{
 for(const [lang,message] of [['az','Yalnız TikTok üzrə ən yüksək ER olan paylaşımın adını, baxış sayını və ER faizini yaz.'],['ru','Покажи пост с самым высоким ER и просмотры'],['en','Which post has the highest ER? Include views.']]){
  assert.equal(detectIntent(message)?.tool,'top_content');
  assert.equal(selectMetric(message),'er');
  const {data,reply}=metricLeaders(items,'er',false,lang,message);
  assert.equal(data.TikTok.length,1);
  assert.match(reply,/B.*10%.*2000/);
 }
 assert.equal(selectMetric('Ən çox baxış alan paylaşımın ER faizi'),'views');
 assert.match(metricLeaders(items,'er',true,'az').reply,/A.*1%/);
});
test('public imports do not affect personal predictions',()=>{
 const history=Array.from({length:6},(_,i)=>({...items[0],publishedAt:new Date().toISOString(),source:'apify:TikTok',profileTarget:'other',views:100000+i}));
 const draft={platform:'TikTok',text:'QA'};
 assert.equal(forecastPerformance(draft,history).sampleSize,0);
 const own=history.map(i=>({...i,source:'csv',profileTarget:null,views:100}));
 assert.deepEqual(forecastPerformance(draft,history.concat(own)),forecastPerformance(draft,own));
 assert.equal(forecastPerformance(draft,own).sampleSize,6);
});
test('wrong-language guidance and unverified visual descriptions are excluded',()=>{
 assert.equal(matchesLanguage('The background has a white line.','az'),false);
 assert.equal(matchesLanguage('Giriş cümləsini qısalt.','az'),true);
 assert.equal(matchesLanguage('Проверь заголовок.','ru'),true);
 assert.deepEqual(coverAdvice(['invented object','crop','crop','constructor'],'az').length,1);
 assert.match(coverAdvice(['contrast'],'az')[0],/kontrast/);
});
test('partial series retains usable AI lines, exact facts and actual line breaks',async()=>{
 const text='Bakıda şənbə günü keramika dərsi. Qiymət 25 AZN. Gil qiymətə daxildir.';
 const db={studioRecords:[],metrics:[]};
 const user={id:'test'};
 const aiLines=['İlk fincanını necə bəzəyərdin?','İlk fincanını necə bəzəyərdin?','Bilet 99 AZN-dir.','What color do you prefer?'];
 const plus=studioPlus({db,base:'https://example.org',json:(_,status,data)=>({status,data}),bodyJson:r=>r.body,rateLimited:()=>false,normalizeText:x=>x||'',requireUser:()=>user,persist(){},canAI:true,ask:async()=>({items:aiLines}),
 v3:{ensurePersonalWorkspace:()=>({id:'personal'}),overDailyLimit:()=>false,recordUsage(){},internal:{auth:()=>({user,ws:{id:'personal'},member:{}}),workspaceItems:()=>[],headerClientId:()=>''}}});
 const {data}=await plus.handle({method:'POST',body:{text,lang:'az'}},{},{pathname:'/api/plus/series'});
 assert.equal(data.used,1);
 assert.equal(new Set(data.items).size,10);
 assert.ok(data.items.every(s=>s.includes(text)&&s.includes('\n\n')&&!s.includes('\\n')&&!s.includes('99 AZN')));
});
