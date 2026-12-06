import sys, asyncio, json
from playwright.async_api import async_playwright
base=sys.argv[1]; ok=[]; bad=[]
def check(name, cond):
    (ok if cond else bad).append(name); print(('PASS ' if cond else 'FAIL ')+name)
async def login(b,user,w=1280,h=800,mobile=False):
    ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile); page=await ctx.new_page(); errs=[]
    page.on('pageerror',lambda e: errs.append(str(e)))
    await page.request.post(base+'/api/auth/login',data={'username':user,'password':'validpassword1'})
    await page.goto(base+'/'); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.tour-skip-link')?.click()")
    return ctx,page,errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx,page,errs=await login(b,'aysel')
        check('next best content card rendered', await page.locator('#v4-next h2').count()==1)
        check('daily brief rendered', await page.locator('#v4-brief .v4-brief-item').count()>=1)
        # agent via Mimo starter chip
        await page.click('#signal-chat-launcher'); await page.wait_for_timeout(300)
        await page.click('#mimo-starters [data-chat-prompt="Həftəlik kontent planı hazırla"]'); await page.wait_for_timeout(2500)
        check('agent returned a proposal card', await page.locator('.mimo-proposal').count()==1)
        n_before=await page.evaluate("fetch('/api/calendar').then(r=>r.json()).then(j=>j.items.length)")
        await page.locator('.mimo-proposal .btn-primary').click(); await page.wait_for_timeout(1200)
        n_after=await page.evaluate("fetch('/api/calendar').then(r=>r.json()).then(j=>j.items.length)")
        check(f'confirm adds plan items ({n_before}->{n_after})', n_after>n_before)
        await page.screenshot(path='/tmp/m/agent-plan.png')
        await page.locator('#mimo-starters, .mimo-proposal').first.wait_for(timeout=1000) if False else None
        await page.fill('#assistant-input','Ən uğurlu kontentlərim hansılardır?'); await page.keyboard.press('Enter'); await page.wait_for_timeout(1500)
        last=await page.locator('#assistant-messages .assistant-message').last.inner_text()
        check('read tool answers from data', 'Instagram' in last or 'TikTok' in last)
        await page.keyboard.press('Escape')
        # publishing dialog from calendar
        await page.evaluate("window.SignalApp.showView('calendar')"); await page.wait_for_timeout(1200)
        await page.locator('#calendar-list .agenda-item .v3-menu-trigger').first.click()
        await page.locator('#calendar-list [data-publish-id]').first.click(); await page.wait_for_timeout(1000)
        check('publish dialog opens with export option', await page.locator('dialog.v4-publish').count()==1 and await page.locator('dialog.v4-publish', has_text='Əl ilə paylaşım').count()==1)
        await page.screenshot(path='/tmp/m/publish.png')
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        # reports analytics
        await page.evaluate("window.SignalApp.showView('reports')"); await page.wait_for_timeout(1800)
        check('smart analytics rendered', await page.locator('#v4-analytics .v4-cmp').count()>=1 and await page.locator('#v4-analytics .v4-chart').count()>=1)
        await page.locator('#v4-analytics button', has_text='Mimo ilə izah et').click(); await page.wait_for_timeout(1800)
        check('Mimo explains analytics', len((await page.locator('.v4-explain').inner_text()).strip())>10)
        await page.screenshot(path='/tmp/m/reports.png', full_page=True)
        # notifications
        await page.click('#notif-button'); await page.wait_for_timeout(700)
        check('notification panel opens', await page.is_visible('#notif-panel'))
        await page.keyboard.press('Escape')
        # admin hidden for normal user
        check('admin menu hidden for normal user', not await page.locator('#admin-menu-item').is_visible())
        await page.evaluate("window.SignalApp.showView('admin')"); await page.wait_for_timeout(400)
        check('normal user redirected away from admin', await page.evaluate("document.querySelector('#view-overview').classList.contains('is-active')"))
        check('no page errors (aysel)', not errs); print(errs[:3])
        await ctx.close()
        ctx,page,errs=await login(b,'adminuser')
        await page.click('#user-avatar'); await page.wait_for_timeout(200)
        check('admin menu visible for super admin', await page.locator('#admin-menu-item').is_visible())
        await page.click('#admin-menu-item'); await page.wait_for_timeout(1500)
        check('admin dashboard renders', await page.locator('#v4-admin .kpi-card').count()>=8)
        await page.screenshot(path='/tmp/m/admin.png', full_page=True)
        check('no page errors (admin)', not errs)
        await ctx.close()
        # onboarding for new user
        ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); page=await ctx.new_page()
        await page.goto(base+'/'); r=await page.request.post(base+'/api/auth/register',data={'name':'Yeni İstifadəçi','username':'freshuser'+str(int(asyncio.get_event_loop().time()*1000)%100000),'password':'validpassword1','profileType':'creator'})
        await page.goto(base+'/'); await page.wait_for_timeout(1500); await page.evaluate("document.querySelector('.tour-skip-link')?.click()"); await page.wait_for_timeout(1500)
        check('onboarding shown to new user', await page.locator('dialog.v4-onboarding').count()==1)
        await page.screenshot(path='/tmp/m/onboarding-mobile.png')
        await page.locator('dialog.v4-onboarding .btn-primary').click(); await page.wait_for_timeout(300)
        await page.locator('dialog.v4-onboarding .btn-primary').click(); await page.wait_for_timeout(1200)
        check('onboarding completes and opens connections', await page.evaluate("document.querySelector('#view-connections').classList.contains('is-active')"))
        await ctx.close(); await b.close()
    print(f'\n{len(ok)} passed, {len(bad)} failed', bad)
asyncio.run(main())
