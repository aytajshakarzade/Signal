import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectDraft, assess, faithful, alternatives, outline, comparison} from '../src/ai/editor.mjs';
import {classifyHook, classifyCategory, computeContentAnalytics} from '../src/v3/analytics.mjs';
import {describeAnalytics} from '../src/v4/evidence.mjs';
import {detectIntent} from '../src/v4/agent.mjs';
import {renderPage} from '../src/seo.mjs';
import {readFileSync} from 'node:fs';

const brief={text:'Salam dostlar! Sizin üçün möhtəşəm xəbərimiz var. Şənbə günü Bakıda ilk keramika dərsimiz keçiriləcək. Qiymət 25 AZN-dir. Gil və alətlər qiymətə daxildir.',goal:'leads',language:'az',platform:'Instagram',audience:'Yeni başlayanlar'};
test('an actual detail replaces a greeting and price and inclusions survive a provider outage',()=>{
  const d=inspectDraft(brief);
  const {review}=assess(brief,d);
  assert.match(review.headline,/Salam dostlar.*Şənbə günü/);
  assert.match(review.revised,/^Şənbə.*keramika/);
  assert.match(review.revised,/25 AZN-dir\.\nGil və alətlər/);
  assert.doesNotMatch(review.revised,/Salam|möhtəşəm/);
  assert.match(review.experiment,/müraciət/);
  assert.match(review.guidance,/Yeni başlayanlar/);
  const edited=inspectDraft({...brief,text:review.revised});
  assert.ok(edited.score>d.score);
  assert.ok(edited.engagement>d.engagement);
  assert.equal(alternatives(d,'hook').length,3);
  assert.equal(new Set(alternatives(d,'cta').map(x=>x.text)).size,3);
  assert.match(JSON.stringify(outline(d,'reel').script),/25 AZN/);
  for(const format of ['carousel','story']){
    const slides=outline(d,format).carouselSlides;
    assert.ok(slides.length>=3);
    assert.match(JSON.stringify(slides),/Gil və alətlər/);
    assert.doesNotMatch(JSON.stringify(slides),/Birinci addım|İkinci addım/);
  }
});
test('the last question does not inflate the opening, and Azerbaijani word parts do not count as calls to action',()=>{
  const text='Salam dostlar! Paylaşımları analiz edirik. İzləyicilərin sayı artır.';
  const a=inspectDraft({text}),b=inspectDraft({text:text+' Fikrin nədir?'});
  assert.equal(a.hook,b.hook);
  assert.ok(b.engagement>a.engagement);
  assert.doesNotMatch(a.findings.join(' '),/Bir neçə hərəkət/);
  assert.equal(classifyHook('25 AZN qiymətə gil daxildir.'),'bold_statement');
  assert.equal(classifyHook('Sən bu şənbə Bakıda olacaqsan.'),'direct_address');
  assert.notEqual(classifyCategory({title:'A new outfit for the day'}),'it_technology');
});
test('a poll stays a poll and a click goal requires a destination',()=>{
  const poll='Menyuda limonlu tart qalsın, yoxsa püstəli tort? Cüməyədək şərhdə seçimini yaz.';
  const a=inspectDraft({text:poll});
  assert.doesNotMatch(a.findings.join(' '),/birbaşa cavabı/);
  assert.equal(a.revised.match(/\?/g).length,1);
  const click=inspectDraft({text:poll,goal:'clicks'});
  assert.match(click.findings.join(' '),/keçidin yeri/);
  assert.doesNotMatch(click.revised,/https|bio/);
  const text='Proqramı oxumaq üçün linkə keç. https://example.com/apply?ref=25';
  assert.ok(inspectDraft({text,goal:'clicks'}).revised.includes('https://example.com/apply?ref=25'));
  assert.notEqual(inspectDraft({...brief,platform:'LinkedIn'}).guidance,inspectDraft(brief).guidance);
});
test('avoid invented offers, missing or altered prices, percentages, addresses and fake AI labels',()=>{
  const d=inspectDraft(brief);
  for(const revised of [d.revised.replace('25 AZN','20 AZN'),d.revised.replace('25 AZN','pulsuz'),d.revised+' 90% endirim.',d.revised+' https://example.com',d.revised+' @newbrand']){
    const answer=assess(brief,d,{revised});
    assert.equal(answer.engine,'rule_based');
    assert.equal(answer.review.revised,d.revised);
  }
  const valid=assess(brief,d,{revised:d.revised,diagnosis:'Keramika dərsinin qiyməti gec görünür.'});
  assert.equal(valid.engine,'groq');
  assert.equal(valid.review.rewriteSource,'groq');
  assert.equal(faithful('Bilet 20 AZN-dir','Bilet 20 USD-dir',true),false);
  assert.equal(inspectDraft({text:'Salam!!! Salam!!!'}).revised,'');
});
test('per-view comparisons exclude unreported counts and zero views, while keeping true zero',()=>{
  const items=[{views:1000,comments:0},{views:500,comments:5},{views:1000,comments:20},{views:0,comments:900},{views:500,comments:0,metricAvailability:{comments:false}}].map((x,i)=>({...x,id:String(i),title:'Keramika dərsi '+i,platform:'Instagram'}));
  const copy=comparison(items,brief.text,'engagement','az');
  assert.match(copy,/Keramika/);
  assert.match(copy,/şərh · 10 \(n=3\)/);
  assert.doesNotMatch(comparison(items,brief.text,'leads','az'),/şərh/);
  const result=describeAnalytics(computeContentAnalytics(items),'az',{comparison:{platforms:[{platform:'Instagram',previous:{posts:6,erAvailable:5,medianEngagementRate:2}}]}});
  assert.match(result,/-1 faiz bəndi/);
  assert.match(result,/kənarda qalan paylaşımlar · 2/);
});
test('Mimo distinguishes reviews, follow-ups and performance, and each editor loads the review renderer',()=>{
  assert.equal(detectIntent('Review my caption for LinkedIn'),null);
  assert.equal(detectIntent('Bu mətni analiz et. Salam, mənim adım...'),null);
  assert.equal(detectIntent('Sabah nə paylaşım?').options.next,true);
  assert.equal(detectIntent('Hansı Reels formatı daha yaxşıdır?').options.dimension,'formats');
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  for(const path of ['/predictor',...['az','en','ru'].map(code=>'/'+code+'/ai-caption-checker')]){
    const page=renderPage(html,path);
    assert.match(page,/review\.js\?v=/);
    assert.match(page,/review\.css\?v=/);
  }
});
test('reject cosmetic rewrites, anonymous registration instructions and altered event days',()=>{
  const d=inspectDraft(brief);
  for(const revised of [brief.text.replace('!','.'),d.revised.replace(/Bizə.*/,'İndi qeydiyyatdan keçin!'),d.revised.replace('Şənbə günü','Bazar günü')]){
    assert.equal(assess(brief,d,{revised}).review.rewriteSource,'rules');
  }
  const poll={text:'Menyuda limonlu tart qalsın, yoxsa püstəli tort? Cüməyədək şərhdə seçimini yaz.',language:'az',goal:'engagement'};
  const answer=assess(poll,inspectDraft(poll),{revised:poll.text.replace(/\.$/,'!')});
  assert.match(answer.review.revised,/A · limonlu tart\nB · püstəli tort/);
  assert.match(answer.review.revised,/Cüməyədək şərhdə A və ya B yaz/);
  assert.equal(answer.engine,'rule_based');
  const other=inspectDraft({...poll,text:'Kanalda səyahət olsun, yoxsa kulinariya? Şərhdə seçimini yaz.'});
  assert.match(other.revised,/A · səyahət\nB · kulinariya/);
});

test('a rewrite must keep the object of an Azerbaijani question',()=>{
  const text='Paylaşım üçün mövzu tapa bilmirsən? Bu 3 sualı yaz. Müştərin ən çox nə soruşur? Nəyi səhv edir? Nəyə vaxt itirir? İlk sualını şərhdə paylaş.';
  const input={text,platform:'Instagram',goal:'engagement',language:'az'};
  const revised=text.replace('Nəyə vaxt itirir?','Nə vaxt itir?')+' Sənin təcrübəndə nə fərqli olub?';
  assert.equal(faithful(revised,text,true),false);
  const response=assess(input,inspectDraft(input),{revised});
  assert.equal(response.review.rewriteSource,'rules');
  assert.doesNotMatch(response.review.revised||'',/Nə vaxt itir[?]/);
});

test('a question exercise and sharing in the comments keep one closing request',()=>{
  const text='Paylaşım üçün mövzu tapa bilmirsən? Bu 3 sualı yaz. Müştərin ən çox nə soruşur? Nəyi səhv edir? Nəyə vaxt itirir? İlk sualını şərhdə paylaş.';
  const input={text,goal:'engagement',language:'az'};
  const draft=inspectDraft(input);
  assert.equal(draft.cta,'İlk sualını şərhdə paylaş.');
  assert.doesNotMatch(draft.findings.join(' '),/Bir neçə hərəkət|ikinci sual/);
  for(const ai of [null,{revised:text+' Sənin təcrübəndə nə fərqli olub?'}]){
    const {review}=assess(input,draft,ai);
    assert.match(review.revised,/Nəyə vaxt itirir[?]/);
    assert.ok(review.revised.endsWith(draft.cta));
    assert.equal(review.revised.split('?').length,text.split('?').length);
  }
  assert.match(inspectDraft({text:'Bu fikri sına. Bəyən, paylaş və saxla.'}).findings.join(' '),/Bir neçə hərəkət/);
});
