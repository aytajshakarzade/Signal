"""Signal Studio 4.0 feature screenshots (real Playwright captures from a running local server with seeded demo data)."""
import asyncio, os, time
from playwright.async_api import async_playwright
B = 'http://localhost:4200'; OUT = 'screenshots/v4'
os.makedirs(OUT, exist_ok=True)

async def session(b, w, h, theme='light', lang='az', user='aysel', compact=False):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 800, is_mobile=w < 800, reduced_motion='reduce')
    page = await ctx.new_page()
    await page.add_init_script(f"localStorage.setItem('signalStudioThemeV10','{theme}');localStorage.setItem('signalStudioStorageVersion','v9');localStorage.setItem('signalStudioLanguageV9','{lang}');localStorage.setItem('signalStudioSidebarCompactV1','{'true' if compact else 'false'}');sessionStorage.setItem('v4OnboardingSeen','1')")
    if user:
        await page.request.post(B + '/api/auth/login', data={'username': user, 'password': 'validpassword1'})
    await page.goto(B + '/'); await page.wait_for_timeout(1500)
    await page.evaluate("document.querySelector('.tour-skip-link')?.click()"); await page.wait_for_timeout(300)
    return ctx, page

async def view(page, v, wait=1300):
    await page.evaluate(f"window.SignalApp.showView('{v}')"); await page.wait_for_timeout(wait)

async def ensure_nbc(page):
    btn = page.locator('#v4-next button', has_text='Tövsiyə hazırla')
    if await btn.count():
        await btn.first.click(); await page.wait_for_timeout(2500)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for theme in ['light', 'dark']:
            # Overview with Next Best Content + Daily brief
            ctx, page = await session(b, 1440, 900, theme)
            await ensure_nbc(page)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-desktop-overview-next-best-content.png', full_page=True)
            await page.locator('#v4-next').screenshot(path=f'{OUT}/{theme}-next-best-content-card.png')
            await page.locator('#v4-brief').locator('xpath=ancestor-or-self::*[contains(@class,"card") or contains(@class,"panel")][1]').first.screenshot(path=f'{OUT}/{theme}-daily-brief.png')
            # Studio handoff from recommendation
            await page.locator('#v4-next button', has_text='Kontent yarat').first.click(); await page.wait_for_timeout(1200)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-desktop-studio-from-recommendation.png', full_page=True)
            # Notifications + account menu
            await view(page, 'overview', 600)
            await page.click('#notif-button'); await page.wait_for_timeout(600)
            await page.screenshot(path=f'{OUT}/{theme}-desktop-notifications.png')
            await page.keyboard.press('Escape'); await page.evaluate("document.querySelector('#notif-panel')?.setAttribute('hidden','')")
            await page.click('#user-avatar'); await page.wait_for_timeout(300)
            await page.screenshot(path=f'{OUT}/{theme}-desktop-account-menu.png')
            await page.evaluate("document.querySelector('details.account-menu').open=false")
            # Smart analytics + Mimo explanation
            await view(page, 'reports', 1800)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-desktop-smart-analytics.png', full_page=True)
            await page.locator('#v4-analytics button', has_text='Mimo ilə izah et').click(); await page.wait_for_timeout(1800)
            await page.locator('#v4-analytics').screenshot(path=f'{OUT}/{theme}-smart-analytics-explained.png')
            # Mimo agent: weekly plan proposal awaiting confirmation
            await view(page, 'overview', 500)
            await page.click('#signal-chat-launcher'); await page.wait_for_timeout(300)
            await page.click('#mimo-starters [data-chat-prompt="Həftəlik kontent planı hazırla"]'); await page.wait_for_timeout(2600)
            await page.screenshot(path=f'{OUT}/{theme}-desktop-mimo-agent-proposal.png')
            await page.locator('.mimo-proposal .btn-primary').first.click(); await page.wait_for_timeout(1300)
            await page.screenshot(path=f'{OUT}/{theme}-desktop-mimo-agent-confirmed.png')
            await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
            # Publish / export dialog from the content plan
            await view(page, 'calendar', 1300)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-desktop-calendar.png', full_page=True)
            await page.locator('#calendar-list .agenda-item .v3-menu-trigger').first.click()
            await page.locator('#calendar-list [data-publish-id]').first.click(); await page.wait_for_timeout(1100)
            await page.screenshot(path=f'{OUT}/{theme}-desktop-publish-export-dialog.png')
            await ctx.close()
            # Compact sidebar with tooltip
            for w, h in [(1440, 900), (1024, 768)]:
                ctx, page = await session(b, w, h, theme, compact=True)
                await page.hover('#sidebar .side-link[data-view="lab"]'); await page.wait_for_timeout(350)
                await page.screenshot(path=f'{OUT}/{theme}-compact-sidebar-{w}.png')
                await ctx.close()
            # Mobile: overview, drawer, NBC, analytics
            ctx, page = await session(b, 390, 844, theme)
            await ensure_nbc(page)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-mobile-overview.png', full_page=True)
            await page.evaluate("document.querySelector('#mobile-nav-toggle, .mobile-nav-toggle, [data-sidebar-toggle], #sidebar-toggle')?.click()"); await page.wait_for_timeout(500)
            await page.screenshot(path=f'{OUT}/{theme}-mobile-drawer.png')
            await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
            await view(page, 'reports', 1800)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-mobile-smart-analytics.png', full_page=True)
            await ctx.close()
            # Super-admin panel
            ctx, page = await session(b, 1440, 900, theme, user='adminuser')
            await view(page, 'admin', 1600)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-desktop-admin-panel.png', full_page=True)
            await ctx.close()
            # Landing
            for w, h, tag in [(1440, 900, 'desktop'), (390, 844, 'mobile'), (320, 640, 'mobile320')]:
                ctx, page = await session(b, w, h, theme, user=None)
                await page.screenshot(path=f'{OUT}/{theme}-landing-{tag}-hero.png')
                await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{theme}-landing-{tag}-full.png', full_page=True)
                await ctx.close()
        # Onboarding (new user) desktop + mobile
        for w, h, tag in [(1440, 900, 'desktop'), (390, 844, 'mobile')]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 800, is_mobile=w < 800, reduced_motion='reduce')
            page = await ctx.new_page()
            await page.goto(B + '/')
            await page.request.post(B + '/api/auth/register', data={'name': 'Yeni İstifadəçi', 'username': f'shot{tag}{int(time.time()) % 100000}', 'password': 'validpassword1', 'profileType': 'creator'})
            await page.goto(B + '/'); await page.wait_for_timeout(1500)
            await page.evaluate("document.querySelector('.tour-skip-link')?.click()"); await page.wait_for_timeout(1500)
            await page.screenshot(path=f'{OUT}/onboarding-{tag}-step1.png')
            await page.locator('dialog.v4-onboarding .btn-primary').click(); await page.wait_for_timeout(400)
            await page.screenshot(path=f'{OUT}/onboarding-{tag}-step2.png')
            await ctx.close()
        # Languages: overview + landing in EN / RU
        for lang in ['en', 'ru']:
            ctx, page = await session(b, 1440, 900, 'light', lang)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{lang}-desktop-overview.png', full_page=True)
            await view(page, 'reports', 1800)
            await page.evaluate("window.scrollTo(0,0)"); await page.wait_for_timeout(150); await page.screenshot(path=f'{OUT}/{lang}-desktop-smart-analytics.png', full_page=True)
            await ctx.close()
            ctx, page = await session(b, 1440, 900, 'light', lang, user=None)
            await page.screenshot(path=f'{OUT}/{lang}-landing-hero.png')
            await ctx.close()
        await b.close()

asyncio.run(main())
