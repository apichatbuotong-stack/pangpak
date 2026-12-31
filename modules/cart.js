function lineIsPicked(id) {
  return S.linePick[id] !== 0;
}
function setLinePick(id, checked) {
  S.linePick[id] = checked ? 1 : 0;
  save();
  cartList();
}
function setBuyStore(id, store) {
  S.buyStore[id] = String(store || '').trim();
  save();
}
function pickAllLine() {
  const ids = Object.keys(S.cart);
  if (!ids.length) return;
  const checked = !ids.every(lineIsPicked);
  ids.forEach(function (id) {
    S.linePick[id] = checked ? 1 : 0;
  });
  save();
  cartList();
  toast(checked ? 'เลือกรายการทั้งหมดแล้ว' : 'ยกเลิกการเลือกทั้งหมดแล้ว');
}
function pickUnsentLine() {
  Object.keys(S.cart).forEach(function (id) {
    S.linePick[id] = S.sentLine[id] ? 0 : 1;
  });
  save();
  cartList();
  toast('เลือกเฉพาะรายการที่ยังไม่ส่งแล้ว');
}
function clearSentLine() {
  var count = Object.keys(S.sentLine).length;
  if (!count) {
    toast('ยังไม่มีรายการที่ส่งแล้ว');
    return;
  }
  ask('ล้างสถานะส่งแล้ว', 'ล้างสถานะส่งแล้วทั้งหมด ' + count + ' รายการ?', function () {
    S.sentLine = {};
    save();
    cartList();
    toast('ล้างสถานะส่งแล้วเรียบร้อย');
  });
}
function externalIngredient(it) {
  return it.src === 'external' || it.archived || S.buyStore[it.id] === 'ร้านอื่น';
}
// Keep the original checkout key for saved carts and pending order retries.
function storeLabel(store) {
  return store === 'แผงผักตลาดศรีเมือง' ? 'แผงผัก' : store;
}
function orderedStores(groups) {
  const shop = 'แผงผักตลาดศรีเมือง';
  const stores = Object.keys(groups);
  return stores.includes(shop) ? [shop, ...stores.filter(store => store !== shop)] : stores;
}
function defaultBuyStore(it) {
  if (externalIngredient(it)) return 'ร้านอื่น';
  if (S.buyStore[it.id] === 'แผงผัก') return 'แผงผักตลาดศรีเมือง';
  if (S.buyStore[it.id]) return S.buyStore[it.id];
  if (isShop(it.id) || it.c === 'G' || it.c === 'S' || it.c === 'L') return 'แผงผักตลาดศรีเมือง';
  if (it.c === 'P') return 'ร้านขายเนื้อ';
  return 'ร้านขายของแห้ง';
}
function cartQuantityInput(it, order) {
  const input = document.createElement('input');
  input.className = 'cart-quantity';
  input.type = 'text';
  input.inputMode = 'decimal';
  input.enterKeyHint = 'done';
  input.autocomplete = 'off';
  input.dataset.id = it.id;
  input.dataset.action = 'quantity';
  input.setAttribute('aria-label', 'จำนวน ' + it.n + ' (' + inputUnit(it) + ')');
  input.title = 'จำนวน (' + inputUnit(it) + ')';
  input.value = inputQuantity(it,order.q);
  input.defaultValue = input.value;
  input.onfocus = () => input.select();
  input.onkeydown = e => {
    if (e.key === 'Escape') input.value = input.defaultValue;
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      input.blur();
    }
  };
  input.onchange = () => {
    const raw = input.value.trim().replace(',', '.');
    const qty = Number(raw);
    input.value = input.defaultValue;
    if (!/^(?:[0-9]+(?:[.][0-9]{0,3})?|[.][0-9]{1,3})$/.test(raw) || !Number.isFinite(qty) || qty <= 0) {
      toast('กรอกจำนวนมากกว่า 0 ทศนิยมไม่เกิน 3 ตำแหน่ง');
      return;
    }
    if (!S.cart[it.id] || qty === Number(input.defaultValue)) return;
    const stockQty = qty / volumeFactor(it);
    wSet(it.id, stockQty);
    const actual = cartQuote(it, S.cart[it.id]).q;
    if (actual > stockQty + 1e-8) toast('ปรับตามยอดขั้นต่ำ ' + MIN_BAHT + ' บาท เป็น ' + qtyText(it, actual));
  };
  return input;
}
function cartList() {
  var box = document.getElementById('cartBox');
  if (!box) return;
  var ks = Object.keys(S.cart);
  const selectAll = document.getElementById('pickAllLineBtn');
  selectAll.disabled = !ks.length;
  selectAll.setAttribute('aria-pressed', String(ks.length > 0 && ks.every(lineIsPicked)));
  const summary = document.getElementById('orderSummary');
  if (!ks.length) {
    summary.replaceChildren();
    box.innerHTML =
      '<div class="card" style="text-align:center;padding:16px;color:var(--mut);font-size:.85rem">' +
      '🛒 ตะกร้ายังว่าง<br><span class="mini">เลือกจากสไลด์ด้านบน หรือหน้าแผนซื้อ</span></div>';
    return;
  }
  var groups = Object.create(null),
    total = 0, outside = 0, unknown = 0,
    selectedCount = 0,
    sentCount = 0;
  ks.forEach(function (id) {
    var it = itm(id);
    if (!it) return;
    var o = cartQuote(it, S.cart[id]),
      cost = o.total,
      pp = prepOf(id);
    var picked = lineIsPicked(id),
      sent = !!S.sentLine[id],
      store = defaultBuyStore(it);
    if (picked) selectedCount++;
    if (sent) sentCount++;
    if (o.unknown) unknown++;
    if (externalIngredient(it)) outside += cost;
    else total += cost;
    if (!groups[store]) groups[store] = [];
    groups[store].push(
      '<div class="cartrow ' +
        (sent ? 'sent-row' : '') +
        '">' +
        '<input class="ck" type="checkbox" ' +
        (picked ? 'checked' : '') +
        ' onchange="setLinePick(\'' +
        id +
        '\',this.checked)">' +
        thumbOf(id) +
        '<div class="grow"><div class="nm">' +
        it.n +
        '</div>' +
        '<div class="mini">' +
        inputQuantity(it,o.q) + ' ' + inputUnit(it) +
        (o.rate ? ' · ฿' + o.rate + '/' + it.u : '') +
        (pp ? ' · ' + PREP[pp] : '') +
        (o.unknown ? ' · รอตรวจราคา' : '') +
        '</div>' +
        '</div><div class="pz">' +
        (o.unknown ? '—' : (externalIngredient(it) ? 'ประเมิน ฿' : '฿') + cost.toFixed(2)) +
        '</div>' +
        '<div class="qty" data-item="' + dishEsc(id) + '"><button onclick="qc(\'' +
        id +
        '\',-1)">-</button>' +
        '<button onclick="qc(\'' +
        id +
        '\',1)">+</button>' +
        '<button class="tr" onclick="delCart(\'' +
        id +
        '\')">✕</button></div></div>',
    );
  });
  summary.innerHTML =
    '<div class="bar b"><div style="font-size:.78rem;opacity:.85">รายการสำหรับส่งซื้อหลายร้าน</div>' +
    '<div class="big">' +
    selectedCount +
    ' / ' +
    ks.length +
    ' รายการ</div>' +
    '<div class="sub">เตรียมส่ง ' +
    sentCount +
    (groups['ร้านอื่น'] ? ' รายการ · งบรวมโดยประมาณ ฿' : ' รายการ · รวมตะกร้า ฿') +
    (total+outside).toFixed(2) +
    (groups['ร้านอื่น'] ? '<br>สั่งซื้อ ฿'+total.toFixed(2)+' · ซื้อเอง ≈ ฿'+outside.toFixed(2) : '') +
    (unknown ? ' · ขาดราคา '+unknown+' รายการ' : '') +
    '</div></div>';
  var html = '';
  orderedStores(groups).forEach(function (store) {
    html +=
      '<div class="card"><div class="row nowrap" style="margin-bottom:5px"><b>🏪 ' +
      dishEsc(storeLabel(store)) +
      '</b>' +
      '<span class="mini">' +
      groups[store].length +
      ' รายการ</span></div>' +
      groups[store].join('') +
      '</div>';
  });
  box.innerHTML = html;
  box.querySelectorAll('.qty[data-item]').forEach(controls => {
    const it = itm(controls.dataset.item);
    controls.firstElementChild.after(cartQuantityInput(it, cartQuote(it, S.cart[it.id])));
  });
}
function delCart(id) {
  var it = itm(id);
  if (!it) return;
  delete S.cart[id];
  delete S.linePick[id];
  delete S.buyStore[id];
  delete S.sentLine[id];
  save();
  cartList();
  vlist();
  badge();
  toast('ลบ ' + it.n + ' แล้ว');
}
function qc(id, d) {
  var it = itm(id);
  if (!it) return;
  var cur = S.cart[id] ? cartQuote(it, S.cart[id]).q : 0;
  var nq = Math.max(0, Math.round((cur + d * stepOf(it)) * 1000) / 1000);
  if (nq <= 0) {
    delete S.cart[id];
    delete S.linePick[id];
    delete S.buyStore[id];
    delete S.sentLine[id];
  } else {
    S.cart[id] = cartEntry(it, nq);
    if (S.linePick[id] === undefined) S.linePick[id] = 1;
    delete S.sentLine[id];
  }
  if (onPage(3)) {
    vlist();
    cartList();
  }
  badge();
  save();
}
function clearCart() {
  if (!Object.keys(S.cart).length) {
    toast('ตะกร้าว่างอยู่แล้ว');
    return;
  }
  ask('🧹 ล้างตะกร้า', 'ลบรายการทั้งหมด?', function () {
    S.cart = {};
    S.linePick = {};
    S.buyStore = {};
    S.sentLine = {};
    vlist();
    cartList();
    badge();
    save();
    toast('🧹 ล้างแล้ว');
  });
}
