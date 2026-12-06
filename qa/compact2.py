import asyncio,json,sys
from playwright.async_api import async_playwright
base=sys.argv[1]
async def main():
    out={}
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for w,h in [(768,1024),(1024,768),(1440,900),(390,844)]:
            ctx=await b.new_context(viewport={'width':w,'height':h}); pg=await ctx.new_page()
            await pg.add_init_script("localStorage.setItem('signalStudioSidebarCompactV1','true');localStorage.setItem('signalStudioTourDoneV1','1')")
            await pg.request.post(base+'/api/auth/login',data={'username':'aysel','password':'validpassword1'})
            await pg.goto(base+'/'); await pg.wait_for_timeout(1500); await pg.evaluate("document.querySelector('.tour-skip-link')?.click()")
            r=await pg.evaluate("""()=>{const s=document.querySelector('#sidebar');const r=s.getBoundingClientRect();
              const wv=document.querySelector('.workspace-view');const main=document.querySelector('.workspace-main, main.workspace, .workspace-content')||document.querySelector('.topbar');
              const labels=[...s.querySelectorAll('.side-link span, .side-link .label')].filter(e=>{const b=e.getBoundingClientRect();return b.width>2 && getComputedStyle(e).visibility!=='hidden' && getComputedStyle(e).display!=='none'}).length;
              return {compact:wv.classList.contains('sidebar-compact'),sideW:Math.round(r.width),mainLeft:Math.round(main.getBoundingClientRect().left),visibleLabels:labels,hscroll:document.documentElement.scrollWidth>innerWidth}}""")
            try:
                await pg.hover('#sidebar .side-link[data-view="lab"]',timeout=3000); await pg.wait_for_timeout(300)
            except Exception as e: r['hoverErr']=str(e)[:60]
            r['tooltip']=await pg.evaluate("(()=>{const t=document.querySelector('.side-tooltip');return t&&getComputedStyle(t).opacity!=='0'?t.textContent:null})()")
            await pg.screenshot(path=f'/tmp/compact_{w}.png'); out[f'{w}x{h}']=r; await ctx.close()
        await b.close()
    print(json.dumps(out,indent=1,ensure_ascii=False))
asyncio.run(main())
