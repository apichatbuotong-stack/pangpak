function planExternal(it) {
  return externalIngredient(it) || (isShop(it.id) && (!it.ok || Number(it.s) <= 0));
}
/* ========== 2 แผนซื้อ (ปรับให้ต้องซื้อทั้งหมดก่อน กำหนดให้สต๊อกในแผนเป็น 0) ========== */
// Preserve existing scaled plans when loading the mode selector for the first time.
function sellingPlan() {
  return S.planMode === 'seller' || (!S.planMode && S.scale > 1);
}
function setPlanMode(mode) {
  if (sellingPlan() === (mode === 'seller')) return;
  if (mode === 'home') {
    S.sellerScale = S.scale;
    S.scale = 1;
    priceAdjustClose();
  } else {
    S.scale = SCALES.some(([n]) => n === S.sellerScale) ? S.sellerScale : 1;
  }
  S.planMode = mode;
  // Keep the checklist, manual purchase quantities and current cart intact.
  sclUI();
  bom();
  badge();
  save();
}
function previewDishPrice(m) {
  return dishPricePreview[m.id] !== undefined
    ? Math.max(0, Number(dishPricePreview[m.id]) || 0)
    : Number(m.sp) || 0;
}
function selectedEstimate() {
  var cost = 0,
    lo = 0,
    hi = 0,
    revenueLo = 0,
    revenueHi = 0;
  S.sel.forEach(function (id) {
    var m = mOf(id);
    if (!m) return;
    var c = menuCost(m) * S.scale,
      y1 = yieldMin(m) * S.scale,
      y2 = yieldMax(m) * S.scale,
      price = previewDishPrice(m);
    cost += c;
    lo += y1;
    hi += y2;
    revenueLo += y1 * price;
    revenueHi += y2 * price;
  });
  return {
    cost: cost,
    lo: lo,
    hi: hi,
    revenueLo: revenueLo,
    revenueHi: revenueHi,
    profitLo: revenueLo - cost,
    profitHi: revenueHi - cost,
  };
}
function needMap() {
  var n = {};
  S.sel.forEach(function (id) {
    var m = mOf(id);
    if (!m) return;
    bomOf(m).forEach(function (p) {
      var it = itm(p[0]);
      if (it) n[p[0]] = (n[p[0]] || 0) + ingredientStockQty(p, it) * S.scale;
    });
  });
  return n;
}
function sclUI() {
  const seller = sellingPlan();
  document.getElementById('planHome').setAttribute('aria-pressed', String(!seller));
  document.getElementById('planSeller').setAttribute('aria-pressed', String(seller));
  document.getElementById('planScale').hidden = !seller;
  var el = document.getElementById('scl');
  if (!el) return;
  el.innerHTML = SCALES.map(function (x) {
    return (
      '<div class="chip ' +
      (S.scale === x[0] ? 'on' : '') +
      '" onclick="setScale(' +
      x[0] +
      ')">' +
      x[1] +
      '</div>'
    );
  }).join('');
  var current = document.getElementById('scaleCurrent');
  if (current) current.textContent = S.scale === 1 ? 'สูตรปกติ ×1' : 'กำลังทำ ×' + S.scale;
}
function setScale(n) {
  if (!sellingPlan()) return;
  S.scale = n;
  S.buyq = {};
  sclUI();
  bom();
  badge();
  save();
}
function autoBuy(id, need) {
  return need;
}
function buyOf(id, need) {
  if (S.buyq[id] !== undefined) return Math.max(0, parseFloat(S.buyq[id]) || 0);
  return autoBuy(id, need);
}
function buyAdj(id, d) {
  var need = needMap(),
    it = itm(id);
  if (!it) return;
  var cur = buyOf(id, need[id] || 0);
  var nq = Math.max(0, Math.round((cur + d * stepOf(it)) * 1000) / 1000);
  S.buyq[id] = nq;
  save();
  bom();
}
function buySet(id, rv) {
  var n = parseFloat(String(rv).replace(/,/g, ''));
  S.buyq[id] = isNaN(n) ? 0 : Math.max(0, Math.round(n * 1000) / 1000) / volumeFactor(itm(id));
  save();
  bom();
}
function buyReset(id) {
  delete S.buyq[id];
  save();
  bom();
  toast('คืนค่าจำนวนทั้งหมด');
}
function togglePrep(id) {
  var ck = document.getElementById('pck_' + id),
    wr = document.getElementById('pwr_' + id),
    bx = document.getElementById('pbx_' + id);
  if (!ck || !wr) return;
  if (ck.checked) {
    wr.style.display = 'inline-block';
    bx.className = 'prepbox on';
    if (!prepOf(id)) setPrepVal(id, 1);
  } else {
    wr.style.display = 'none';
    bx.className = 'prepbox';
    setPrepVal(id, 0);
  }
}
function setPrepVal(id, p) {
  var n = parseInt(p, 10) || 0;
  if (n) S.prep[id] = n;
  else delete S.prep[id];
  save();
}
function setPrep(id, p) {
  setPrepVal(id, p);
  if (onPage(3)) {
    vlist();
    cartList();
  }
}
function prepSelect(id, cls) {
  var cur = prepOf(id) || 1;
  return (
    '<select class="' +
    (cls || 'prepsel') +
    '" onchange="setPrep(\'' +
    id +
    '\',this.value)">' +
    PREP.map(function (p, i) {
      if (i === 0) return '';
      return '<option value="' + i + '" ' + (cur === i ? 'selected' : '') + '>' + p + '</option>';
    }).join('') +
    '</select>'
  );
}
function tick(id) {
  var i = S.done.indexOf(id);
  if (i > -1) S.done.splice(i, 1);
  else S.done.push(id);
  bom();
  save();
}
function tickEnough() {
  const visible = Object.keys(needMap()).filter(id => !S.hid.includes(id));
  if (!visible.length) return;
  const done = new Set(S.done);
  const clear = visible.every(id => done.has(id));
  for (const id of visible) {
    if (clear) done.delete(id);
    else done.add(id);
  }
  S.done = [...done];
  bom();
  save();
  toast(clear ? 'ยกเลิกการติ๊กทั้งหมดแล้ว' : 'ติ๊กทุกรายการแล้ว');
}
function hidePlanItems(ids) {
  S.hid = [...new Set([...S.hid, ...ids])];
  S.done = S.done.filter(id => !ids.includes(id));
  save();
  bom();
}
function removePlanItem(id) {
  if (!Object.hasOwn(needMap(), id) || S.hid.includes(id)) return;
  hidePlanItems([id]);
  toast('ลบจากแผนซื้อแล้ว · กด “คืนรายการที่ลบ” เพื่อกู้คืน');
}
function delPicked() {
  var need = needMap();
  var picked = S.done.filter(function (id) {
    return need[id] !== undefined && S.hid.indexOf(id) === -1;
  });
  if (!picked.length) {
    toast('ยังไม่ได้ติ๊กเลือกรายการใด');
    return;
  }
  var names = picked
    .map(function (id) {
      var it = itm(id);
      return '• ' + (it ? it.n : id);
    })
    .join('\n');
  ask(
    '🗑️ ลบรายการที่มีของแล้ว',
    'จะลบ ' +
      picked.length +
      ' รายการออกจากแผนซื้อนี้ (เนื่องจากมีของพอแล้ว):\n\n' +
      names +
      '\n\nรายการที่ลบจะไม่ถูกนำไปคำนวณและไม่เข้าตะกร้า\nยืนยันลบหรือไม่?',
    function () {
      hidePlanItems(picked);
      toast('🗑️ ลบ ' + picked.length + ' รายการแล้ว');
    },
  );
}
function restoreHid() {
  if (!S.hid.length) {
    toast('ยังไม่มีรายการที่ซ่อน');
    return;
  }
  ask('↩️ คืนรายการที่ลบ', 'คืนรายการที่ลบไปแล้ว ' + S.hid.length + ' รายการ กลับเข้าแผนซื้อ?', function () {
    S.hid = [];
    save();
    bom();
    toast('↩️ คืนรายการแล้ว');
  });
}
function bomCard(r) {
  var picked = S.done.indexOf(r.it.id) > -1,
    pp = prepOf(r.it.id),
    hp = pp > 0;
  return (
    '<div class="card bom-item ' +
    (picked ? 'pick' : 'hl') +
    '">' +
    '<div class="row nowrap" style="align-items:flex-start">' +
    '<input class="ck" type="checkbox" ' +
    (picked ? 'checked' : '') +
    ' onchange="tick(\'' +
    r.it.id +
    '\')" style="margin-top:3px" title="ติ๊กหากรายการนี้มีของพอแล้วไม่ต้องซื้อ">' +
    '<div class="grow"><div class="nm">' +
    r.it.n +
    (r.it.clr > 0 ? ' <span class="tag t-r">ลดราคา</span>' : '') +
    (r.it.pd ? ' <span class="tag t-g">⬇️</span>' : '') +
    (isShop(r.it.id) && !planExternal(r.it) ? '' : ' <span class="tag t-p">ร้านอื่น</span>') +
    (S.buyq[r.it.id] !== undefined ? ' <span class="tag t-b">ปรับเอง</span>' : '') +
    '</div>' +
    '<div class="mu">ต้องใช้สูตร ' +
    qtyText(r.it,r.q) +
    (planExternal(r.it) ? ' · ตรวจราคาที่ร้านอื่น' : ' · ฿' + pz(r.it) + '/' + r.it.u) +
    '</div>' +
    (picked
      ? '<div class="mu" style="color:var(--g);font-weight:700">✅ มีของพอแล้ว ไม่ต้องซื้อ</div>'
      : '<div class="mu" style="color:var(--or);font-weight:700">🛒 ต้องซื้อเพิ่ม ' +
        qtyText(r.it, r.quote.q) +
        (r.quote.unknown ? ' · รอตรวจราคา' : ' ≈ ฿' + r.cost.toFixed(2)) +
        '</div>') +
    '</div>' +
    `<button type="button" class="plan-trash" data-id="${dishEsc(r.it.id)}"
      aria-label="ลบ ${dishEsc(r.it.n)} ออกจากแผนซื้อ" title="ลบออกจากแผนซื้อ"
      onclick="removePlanItem(this.dataset.id)">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none"
        stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 2 1h8q2 0 2-1l1-14M10 10v7m4-7v7"/>
      </svg>
    </button></div>` +
    '<div class="bom-controls" style="grid-template-columns:1fr">' +
    '<div class="bom-control">' +
    '<span class="mini">ต้องการก่อนคิดขั้นต่ำ:</span>' +
    '<div class="qty"><button type="button" onclick="buyAdj(\'' +
    r.it.id +
    '\',-1)">−</button>' +
    '<input class="qnum buy" type="number" min="0" step="0.001" value="' +
    inputQuantity(r.it,r.buy) +
    '" onchange="buySet(\'' +
    r.it.id +
    '\',this.value)">' +
    '<button type="button" onclick="buyAdj(\'' +
    r.it.id +
    '\',1)">+</button></div>' +
    '<span class="mini">' +
    inputUnit(r.it) +
    '</span>' +
    (S.buyq[r.it.id] !== undefined
      ? '<button class="btn gh sm" onclick="buyReset(\'' + r.it.id + '\')">↩️ ทั้งหมด</button>'
      : '') +
    '</div></div>' +
    (isShop(r.it.id) && !planExternal(r.it)
      ? '<div class="prepbox' +
        (hp ? ' on' : '') +
        '" id="pbx_' +
        r.it.id +
        '"><div class="prepline">' +
        '<label><input class="ck" type="checkbox" id="pck_' +
        r.it.id +
        '" ' +
        (hp ? 'checked' : '') +
        ' onchange="togglePrep(\'' +
        r.it.id +
        '\')"><span>✂️ บริการเตรียม</span></label>' +
        '<span id="pwr_' +
        r.it.id +
        '" style="display:' +
        (hp ? 'inline-block' : 'none') +
        '">' +
        prepSelect(r.it.id) +
        '</span>' +
        '</div></div>'
      : '') +
    '</div>'
  );
}
function profitOverview(est, purchaseTotal) {
  var rangeYield = est.lo === est.hi ? String(est.lo) : est.lo + '–' + est.hi;
  return (
    '<div class="card" style="padding:12px;border:1px solid #ded5f5;border-radius:14px">' +
    '<div style="background:linear-gradient(135deg,#5130a5,#6843b8);color:#fff;border-radius:12px;padding:13px">' +
    '<div style="font-size:.9rem;font-weight:700">📈 ภาพรวมกำไรเมนูวันนี้</div>' +
    '<div style="font-size:.68rem;opacity:.85;margin:3px 0 12px">สรุปจากเมนูที่เลือกและขนาดสูตรที่กำหนด</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px 12px">' +
    '<div><div style="font-size:.68rem;opacity:.85">ต้นทุนวัตถุดิบรวม</div><div style="font-size:1.22rem;font-weight:800;margin-top:3px">฿' +
    est.cost.toFixed(2) +
    '</div></div>' +
    '<div><div style="font-size:.68rem;opacity:.85">จำนวนถุงโดยประมาณ</div><div style="font-size:1.22rem;font-weight:800;margin-top:3px">' +
    rangeYield +
    '</div></div>' +
    '<div><div style="font-size:.68rem;opacity:.85">รายรับหากขายหมด</div><div style="font-size:1.08rem;font-weight:800;margin-top:3px">' +
    moneyBand(est.revenueLo, est.revenueHi, 0) +
    '</div></div>' +
    '<div><div style="font-size:.68rem;opacity:.85">กำไรขั้นต้นประมาณ</div><div style="font-size:1.08rem;font-weight:800;color:#86efac;margin-top:3px">' +
    moneyBand(est.profitLo, est.profitHi, 0) +
    '</div></div>' +
    '</div><div style="border-top:1px solid rgba(255,255,255,.25);margin-top:13px;padding-top:10px;font-size:.68rem;opacity:.85">ประมาณการจากสูตรอาหารและราคาวัตถุดิบที่บันทึกไว้ในระบบ</div></div>' +
    '<div style="padding:10px 2px 2px"><div style="font-size:.82rem">งบซื้อวัตถุดิบโดยประมาณ</div>' +
    '<div style="font-size:1.12rem;font-weight:800;color:#159447">฿' +
    purchaseTotal.toFixed(2) +
    '</div>' +
    '<div style="font-size:.68rem;color:#7a887e">หักรายการที่ติ๊กว่ามีแล้วหรือซ่อนออกจากแผนซื้อ</div></div>' +
    '<div style="background:#f0f8ef;border-radius:9px;padding:10px;margin-top:5px;font-size:.74rem;color:#315b36"><b>💡 คำแนะนำ</b><div style="margin-top:3px">เมนูที่เลือกมีโอกาสสร้างกำไรขั้นต้น แต่ควรเผื่อค่าแก๊ส ค่าแรง บรรจุภัณฑ์ และของเหลือขายด้วย</div></div>' +
    '<button class="btn gh" style="margin-top:9px" onclick="priceAdjustOpen()">✏️ ปรับราคาขายเพื่อประเมินกำไร</button>' +
    '<div style="font-size:.67rem;color:#879188;margin-top:8px">*กำไรนี้เป็นกำไรขั้นต้นจากวัตถุดิบ ไม่ใช่กำไรสุทธิ · ราคาที่ปรับเป็นเพียงการทดลอง</div></div>'
  );
}

function priceAdjustOpen() {
  if (!sellingPlan()) return;
  if (!S.sel.length) {
    toast('กรุณาเลือกเมนูก่อน');
    return;
  }
  priceAdjustRender();
  document.getElementById('priceAdjustBox').classList.add('on');
}
function priceAdjustClose() {
  document.getElementById('priceAdjustBox').classList.remove('on');
}
function priceAdjustSet(id, value) {
  var p = String(value).trim() === '' ? null : Number(value);
  if (p === null || !Number.isFinite(p) || p < 0) delete dishPricePreview[id];
  else dishPricePreview[id] = p;
  priceAdjustRender();
  bom();
}
function priceAdjustQuick(id, value) {
  dishPricePreview[id] = value;
  priceAdjustRender();
  bom();
}
function priceAdjustReset() {
  S.sel.forEach(function (id) {
    delete dishPricePreview[id];
  });
  priceAdjustRender();
  bom();
  toast('คืนราคาขายตามสูตรเดิมแล้ว');
}
function priceAdjustRender() {
  var el = document.getElementById('priceAdjustRows');
  if (!el) return;
  el.innerHTML = S.sel
    .map(function (id) {
      var m = mOf(id);
      if (!m) return '';
      var p = previewDishPrice(m),
        base = Number(m.sp) || 0;
      return (
        '<div class="card" style="padding:10px;margin-bottom:8px"><div style="font-weight:700;margin-bottom:7px">' +
        dishEsc(m.n) +
        '</div>' +
        '<div class="f"><label>ราคาขายต่อถุง (บาท)</label><input type="number" min="0" step="0.5" value="' +
        p +
        '" onchange="priceAdjustSet(\'' +
        m.id +
        '\',this.value)" inputmode="decimal"></div>' +
        '<div class="row" style="gap:5px;flex-wrap:wrap;margin-top:7px">' +
        [25, 30, 35, 40]
          .map(function (v) {
            return (
              '<button type="button" class="btn ' +
              (p === v ? '' : 'gh') +
              ' sm" onclick="priceAdjustQuick(\'' +
              m.id +
              "'," +
              v +
              ')">' +
              v +
              ' บาท</button>'
            );
          })
          .join('') +
        '</div>' +
        '<div class="mini" style="margin-top:5px">ราคาเดิมในสูตร: ฿' +
        base +
        (dishPricePreview[m.id] !== undefined ? ' · กำลังใช้ราคาทดลอง' : ' · ใช้ราคาเดิม') +
        '</div></div>'
      );
    })
    .join('');
}
function planActions(total, checked) {
  const all = total > 0 && checked === total;
  return `<div class="plan-actions" role="group" aria-label="จัดการรายการในแผนซื้อ">
    <button onclick="tickEnough()" ${total?'':'disabled'}><span aria-hidden="true">${all?'☐':'☑️'}</span>${all?'ยกเลิกติ๊กทั้งหมด':'ติ๊กทั้งหมดมีของแล้ว'}</button>
    <button onclick="delPicked()" ${checked?'':'disabled'}><span aria-hidden="true">🗑️</span>ลบรายการที่มีของ</button>
    <button onclick="restoreHid()" ${S.hid.length?'':'disabled'}><span aria-hidden="true">↩️</span>คืนรายการที่ลบ</button>
  </div>`;
}
function bom() {
  var box = document.getElementById('bom');
  if (!box) return;
  if (!S.sel.length) {
    box.innerHTML = '<div class="emp"><i>🍽️</i>ยังไม่ได้เลือกเมนู<br>ไปแท็บ "กับข้าว" เพื่อเลือกก่อน</div>';
    return;
  }
  var need = needMap();
  var keys = Object.keys(need).filter(function (k) {
    return S.hid.indexOf(k) === -1;
  });
  const seller = sellingPlan();
  if (!keys.length) {
    box.innerHTML =
      (seller ? profitOverview(selectedEstimate(), 0) : '') +
      '<div class="emp"><i>✅</i>ไม่มีรายการที่ต้องซื้อเพิ่มแล้ว</div>' +
      (S.hid.length ? planActions(0, 0) : '');
    return;
  }
  var rows = keys.map(function (i) {
    var it = itm(i),
      q = need[i],
      buy = buyOf(i, q);
    var isPicked = S.done.indexOf(i) > -1;
    var actualBuy = isPicked ? 0 : buy;
    const quote = quoteBuy(it, actualBuy, planExternal(it));
    return {
      it: it,
      q: q,
      buy: buy,
      actualBuy: actualBuy,
      quote,
      cost: quote.total,
    };
  });
  var gr = { G: [], S: [], L: [], P: [], D: [], O: [] };
  rows.forEach(function (r) {
    if (gr[r.it.c]) gr[r.it.c].push(r);
  });
  Object.keys(gr).forEach(function (k) {
    gr[k].sort(function (a, b) {
      return b.buy - a.buy;
    });
  });
  var sum = rows.reduce(function (a, r) {
    return a + r.cost;
  }, 0);
  var sumV = rows.reduce(function (a, r) {
    return a + (isShop(r.it.id) && !planExternal(r.it) ? r.cost : 0);
  }, 0);
  var pk = S.done.filter(function (id) {
    return need[id] !== undefined && S.hid.indexOf(id) === -1;
  }).length;
  var pn = rows.filter(function (r) {
    return prepOf(r.it.id) > 0;
  }).length;
  var est = seller ? selectedEstimate() : null;
  const excess = rows.reduce((sum, r) => sum + (r.quote.extra || 0), 0);
  const salt = S.sel.some((id) => mOf(id) && reservedCost(mOf(id)) > 0);
  const missing = Object.keys(need).filter((id) => !unitCost(itm(id))).length;
  var h = (seller && !missing ?
    profitOverview(est, sum) +
    '<div class="card"><b>ประมาณการต่อถุง ' +
    moneyBand(est.cost / Math.max(est.hi, 1), est.cost / Math.max(est.lo, 1), 2) +
    '</b>' +
    '<div>มูลค่าซื้อเกินจากขั้นต่ำ ฿' +
    excess.toFixed(2) +
    '</div>' +
    '<div class="mini">รวมวัตถุดิบซ้ำก่อนคิดขั้นต่ำ 5 บาทต่อรายการ ราคาซื้อร้านอื่นเป็นค่าประมาณ</div>' +
    (salt ? '<div>เผื่อเกลือ 0.20 บาท/ช้อนชาในต้นทุน ยังไม่รวมยอดซื้อเป็นถุง</div>' : '') +
    (missing ? '<div>ยังขาดราคา ' + missing + ' รายการ ยอดต้นทุนและกำไรยังไม่ครบ</div>' : '') +
    '</div>' : (missing ? '<div class="card mini">ยังขาดราคา '+missing+' รายการ ยอดซื้ออาจไม่ครบ</div>' : '')) +
    '<div class="bar"><div style="font-size:.78rem;opacity:.85">งบซื้อหลังหักรายการที่มีแล้ว</div>' +
    '<div class="big">฿' +
    sum.toFixed(2) +
    '</div>' +
    '<div class="sub">🥬 แผงผัก ฿' +
    sumV.toFixed(2) +
    ' · 🥩 ร้านอื่น ฿' +
    (sum - sumV).toFixed(2) +
    '</div>' +
    '<div class="sub">' +
    rows.length +
    ' รายการ · ✂️ สั่งเตรียม ' +
    pn +
    (S.hid.length ? ' · 🗑️ ลบไป ' + S.hid.length : '') +
    '</div>' +
    '<div class="pbar"><div style="width:' +
    (rows.length ? (pk / rows.length) * 100 : 0) +
    '%"></div></div>' +
    '<div class="sub">ติ๊ก ☑ หน้ารายการที่มีของพอแล้ว ' +
    pk +
    '/' +
    rows.length +
    ' รายการ</div></div>' +
    planActions(rows.length, pk);
  h += '<div class="basket-intro"><b>🧺 ตะกร้าวัตถุดิบจากสูตรอาหาร</b><span>แยกตามประเภทสินค้า</span></div>';
  Object.keys(ALLCAT).forEach(function (k) {
    if (!gr[k] || !gr[k].length) return;
    var gs = gr[k].reduce(function (a, r) {
      return a + r.cost;
    }, 0);
    h +=
      '<div class="basket-group"><div class="basket-head"><b>' +
      ALLCAT[k] +
      '</b><span>' +
      gr[k].length +
      ' รายการ · ฿' +
      gs.toFixed(2) +
      '</span></div>';
    h += '<div class="basket-items">' + gr[k].map(bomCard).join('') + '</div></div>';
  });
  h += '<button class="btn plan-cart" onclick="toCart()">🛒 สั่งผักใส่ตะกร้า</button>';
  box.innerHTML = h;
}
function toCart() {
  var need = needMap(),
    n = 0;
  Object.keys(need).forEach(function (i) {
    if (S.hid.indexOf(i) > -1) return;
    if (S.done.indexOf(i) > -1) return;
    var buy = buyOf(i, need[i]);
    if (buy > 0) {
      if (!S.cart[i] && planExternal(itm(i))) S.buyStore[i] = 'ร้านอื่น';
      const item = itm(i);
      const current = S.cart[i] ? cartQuote(item, S.cart[i]).q : 0;
      S.cart[i] = cartEntry(item, current + buy);
      if (S.linePick[i] === undefined) S.linePick[i] = 1;
      delete S.sentLine[i];
      n++;
    }
  });
  badge();
  save();
  if (n) {
    go(3, null);
    toast('✅ เพิ่ม ' + n + ' รายการลงตะกร้า');
  } else toast('ไม่มีรายการที่ต้องซื้อ');
}
function bomLine() {
  var need = needMap(),
    tv = 0,
    to = 0,
    lv = [],
    lo = [];
  Object.keys(need).forEach(function (id) {
    if (S.hid.indexOf(id) > -1) return;
    if (S.done.indexOf(id) > -1) return;
    var it = itm(id),
      buy = buyOf(id, need[id]);
    if (buy <= 0) return;
    const quote = quoteBuy(it, buy, planExternal(it));
    buy = quote.q;
    var c = quote.total,
      pp = prepOf(id);
    var line =
      it.n + ' ' + qtyText(it,buy) + (pp ? ' (' + PREP[pp] + ')' : '') + ' = ฿' + c.toFixed(2);
    if (isShop(id) && !planExternal(it)) {
      tv += c;
      lv.push(lv.length + 1 + '. ' + line);
    } else {
      to += c;
      lo.push(lo.length + 1 + '. ' + line);
    }
  });
  if (!lv.length && !lo.length) {
    toast('ไม่มีรายการที่ต้องซื้อ');
    return;
  }
  var msg = '📝 แผนซื้อวัตถุดิบ (×' + S.scale + ')\n📅 ' + today() + '\n';
  if (lv.length) msg += '\n🥬 สั่งจากแผงผัก\n' + lv.join('\n') + '\nรวม ฿' + tv.toFixed(2) + '\n';
  if (lo.length) msg += '\n🥩 ซื้อร้านอื่น\n' + lo.join('\n') + '\nรวม ฿' + to.toFixed(2) + '\n';
  msg += '\n💰 รวมโดยประมาณ ฿' + (tv + to).toFixed(2);
  sendLine(msg);
}
