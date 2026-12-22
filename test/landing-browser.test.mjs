import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {existsSync,readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {extname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {renderPage} from '../src/seo.mjs';

const chrome = process.env.CHROME_BIN || '/usr/bin/google-chrome';
const types={'.css':'text/css','.js':'application/javascript','.webp':'image/webp','.woff2':'font/woff2'};

// Exercise the rendered landing page against a guest fixture, with no third-party calls.
function browserCheck() {
  const root=document.documentElement;
  const report=message=>{root.dataset.testStatus ||= String(message).replaceAll('"',"'").slice(0,220);};
  addEventListener('error',event=>report(event.message+' line '+event.lineno+' '+event.filename));
  addEventListener('unhandledrejection',event=>report(event.reason));
  addEventListener('load',async()=>{
    const find=s=>document.querySelector(s);
    const check=(ok,label)=>{if(!ok) throw Error(label);};
    const visible=s=>{
      const el=find(s), rect=el?.getBoundingClientRect();
      check(el?.checkVisibility() && rect.width>0 && rect.height>0,s+' hidden');
      check(rect.x>=-1 && rect.y>=-1 && rect.right<=innerWidth+1 && rect.bottom<=innerHeight+1,s+' clipped '+[rect.x,rect.y,rect.right,rect.bottom]);
      return el;
    };
    try {
      await document.fonts.ready;
      const cta=visible('#home .ss-start');
      const trial=visible('.trial input');
      check(trial.getBoundingClientRect().top>cta.getBoundingClientRect().bottom,'Overlapping profile input');
      const hit=el=>{
        const r=el.getBoundingClientRect();
        check(el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),el.className+' blocked');
      };
      hit(cta);
      hit(trial);
      hit(visible('.sp-skip'));
      const sample=find('.sp-accent p').textContent;
      find('.sp-accent button').click();
      check(find('.sp-accent p').textContent!==sample,'Before and after');
      check(find('#pricing .sp-table table').rows.length>=7,'Plan comparison');
      find('footer .sp-link').click();
      check(find('dialog.sp-dialog[open] textarea'),'Support form');
      find('dialog.sp-dialog').close();
      check(!window.SignalApp,'Workspace loaded before signup');
      if(innerWidth<600) {
        const toggle=visible('#mobile-nav-toggle');
        toggle.click();
        visible('#main-navigation a[href="/#pricing"]');
        toggle.click();
      }
      visible('#home .ss-demo').click();
      visible('#lp-tab-next').click();
      find('.try-actions button').click();
      check(!find('.try-actions p').hidden,'Sample script');
      find('.try-actions button:nth-child(2)').click();
      check(!find('#lp-panel-plan').hidden && find('.lp-agenda [data-copy="planItem"]'),'Sample plan');
      find('dialog[open]').close();
      const pro=find('[data-offer="pro"]');
      check(pro.checkVisibility() && pro.offsetWidth>0,'Plans hidden');
      find('#faq summary').click();
      check(find('#faq details').open,'FAQ');
      pro.click();
      for(let i=0;i<150 && find('#auth-modal.hidden');i++) await new Promise(done=>setTimeout(done,40));
      visible('#auth-username');
      check(find('#auth-description').textContent.includes('Pro'),'Missing plan selection');
      find('#auth-close').click();
      find('#home .ss-start').click();
      await new Promise(done=>setTimeout(done,30));
      check(!find('#auth-description').textContent,'Stale plan after closing');
      find('#auth-close').click();
      find('#use-studio-example').click();
      check(find('#studio-brief').value.includes('[sual]'),'Studio template');
      const result=document.createElement('div');
      const input=find('#content-text');
      input.value='Original caption';
      window.SignalReview.render(result,{review:{language:'az',headline:'Test',revised:'Updated caption',rewriteSource:'rules'}},input);
      check(result.querySelector('.ss-original').textContent.includes(input.value),'Missing original');
      const vote=result.querySelector('.review-vote button');
      vote.click();
      check(vote.disabled && vote.getAttribute('aria-pressed')==='true','Review vote');
      window.SignalReview.vote(result,'mimo');
      check(result.querySelectorAll('.review-vote').length===2,'Mimo vote');
      for(const [lang,terms,privacy] of [['en','Terms of use','Privacy'],['ru','Условия использования','Конфиденциальность'],['az','İstifadə şərtləri','Məxfilik']]){
        find('[data-language="'+lang+'"]').click();
        for(let i=0;i<100 && find('footer [data-info="/terms"]').textContent!==terms;i++) await new Promise(done=>setTimeout(done,30));
        for(const parent of ['footer','#auth-modal']){
          for(const [path,label] of [['/terms',terms],['/privacy',privacy]]){
            const link=find(parent+' [data-info="'+path+'"]');
            check(link.textContent===label && link.pathname===(lang==='az'?'':'/'+lang)+path, parent+' '+lang+path);
          }
        }
      }
      report('ok');
    } catch (error) {report(error.message);}
  });
}
test('mobile and desktop visitors can preview a plan and open the selected offer', {skip: !existsSync(chrome)}, async t=>{
  const template=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  const page=renderPage(template,'/').replace('</head>',()=>'<script>('+browserCheck.toString()+')()</script></head>');
  const server=createServer((req,res)=>{
    const {pathname}=new URL(req.url,'http://localhost');
    if(pathname==='/'){res.setHeader('content-type','text/html;charset=utf-8');return res.end(page);}
    if(pathname==='/api/me'){res.setHeader('content-type','application/json');return res.end('{"ok":true,"user":null}');}
    if(/^\/assets\/[\w.-]+$/.test(pathname)){
      const asset=new URL('../public'+pathname,import.meta.url);
      if(existsSync(asset)) {
        res.setHeader('content-type',types[extname(pathname)]||'application/octet-stream');
        return res.end(readFileSync(asset));
      }
    }
    res.writeHead(404).end();
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  t.after(()=>server.close());
  for(const size of ['390,844','1366,850'])await t.test(size,async()=>{
    const profile=mkdtempSync(join(tmpdir(),'signal-ui-'));
    try {
      const {stdout}=await promisify(execFile)(chrome,['--headless=new','--disable-gpu','--disable-background-networking',
        '--disable-extensions','--no-first-run','--user-data-dir='+profile,'--window-size='+size,
        '--force-prefers-reduced-motion','--virtual-time-budget=9000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'],
        {maxBuffer:2e6,timeout:60000});
      assert.equal(stdout.match(/data-test-status="([^"]*)"/)?.[1],'ok');
    }finally{rmSync(profile,{recursive:true,force:true,maxRetries:3});}
  });
});

// Use an isolated local instance with no third-party integrations for the signed-in flow.
function creatorCheck(){
  window.addEventListener('load',async()=>{
    const $=s=>document.querySelector(s);
    async function waitFor(test,label){
      for(let i=0;i<200;i++){
        if(test())return;
        await new Promise(done=>setTimeout(done,25));
      }
      throw Error(label);
    }
    try{
      await waitFor(()=>$('#home .ss-start').textContent.includes('Start'),'English intro');
      $('#home .ss-demo').click();
      await waitFor(()=>$('#lp-tab-next').textContent.includes('Next'),'English demo');
      $('#lp-tab-next').click();
      if(!$('#lp-panel-next').textContent.includes('Reels'))throw Error('Demo format');
      $('dialog[open]').close();
      $('#home .ss-start').click();
      await waitFor(()=>!$('#auth-modal.hidden'),'registration');
      $('#auth-name').value='Test Studio';
      $('#auth-username').value='teststudio';
      $('#auth-password').value=$('#auth-confirm').value='TestExample1234';
      $('#auth-submit').click();
      await waitFor(()=>$('#view-overview .sp-card'),'quick tour');
      await waitFor(()=>$('#view-lab .sp-card'),'cover');
      const app=window.SignalApp;
      app.showView('studio');
      const topic=$('#view-studio .sp-card textarea');
      topic.closest('details').open=true;
      topic.value='Pottery in Baku. Clay is included.';
      topic.closest('.sp-body').querySelector('button').click();
      await waitFor(()=>document.querySelectorAll('#view-studio .sp-post').length===10,'series');
      $('#view-studio .sp-post button').click();
      await waitFor(()=>$('#studio-output').textContent.includes('Clay is included.'),'draft transfer');
      app.showView('reports');
      if(!$('#view-reports .sp-card').textContent.includes('PDF'))throw Error('reports');
      document.documentElement.dataset.creatorStatus='ok';
    }catch(e){document.documentElement.dataset.creatorStatus=e.message;}
  });
}
test('English demo, username signup, workspace and ten-post series in Chrome',{skip:!existsSync(chrome)},async t=>{
  const {spawn}=await import('node:child_process');
  const folder=mkdtempSync(join(tmpdir(),'signal-creator-'));
  const server=createServer(async(req,res)=>{
    try{
      const target=new URL(req.url,'http://127.0.0.1:'+port);
      const chunks=[];
      for await(const chunk of req)chunks.push(chunk);
      const upstream=await fetch(target,{method:req.method,headers:{cookie:req.headers.cookie||'','Content-Type':req.headers['content-type']||'application/json'},body:chunks.length?Buffer.concat(chunks):undefined});
      const cookie=upstream.headers.get('set-cookie');if(cookie)res.setHeader('Set-Cookie',cookie);
      res.statusCode=upstream.status;res.setHeader('Content-Type',upstream.headers.get('content-type')||'application/octet-stream');
      if(target.pathname==='/en')return res.end((await upstream.text()).replace('</head>',()=>'<script>('+creatorCheck.toString()+')()</script></head>'));
      res.end(Buffer.from(await upstream.arrayBuffer()));
    }catch{res.writeHead(500).end();}
  });
  const probe=createServer();
  await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
  const port=probe.address().port;
  await new Promise(ok=>probe.close(ok));
  const env={PATH:process.env.PATH,PORT:String(port),BASE_URL:'http://127.0.0.1:'+port,NODE_ENV:'test',DATA_FILE:join(folder,'data.json'),SIGNAL_STUDIO_SKIP_DOTENV:'true'};
  const child=spawn(process.execPath,['src/server.mjs'],{env,stdio:'ignore'});
  t.after(async()=>{
    server.close();server.closeAllConnections();
    if(child.exitCode===null){child.kill();await new Promise(ok=>child.once('exit',ok));}
    rmSync(folder,{recursive:true,force:true,maxRetries:3});
  });
  for(let i=0;i<100;i++){
    try{if((await fetch(env.BASE_URL+'/api/health')).ok)break;}catch{}
    await new Promise(ok=>setTimeout(ok,60));
  }
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const {stdout}=await promisify(execFile)(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--disable-extensions','--no-first-run',
    '--user-data-dir='+join(folder,'chrome'),'--window-size=1366,850','--force-prefers-reduced-motion','--virtual-time-budget=25000','--dump-dom',
    'http://127.0.0.1:'+server.address().port+'/en'],{maxBuffer:3e6,timeout:60000});
  assert.equal(stdout.match(/data-creator-status="([^"]*)"/)?.[1],'ok');
});
