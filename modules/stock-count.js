// One draft per signed-in owner, separate from the cached public catalog.
const stockCount = (() => {
  const el = id => document.getElementById('count' + id);
  const dialog = document.getElementById('stockCount');
  const shop = isStoreStock;
  const num = n => String(+Number(n).toFixed(3));
  const now = () => new Date().toLocaleString('th-TH', {dateStyle:'short', timeStyle:'short'});
  let owner, draft, items = [], filter, review, busy = false, saved = true;
  const key = () => 'pangpak-count-v1-' + owner;
  const fresh = () => ({started: now(), rows: {}});
  function persist() {
    try {
      localStorage.setItem(key(), JSON.stringify(draft));
      saved = true;
    } catch { saved = false; }
  }
  function state(x) {
    const row = draft.rows[x.id];
    if (!row) return 'todo';
    if (row.expected !== Number(x.s) || row.unit !== x.u || (row.name !== x.n && !(x.src==='external' && row.name===x.n+' (ร้านอื่น)'))) return 'stale';
    if (!/^\d+(?:\.\d{1,3})?$/.test(row.raw) || Number(row.raw) > 10000000) return 'invalid';
    return Number(row.raw) === row.expected ? 'ok' : 'diff';
  }
  function summary() {
    const all = items.filter(shop);
    const by = type => all.filter(x => state(x) === type);
    const diff = by('diff').length;
    const done = diff + by('ok').length;
    const errors = by('invalid').length + by('stale').length;
    el('Stats').textContent = 'ในร้าน ' + done + '/' + all.length + ' · เหลือ ' + (all.length-done) + ' · ยอดต่าง ' + diff;
    el('Progress').max = all.length || 1;
    el('Progress').value = done;
    el('Save').textContent = review ? 'ยืนยันปรับ ' + diff + ' รายการ' : 'ตรวจยอดต่าง (' + diff + ')';
    el('Save').disabled = !diff || !!errors || busy;
    el('Reset').textContent = review ? 'กลับไปแก้ไข' : 'เริ่มรอบใหม่';
    el('Msg').textContent = !saved ? 'เก็บร่างในเครื่องไม่ได้ อย่าเพิ่งปิดหน้านี้' :
      errors ? 'ตรวจช่องสีแดง ' + errors + ' รายการ ล้างค่าแล้วนับใหม่ หรือกรอกเลขบวกหรือศูนย์ ทศนิยมไม่เกิน 3 ตำแหน่ง' :
      review ? 'ตรวจทุกรายการด้านบนก่อนยืนยัน ยอดจริงและประวัติสต๊อกจะเปลี่ยนเมื่อยืนยันเท่านั้น' :
      'รอบ ' + draft.started + ' · เก็บร่างในเบราว์เซอร์นี้ ช่องว่างคือยังไม่นับ';
  }
  function paint(tr,x) {
    const status = state(x);
    tr.dataset.status = status;
    const cell = tr.cells[3];
    cell.replaceChildren();
    if (status === 'todo') {
      const same = document.createElement('button');
      same.textContent = 'ตรง';
      same.setAttribute('aria-label','ยอดตรง '+x.n);
      same.onclick = () => {
        const input = tr.querySelector('input');
        input.value = String(x.s);
        input.oninput();
        if (filter !== 'all') render();
      };
      cell.append(same);
    } else if (status === 'diff') {
      const delta = Number(draft.rows[x.id].raw)-Number(x.s);
      cell.textContent = (delta>0?'+':'') + num(delta);
      cell.className = delta>0?'pos':'neg';
    } else {
      cell.className = '';
      cell.textContent = status === 'ok' ? '✓ ตรง' : status === 'invalid' ? 'แก้ไข' : 'นับใหม่';
    }
  }
  const offer = document.getElementById('offerDialog');
  const field = suffix => document.getElementById('offer'+suffix);
  let listing = null;
  for (const [value,label] of Object.entries(ALLCAT)) field('Cat').add(new Option(label,value));
  function margin() {
    const delta = Number(field('Price').value)-Number(field('Cost').value);
    field('Margin').classList.toggle('loss',delta<0);
    field('Margin').textContent = field('Price').value && field('Cost').value
      ? (delta<0?'ขายต่ำกว่าทุน ':'ส่วนต่างต่อหน่วย ') + Math.abs(delta).toFixed(2) + ' บาท' : '';
  }
  field('Form').oninput = margin;
  field('Cancel').onclick = () => offer.close();
  offer.oncancel = e => { if (busy) e.preventDefault(); };
  function prepareOffer(x) {
    if (busy || review || shop(x) || !owner || owner!==cloudUser?.id || !S.auth) return;
    listing = JSON.parse(JSON.stringify(x));
    const related = items.filter(y => y.id===x.replacesArchived || y.replacesArchived===x.id);
    const title = x.n.replace(/ *[(]ร้านอื่น[)] *$/,'').trim();
    const duplicate = items.find(y => shop(y) && y.u===x.u &&
      (y.n.trim()===title || (related.includes(y) && (y.ok===1 || Number(y.s)>0))));
    field('From').textContent = (x.archived?'เลิกขาย':'ซื้อร้านอื่น')+' → พร้อมขาย';
    field('Name').textContent = title;
    field('Stock').textContent = 'ยอดเดิม '+num(x.s)+' '+x.u+' · ใช้รหัสและหน่วยเดิม';
    field('Related').hidden = !related.length;
    field('Related').textContent = related.map(y =>
      'รายการที่เกี่ยวข้อง '+y.n+' ('+y.u+') · '+(y.archived?'เลิกขาย':!shop(y)?'ซื้อร้านอื่น':y.ok?'พร้อมขาย':'ของในร้าน')
    ).join(' / ') + ' • แยกยอดและสูตรตามรหัสสินค้า ไม่รวมยอดอัตโนมัติ';
    field('Unit').textContent = '('+x.u+')';
    field('Cat').value = x.c || related.find(y=>y.id===x.replacesArchived)?.c;
    field('Qty').value = '';
    field('Cost').value = x.bp ?? '';
    field('Price').value = x.p>0 ? x.p : '';
    field('Error').textContent = duplicate ? 'มี '+duplicate.n+' หน่วยเดียวกันในร้านแล้ว กรุณาตรวจสต๊อกรายการนั้นก่อน' : '';
    field('Submit').disabled = !!duplicate;
    margin();
    offer.showModal();
    offer.scrollTop=0;
  }
  field('Form').onsubmit = async e => {
    e.preventDefault();
    if (busy || !listing || !offer.open || field('Submit').disabled || !owner ||
        owner!==cloudUser?.id || !S.auth || previewOnly) return;
    if (!cloudReady || stockBusy()) {
      field('Error').textContent = 'กรุณารอซิงค์สต๊อก หรือลองเปิดตารางใหม่';
      return;
    }
    const x=listing, user=owner, scroll=el('Scroll').scrollTop;
    const args = {p_item_id:x.id,p_expected:x,p_quantity:Number(field('Qty').value),
      p_cost:Number(field('Cost').value),p_price:Number(field('Price').value),p_category:field('Cat').value};
    busy=true;
    field('Submit').disabled=field('Cancel').disabled=true;
    field('Error').textContent='กำลังบันทึก…';
    try {
      const result = await cloud.rpc('offer_stock_item',args);
      if (user!==owner || user!==cloudUser?.id) return;
      if (result.error?.code==='P0001') {
        field('Error').textContent=result.error.message;
        return;
      }
      if (result.error || result.data!==x.id) throw Error();
      const name = field('Name').textContent;
      draft.rows[x.id]={raw:String(args.p_quantity),expected:args.p_quantity,unit:x.u,name};
      persist();
      if (!S.cart[x.id]) delete S.buyStore[x.id];
      if (!await refreshCloud()) throw Error();
      if (user!==owner || user!==cloudUser?.id) return;
      readItems();
      render();
      offer.close();
      el('Scroll').scrollTop=scroll;
      el('Info').textContent='✓ เปิดขาย '+name+' แล้ว · ดูได้ใน “ของในร้าน”';
    } catch {
      if (owner===user) {
        close();
        alert('กรุณาเปิดตารางใหม่เพื่อตรวจยอดล่าสุดก่อนลองอีกครั้ง');
      }
    } finally {
      busy=false;
      field('Submit').disabled=field('Cancel').disabled=false;
      if (dialog.open) summary();
    }
  };
  const editor=el('Editor'), choice=el('Choice'), apply=el('Apply');
  let editing=null;
  for (const [value,label] of Object.entries(ALLCAT)) choice.add(new Option(label,value));
  function editCategory(x) {
    if (busy || review) return;
    editing=x;
    el('Name').textContent=x.n;
    el('EditError').textContent='';
    choice.value=x.c;
    apply.disabled=true;
    editor.showModal();
  }
  choice.onchange=()=>{ apply.disabled=busy || choice.value===editing.c; };
  el('Cancel').onclick=()=>editor.close();
  editor.oncancel=e=>{ if (busy) e.preventDefault(); };
  el('EditForm').onsubmit=async e=>{
    e.preventDefault();
    const x=editing, user=owner, c=choice.value, scroll=el('Scroll').scrollTop;
    if (busy || !editor.open || !x || c===x.c || !Object.hasOwn(ALLCAT,c)) return;
    const before=sync.original.get(x.id);
    if (!cloudReady || stockBusy() || previewOnly || !S.auth || user!==cloudUser?.id ||
        !before || before!==JSON.stringify(x)) {
      el('EditError').textContent='กรุณาปิดแล้วเปิดตารางใหม่เพื่อโหลดข้อมูลล่าสุด';
      return;
    }
    busy=apply.disabled=choice.disabled=el('Cancel').disabled=true;
    el('EditError').textContent='กำลังบันทึก…';
    try {
      const {data,error}=await stockTable().update({data:{...x,c},updated_by:user})
        .eq('id',String(x.id)).eq('updated_by',user).eq('data',before).select('id');
      if (owner!==user || cloudUser?.id!==user) return;
      if (error) throw error;
      if (!await refreshCloud()) throw Error();
      if (owner!==user || cloudUser?.id!==user) return;
      readItems();
      render();
      editor.close();
      el('Scroll').scrollTop=scroll;
      el('Info').textContent=data?.length===1
        ? '✓ ย้าย '+x.n+' ไปหมวด '+ALLCAT[c]+' แล้ว'
        : 'บันทึกไม่ได้ ข้อมูลเปลี่ยนหรือไม่มีสิทธิ์ กรุณาตรวจรายการล่าสุด';
    } catch {
      if (owner===user) {
        close();
        alert('ยืนยันผลการแก้หมวดไม่ได้ กรุณาเปิดตารางใหม่เพื่อตรวจสอบ');
      }
    } finally {
      busy=apply.disabled=choice.disabled=el('Cancel').disabled=false;
      if (dialog.open) summary();
    }
  };
  function render() {
    const q = el('Search').value.trim().toLowerCase();
    const scope = el('Scope').value;
    el('Tools').hidden = review;
    el('Filters').hidden = scope==='outside' || scope==='archived';
    for (const b of el('Filters').children) b.setAttribute('aria-pressed', b.dataset.filter === filter);
    const list = items.filter(x => {
      if (review) return shop(x) && state(x)==='diff';
      if (scope==='shop' && !shop(x) || scope==='outside' && (shop(x)||x.archived) || scope==='archived' && !x.archived) return false;
      if (el('Cat').value && x.c!==el('Cat').value) return false;
      if (!(x.n+' '+x.id).toLowerCase().includes(q)) return false;
      return filter==='all' || (shop(x) && (state(x)===filter || ['stale','invalid'].includes(state(x))));
    });
    const body = el('Body');
    body.replaceChildren();
    el('Info').textContent = review ? 'ยอดต่างทุกหมวด รวมรายการนอกตัวกรอง' :
      'แสดง '+list.length+' รายการ · '+ (scope==='shop' ? 'แตะ “ตรง” หรือกรอกยอดจริง' : 'แตะ “เปิดขาย” เพื่อตรวจยอดและราคา');
    if (!list.length) {
      const cell = body.insertRow().insertCell();
      cell.colSpan=4;
      cell.textContent='ไม่มีรายการในตัวกรองนี้';
    }
    for (const x of list) {
      const tr = body.insertRow();
      const label = tr.insertCell();
      label.textContent=x.n;
      const unit = document.createElement('small');
      unit.textContent=x.u + (shop(x)?'':x.archived?' · เลิกขาย':' · ร้านอื่น');
      label.append(unit);
      if (!review) {
        const edit=document.createElement('button');
        edit.className='count-category';
        edit.textContent='แก้หมวด · '+(ALLCAT[x.c] || 'ไม่ระบุ');
        edit.setAttribute('aria-label','แก้หมวด '+x.n+' หมวดปัจจุบัน '+(ALLCAT[x.c] || 'ไม่ระบุ'));
        edit.onclick=()=>editCategory(x);
        label.append(edit);
      }
      tr.insertCell().textContent=shop(x) || x.archived ? num(x.s) : '—';
      const actual = tr.insertCell();
      tr.insertCell();
      if (!shop(x)) {
        actual.colSpan=2;
        tr.deleteCell(3);
        const button=document.createElement('button');
        button.className='count-offer';
        button.textContent='เปิดขาย';
        button.setAttribute('aria-label','เปิดขาย '+x.n);
        button.onclick=()=>prepareOffer(x);
        actual.append(button);
        continue;
      }
      if (review) actual.textContent=draft.rows[x.id].raw;
      else {
        const input = document.createElement('input');
        input.inputMode='decimal';
        input.enterKeyHint='next';
        input.autocomplete='off';
        input.placeholder='—';
        input.value=draft.rows[x.id]?.raw ?? '';
        input.setAttribute('aria-label','นับจริง '+x.n+' '+x.u);
        input.oninput=()=>{
          const raw=input.value.trim().replace(',','.').replace(/^\./,'0.');
          if (!raw) delete draft.rows[x.id];
          else if (state(x)==='stale') draft.rows[x.id].raw=raw;
          else draft.rows[x.id]={raw,expected:Number(x.s),unit:x.u,name:x.n};
          persist();
          paint(tr,x);
          summary();
        };
        input.onchange=()=>{
          if (filter==='all') return;
          // Defer removing a completed row until the next control receives the tap.
          const oldFilter=filter;
          setTimeout(()=>{
            if (!dialog.open || review || oldFilter!==filter || !tr.isConnected || tr.contains(document.activeElement)) return;
            if (['todo','diff','ok'].includes(state(x)) && state(x)!==filter) {
              tr.remove();
              if (!body.rows.length) render();
              else el('Info').textContent=el('Info').textContent.replace(/^แสดง [0-9]+/,'แสดง '+body.rows.length);
            }
          },250);
        };
        input.onkeydown=e=>{
          if (e.key!=='Enter') return;
          e.preventDefault();
          const inputs=[...body.querySelectorAll('input')];
          const next=inputs[inputs.indexOf(input)+1];
          if (next) { next.focus(); next.select(); } else input.blur();
        };
        actual.append(input);
      }
      paint(tr,x);
    }
    summary();
  }
  function showAll() {
    filter='all';
    review=false;
    el('Scope').value='shop';
    el('Search').value=el('Cat').value='';
    el('Scroll').scrollTop=0;
    render();
  }
  function readItems() {
    items=S.V.concat(S.G).slice().sort((a,b)=>a.n.localeCompare(b.n,'th'));
  }
  async function open() {
    if (busy || dialog.open) return;
    if (!S.auth || previewOnly) return alert('กรุณาเข้าสู่ระบบผู้ดูแลก่อนตรวจนับ');
    if (!cloudUser) return cloudLogin();
    const user=cloudUser.id;
    elOpen.disabled=true;
    try {
      if (stockBusy() || !await refreshCloud() || user!==cloudUser?.id) return alert('ยังโหลดสต๊อกล่าสุดไม่ได้ กรุณาลองอีกครั้ง');
      owner=user;
      readItems();
      draft=JSON.parse(localStorage.getItem(key()) || 'null') || fresh();
      saved=true;
      showAll();
      dialog.showModal();
    } catch { alert('เปิดตารางไม่ได้ กรุณาตรวจการเชื่อมต่อและพื้นที่เก็บข้อมูลในเบราว์เซอร์'); }
    finally { elOpen.disabled=false; }
  }
  function close() {
    editor.close();
    editing=null;
    offer.close();
    listing=null;
    dialog.close();
    el('Body').replaceChildren();
    items=[];
    owner=null;
  }
  const elOpen=document.getElementById('openCount');
  for (const [value,label] of Object.entries(ALLCAT)) el('Cat').add(new Option(label,value));
  el('Scope').onchange=()=>{ filter='all'; render(); };
  el('Cat').onchange=el('Search').oninput=render;
  for (const b of el('Filters').children) b.onclick=()=>{ filter=b.dataset.filter; render(); };
  function requestClose() {
    if (!busy && (saved || confirm('ยังเก็บร่างไม่ได้ หากปิดข้อมูลที่กรอกจะหาย ปิดต่อหรือไม่?'))) close();
  }
  dialog.oncancel=e=>{e.preventDefault(); requestClose();};
  el('Close').onclick=requestClose;
  el('Reset').onclick=()=>{
    if (review) return showAll();
    if (!confirm('ล้างผลตรวจนับรอบนี้ทุกหมวดเพื่อเริ่มรอบใหม่? ยอดสต๊อกจริงจะไม่เปลี่ยน')) return;
    draft=fresh();persist();showAll();
  };
  el('Save').onclick=async()=>{
    if (busy || !owner || owner!==cloudUser?.id || !S.auth) return;
    if (!review) {review=true;render();el('Scroll').scrollTop=0;return;}
    if (!cloudReady || stockBusy()) return alert('กรุณาปิดตารางและโหลดสต๊อกใหม่ก่อนยืนยัน');
    const changes=items.filter(x=>shop(x)&&state(x)==='diff').map(x=>({
      id:x.id, name:x.n,unit:x.u,expected:Number(x.s),actual:Number(draft.rows[x.id].raw)
    }));
    if (!changes.length) return;
    busy=true;
    el('Reset').disabled=el('Close').disabled=el('Save').disabled=true;
    el('Msg').textContent='กำลังตรวจสอบและปรับยอด…';
    let completed=false;
    try {
      const result=await cloud.rpc('apply_stock_count',{p_counts:changes});
      if (result.error) throw result.error;
      completed=true;
      if (!owner || owner!==cloudUser?.id) return;
      for (const change of changes) draft.rows[change.id].expected=change.actual;
      persist();
    } catch {
      // A lost response may still mean the transaction committed. Reload before retrying.
    } finally {
      const loaded=owner && owner===cloudUser?.id && await refreshCloud().catch(()=>false);
      busy=false;
      el('Reset').disabled=el('Close').disabled=false;
      if (owner && owner===cloudUser?.id) {
        if (loaded) { readItems();showAll(); }
        else close();
        alert((completed?'ปรับยอดแล้ว '+changes.length+' รายการ':'ยืนยันผลไม่ได้ กรุณาตรวจยอดล่าสุดก่อนลองอีกครั้ง')+
          (loaded?'':' กรุณาเปิดตารางใหม่เพื่อโหลดข้อมูล'));
      }
    }
  };
  return {open,close};
})();
