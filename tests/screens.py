"""Run with python tests/screens.py from repository root. No outside network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path.cwd()
def serve(route):
    url=route.request.url
    if not url.startswith('https://test.local/'):
        return route.abort()
    name=url.split('https://test.local/')[1]
    if name=='baseline.html' and len(sys.argv)>1: return route.fulfill(path=Path(sys.argv[1]))
    path=(root/name).resolve()
    if not path.is_relative_to(root) or not path.is_file():return route.abort()
    route.fulfill(path=path)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(390,844),(1440,900)]:
        snapshots=[]
        for file in (['baseline.html'] if len(sys.argv)>1 else [])+['index.html']:
            page=browser.new_page(viewport=dict(width=w,height=h))
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
            page.route('**/*',serve)
            page.add_init_script("Math.random=()=>0.42; Date.now=()=>1750000000000;")
            page.goto('https://test.local/'+file)
            assert not errors,errors
            screens=page.evaluate("""()=>{
              tog(M[0].id);qc(S.V[0].id,1);
              const screens=[];
              for(let i=1;i<=14;i++){
                go(i);const el=document.querySelector('#p'+i+'.on');
                if(!el||!el.innerText.trim())throw Error('page '+i);
                screens.push(el.innerText);
              }
              return screens;
            }""")
            snapshots.append(screens)
            page.evaluate('go(2)')
            page.locator('#p2 input[onchange^="tick("]').first.check()
            assert page.evaluate('S.done.length===1')
            page.evaluate('go(3)')
            if w==390:
                page.locator('#ppMobileCartBar').click(timeout=3000)
            qty=page.evaluate('S.cart[S.V[0].id].q')
            page.locator('[data-action="plus"]').first.click(timeout=3000)
            assert page.evaluate('S.cart[S.V[0].id].q')>qty
            page.locator('[data-action="mode-money"]').first.click(timeout=3000)
            page.locator('[data-action="money-10"]').first.click(timeout=3000)
            page.reload()
            assert page.evaluate('S.sel.includes(M[0].id)&&S.cart[S.V[0].id].q>0&&S.cart[S.V[0].id].cash===10')
            if file=='index.html':
                assert page.evaluate('!previewOnly && cloud===null')
                assert page.evaluate(Path('tests/header.js').read_text())
                page.reload()
                calls=page.evaluate(Path('tests/live.js').read_text())
                assert calls==['place_stock_order','share','login','adjust_stock_quantity','update'],calls
                assert page.evaluate(Path('tests/affiliate.js').read_text())
                assert page.evaluate(Path('tests/ingredients.js').read_text())
                assert page.evaluate(Path('tests/pricing.js').read_text())
            assert not errors,errors
            print(w,file,'14 pages and reload OK')
            page.close()
        for i,(a,b) in enumerate(zip(snapshots[0],snapshots[-1])):
            assert a==b, (i+1,a[:80],b[:80])
    browser.close()
