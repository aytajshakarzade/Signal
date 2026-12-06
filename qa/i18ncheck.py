import sys, asyncio, json
from playwright.async_api import async_playwright
base=sys.argv[1]; lang=sys.argv[2]; target=sys.argv[3] if len(sys.argv)>3 else 'en'
VIEWS='overview,lab,studio,calendar,trends,connections,reports,library,campaigns,brand,competitors,team,rewards,billing,settings'.split(',')
JS = r"""() => { const re=/[əğışçƏĞŞÇİ]/; const out=new Set();
 const skip=el=>el.closest('[data-no-translate],script,style,code,pre,svg,input,textarea,.hidden,[hidden]');
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
 while(n=w.nextNode()){ const t=n.nodeValue.trim(); if(!t||!re.test(t)) continue; const el=n.parentElement; if(!el||skip(el)) continue;
   const r=el.getBoundingClientRect(); if(!r.width&&!r.height) continue; out.add(t); }
 document.querySelectorAll('[aria-label],[placeholder],[title]').forEach(el=>{ if(el.closest('[data-no-translate]')) return; for(const a of ['aria-label','placeholder','title']){const v=el.getAttribute(a); if(v&&re.test(v)) out.add('@'+a+': '+v);} });
 return [...out]; }"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        allt={}
        for user in ['aysel','brightagency']:
            ctx=await b.new_context(viewport={'width':1280,'height':900}); page=await ctx.new_page()
            await page.add_init_script(f"localStorage.setItem('signalStudioStorageVersion','v9');localStorage.setItem('signalStudioLanguageV9','{lang}')")
            await page.request.post(base+'/api/auth/login',data={'username':user,'password':'validpassword1'})
            await page.goto(base+'/'); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.tour-skip-link')?.click()")
            await page.evaluate(f"window.SignalI18n?.setLanguage?.('{lang}')"); await page.wait_for_timeout(500)
            for v in VIEWS+(['workspace'] if user=='brightagency' else []):
                await page.evaluate(f"window.SignalApp.showView('{v}')"); await page.wait_for_timeout(1300)
                if v=='trends':
                    await page.evaluate("window.SignalV3.showTrendsTab('refs')"); await page.wait_for_timeout(1200)
                for s in await page.evaluate(JS): allt.setdefault(s,v)
            await page.evaluate("window.SignalMimo.open()"); await page.wait_for_timeout(500)
            for s in await page.evaluate(JS): allt.setdefault(s,'mimo')
            await ctx.close()
        if lang=='az':
            ctx=await b.new_context(); page=await ctx.new_page(); await page.goto(base+'/'); await page.wait_for_timeout(800)
            await page.evaluate(f"window.SignalI18n.setLanguage('{target}')")
            keys=list(allt.keys()); raw=[k.split(': ',1)[1] if k.startswith('@') else k for k in keys]
            tr=await page.evaluate("(arr)=>arr.map(x=>window.SignalI18n.t(x))", raw)
            allt={raw[i]:[allt[keys[i]],tr[i]] for i in range(len(raw)) if __import__('re').search('[əğışçƏĞŞÇİ]',tr[i])}
        json.dump(allt,open(f'/tmp/i18n-{lang}-{target}.json','w'),ensure_ascii=False,indent=0)
        await b.close()
        print(len(allt))
asyncio.run(main())
