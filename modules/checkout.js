var orderBusy = false;
async function toLine() {
  if (previewOnly) return toast('โหมดทดลอง ยังไม่ส่งคำสั่งซื้อหรือเปิด LINE');
  if (orderBusy) return;
  if (!cloud) {
    toast('ระบบร้านค้ายังไม่พร้อม');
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
  if (ids.some((id) => !itm(id) || (!externalIngredient(itm(id)) && !(pz(itm(id)) > 0))))
    return toast('กรุณาตรวจสอบราคาและสินค้าก่อนส่ง');
  var groups = Object.create(null),
    grandTotal = 0,
    items = [];
  ids.forEach(function (id) {
    var it = itm(id),
      order = S.cart[id];
    if (!it || !order) return;
    order = cartQuote(it, order);
    var store = defaultBuyStore(it),
      cost = externalIngredient(it) ? 0 : order.total,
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
        qtyText(it, order.q) +
        (pp ? ' (' + PREP[pp] + ')' : '') +
        (externalIngredient(it) ? ' · ตรวจราคาที่ร้านอื่น' : ' = ฿' + cost.toFixed(2)),
    });
    groups[store].total += cost;
    grandTotal += cost;
  });
  if (!items.length) return;
  var shopItems = items.filter((x) => isShop(x.id) && x.store === 'แผงผักตลาดศรีเมือง');
  orderBusy = true;
  var btn = document.querySelector('button[onclick="toLine()"]');
  if (btn) btn.disabled = true;
  try {
    var key = JSON.stringify([buyer, items]);
    var pending = JSON.parse(localStorage.getItem(LS + '_pending_order') || 'null');
    if (pending && pending.key !== key) throw Error('มีคำสั่งซื้อก่อนหน้าที่ยังไม่ทราบผล กรุณาตรวจสอบรายการเดิมก่อน');
    var orderId = pending ? pending.id : crypto.randomUUID();
    if (shopItems.length) {
      if (cloudUser && stockBusy()) return toast('รอบันทึกสต๊อกก่อนสั่งซื้อ');
      if (!cloudUser && !publicCatalogReady) return toast('กรุณารอโหลดรายการสินค้าจากร้าน');
      localStorage.setItem(LS + '_pending_order', JSON.stringify({ key: key, id: orderId }));
      var result = await cloud.rpc('place_stock_order', {
        p_buyer: buyer,
        p_items: shopItems.map((x) => ({ id: x.id, quantity: x.quantity })),
        p_request_id: orderId,
      });
      if (result.error) {
        if (result.error.code === 'P0001') localStorage.removeItem(LS + '_pending_order');
        throw result.error;
      }
    }
    var message =
      'เลขที่คำสั่งซื้อ ' +
      orderId.slice(0, 8) +
      '\nรายการสั่งซื้อหลายร้าน\nวันที่ ' +
      today() +
      '\nผู้สั่ง: ' +
      buyer +
      '\n';
    orderedStores(groups).forEach(function (store) {
      var group = groups[store];
      message += '\nร้าน: ' + storeLabel(store) + '\n';
      group.rows.forEach(function (row, index) {
        message += index + 1 + '. ' + row.text + '\n';
      });
      if (store === 'ร้านอื่น') return;
      message += 'รวมร้านนี้ ฿' + group.total.toFixed(2) + '\n';
    });
    message += (groups['ร้านอื่น'] ? '\nรวมเฉพาะรายการที่มีราคา ฿' : '\nรวมทั้งหมด ฿') + grandTotal.toFixed(2);
    // Mark as prepared locally; do not claim LINE delivery because a share URL cannot confirm it.
    ids.forEach(function (id) {
      S.sentLine[id] = { prepared: 1, date: new Date().toLocaleString('th-TH'), orderId: orderId };
      S.linePick[id] = 0;
    });
    ids.forEach(function (id) {
      delete S.cart[id];
      delete S.linePick[id];
      delete S.buyStore[id];
    });
    localStorage.setItem(LS, JSON.stringify({ ...S, auth: 0 }));
    localStorage.removeItem(LS + '_pending_order');
    if (cloudUser) await refreshCloud();
    else await refreshPublicCatalog();
    cartList();
    badge();
    if (cloudUser) await refreshOrderHistory();
    sendLine(message);
    toast('บันทึกคำสั่งซื้อแล้ว กรุณาเลือกผู้รับใน LINE และกดส่ง');
  } catch (e) {
    console.error(e);
    alert('บันทึกคำสั่งซื้อไม่สำเร็จ: ' + e.message + '\nยังไม่ได้เปิด LINE กรุณาลองใหม่');
  } finally {
    orderBusy = false;
    if (btn) btn.disabled = false;
  }
}
