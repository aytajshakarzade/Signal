import asyncio, json, os
from playwright.async_api import async_playwright
B='http://localhost:4200'; OUT='/tmp/edge'; os.makedirs(OUT,exist_ok=True); R={}
async def login(ctx,u):
    page=await ctx.new_page(); errs=[]; page.on('pageerror',lambda e: errs.append(str(e)))
    await page.request.post(B+'/api/auth/login',data={'username':u,'password':'validpassword1'})
    await page.goto(B+'/'); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.tour-skip-link')?.click()")
    return page,errs
ovf="document.documentElement.scrollWidth>innerWidth+1"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        # 1 empty dashboard + long name
        for w,h in [(1440,900),(390,844)]:
            ctx=await b.new_context(viewport={'width':w,'height':h}); page,errs=await login(ctx,'newuser_with_a_very_long_name')
            R[f'empty-{w}']={'hscroll':await page.evaluate(ovf),'onboarding_visible':await page.is_visible('#v3-onboarding'),'errors':errs}
            await page.screenshot(path=f'{OUT}/empty-dashboard-{w}.png',full_page=True); await ctx.close()
        # 2 long AI answer in panel (mobile + desktop)
        for w,h in [(1440,900),(390,844)]:
            ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=w<500); page,errs=await login(ctx,'aysel')
            await page.evaluate("window.SignalMimo.open()"); await page.fill('#assistant-input','UZUN_CAVAB ver'); await page.click('#assistant-send'); await page.wait_for_timeout(2500)
            r=await page.evaluate("""(()=>{const m=document.querySelector('#assistant-messages');const p=document.querySelector('#signal-chat-panel').getBoundingClientRect();return {scrollable:m.scrollHeight>m.clientHeight, msgOverflowX:m.scrollWidth>m.clientWidth+1, panelInViewport:p.right<=innerWidth&&p.bottom<=innerHeight&&p.left>=0&&p.top>=0}})()""")
            R[f'longai-{w}']={**r,'errors':errs}; await page.screenshot(path=f'{OUT}/long-ai-answer-{w}.png'); await ctx.close()
        # 3 long reference link
        ctx=await b.new_context(viewport={'width':390,'height':844}); page,errs=await login(ctx,'aysel')
        await page.evaluate("window.SignalApp.showView('trends')"); await page.evaluate("window.SignalV3.showTrendsTab('refs')"); await page.wait_for_timeout(1000)
        await page.fill('#ref-url','https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL'+'a'*120); await page.click('.ref-add-row button'); await page.wait_for_timeout(1500)
        R['longlink-390']={'hscroll':await page.evaluate(ovf),'errors':errs}; await page.screenshot(path=f'{OUT}/long-link-390.png',full_page=True); await ctx.close()
        # 4 fifty calendar items
        ctx=await b.new_context(viewport={'width':390,'height':844}); page,errs=await login(ctx,'raufcreator')
        have=len((await (await page.request.get(B+'/api/calendar')).json()).get('items',[]))
        for i in range(max(0,50-have)):
            await page.request.post(B+'/api/calendar',data={'title':f'Test paylaşımı {i+1} — uzun başlıq ilə yoxlama mətni','platform':['Instagram','TikTok'][i%2],'scheduledAt':f'2026-12-{(i%20)+10:02d}T{(i%12)+8:02d}:00:00.000Z','status':['draft','scheduled'][i%2],'caption':'Qısa qeyd'})
        await page.evaluate("window.SignalApp.showView('calendar')"); await page.wait_for_timeout(1500)
        R['calendar50-390']={'items':await page.locator('.agenda-item').count(),'hscroll':await page.evaluate(ovf),'errors':errs}
        await page.screenshot(path=f'{OUT}/calendar-50-items-390.png'); await ctx.close()
        # 5 200% zoom equivalent: 1440 css px at 2x zoom == 720 css px viewport
        ctx=await b.new_context(viewport={'width':720,'height':450},device_scale_factor=2); page,errs=await login(ctx,'aysel')
        z={}
        for v in ['overview','lab','connections','reports','calendar']:
            await page.evaluate(f"window.SignalApp.showView('{v}')"); await page.wait_for_timeout(900); z[v]=await page.evaluate(ovf)
            await page.screenshot(path=f'{OUT}/zoom200-{v}.png')
        R['zoom200']={'hscroll':z,'errors':errs}; await ctx.close()
        # 6 keyboard: tab order + visible focus
        ctx=await b.new_context(viewport={'width':1440,'height':900}); page,errs=await login(ctx,'aysel')
        stops=[]
        for i in range(25):
            await page.keyboard.press('Tab')
            stops.append(await page.evaluate("""(()=>{const e=document.activeElement;const cs=getComputedStyle(e);return [(e.id||e.textContent||e.getAttribute('aria-label')||e.tagName).trim().slice(0,30), cs.outlineStyle!=='none'||cs.boxShadow!=='none']})()"""))
        await page.keyboard.press('Escape')
        R['keyboard']={'stops':stops,'all_visible_focus':all(s[1] for s in stops)}
        # sidebar via keyboard: focus lab link and Enter
        await page.focus('.sidebar [data-view=lab]'); await page.keyboard.press('Enter'); await page.wait_for_timeout(500)
        R['keyboard']['enter_navigates']=await page.evaluate("document.querySelector('#view-lab').classList.contains('is-active')")
        # dialog focus trap: delete confirm
        await page.evaluate("void window.SignalV3.confirm({title:'Test?',confirmLabel:'Sil',danger:true})"); await page.wait_for_timeout(300)
        R['keyboard']['dialog_autofocus']=await page.evaluate("document.activeElement.closest('dialog')!==null")
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        R['keyboard']['dialog_escape']=await page.evaluate("!document.querySelector('dialog[open]')")
        await ctx.close(); await b.close()
    json.dump(R,open(f'{OUT}/edge.json','w'),indent=1,ensure_ascii=False); print(json.dumps(R,ensure_ascii=False)[:3000])
asyncio.run(main())
