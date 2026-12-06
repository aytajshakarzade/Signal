import asyncio,json,os,sys
from playwright.async_api import async_playwright
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:4251'
OUT=sys.argv[2] if len(sys.argv)>2 else '/tmp/s51-browser.json'
SIZES=[(w, 844 if w<768 else 960) for w in (320,360,375,390,414,430,768,820,1024,1280,1440,1920,2560)]
VIEWS=['overview','lab','calendar','trends','connections','reports','studio','library','campaigns','settings','billing','brand','workspace']
async def run(browser,w,h):
 ctx=await browser.new_context(viewport={'width':w,'height':h},has_touch=w<1024,is_mobile=w<768,reduced_motion='reduce'); p=await ctx.new_page(); errors=[]; p.on('pageerror',lambda e: errors.append(str(e)))
 out={'viewport':f'{w}x{h}','tour':[],'views':[],'errors':errors}
 try:
  await p.goto(BASE,wait_until='domcontentloaded'); out['landingOverflow']=await p.evaluate('document.documentElement.scrollWidth>innerWidth+1')
  if w in (390,1440): await p.screenshot(path=f'screenshots/{w}-landing.png')
  username=f'qa{w}_{os.getpid()}'; credentials={'username':username,'password':'validpassword1'}; signup=await p.request.post(BASE+'/api/auth/register',data={**credentials,'name':'Studio QA','profileType':'creator'}); assert signup.ok,await signup.text(); r=await p.request.post(BASE+'/api/auth/login',data=credentials); assert r.ok,await r.text()
  await p.goto(BASE,wait_until='domcontentloaded'); await p.locator('.tour-card').wait_for(timeout=12000)
  for i in range(int((await p.locator('#tour-counter').inner_text()).split('/')[-1])):
   await p.wait_for_timeout(150)
   m=await p.evaluate('''() => {const e=document.querySelector('.tour-card'),r=e.getBoundingClientRect(),v=visualViewport;return {step:document.querySelector('#tour-counter').textContent,fit:r.left>=-1&&r.right<=v.width+1&&r.top>=-1&&r.bottom<=v.height+1,overflow:e.scrollWidth>e.clientWidth+1,focus:e.contains(document.activeElement)}}'''); out['tour'].append(m)
   if i==0 and w in (320,1440): await p.screenshot(path=f'screenshots/{w}-tour.png')
   await p.locator('#tour-next').click(timeout=3000)
  await p.wait_for_timeout(700)
  if await p.locator('.v4-onboarding[open]').count():
   await p.locator('.v4-onboarding .v3-dialog-actions .btn-primary').click(timeout=3000); await p.wait_for_timeout(100)
   out['onboardingFit']=await p.locator('.v4-onboarding').evaluate('(e)=>{let r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1}')
   await p.locator('.v4-onboarding .text-button').first.click(timeout=3000); await p.wait_for_timeout(200)
  for view in VIEWS:
   await p.evaluate(f"SignalApp.showView('{view}')"); await p.wait_for_timeout(100)
   if w in (390,1440): await p.screenshot(path=f'screenshots/{w}-{view}.png')
   out['views'].append({'view':view,'overflow':await p.evaluate('document.documentElement.scrollWidth>innerWidth+1')})
  await p.evaluate("SignalApp.showView('settings')"); await p.locator('#restart-tour').click(timeout=3000); await p.locator('.tour-card').wait_for(timeout=3000); await p.keyboard.press('Escape'); out['restart']=not await p.locator('.tour-card').is_visible()
 except Exception as e: out['failure']=str(e)
 finally: await ctx.close()
 return out
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage']); results=[]
  for start in range(0,len(SIZES),3):
   results+=await asyncio.gather(*(run(b,*s) for s in SIZES[start:start+3])); open(OUT,'w').write(json.dumps(results,indent=2)); print([(x['viewport'],len(x['tour']),x.get('failure'),len(x['errors'])) for x in results],flush=True)
  await b.close()
asyncio.run(main())
