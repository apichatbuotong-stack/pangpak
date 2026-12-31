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
            if file=='index.html':
                if w==390:
                    page.evaluate('go(1);recOpen(M[0].id)')
                    assert page.locator('#recbox.on').is_visible()
                    assert not page.locator('#ppMobileCartBar').is_visible()
                    page.evaluate('recClose()')
                    assert page.locator('#ppMobileCartBar').is_visible()
                else:
                    page.set_viewport_size(dict(width=1280,height=712))
                page.evaluate('go(3)')
                page.wait_for_function("document.body.classList.contains('pp-mode') && getComputedStyle(document.querySelector('#p3')).transform==='none'")
                if w!=390:
                    assert page.evaluate("""()=>{
                        const cart=document.querySelector('.pp-right').getBoundingClientRect();
                        return cart.left>=document.querySelector('#ppMarket').getBoundingClientRect().right &&
                               cart.right<=innerWidth && cart.bottom<=document.querySelector('nav').getBoundingClientRect().top;
                    }""")
                page.locator('#ppHelp').click()
                assert page.locator('#askbox.on').is_visible()
                assert not page.locator('.pp-right').is_visible()
                assert not page.locator('#ppMobileCartBar').is_visible()
                page.evaluate('askNo()')
                assert page.locator('#ppMobileCartBar' if w==390 else '.pp-right').is_visible()
                page.set_viewport_size(dict(width=w,height=h))
                assert page.locator('main').count()==1
                assert page.locator('img:not([alt])').count()==0
                page.evaluate('accountForm(false);void 0')
                assert page.locator('.account-dialog').evaluate("el=>Math.abs(el.getBoundingClientRect().left*2+el.offsetWidth-innerWidth)<2")
                page.locator('.account-dialog button[value=cancel]').click()
                assert page.evaluate("""()=>{
                    const m=M[0];
                    const rate=unitCost({id:'ext_soup_012',p:0,u:'กก.'});
                    const text=[];
                    const ctx=document.getElementById('cv').getContext('2d');
                    const original=ctx.fillText;
                    ctx.fillText=t=>text.push(t);
                    dishPricePreview[m.id]=87;
                    document.getElementById('sFooter').value='ครัวทดสอบ';
                    draw();
                    ctx.fillText=original;
                    delete dishPricePreview[m.id];
                    return rate===80 && qtyText({id:'d01',u:'ขวด'},90/700)==='90 มล.' &&
                      text.includes('฿87') && text.includes('ครัวทดสอบ');
                }""")
            snapshots.append(screens)
            if file=='index.html':
                page.evaluate("""()=>{
                    go(5);
                    SHOP=Array.from({length:48},(_,i)=>({
                        title:'น้ำปลา '+i,price:45,category:'sauce',featured:i%3===0,
                        store:i%2?'bigc':'makro',url:'https://example.com/'
                    }));
                    shopCatUI();shopList();scrollTo(0,500);
                }""")
                if w==390:
                    page.wait_for_function("getComputedStyle(document.querySelector('#p5')).transform==='none'")
                    page.evaluate('scrollTo(0,500)')
                    page.wait_for_function("Math.abs(document.querySelector('#shopFilters').getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom)<1",timeout=4000)
                    for selector,count in [('#shopStore button',24),('#shopCat button',8)]:
                        page.evaluate('scrollTo(0,500)')
                        page.locator(selector).nth(1).click()
                        assert page.locator('#shopList article').count()==count
                        assert page.evaluate("Math.abs(document.querySelector('#shopFilterStart').getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom)<1")
                    page.evaluate('scrollTo(0,0)')
                    assert page.evaluate("document.querySelector('#shopFilters').getBoundingClientRect().top>document.querySelector('header').getBoundingClientRect().bottom+10")
                else:
                    assert page.locator('#shopFilters').evaluate("el=>getComputedStyle(el).position!='sticky'")
                page.reload()
            page.evaluate('go(2)')
            page.locator('#p2 input[onchange^="tick("]').first.check()
            assert page.evaluate('S.done.length===1')
            page.evaluate('go(3)')
            if file=='index.html':
                assert not page.locator('#p3 .pp-original-toggle,#p3 #tot,#p3 .slwrap').count()
                assert page.locator('#ppFilters button').count()==7
                if w==390:
                    page.evaluate('scrollTo(0,600)')
                    page.wait_for_function("Math.abs(document.querySelector('.pp-categories').getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom)<1",timeout=4000)
                page.locator('#ppFilters [data-category="G"]').click()
                if w==390:
                    assert page.evaluate("document.querySelector('#ppPicks').getBoundingClientRect().top>=document.querySelector('.pp-categories').getBoundingClientRect().bottom-1")
                    page.evaluate('scrollTo(0,0)')
                    assert page.evaluate("document.querySelector('.pp-categories').getBoundingClientRect().top>document.querySelector('header').getBoundingClientRect().bottom+20")
                page.fill('#ppSearch','กะหล่ำปลีเขียว')
                assert page.locator('#ppShelf .pp-product').count()==1 and page.locator('#ppPicks').is_hidden()
                page.fill('#ppSearch','')
                page.locator('#ppFilters [data-category="all"]').click()
                assert page.locator('#ppOffers .pp-offer').first.locator('.sale').count()==1
                assert page.locator('#ppOffers .pp-offer').first.evaluate('el=>el.clientWidth<el.parentNode.clientWidth*0.6')
                offer=page.locator('#ppOffers .pp-offer').first
                offer_id=offer.get_attribute('data-offer')
                offer.click()
                page.locator('.pp-mobile-order button').first.click()
                assert page.evaluate("id=>S.cart[id].cash===5",offer_id)
                page.evaluate("id=>delCart(id)",offer_id)
            if w==390:
                if file=='index.html':
                    page.evaluate("""()=>{
                        S.V.slice(1,12).forEach(it=>qc(it.id,1));
                        document.querySelector('#orderSelection').scrollIntoView();
                        scrollBy(0,300);
                    }""")
                    page.wait_for_function("Math.abs(document.querySelector('#orderSelection').getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom)<1",timeout=4000)
                    assert page.locator('#orderSelection #orderSummary .bar').is_visible()
                    page.evaluate("scrollBy(0,-450)")
                    page.wait_for_function("document.querySelector('#orderSelection').getBoundingClientRect().top>document.querySelector('header').getBoundingClientRect().bottom+5",timeout=4000)
                    page.evaluate("S.V.slice(1,12).forEach(it=>delCart(it.id))")
                page.locator('#ppMobileCartBar').click(timeout=3000)
            if file=='index.html':
                assert 'แผงผักตลาดศรีเมือง' not in page.locator('#cartBox').inner_text()
                assert page.locator('#orderList + .order-actions button').count()==2
                assert page.locator('#orderSelection .line-tools button').count()==3
                assert page.locator('button[onclick="budgetMode()"]').count()==0
                page.evaluate("""()=>{
                    const [a,b]=S.V;
                    qc(b.id,1);
                    S.sentLine[a.id]=1;
                    S.buyStore[a.id]='ร้านอื่น';
                    S.buyStore[b.id]='แผงผัก';
                    cartList();
                }""")
                assert page.locator('.order-actions + #buyerOrderPanel').count()==1
                assert 'แผงผัก' in page.locator('#cartBox .card').first.inner_text()
                page.locator('#ppReview').evaluate('el=>el.click()')
                shops=page.locator('#ppReceiptLines h3').all_text_contents()
                assert len(shops)==2 and 'แผงผัก' in shops[0] and 'ร้านอื่น' in shops[1],shops
                assert page.locator('#ppReceiptLines .pp-store-total').count()==2
                assert page.locator('#ppReceiptTotal').inner_text() in page.locator('#orderSummary').inner_text()
                page.locator('#ppCloseReceipt').click()
                toggle=page.locator('#pickAllLineBtn')
                for expected in [0,2]:
                    toggle.evaluate('el=>el.click()')
                    assert page.locator('#cartBox .ck:checked').count()==expected
                    assert toggle.get_attribute('aria-pressed')==str(bool(expected)).lower()
                page.locator('#orderSelection button').nth(1).evaluate('el=>el.click()')
                assert page.evaluate('!lineIsPicked(S.V[0].id) && lineIsPicked(S.V[1].id)')
                toggle.evaluate('el=>el.click()')
                assert page.locator('#cartBox .ck:checked').count()==2
                page.evaluate('()=>{delete S.buyStore[S.V[0].id];delete S.sentLine[S.V[0].id];delCart(S.V[1].id)}')
                quantity=page.locator('.pp-qty .cart-quantity').first
                quantity.fill('1.25')
                quantity.press('Enter')
                assert page.evaluate('S.cart[S.V[0].id].q===1.25')
                assert page.locator('#cartBox .cart-quantity').first.input_value()=='1.25'
                for selector in ['#cartBox .qty','.pp-qty']:
                    assert page.locator(selector).first.evaluate('el=>Math.abs(el.children[0].offsetWidth-el.children[1].offsetWidth)<=1 && el.children[0].offsetHeight===el.children[1].offsetHeight')
                page.evaluate('''()=>{const field=document.querySelector('#cartBox .cart-quantity');field.value='2,5';field.dispatchEvent(new Event('change'));}''')
                page.wait_for_function("document.querySelector('.pp-qty input').value==='2.5'",timeout=4000)
                quantity.fill('-1')
                quantity.press('Enter')
                assert page.evaluate('S.cart[S.V[0].id].q===2.5')
            qty=page.evaluate('S.cart[S.V[0].id].q')
            page.locator('[data-action="plus"]').first.click(timeout=3000)
            assert page.evaluate('S.cart[S.V[0].id].q')>qty
            page.locator('[data-action="mode-money"]').first.click(timeout=3000)
            page.locator('[data-action="money-10"]').first.click(timeout=3000)
            page.reload()
            assert page.evaluate('S.sel.includes(M[0].id)&&S.cart[S.V[0].id].q>0&&S.cart[S.V[0].id].cash===10')
            if file=='index.html':
                assert page.evaluate('!previewOnly && cloud===null')
                assert page.evaluate('DEF_G.every(x=>!isStoreStock(itm(x.id)) && externalIngredient(itm(x.id)))')
                page.evaluate('''() => {
                  const item=gi('d08');
                  S.G=S.G.filter(x=>x.id!==item.id);
                  S.V.push({...item,src:'market',externalOnly:false,ok:1});
                  save();
                }''')
                page.reload()
                assert page.evaluate("isShop('d08') && !gi('d08') && isStoreStock(itm('d08'))")
                assert page.evaluate(Path('tests/header.js').read_text())
                page.reload()
                calls=page.evaluate(Path('tests/live.js').read_text())
                assert calls==['place_stock_order','share','login','adjust_stock_quantity','update'],calls
                assert page.evaluate(Path('tests/affiliate.js').read_text())
                assert page.evaluate(Path('tests/ingredients.js').read_text())
                assert page.evaluate(Path('tests/pricing.js').read_text())
                page.reload()
                page.evaluate("""() => {
                  window.samplePicks = Object.keys(MIC).flatMap((c,i) => [0,1,2].map(j => {
                    const id='choice_'+i+'_'+j;
                    return {id,is_published:true,data:{...M[0],id,c,n:c+' จาน '+j,b:[[S.V[i].id,j+1]],g:[]}};
                  }));
                  dishApplyRows(samplePicks);
                }""")
                page.evaluate("""() => {
                  const demo = [25,15,10,0,18].map((cost,i) => {
                    const r=samplePicks[i];
                    return {...r,data:{...r.data,b:[['unknown',1]],ingredientCostPerBag:cost,h:[i?'ขายดี':'เมนูขายดี']}};
                  });
                  dishApplyRows(demo);
                }""")
                assert page.locator('#slider .dish-rate').all_text_contents()==['฿10 / ถุง','฿15 / ถุง','฿18 / ถุง']
                page.evaluate("""() => {
                  const m=mOf(samplePicks[2].id);
                  m.yt='https://youtu.be/A3ImcxZIXPY';
                  m.img='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="green"/></svg>');
                  mlist();
                }""")
                cover=page.locator('#mlist .recipe-photo').nth(2)
                assert cover.locator('img').get_attribute('src')==page.locator('#slider .dish-cover img').first.get_attribute('src')
                assert cover.locator('img').get_attribute('loading')=='lazy'
                assert cover.evaluate("el=>Math.abs(el.offsetWidth/el.offsetHeight-1.52)<0.04 && el.closest('.card').scrollWidth<=el.closest('.card').clientWidth+1")
                cover.click()
                assert page.locator('#recbox.on').count()==1
                page.evaluate('recClose()')
                page.locator('#slider .dish-add').first.click()
                assert page.evaluate("S.sel.includes(samplePicks[2].id)")
                page.locator('#mflt button').filter(has_text='เมนูเด็ด').click()
                assert page.locator('#mlist .card').count()==5
                page.locator('#mflt button').filter(has_text='ทุนต่ำ').click()
                assert page.locator('#mlist .card').count()==3
                page.locator('#dishReset').click()
                page.evaluate("dishApplyRows(samplePicks)")
                if w==390:
                    page.evaluate("window.scrollTo(0,document.querySelector('#dishTypeStart').getBoundingClientRect().top+scrollY+850)")
                    page.wait_for_function("Math.abs(document.querySelector('#dishTypes').getBoundingClientRect().top-document.querySelector('header').getBoundingClientRect().bottom)<1")
                    page.locator('#mcat button').filter(has_text='ผัด').click()
                    assert page.locator('#mlist .card').count()==3
                    assert page.evaluate("""() => {
                      const bar=document.querySelector('#dishTypes').getBoundingClientRect();
                      const top=document.querySelector('#mlist .card').getBoundingClientRect().top;
                      return top>=bar.bottom-1 && top<innerHeight-140;
                    }""")
                    page.locator('#mcat button').filter(has_text='ทั้งหมด').click()
                    page.evaluate("window.scrollTo(0,0)")
                    assert page.evaluate("document.querySelector('#dishTypes').getBoundingClientRect().top>document.querySelector('header').getBoundingClientRect().bottom+100")
                else:
                    assert page.evaluate("getComputedStyle(document.querySelector('#dishTypes')).position!=='sticky'")
                assert page.locator('#menuPicks h2').inner_text()=='วันนี้จะแกงอะไรดี'
                assert page.evaluate('''() => {
                  const [a,b]=Array.from(document.querySelectorAll('#menuPicks .pick-choice'),el=>el.getBoundingClientRect());
                  return a.y===b.y && Math.abs(a.width-b.width)<1 && a.height===b.height && a.right<b.left && b.right<=innerWidth;
                }''')
                page.locator('#menuPicks .pick-actions button').first.click()
                assert page.evaluate('S.sel.length===2 && new Set(S.sel.map(x=>mOf(x).c)).size===2')
                page.locator('#menuPicks .pick-actions button').last.click()
                assert page.evaluate('S.sel.length===8 && new Set(S.sel.map(x=>mOf(x).c)).size===8')
                page.evaluate('''() => {
                  const rows=samplePicks.map((r,i)=>({...r,data:{...r.data,h:i%3?['เมนูสุขภาพ']:[]}}));
                  dishApplyRows(rows);
                }''')
                page.locator('#mflt .chip').filter(has_text='เมนูสุขภาพ').click()
                page.locator('#mcat .chip').filter(has_text='ผัด').click()
                assert page.evaluate("document.querySelector('#mlist').children.length===2")
                page.evaluate('rand(true)')
                assert page.evaluate('S.sel.length===8 && S.sel.every(id=>isHealthDish(mOf(id)))')
                page.evaluate("mf='all'; setHF('all'); dishApplyRows(samplePicks); rand(true)")
                rows=page.evaluate('samplePicks')
                selected=page.evaluate('S.sel')
                page.reload()
                page.evaluate('rows=>dishApplyRows(rows)',rows)
                assert selected==page.evaluate('S.sel')
                page.locator('#dishSummary').click()
                assert page.evaluate("S.sel.every(id=>document.getElementById('planPicks').textContent.includes(mOf(id).n))")
                assert page.evaluate("document.querySelector('#planPicks').scrollWidth<=document.querySelector('#planPicks').clientWidth+1")
                assert page.locator('#planScale').is_hidden()
                assert 'กำไร' not in page.locator('#bom').inner_text()
                assert page.locator('#bom > button').all_text_contents()==['🛒 สั่งผักใส่ตะกร้า']
                assert page.evaluate("""() => {
                  const buttons=[...document.querySelectorAll('.plan-actions button')];
                  return buttons.length===3 && buttons.every(b=>b.offsetTop===buttons[0].offsetTop && b.scrollWidth<=b.clientWidth+1);
                }""")
                base=page.evaluate('needMap()[S.V[0].id]')
                page.locator('#planSeller').click()
                page.locator('#planScale summary').click()
                page.locator('#scl .chip').nth(1).click()
                assert page.evaluate('needMap()[S.V[0].id]')==base*2
                page.locator('#bom button[onclick="priceAdjustOpen()"]').click()
                assert page.locator('#priceAdjustBox.on').count()==1
                assert page.evaluate('priceAdjustSet(S.sel[0],87);priceAdjustClose();previewDishPrice(mOf(S.sel[0]))===87')
                page.locator('#planHome').click()
                assert page.evaluate('needMap()[S.V[0].id]')==base
                assert 'ประมาณการต่อถุง' not in page.locator('#bom').inner_text()
                page.locator('#planSeller').click()
                assert page.evaluate('S.scale===2 && previewDishPrice(mOf(S.sel[0]))===87')
                page.locator('#planHome').click()
                toggle=page.locator('.plan-actions button').first
                trash=page.locator('#bom .plan-trash')
                assert trash.count()==page.locator('#bom .bom-item').count()
                removed=trash.first.get_attribute('data-id')
                trash.first.click()
                assert page.evaluate('id=>S.hid.includes(id) && !S.done.includes(id)',removed)
                visible_count=trash.count()
                toggle.click()
                assert 'ยกเลิก' in toggle.inner_text()
                assert page.locator('#bom .bom-item.pick').count()==visible_count
                toggle.click()
                assert page.evaluate('id=>!S.done.length && S.hid.includes(id)',removed)
                toggle.click()
                trash.first.click()
                assert page.evaluate('S.hid.length===2 && S.hid.every(id=>!S.done.includes(id))')
                toggle.click()
                page.evaluate('restoreHid();askYes()')
                assert page.evaluate('!S.done.length && !S.hid.length')
                page.evaluate('tickEnough();delPicked();askYes()')
                assert page.evaluate("S.hid.length>0 && !document.querySelector('#bom .plan-cart')")
                page.evaluate('restoreHid();askYes()')
                assert page.evaluate("!S.hid.length && !!document.querySelector('#bom .plan-cart')")
                page.evaluate('tick(S.V[1].id)')
                page.locator('#planPicks .pick-row').first.locator('button').nth(1).click()
                assert page.evaluate("""prev=>S.sel[0]!==prev[0] && mOf(S.sel[0]).c===mOf(prev[0]).c &&
                  S.sel.slice(1).every((id,i)=>id===prev[i+1]) && S.done.includes(S.V[1].id) &&
                  needMap()[S.V[0].id]===mOf(S.sel[0]).b[0][1]""",selected)
                page.locator('#planPicks .pick-row .pick-remove').first.click()
                assert page.evaluate("S.sel.length===7 && !needMap()[S.V[0].id] && S.done.includes(S.V[1].id) && document.querySelectorAll('#menuPicks .pick-row').length===7")
                page.evaluate("dishApplyRows([])")
                page.evaluate("rand();rand(true)")
                assert page.evaluate("S.sel.length===0")
                page.evaluate('rows=>dishApplyRows(rows.slice(0,3))',rows)
                page.evaluate("rand()")
                assert page.evaluate("S.sel.length===0")
                page.evaluate("rand(true)")
                assert page.evaluate("S.sel.length===1")
                # Cached non-default items need escaping before the cloud scripts load.
                page.evaluate("""() => {
                  S.G.push({...S.G[0],id:'cached-item',n:'ผัก <สด>',archived:true,src:'external'});
                  save();
                }""")
                page.reload()
                assert not errors,errors
                assert page.evaluate("""() => !document.querySelector('#askbox.on') &&
                    document.querySelector('#archivedStockPanel').textContent.includes('ผัก <สด>')""")
                assert page.evaluate(Path("tests/stock-count.js").read_text())
            assert not errors,errors
            print(w,file,'14 pages and reload OK')
            page.close()
        for i,(a,b) in enumerate(zip(snapshots[0],snapshots[-1])):
            assert a==b, (i+1,a[:80],b[:80])
    browser.close()
