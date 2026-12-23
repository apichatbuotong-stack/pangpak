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
function pickAllLine(checked) {
  Object.keys(S.cart).forEach(function (id) {
    S.linePick[id] = checked ? 1 : 0;
  });
  save();
  cartList();
  toast(checked ? 'เลือกรายการทั้งหมดทั้งหมดแล้ว' : 'ยกเลิกการเลือกทั้งหมดแล้ว');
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
function defaultBuyStore(it) {
  if (S.buyStore[it.id]) return S.buyStore[it.id];
  if (it.c === 'G' || it.c === 'S' || it.c === 'L') return 'แผงผักตลาดศรีเมือง';
  if (it.c === 'P') return 'ร้านขายเนื้อ';
  return 'ร้านขายของแห้ง';
}
function cartList() {
  var box = document.getElementById('cartBox');
  if (!box) return;
  var ks = Object.keys(S.cart);
  if (!ks.length) {
    box.innerHTML =
      '<div class="card" style="text-align:center;padding:16px;color:var(--mut);font-size:.85rem">' +
      '🛒 ตะกร้ายังว่าง<br><span class="mini">เลือกจากสไลด์ด้านบน หรือหน้าแผนซื้อ</span></div>';
    return;
  }
  var groups = {},
    total = 0,
    selectedCount = 0,
    sentCount = 0;
  ks.forEach(function (id) {
    var it = itm(id);
    if (!it) return;
    var o = S.cart[id],
      cost = pz(it) * o.q,
      pp = prepOf(id);
    var picked = lineIsPicked(id),
      sent = !!S.sentLine[id],
      store = defaultBuyStore(it);
    if (picked) selectedCount++;
    if (sent) sentCount++;
    total += cost;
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
        fmt(o.q) +
        ' ' +
        it.u +
        ' × ฿' +
        pz(it) +
        (pp ? ' · ' + PREP[pp] : '') +
        ' = ฿' +
        cost.toFixed(0) +
        '</div>' +
        '<input class="store-input" list="storeSuggestions" value="' +
        store.replace(/"/g, '&quot;') +
        '" placeholder="ชื่อร้านที่จะซื้อ" onchange="setBuyStore(\'' +
        id +
        '\',this.value)">' +
        '</div><div class="pz">฿' +
        cost.toFixed(0) +
        '</div>' +
        '<div class="qty"><button onclick="qc(\'' +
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
  var html =
    '<div class="bar b"><div style="font-size:.78rem;opacity:.85">รายการสำหรับส่งซื้อหลายร้าน</div>' +
    '<div class="big">' +
    selectedCount +
    ' / ' +
    ks.length +
    ' รายการ</div>' +
    '<div class="sub">เตรียมส่ง ' +
    sentCount +
    ' รายการ · รวมตะกร้า ฿' +
    total.toFixed(0) +
    '</div></div>';
  Object.keys(groups).forEach(function (store) {
    html +=
      '<div class="card"><div class="row nowrap" style="margin-bottom:5px"><b>🏪 ' +
      store +
      '</b>' +
      '<span class="mini">' +
      groups[store].length +
      ' รายการ</span></div>' +
      groups[store].join('') +
      '</div>';
  });
  box.innerHTML = html;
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
  vslideRender();
  badge();
  toast('ลบ ' + it.n + ' แล้ว');
}
function qc(id, d) {
  var it = itm(id);
  if (!it) return;
  var cur = S.cart[id] ? S.cart[id].q : 0;
  var nq = Math.max(0, Math.round((cur + d * stepOf(it)) * 10) / 10);
  if (nq <= 0) {
    delete S.cart[id];
    delete S.linePick[id];
    delete S.buyStore[id];
    delete S.sentLine[id];
  } else {
    S.cart[id] = { q: nq };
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
function budgetMode() {
  askVal('💵 สั่งตามงบ', 'ระบุงบประมาณ (บาท)', '500', function (inp) {
    var b = parseFloat(inp);
    if (!b || b <= 0) return;
    var pool = S.V.filter(function (x) {
      return x.ok === 1 && x.core;
    }).sort(function (a, c) {
      return pz(a) - pz(c);
    });
    S.cart = {};
    S.linePick = {};
    S.buyStore = {};
    S.sentLine = {};
    var left = b;
    pool.forEach(function (x) {
      var st = x.u === 'กก.' ? 1 : 2,
        c = pz(x) * st;
      if (left >= c && Object.keys(S.cart).length < 10) {
        S.cart[x.id] = { q: st };
        S.linePick[x.id] = 1;
        left -= c;
      }
    });
    vlist();
    cartList();
    badge();
    save();
    say(
      '💵 จัดชุดผักในงบ ฿' + b,
      'ใช้ไป ฿' +
        (b - left).toFixed(0) +
        '\nเหลือ ฿' +
        left.toFixed(0) +
        '\nได้ ' +
        Object.keys(S.cart).length +
        ' รายการ',
    );
  });
}
async function toLine() {
  if (!cloud || !cloudUser) {
    toast('กรุณาเข้าสู่ระบบคลาวด์ก่อนสั่งซื้อ');
    return;
  }
  var buyer = (document.getElementById('orderBuyerName').value || '').trim();
  if (!buyer) {
    toast('กรุณาระบุชื่อผู้สั่งซื้อ');
    document.getElementById('orderBuyerName').focus();
    return;
  }
  var ids = Object.keys(S.cart).filter(function (id) {
    return lineIsPicked(id);
  });
  if (!ids.length) {
    toast('กรุณาติ๊กรายการที่จะส่งก่อน');
    return;
  }
  var groups = {},
    grandTotal = 0,
    items = [];
  ids.forEach(function (id) {
    var it = itm(id),
      order = S.cart[id];
    if (!it || !order) return;
    var store = defaultBuyStore(it),
      cost = pz(it) * order.q,
      pp = prepOf(id);
    if (!groups[store]) groups[store] = { rows: [], total: 0 };
    var row = {
      id: id,
      name: it.n,
      quantity: order.q,
      unit: it.u,
      unit_price: pz(it),
      store: store,
      preparation: pp || null,
      total: cost,
    };
    items.push(row);
    groups[store].rows.push({
      id: id,
      text:
        it.n +
        ' ' +
        fmt(order.q) +
        ' ' +
        it.u +
        (pp ? ' (' + PREP[pp] + ')' : '') +
        ' = ฿' +
        cost.toFixed(0),
    });
    groups[store].total += cost;
    grandTotal += cost;
  });
  if (!items.length) return;
  var btn = document.querySelector('button[onclick="toLine()"]');
  if (btn) btn.disabled = true;
  try {
    var orderId = crypto.randomUUID();
    var result = await cloud
      .from('purchase_orders')
      .insert({
        id: orderId,
        user_id: cloudUser.id,
        buyer_name: buyer,
        items: items,
        total: grandTotal,
        status: 'prepared',
      });
    if (result.error) throw result.error;
    var message =
      'เลขที่คำสั่งซื้อ ' +
      orderId.slice(0, 8) +
      '\nรายการสั่งซื้อหลายร้าน\nวันที่ ' +
      today() +
      '\nผู้สั่ง: ' +
      buyer +
      '\n';
    Object.keys(groups).forEach(function (store) {
      var group = groups[store];
      message += '\nร้าน: ' + store + '\n';
      group.rows.forEach(function (row, index) {
        message += index + 1 + '. ' + row.text + '\n';
      });
      message += 'รวมร้านนี้ ฿' + group.total.toFixed(0) + '\n';
    });
    message += '\nรวมทั้งหมด ฿' + grandTotal.toFixed(0);
    // Mark as prepared locally; do not claim LINE delivery because a share URL cannot confirm it.
    ids.forEach(function (id) {
      S.sentLine[id] = { prepared: 1, date: new Date().toLocaleString('th-TH'), orderId: orderId };
      S.linePick[id] = 0;
    });
    save();
    cartList();
    await refreshOrderHistory();
    sendLine(message);
    toast('บันทึกคำสั่งซื้อแล้ว กรุณาเลือกผู้รับใน LINE และกดส่ง');
  } catch (e) {
    console.error(e);
    alert('บันทึกคำสั่งซื้อไม่สำเร็จ: ' + e.message + '\nยังไม่ได้เปิด LINE กรุณาลองใหม่');
  } finally {
    if (btn) btn.disabled = false;
  }
}
