import asyncio, os, shutil
from playwright.async_api import async_playwright
B='http://localhost:4200'; OUT='screenshots'
shutil.rmtree(OUT,ignore_errors=True); [os.makedirs(f'{OUT}/{d}',exist_ok=True) for d in ['desktop','mobile','mimo','languages','edge-cases','v4']]
async def session(b,w,h,theme='light',lang='az',user='aysel'):
    ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=w<800,is_mobile=w<800,reduced_motion='reduce')
    page=await ctx.new_page()
    await page.add_init_script(f"localStorage.setItem('signalStudioThemeV10','{theme}');localStorage.setItem('signalStudioStorageVersion','v9');localStorage.setItem('signalStudioLanguageV9','{lang}')")
    if user:
        await page.request.post(B+'/api/auth/login',data={'username':user,'password':'validpassword1'})
    await page.goto(B+'/'); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.tour-skip-link')?.click()")
    return ctx,page
async def go(page,v):
    if v=='references': await page.evaluate("window.SignalApp.showView('trends')"); await page.evaluate("window.SignalV3.showTrendsTab('refs')")
    else: await page.evaluate(f"window.SignalApp.showView('{v}')")
    await page.wait_for_timeout(1200)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pages=['overview','lab','calendar','trends','references','connections','reports','settings','campaigns','studio']
        for theme in ['light','dark']:
            for (w,h,folder) in [(1440,900,'desktop'),(390,844,'mobile')]:
                ctx,page=await session(b,w,h,theme)
                for v in pages:
                    await go(page,v); await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{folder}/{theme}-{v}.png',full_page=True)
                await ctx.close()
                ctx,page=await session(b,w,h,theme,user='brightagency')
                for v in ['reports','workspace']:
                    await go(page,v); await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{folder}/{theme}-agency-{v}.png',full_page=True)
                await ctx.close()
        # auth pages
        for (w,h,folder) in [(1440,900,'desktop'),(390,844,'mobile')]:
            ctx,page=await session(b,w,h,user=None)
            await page.screenshot(path=f'{OUT}/{folder}/landing.png')
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{folder}/landing-full.png',full_page=True)
            for mode in ['login','register']:
                await page.evaluate(f"document.querySelector('[data-auth-mode={mode}],[data-auth={mode}],[data-open-auth={mode}]')?.click()"); await page.wait_for_timeout(500)
                await page.screenshot(path=f'{OUT}/{folder}/auth-{mode}.png'); await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
            await ctx.close()
        # mimo states
        for theme in ['light','dark']:
            ctx,page=await session(b,1440,900,theme); await go(page,'connections')
            await page.screenshot(path=f'{OUT}/mimo/{theme}-desktop-collapsed-launcher.png')
            await page.click('#signal-chat-launcher'); await page.wait_for_timeout(400)
            await page.screenshot(path=f'{OUT}/mimo/{theme}-desktop-panel-open.png')
            await page.click('#mimo-minimize-btn'); await page.wait_for_timeout(300); await page.screenshot(path=f'{OUT}/mimo/{theme}-desktop-minimized.png')
            await page.click('.mimo-head-title'); await page.click('#mimo-expand-btn'); await page.wait_for_timeout(600)
            await page.screenshot(path=f'{OUT}/mimo/{theme}-desktop-expanded.png')
            await page.click('#mimo-expand-btn'); await page.wait_for_timeout(300); await page.keyboard.press('Escape')
            await page.click('#mimo-cta-button'); await page.wait_for_timeout(2500)
            await page.screenshot(path=f'{OUT}/mimo/{theme}-desktop-context-from-connections.png')
            await page.click('#mimo-history-btn'); await page.wait_for_timeout(800); await page.screenshot(path=f'{OUT}/mimo/{theme}-desktop-history.png')
            await ctx.close()
            ctx,page=await session(b,390,844,theme)
            await page.screenshot(path=f'{OUT}/mimo/{theme}-mobile-launcher.png')
            await page.tap('#signal-chat-launcher'); await page.wait_for_timeout(400); await page.screenshot(path=f'{OUT}/mimo/{theme}-mobile-fullscreen.png')
            await page.set_viewport_size({'width':390,'height':500}); await page.wait_for_timeout(400)
            await page.screenshot(path=f'{OUT}/mimo/{theme}-mobile-short-viewport-keyboard-sim.png'); await ctx.close()
        # languages
        for lang in ['az','en','ru']:
            for (w,h,tag) in [(1440,900,'desktop'),(390,844,'mobile')]:
                ctx,page=await session(b,w,h,'light',lang)
                for v in ['overview','connections']:
                    await go(page,v); await page.screenshot(path=f'{OUT}/languages/{lang}-{tag}-{v}.png')
                await page.evaluate("window.SignalMimo.open({focus:false})"); await page.wait_for_timeout(300)
                await page.screenshot(path=f'{OUT}/languages/{lang}-{tag}-mimo.png'); await ctx.close()
        await b.close()
    import subprocess; subprocess.run(['python3','qa/shots_v4.py'],check=True)
    for f in os.listdir('/tmp/edge'):
        if f.endswith('.png') and f!='combo.png': shutil.copy(f'/tmp/edge/{f}',f'{OUT}/edge-cases/{f}')
asyncio.run(main())
