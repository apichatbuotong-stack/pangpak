/* ========== 1 เมนู ========== */
const menuFilters = [
  ['cheap','💸','ทุนต่ำ'], ['profit','📈','กำไรดี'], ['เมนูสุขภาพ','🥗','เมนูสุขภาพ'],
  ['hot','🔥','เมนูเด็ด'], ['fast','⚡','ทำเร็ว'], ['เมนูเด็ก','🧒','เมนูเด็ก'], ['price','🏷️','ราคาขาย ↑']
];
function dishStrip(id, options, active, choose) {
  const strip = document.getElementById(id);
  const focused = strip.contains(document.activeElement);
  const left = strip.scrollLeft;
  strip.replaceChildren();
  for (const [key, icon, label] of options) {
    const button = document.createElement('button');
    button.className = 'chip dish-filter';
    button.setAttribute('aria-pressed', String(active === key));
    const art = document.createElement('span');
    art.setAttribute('aria-hidden','true');
    art.textContent = icon;
    button.append(art,label);
    button.onclick = () => choose(active === key ? 'all' : key);
    strip.append(button);
  }
  strip.scrollLeft = left;
  if (focused) strip.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
}
const menuHeader = document.querySelector('body > header');
const typeStart = document.getElementById('dishTypeStart');
function syncMenuHeader() {
  document.documentElement.style.setProperty('--menu-header-height', menuHeader.getBoundingClientRect().height+'px');
}
syncMenuHeader();
if (typeof ResizeObserver === 'function') new ResizeObserver(syncMenuHeader).observe(menuHeader);
else window.addEventListener('resize',syncMenuHeader);

function chooseDishType(key) {
  const pinned = matchMedia('(max-width:600px)').matches &&
    typeStart.getBoundingClientRect().top <= menuHeader.getBoundingClientRect().bottom + 1;
  mf = key;
  mcat();
  mlist();
  // A new category can change the height of the recommendations above the list.
  if (pinned) typeStart.scrollIntoView({block:'start',behavior:'instant'});
}
function mcat() {
  const seen = new Set(M.map(m=>m.c).filter(Boolean));
  if (!seen.has(mf)) mf='all';
  const types = [...new Set([...Object.keys(MIC), ...seen])].filter(c=>seen.has(c));
  dishStrip('mcat', [['all','🍽️','ทั้งหมด'], ...types.map(c=>[c,MIC[c] || '🍴',c])], mf,
    chooseDishType);
  dishStrip('mflt',menuFilters,hf==='all'?prf:hf,
    key=>key==='เมนูสุขภาพ'||key==='เมนูเด็ก'?setHF(key):setPRF(key));
  document.getElementById('dishReset').disabled = mf==='all' && prf==='all' && hf==='all';
}
function resetDishFilters() {
  mf=prf=hf='all';
  mcat();
  mlist();
  for(const id of ['mflt','mcat']) document.getElementById(id).scrollLeft=0;
}
function setHF(k) {
  hf=k; prf='all';
  mcat(); mlist();
}
function setPRF(k) {
  prf=k; hf='all';
  mcat(); mlist();
}
function mlist() {
  renderMenuPicks();
  document.getElementById('dishSummary').hidden = !S.sel.length;
  let L = M.filter(m=>(mf==='all' || m.c===mf) && (hf==='all' || (m.h||[]).includes(hf)));
  const costs = new Map(L.map(m=>[m,dishUnitCost(m)]));
  const margin = m => m.sp>0 ? 100*(1-costs.get(m)/m.sp) : 0;
  if (prf==='profit') L=L.filter(m=>margin(m)>=45).sort((a,b)=>margin(b)-margin(a));
  if (prf==='price') L=L.filter(m=>m.sp>0).sort((a,b)=>a.sp-b.sp);
  if (prf==='cheap') L=L.filter(m=>costs.get(m)<=LOW_COST_LIMIT).sort((a,b)=>costs.get(a)-costs.get(b));
  if (prf==='fast') L=L.filter(m=>parseInt(m.tm,10)<=15 || m.h.includes('ทำเร็ว'));
  if (prf==='hot') L=L.filter(m=>m.h.some(t=>['ขายดี','เมนูขายดี','เมนูเด็ด'].includes(t)));
  document.getElementById('dishCount').textContent = L.length+' เมนู';
  renderSlides(L,costs);
  const detail = document.getElementById('dishFilterNote');
  detail.textContent = ({cheap:'ทุนวัตถุดิบไม่เกิน ฿22 ต่อถุง',profit:'กำไรขั้นต้นตั้งแต่ 45% ก่อนหักค่าแรง',price:'เรียงราคาขายต่อถุงจากต่ำไปสูง',hot:'เมนูที่ติดป้ายขายดีหรือเมนูเด็ด',fast:'สูตรไม่เกิน 15 นาที หรือมีป้ายทำเร็ว'})[prf] || '';
  const info = document.getElementById('healthInfo');
  info.hidden = hf !== 'เมนูสุขภาพ';
  if (!info.hidden) {
    info.textContent = '💚 เมนูสุขภาพ · ' + (mf === 'all' ? 'ทุกประเภท' : mf) + ' · พบ ' + L.length + ' รายการ';
    const note = document.createElement('div');
    note.className = 'mini';
    note.textContent = 'คัดจากวัตถุดิบและวิธีปรุง บางสูตรมีของทอดหรือเครื่องปรุงรสเค็ม ยังไม่ได้ประเมินสารอาหารต่อมื้อ';
    info.append(note);
  }
  document.getElementById('mlist').innerHTML = L.length
    ? L.map(function (m) {
        var s = inSel(m.id),
          mg = margin(m);
        var veg = (m.b || [])
          .map(function (p) {
            var it = itm(p[0]);
            return it ? it.n + ' ' + ingredientLabel(p) : '';
          })
          .filter(Boolean)
          .join(' · ');
        var tags = [...new Set(m.h.map(t=>t==='เมนูขายดี'?'ขายดี':t))]
          .slice(0, 3)
          .map(function (x) {
            return '<span class="tag t-b">' + (HICON[x] || '💚') + ' ' + x + '</span>';
          })
          .join('');
        var pf = '';
        if (hasClr(m)) pf += '<span class="tag t-r">💸 ผักลดราคา</span>';
        if (hasDrop(m)) pf += '<span class="tag t-g">⬇️ ต้นทุนลด</span>';
        if (mg >= 45) pf += '<span class="tag t-y">💰 กำไร ' + mg.toFixed(0) + '%</span>';
        return (
          '<div class="card ' +
          (s ? 'hl' : 'ok') +
          '"><div class="recipe-top">' +
          '<button type="button" class="recipe-photo" aria-label="ดูสูตร ' + dishEsc(m.n) + '"></button>' +
          '<div class="grow"><div class="nm">' +
          m.n +
          '</div><div>' +
          pf +
          '</div>' +
          '<div class="mu">⏱️ ' +
          m.tm +
          ' · ' +
          m.lv +
          ' · ' +
          yieldLabel(m) +
          ' · ขาย ฿' +
          m.sp +
          '</div>' +
          '</div>' +
          '<button class="add ' +
          (s ? 'rm' : '') +
          '" onclick="tog(\'' +
          m.id +
          '\')">' +
          (s ? '−' : '+') +
          '</button></div>' +
          '<div class="mu">🥬 ' +
          veg +
          '</div>' +
          '<div class="mu">💵 ' +
          (completeRecipeCost(m) ? 'ทุน ฿' + menuCost(m).toFixed(2) :
            (Number(m.ingredientCostPerBag)>0 ? 'ทุนอ้างอิง ฿'+Number(m.ingredientCostPerBag)+'/ถุง' : 'รอตรวจราคาวัตถุดิบ')) +
          '</div>' +
          '<span class="tag t-g">💚 ' +
          m.w +
          '</span>' +
          tags +
          '<button class="btn gh" style="margin-top:6px" onclick="recOpen(\'' +
          m.id +
          '\')">📖 ดูสูตร &amp; วิธีทำ</button></div>'
        );
      }).join('')
    : '<div class="emp"><i>🔍</i>ไม่พบเมนูตามตัวกรองนี้</div>';
  document.querySelectorAll('#mlist .recipe-photo').forEach((button, i) => {
    const dish = L[i];
    button.append(dishCover(dish, true));
    button.onclick = () => recOpen(dish.id);
  });
}

function recOpen(id) {
  var m = mOf(id);
  if (!m) return;
  var s = inSel(m.id);
  var ing = bomOf(m)
    .map(function (p) {
      var it = itm(p[0]);
      if (!it) return '<div class="ingrow">รอตรวจสอบวัตถุดิบ</div>';
      return (
        '<div class="ingrow"><span>' +
        (it.ic || '•') +
        ' ' +
        it.n +
        '</span>' +
        '<b style="white-space:nowrap">' +
        ingredientLabel(p) +
        (ingredientCost(p)>0 ? ' · ฿'+ingredientCost(p).toFixed(2) : ' · รอตรวจราคา') +
        '</b></div>'
      );
    })
    .join('');
  for (const line of m.unitReview || []) {
    const estimate = Number(line.estimatedUnitCost) * line.quantity;
    ing += '<div class="ingrow"><span>'+dishEsc(line.raw)+'</span><b>'+
      (estimate>0 ? '≈ ฿'+estimate.toFixed(2) : 'รอตรวจราคา')+'</b></div>';
  }
  var steps = (m.r || [])
    .map(function (t) {
      return '<li>' + dishEsc(t.replace(/^\d+[.)]\s*/,'')) + '</li>';
    })
    .join('');
  var tags = m.h
    .map(function (x) {
      return '<span class="tag t-b">' + (HICON[x] || '💚') + ' ' + x + '</span>';
    })
    .join('');
  var cost = menuCost(m),
    ylo = yieldMin(m),
    yhi = yieldMax(m),
    cpbLow = cost / yhi,
    cpbHigh = cost / ylo,
    revLow = ylo * m.sp,
    revHigh = yhi * m.sp,
    profitLow = revLow - cost,
    profitHigh = revHigh - cost,
    breakEven = m.sp > 0 ? Math.ceil(cost / m.sp) : null,
    mg = marginOf(m);
  document.getElementById('recBody').innerHTML =
    '<div class="row nowrap" style="margin-bottom:8px"><b style="font-size:1rem">📖 สูตรอาหาร</b>' +
    '<button class="btn gh sm" onclick="recClose()">✕</button></div>' +
    (m.img ? '<div class="bigimg">'+dishVisual(m)+'</div>' : '') +
    '<div class="nm" style="font-size:1.1rem">' +
    m.n +
    '</div>' +
    '<div class="mu">' +
    m.c +
    ' · ⏱️ ' +
    m.tm +
    ' · ' +
    m.lv +
    ' · ' +
    yieldLabel(m) +
    '</div>' +
    '<div style="margin:6px 0"><span class="tag t-y">ประมาณการเบื้องต้น · ผลผลิตจริงอาจแตกต่าง</span></div>' +
    (m.yt && dishYouTubeId(m.yt)
      ? '<details><summary>▶ ดูวิดีโอวิธีทำ</summary>' +
        dishVideoEmbed(dishYouTubeId(m.yt), m.n) +
        '<a class="btn gh" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="https://www.youtube.com/watch?v=' +
        dishYouTubeId(m.yt) +
        '" target="_blank" rel="noopener">เปิดวิดีโอบน YouTube ↗</a></details>'
      : '') +
    '<div style="margin:6px 0"><span class="tag t-g">💚 ' +
    m.w +
    '</span>' +
    tags +
    '</div>' +
    (completeRecipeCost(m) ?
    '<div class="card ' +
    (mg >= 45 ? 'drop' : 'ok') +
    '">' +
    '<div class="row nowrap"><span class="mini">ต้นทุนวัตถุดิบต่อหม้อ/สูตร</span><b>฿' +
    cost.toFixed(2) +
    '</b></div>' +
    '<div class="row nowrap"><span class="mini">จำนวนถุงที่คาดว่าจะได้</span><b>' +
    yieldLabel(m) +
    '</b></div>' +
    '<div class="row nowrap"><span class="mini">ต้นทุนวัตถุดิบต่อถุง</span><b>' +
    moneyBand(cpbLow, cpbHigh, 1) +
    '</b></div>' +
    '<div class="row nowrap"><span class="mini">รายรับหากขายหมด</span><b>' +
    moneyBand(revLow, revHigh, 0) +
    '</b></div>' +
    '<div class="row nowrap"><span class="mini">กำไรขั้นต้นโดยประมาณ</span><b class="pos">' +
    moneyBand(profitLow, profitHigh, 0) +
    '</b></div>' +
    '<div class="row nowrap"><span class="mini">จุดคุ้มทุน (จำนวนถุง)</span><b>' +
    (breakEven === null ? '-' : breakEven + ' ถุง') +
    '</b></div>' +
    '<div class="mini" style="margin-top:6px">คำนวณจากต้นทุนวัตถุดิบและราคาขาย ยังไม่รวมค่าแก๊ส ค่าแรง บรรจุภัณฑ์ ของเสีย และถุงที่ขายไม่หมด</div></div>' 
    : '<div class="card">ราคาวัตถุดิบยังไม่ครบ จึงยังไม่แสดงกำไรและจุดคุ้มทุน</div>') +
    '<div class="sec">🧺 ส่วนผสมตามสูตรมาตรฐาน</div>' +
    ing +
    '<div class="sec">👩‍🍳 วิธีทำ</div><ol class="steps">' +
    (steps || '<li>รอเพิ่มวิธีทำ</li>') +
    '</ol>' +
    (m.tip ? '<div class="card hl"><div class="mini"><b>💡 เคล็ดลับ</b><br>' + m.tip + '</div></div>' : '') +
    '<button class="btn ' +
    (s ? 'r' : '') +
    '" onclick="tog(\'' +
    m.id +
    "');recOpen('" +
    m.id +
    '\')">' +
    (s ? '− เอาออกจากเมนูวันนี้' : '+ เพิ่มเข้าเมนูวันนี้') +
    '</button>' +
    '<button class="btn gh" onclick="recShare(\'' +
    m.id +
    '\')">💬 ส่งสูตรเข้า LINE</button>';
  document.getElementById('recbox').classList.add('on');
  document.getElementById('recbox').scrollTop = 0;
}
function recClose() {
  document.getElementById('recbox').classList.remove('on');
}
function recShare(id) {
  var m = mOf(id);
  if (!m) return;
  var ing = bomOf(m)
    .map(function (p) {
      var it = itm(p[0]);
      return it ? '• ' + it.n + ' ' + ingredientLabel(p) : '';
    })
    .filter(Boolean)
    .join('\n');
  for (const line of m.unitReview || []) ing += '\n• ' + line.raw;
  var st = (m.r || [])
    .map(function (t, i) {
      return i + 1 + '. ' + t.replace(/^\d+[.)]\s*/,'');
    })
    .join('\n');
  recClose();
  sendLine(
    '📖 สูตร ' +
      m.n +
      ' ' +
      m.ic +
      '\n⏱️ ' +
      m.tm +
      ' · ได้ ' +
      m.bg +
      ' ถุง\n💚 ' +
      m.w +
      '\n\n🧺 ส่วนผสม\n' +
      ing +
      '\n\n👩‍🍳 วิธีทำ\n' +
      st +
      '\n\n💡 ' +
      m.tip,
  );
}
function applyMenuSelection(ids, fresh = false) {
  const before = needMap();
  S.sel = ids;
  const after = needMap();
  // Keep shopping edits only when the required quantity hasn't changed.
  const unchanged = id => !fresh && after[id] > 0 && before[id] === after[id];
  S.done = S.done.filter(unchanged);
  S.hid = S.hid.filter(unchanged);
  for (const id of Object.keys(S.buyq)) if (!unchanged(id)) delete S.buyq[id];
  mlist();
  badge();
  save();
  if (onPage(2)) bom();
}
function tog(id) {
  applyMenuSelection(inSel(id) ? S.sel.filter(x => x !== id) : S.sel.concat(id));
}
function isHealthDish(dish) {
  return (dish.h || []).includes('เมนูสุขภาพ');
}
function menuGroups() {
  const groups = new Map();
  for (const dish of M) {
    if (!dish.c || (hf === 'เมนูสุขภาพ' && !isHealthDish(dish))) continue;
    if (!groups.has(dish.c)) groups.set(dish.c, []);
    groups.get(dish.c).push(dish);
  }
  return groups;
}
function pickDish(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}
function rand(each = false) {
  const groups = menuGroups();
  const cats = [...groups.keys()];
  if (!cats.length) return toast('ยังไม่มีเมนูให้สุ่ม');
  if (!each && cats.length < 2) return toast('ต้องมีอย่างน้อย 2 ประเภทจึงจะสุ่มคู่ได้');
  const chosen = each ? cats : [];
  if (!each) {
    while (chosen.length < 2) chosen.push(cats.splice(Math.floor(Math.random() * cats.length), 1)[0]);
  }
  const ids = chosen.map(cat => {
    const pool = groups.get(cat);
    const other = pool.filter(m => !inSel(m.id));
    return pickDish(other.length ? other : pool).id;
  });
  applyMenuSelection(ids, true);
}
function swapDish(id) {
  const dish = mOf(id);
  if (!dish || !inSel(id)) return;
  const pool = (menuGroups().get(dish.c) || []).filter(m => !inSel(m.id));
  if (!pool.length) return toast('ไม่มีเมนูอื่นในประเภทนี้');
  const next = pickDish(pool);
  applyMenuSelection(S.sel.map(x => x === id ? next.id : x));
}
function renderMenuPicks() {
  const selected = S.sel.map(mOf).filter(Boolean);
  const groups = menuGroups();
  for (const key of ['menuChosen', 'planPicks']) {
    const panel = document.getElementById(key);
    if (!panel) continue;
    const plan = key === 'planPicks';
    panel.hidden = plan && !selected.length;
    panel.replaceChildren();
    if (panel.hidden) continue;
    function add(parent, tag, css, label = '') {
      const el = document.createElement(tag);
      el.className = css;
      el.textContent = label;
      parent.append(el);
      return el;
    }
    function button(parent, label, action, css = 'btn gh sm') {
      const el = add(parent, 'button', css, label);
      el.type = 'button';
      el.onclick = action;
      return el;
    }
    const controls = plan ? panel : document.getElementById('menuRandom');
    if (!plan) {
      controls.replaceChildren();
      add(controls, 'h2', 'pick-title', 'วันนี้จะแกงอะไรดี');
    }
    function selectedHeading() {
      const head = add(panel, 'div', 'pick-head');
      add(head, 'b', '', (plan ? 'เมนูในแผนซื้อ' : 'เมนูที่เลือก') + ' · ' + selected.length + ' เมนู');
      button(head, 'ล้างทั้งหมด', clearSel, 'btn sm pick-remove');
    }
    if (plan) selectedHeading();
    if (hf === 'เมนูสุขภาพ') {
      const mode = add(controls, 'div', 'pick-head');
      add(mode, 'small', '', '💚 สุ่มเฉพาะเมนูสุขภาพจากทุกประเภท');
      button(mode, 'ยกเลิกตัวกรอง', () => setHF('all'));
    }
    function shuffleDish() {
      const icon = document.createElement('span');
      icon.className = 'shuffle-dish';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = `<svg viewBox="0 0 58 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="23" cy="24" r="22" fill="#cee2e2"/>
        <circle cx="23" cy="22" r="21" fill="#fff"/>
        <circle cx="23" cy="22" r="17" fill="#e2edef"/>
        <circle cx="23" cy="22" r="15.5" fill="#ffa942"/>
        <path fill="#a04b24" d="M9 23q8-9 16-2t11 4q-3 14-17 11Q8 33 9 23"/>
        <path fill="#62ae3e" d="M12 25Q4 15 16 12q3 7-4 13M16 33q1-10 11-7-2 8-11 7M29 11q9-3 10 8-9 1-10-8"/>
        <path fill="#fffaf0" d="M16 17q-2-7 6-9 6-2 8 4 6 3 3 10-2 4-9 3-9 0-8-8"/>
        <circle cx="24" cy="16.5" r="5.2" fill="#ffac0b"/>
        <path stroke="#eb4526" stroke-width="3" stroke-linecap="round" d="m12 27 4-2m12 5 3-2"/>
        <circle cx="44" cy="34" r="13" fill="#ff8620" stroke="#fff" stroke-width="2"/>
        <path stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3"
          d="M37 39c7 0 6-10 13-10m-3-3 3 3-3 3M37 29q3 0 4 2m4 6q2 2 5 2m-3-3 3 3-3 3"/>
      </svg>`;
      return icon;
    }
    const actions = add(controls, 'div', 'pick-actions');
    if (plan) {
      const pair = button(actions, 'สุ่ม 2 ต่างประเภท', () => rand(), 'btn sm');
      pair.prepend(shuffleDish());
      pair.disabled = groups.size < 2;
      button(actions, 'สุ่มประเภทละ 1 (' + groups.size + ')', () => rand(true)).disabled = !groups.size;
    } else {
      function randomCard(each, icon, label, detail) {
        const card = button(actions, '', () => rand(each), 'pick-choice');
        if (icon) add(card, 'span', 'pick-icon', icon).setAttribute('aria-hidden', 'true');
        else card.append(shuffleDish());
        add(card, 'strong', '', label);
        add(card, 'small', '', detail);
        card.disabled = groups.size < (each ? 1 : 2);
      }
      randomCard(false, null, 'สุ่ม 2 เมนู', 'ไม่ซ้ำประเภท');
      randomCard(true, '🍱', 'สุ่มประเภทละ 1', 'รวม ' + groups.size + ' เมนู');
    }
    if (!selected.length) continue;
    if (!plan) selectedHeading();
    add(panel, 'p', 'pick-hint', 'สุ่มใหม่จะแทนที่ทั้งชุด • เปลี่ยนเฉพาะจานจะได้ประเภทเดิม');
    const list = add(panel, 'div', 'pick-list');
    list.setAttribute('aria-live', 'polite');
    for (const dish of selected) {
      const row = add(list, 'div', 'pick-row');
      const name = button(row, '', () => recOpen(dish.id), 'pick-name');
      add(name, 'small', '', (MIC[dish.c] || '🍽️') + ' ' + dish.c);
      add(name, 'span', '', dish.n);
      name.setAttribute('aria-label', 'ดูสูตร ' + dish.n);
      const swap = button(row, '↻ เปลี่ยน', () => swapDish(dish.id));
      swap.disabled = !groups.get(dish.c)?.some(m => !inSel(m.id));
      swap.setAttribute('aria-label', 'เปลี่ยน ' + dish.n);
      button(row, 'ลบ', () => tog(dish.id), 'btn sm pick-remove')
        .setAttribute('aria-label', 'ลบ ' + dish.n + ' ออกจากแผน');
    }
    if (!plan) button(panel, 'ดูวัตถุดิบในแผนซื้อ →', () => go(2), 'btn');
  }
}
function clearSel() {
  if (!S.sel.length) {
    toast('ยังไม่ได้เลือกเมนู');
    return;
  }
  ask('🧹 ล้างเมนู', 'ล้างเมนูทั้งหมด ' + S.sel.length + ' เมนู?', function () {
    applyMenuSelection([], true);
    toast('🧹 ล้างแล้ว');
  });
}
