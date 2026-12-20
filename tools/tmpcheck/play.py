# Temporary: opens the live app, picks each Word audio voice and reports what the preview plays.
import asyncio, json, sys
from playwright.async_api import async_playwright
HOOK = """
window.__log=[];
const A=window.Audio;
window.Audio=function(src){const a=new A(src);window.__log.push({src:src});
  a.addEventListener('playing',()=>window.__log.push({playing:a.currentSrc}));
  a.addEventListener('error',()=>window.__log.push({error:a.currentSrc,code:a.error&&a.error.code}));
  const p=a.play.bind(a);a.play=()=>{const r=p();r&&r.catch&&r.catch(e=>window.__log.push({playFail:String(e)}));return r};return a};
const sp=speechSynthesis.speak.bind(speechSynthesis);speechSynthesis.speak=u=>{window.__log.push({device:u.text});};
"""
async def run(kind):
    out=[]
    async with async_playwright() as p:
        b=await getattr(p,kind).launch(args=['--autoplay-policy=no-user-gesture-required'] if kind=='chromium' else [])
        pg=await b.new_page()
        await pg.add_init_script(HOOK)
        await pg.goto('https://tsumiage.atljapanese.com/',wait_until='load')
        await pg.wait_for_timeout(6000)
        out.append(await pg.evaluate("()=>{const s=document.getElementById('wvSet');return s?[...s.options].map(o=>o.value+(o.selected?'*':'')).join(','):'no select'}"))
        for v in ['nemo-f1','nemo-m1','nemo-m2','mix','metan']:
            await pg.evaluate("v=>{window.__log=[];const s=document.getElementById('wvSet');s.value=v;s.dispatchEvent(new Event('change'))}",v)
            await pg.wait_for_timeout(2500)
            a=await pg.evaluate("()=>JSON.stringify(window.__log)")
            await pg.evaluate("()=>{window.__log=[];document.getElementById('wvTry').click()}")
            await pg.wait_for_timeout(2500)
            c=await pg.evaluate("()=>JSON.stringify(window.__log)")
            out.append(f"{v}: change={a} try={c} pref={await pg.evaluate('()=>localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith(\"-wvoice\")))')}")
        await b.close()
    return out
for kind in sys.argv[1:]:
    try: r=asyncio.run(run(kind))
    except Exception as e: r=['ERR '+str(e)[:300]]
    for line in r: print(f"::notice::{kind} {line}")
