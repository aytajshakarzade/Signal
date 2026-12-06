# axe.py base out.json — axe-core WCAG 2 AA audit (contrast, names, roles) in light & dark
import sys, asyncio, json
from playwright.async_api import async_playwright
base,outj=sys.argv[1:3]; AXE=open('node_modules/axe-core/axe.min.js').read()
VIEWS=['overview','lab','studio','calendar','trends','connections','reports','settings','mimo','notif','publish']
async def main():
    out={}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for theme in ['light','dark']:
            ctx=await b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce'); page=await ctx.new_page()
            await page.add_init_script(f"localStorage.setItem('signalStudioThemeV10','{theme}')")
            lp=await ctx.new_page(); await lp.goto(base+'/'); await lp.wait_for_timeout(1200); await lp.add_script_tag(content=AXE)
            out[f'{theme}:landing']=await lp.evaluate("""async ()=>{const r=await axe.run('#landing-view',{runOnly:{type:'tag',values:['wcag2a','wcag2aa']},resultTypes:['violations']});return r.violations.map(x=>({id:x.id,impact:x.impact,n:x.nodes.length,ex:x.nodes.slice(0,4).map(n=>(n.target.join(' ')+' :: '+(n.any[0]?.message||'')).slice(0,220))}));}"""); await lp.close()
            await page.request.post(base+'/api/auth/login',data={'username':'aysel','password':'validpassword1'})
            await page.goto(base+'/'); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.tour-skip-link')?.click()")
            await page.add_script_tag(content=AXE)
            for v in VIEWS:
                if v=='mimo': await page.evaluate("window.SignalMimo.open({focus:false})")
                elif v=='notif': await page.evaluate("window.SignalApp.showView('overview')"); await page.click('#notif-button'); await page.evaluate("document.querySelector('details.account-menu').open=true")
                elif v=='publish':
                    await page.evaluate("document.querySelector('details.account-menu').open=false;document.querySelector('#notif-panel')?.setAttribute('hidden','')")
                    await page.evaluate("window.SignalApp.showView('calendar')"); await page.wait_for_timeout(900)
                    await page.evaluate("(async()=>{const r=await fetch('/api/calendar').then(r=>r.json());const it=(r.items||r.calendar||[])[0];if(it)window.SignalV4.openPublish(it.id)})()")
                else: await page.evaluate(f"window.SignalApp.showView('{v}')")
                await page.wait_for_timeout(1200)
                res=await page.evaluate("""async (v)=>{ const ctx = v==='mimo' ? '#signal-chat-panel' : v==='publish' ? (document.querySelector('dialog[open]')||document.body) : v==='notif' ? '.topbar, #notif-panel' : '.workspace-view';
                  const r=await axe.run(ctx,{runOnly:{type:'tag',values:['wcag2a','wcag2aa']},resultTypes:['violations']});
                  return r.violations.map(x=>({id:x.id,impact:x.impact,n:x.nodes.length,ex:x.nodes.slice(0,4).map(n=>(n.target.join(' ')+' :: '+(n.any[0]?.message||'')).slice(0,220))}));}""", v)
                out[f'{theme}:{v}']=res
                if v=='mimo': await page.evaluate("window.SignalMimo.close()")
            await ctx.close()
        await b.close()
    json.dump(out,open(outj,'w'),indent=1,ensure_ascii=False)
    for k,v in out.items():
        for x in v: print(k, x['id'], x['impact'], x['n'], '|', x['ex'][0][:200])
asyncio.run(main())
