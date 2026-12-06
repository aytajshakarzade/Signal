import sys,asyncio,json,re
from playwright.async_api import async_playwright
async def main():
    arr=json.load(open('/tmp/jsstr.json'))
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); page=await b.new_page()
        await page.goto(sys.argv[1]+'/'); await page.wait_for_timeout(800)
        res={}
        for lang in ['en','ru']:
            await page.evaluate(f"window.SignalI18n.setLanguage('{lang}')")
            res[lang]=await page.evaluate("(a)=>a.map(x=>window.SignalI18n.t(x))",arr)
        await b.close()
    miss=[a for i,a in enumerate(arr) if re.search('[əğışçƏĞŞÇİ]',res['en'][i])]
    json.dump(miss,open('/tmp/jsmiss.json','w'),ensure_ascii=False,indent=0); print(len(miss))
asyncio.run(main())
