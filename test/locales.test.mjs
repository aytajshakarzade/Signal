import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {pages,renderPage} from '../src/seo.mjs';
import {toolPages} from '../src/english.mjs';
import {blog} from '../src/blog.mjs';
import {detectIntent} from '../src/v4/agent.mjs';
const read = name => readFileSync(new URL('../public/'+name,import.meta.url),'utf8');

test('localized tools keep the same functionality and link to all translations',()=>{
  assert.equal(toolPages.size,9);
  for (const [path,item] of toolPages) {
    const html=renderPage('',path);
    assert.ok(html.includes('<html lang="'+item.lang+'">'));
    assert.ok(html.includes('<h1>'+item.name+'</h1>'));
    assert.match(html,/data-localized-page/);
    for (const [code,url] of Object.entries(item.routes)) {
      assert.equal(toolPages.get(url).key,item.key);
      assert.ok(html.includes('hreflang="'+code+'" href="https://signalstudio.social'+url+'"'));
      assert.ok(html.includes('data-locale="'+code+'"'));
    }
    for (const [,href] of html.matchAll(/href="(\/[^"]*)"/g)) {
      const target=href.split(/[?#]/)[0];
      if (!target.startsWith('/assets/')) assert.ok(pages.has(target),href);
    }
    if (item.key==='calc') assert.match(html,/value="Followers"/);
    if (item.key==='write') assert.match(html,/value="Friendly"/);
    if (item.key==='check') assert.match(html,/value="engagement"/);
  }
  assert.equal(blog.get('/ru/blog').list.length,5);
  const first=renderPage('',blog.get('/ru/blog').list[0].path);
  assert.match(decodeURIComponent(first.match(/charset=utf-8,([^"]+)/)[1]),/Понедельник/);
});

function visit(query,stored,denied=false) {
  const location = new URL('https://signalstudio.social/features'+query+'#tools');
  const root={lang:'az'}, links=[{dataset:{tool:'ai-caption-generator'}}], blogLink={};
  const infoLinks=['/terms','/privacy'].map(info=>({dataset:{info}}));
  const scripts=[],sources=['i18n-v3.js','i18n.js'].map(languageScript=>({dataset:{languageScript}}));
  const buttons=['az','en','ru'].map(language=>({
    dataset:{language},classList:{toggle(){}},setAttribute(_,v){this.pressed=v;},
    handlers:new Set(),addEventListener(_,fn){this.handlers.add(fn);},removeEventListener(_,fn){this.handlers.delete(fn);},
    click(){for(const fn of this.handlers)fn({currentTarget:this});}
  }));
  const nodes=['Formatları müqayisə et','Hansı format daha yaxşı nəticə göstərib?','Səmimi və peşəkar','Mənim sualım · Kontent növü'].map((nodeValue,i)=>({
    nodeValue,nodeType:3,parentElement:{closest(){return i===3?{}:null;}}
  }));
  nodes[2].parentElement={tagName:'OPTION',value:nodes[2].nodeValue,closest(){return null;},hasAttribute(){return !!this.explicit;},setAttribute(k,v){this.explicit=v;}};
  const document={documentElement:root,body:{},nodeType:9,head:{append(s){scripts.push(s);}},
    querySelector(){return null;},createElement(){return {};},
    querySelectorAll(s){return ({'[data-language]':buttons,'meta[data-language-script]':sources,'a[data-info]':infoLinks,'a[data-blog]':[blogLink],'a[data-tool]':links})[s]||[];},
    createTreeWalker(){let n=0;return {nextNode(){return this.currentNode=nodes[n++];}};}
  };
  const context={window:{location,dispatchEvent(){}},document,Node:{TEXT_NODE:3,ELEMENT_NODE:1},NodeFilter:{SHOW_TEXT:4},
    location,history:{replaceState(a,b,url){location.href=url.href;}},URL,URLSearchParams,
    localStorage:{getItem(){if(denied)throw Error();return stored;},setItem(k,v){if(denied)throw Error();if(k==='signalStudioLanguageV9')stored=v;},removeItem(){}},
    CustomEvent:class{},MutationObserver:class{observe(){} disconnect(){} takeRecords(){}}
  };
  runInNewContext(read('assets/languages.js'),context);
  const load = ()=>{for(const s of scripts){runInNewContext(read('assets/'+s.src),context);s.onload();}};
  return {location,root,buttons,load,nodes,blogLink,links,infoLinks,window:context.window,stored:()=>stored};
}

test('URL, storage, asynchronous dictionaries, dynamic UI and chat prompts agree in AZ, EN and RU',()=>{
  const p=visit('?lang=ru&ref=demo','en');
  assert.equal(p.window.SignalI18n.getLanguage(),'ru');
  p.load();
  assert.equal(p.nodes[0].nodeValue,'Сравнить форматы');
  assert.equal(p.blogLink.href,'/ru/blog');
  assert.equal(p.links[0].href,'/ru/ai-caption-generator');
  assert.equal(p.nodes[2].parentElement.explicit,'Səmimi və peşəkar');
  const api=p.window.SignalI18n;
  const prompts=[...read('index.html').matchAll(/data-chat-prompt="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(prompts.length,4);
  for(const i of [1,2,0,1,0]) {
    const lang=['az','en','ru'][i];
    p.buttons[i].click();
    assert.equal(p.root.lang,lang);
    assert.equal(p.stored(),lang);
    assert.equal(p.location.searchParams.get('lang'),lang);
    assert.equal(p.location.searchParams.get('ref'),'demo');
    assert.equal(p.location.hash,'#tools');
    assert.equal(p.nodes[0].nodeValue,['Formatları müqayisə et','Compare formats','Сравнить форматы'][i]);
    const prefix=lang==='az'?'':'/'+lang;
    assert.deepEqual(p.infoLinks.map(a=>a.href),[prefix+'/terms',prefix+'/privacy']);
    assert.equal(p.nodes[3].nodeValue,'Mənim sualım · Kontent növü');
    assert.deepEqual(prompts.map(q=>detectIntent(api.t(q))?.tool),['performance','content_plan','top_content','build_report']);
    assert.equal(p.buttons.filter(b=>b.pressed==='true').length,1);
  }
});
test('last selection wins even if dictionaries are loading and storage is blocked',()=>{
  const p=visit('?lang=ru','az',true);
  p.buttons[1].click();
  p.load();
  assert.equal(p.nodes[0].nodeValue,'Compare formats');
  p.buttons[0].click();
  assert.equal(p.nodes[0].nodeValue,'Formatları müqayisə et');
});
test('all rendered Azerbaijani page labels and prompts have complete translations',()=>{
  const p=visit('','en');
  p.load();
  const markup=read('index.html').replace(/<(script|style|code|svg)\b[^>]*>[\s\S]*?<\/\1>/g,'<skip>');
  const values=[...markup.matchAll(/>([^<>]+)(?=<)|(?:placeholder|title|aria-label|data-chat-prompt)="([^"]+)"/g)].map(m=>(m[1]||m[2]).trim());
  for(const lang of ['en','ru']){
    p.window.SignalI18n.setLanguage(lang);
    const leftovers=values.filter(v=>v!=='Azərbaycan dili' && /[əıƏİşŞğĞçÇ]/.test(p.window.SignalI18n.t(v)));
    assert.deepEqual([...new Set(leftovers)],[]);
  }
});

test('number formatting tracks language and handles browsers with incomplete Azerbaijani data', async()=>{
  const p=visit('','az');
  p.buttons[1].click();
  p.load();
  for(const [i,decimal] of [[1,'5.25'],[2,'5,25'],[0,'5,25']]){
    p.buttons[i].click();
    assert.equal((5.25).toLocaleString(p.window.SignalLocale.numberLocale()),decimal);
  }
  const form={dataset:{mode:'rate'},querySelector:()=>({}),addEventListener(){}};
  const output={append(node){this.nodes.push(node);},replaceChildren(){this.nodes=[];},focus(){}};
  const document={documentElement:{lang:'az'},body:{hasAttribute:()=>true},querySelectorAll:()=>[],
    getElementById:id=>id==='tool'?form:output,createElement:()=>({})};
  class FormData { constructor(){return Object.entries({base:2000, likes:100, basis:'Followers'});} }
  const browser={document,FormData,URLSearchParams,location:{search:''},
    Intl:{NumberFormat:class extends Intl.NumberFormat{constructor(locale,opts){super(locale==='az-AZ'?'en-US':locale,opts);}}}};
  browser.window=browser;
  runInNewContext(read('assets/languages.js'),browser);
  assert.equal(new browser.Intl.NumberFormat(browser.SignalLocale.numberLocale()).format(1234.5),'1.234,5');
  runInNewContext(read('assets/tools.js'),browser);
  await form.onsubmit({preventDefault(){}});
  assert.equal(output.nodes[0].textContent,'5,00%');
  assert.equal(output.nodes[1].textContent,'100 qarşılıqlı əlaqə ÷ 2.000 izləyici × 100');
});

test('terms and privacy render a single language with matching navigation and metadata', () => {
  const topics = {
    terms: {az:'İstifadə şərtləri', en:'Terms of use', ru:'Условия использования'},
    privacy: {az:'Məxfilik', en:'Privacy', ru:'Конфиденциальность'}
  };
  const home = {az:'/', en:'/en', ru:'/?lang=ru'};
  for (const [slug, titles] of Object.entries(topics)) {
    const path = code => (code === 'az' ? '/' : '/' + code + '/') + slug;
    for (const [lang, title] of Object.entries(titles)) {
      const html = renderPage('', path(lang));
      assert.ok(html.includes('<html lang="' + lang + '">'));
      assert.ok(html.includes('<title>' + title + ' | Signal Studio</title>'));
      assert.ok(html.includes('<h1>' + title + '</h1>'));
      assert.equal(html.match(/<article\b/g)?.length, 1);
      assert.equal(html.match(/<p>/g)?.length, 3);
      assert.equal(html.match(/aria-current="page"/g)?.length, 1);
      assert.ok(html.includes('href="' + path(lang) + '" aria-current="page"'));
      assert.ok(html.includes('href="' + home[lang] + '#pricing"'));
      for (const [code, heading] of Object.entries(titles)) {
        assert.ok(html.includes('hreflang="' + code + '" href="https://signalstudio.social' + path(code) + '"'));
        assert.match(html, new RegExp('data-locale="' + code + '"[^>]*href="' + path(code) + '"'));
        if (code !== lang) assert.ok(!html.includes(heading));
      }
    }
  }
});

test('legacy information links select the requested translation without changing other anchors', () => {
  function redirect(search, hash, info = true) {
    let target;
    const document = {
      documentElement:{lang:'az'}, body:{hasAttribute:name=>name==='data-localized-page' || info},
      querySelectorAll:()=>[], querySelector:selector=>({href:'/' + selector.match(/"(\w+)"/)[1] + '/terms'})
    };
    const location = {search, hash, replace:url=>{target=url;}};
    runInNewContext(read('assets/languages.js'), {document, window:{}, location, URLSearchParams});
    return target;
  }
  assert.equal(redirect('', '#en'), '/en/terms');
  assert.equal(redirect('', '#ru'), '/ru/terms');
  assert.equal(redirect('', '#az'), undefined);
  assert.equal(redirect('?lang=en', '#ru'), '/en/terms');
  assert.equal(redirect('?lang=ru', '#billing'), '/ru/terms#billing');
  assert.equal(redirect('', '#ru', false), undefined);
});
