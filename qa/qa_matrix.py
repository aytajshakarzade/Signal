# qa_matrix.py base outjson shotdir — real-browser layout sweep over 11 viewports
import sys, asyncio, json, os
from playwright.async_api import async_playwright
base,outj,shots=sys.argv[1:4]; os.makedirs(shots,exist_ok=True)
VPS=[(320,568),(360,800),(375,667),(390,844),(414,896),(430,932),(768,1024),(1024,768),(1280,800),(1440,900),(1920,1080)]
VIEWS=['overview','lab','calendar','trends','refs','connections','reports','studio','library','campaigns','settings','billing','mimo']
PROBE=r"""() => { const iw=innerWidth; const _sb=document.querySelector('#sidebar'),_mn=document.querySelector('.workspace-main'); const res={sideOverlap: !!(_sb&&_mn&&iw>760&&_mn.offsetParent&&_mn.getBoundingClientRect().left < _sb.getBoundingClientRect().right-1), hscroll: document.documentElement.scrollWidth>iw+1, clipped:[...document.querySelectorAll('main *, .workspace-view *, #landing-view *')].filter(e=>{const r=e.getBoundingClientRect(); if(!r.width||r.right<=iw+1||e.closest('[hidden],[aria-hidden=true],dialog:not([open]),.sr-only,.visually-hidden')) return false; for(let q=e.parentElement;q&&q!==document.body;q=q.parentElement){const o=getComputedStyle(q).overflowX; if(o==='auto'||o==='scroll') return false;} return getComputedStyle(e).position!=='fixed';}).slice(0,5).map(e=>(e.tagName+'.'+[...e.classList].join('.')).slice(0,50)), sw:document.documentElement.scrollWidth, over:[], small:[]};
 const scrollParent=el=>{for(let p=el.parentElement;p;p=p.parentElement){const s=getComputedStyle(p); if(/(auto|scroll|hidden|clip)/.test(s.overflowX)&&p!==document.body&&p!==document.documentElement) return p;} return null;};
 for(const el of document.querySelectorAll('body *')){ const r=el.getBoundingClientRect(); if(!r.width||!r.height) continue; const cs=getComputedStyle(el); if(cs.visibility==='hidden'||cs.position==='fixed') continue;
   if(r.right>iw+1 && !scrollParent(el)) res.over.push((el.id?'#'+el.id:el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:el.tagName)+' r='+Math.round(r.right)); }
 if(iw<=1024) for(const el of document.querySelectorAll('button,a[href],select,input:not([type=hidden]),summary,[role=tab]')){ const r=el.getBoundingClientRect(); if(!r.width||!r.height) continue; if(el.closest('[hidden],.hidden')) continue;
   const cs=getComputedStyle(el); if(cs.visibility==='hidden') continue; if(el.matches('input[type=checkbox],input[type=radio]')) continue;
   if(r.height<40-0.5) res.small.push((el.id?'#'+el.id:(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:el.tagName))+':'+Math.round(r.width)+'x'+Math.round(r.height)); }
 res.over=[...new Set(res.over)].slice(0,8); res.small=[...new Set(res.small)]; return res; }"""
async def main():
    report=[]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for (w,h) in VPS:
            ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=w<=1024,is_mobile=w<768,reduced_motion='reduce')
            page=await ctx.new_page(); errs=[]
            page.on('pageerror',lambda e: errs.append(str(e)))
            # unauthenticated landing + auth modal
            await page.goto(base+'/'); await page.wait_for_timeout(900)
            r=await page.evaluate(PROBE); report.append({'vp':f'{w}x{h}','view':'landing',**r})
            await page.evaluate("document.querySelector('[data-auth-open=login],[data-open-auth=login],#login-button,.header-actions button')?.click()"); await page.wait_for_timeout(500)
            r=await page.evaluate(PROBE); report.append({'vp':f'{w}x{h}','view':'auth',**r})
            await page.screenshot(path=f'{shots}/{w}x{h}-auth.png')
            await page.request.post(base+'/api/auth/login',data={'username':'aysel','password':'validpassword1'})
            await page.goto(base+'/'); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.tour-skip-link')?.click()")
            for v in VIEWS:
                if v=='mimo': await page.evaluate("window.SignalApp.showView('overview')"); await page.evaluate("window.SignalMimo.open({focus:false})")
                elif v=='refs': await page.evaluate("window.SignalApp.showView('trends')"); await page.evaluate("window.SignalV3.showTrendsTab('refs')")
                else: await page.evaluate(f"window.SignalApp.showView('{v}')")
                await page.wait_for_timeout(1100)
                r=await page.evaluate(PROBE); report.append({'vp':f'{w}x{h}','view':v,**r})
                await page.screenshot(path=f'{shots}/{w}x{h}-{v}.png')
                if v=='mimo': await page.evaluate("window.SignalMimo.close()")
            report.append({'vp':f'{w}x{h}','view':'errors','errors':errs})
            await ctx.close()
        await b.close()
    json.dump(report,open(outj,'w'),indent=1)
    bad=[x for x in report if x.get('hscroll') or x.get('over') or x.get('sideOverlap') or x.get('clipped')]
    print('layouts:',len(report),'with overflow:',len(bad))
    for x in bad: print(x['vp'],x['view'],x.get('sw'),x.get('over'),'sideOverlap' if x.get('sideOverlap') else '',x.get('clipped'))
    errs=[x for x in report if x['view']=='errors' and x['errors']]; print('errors:',errs)
asyncio.run(main())
