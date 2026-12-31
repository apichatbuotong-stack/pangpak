/* ========== 7 ซื้อเข้า ========== */
function biOpts() {
  var o = '';
  Object.keys(ALLCAT).forEach(function (k) {
    var L = S.V.concat(S.G).filter(function (x) {
      return x.c === k;
    });
    if (!L.length) return;
    o += '<optgroup label="' + ALLCAT[k] + '">';
    L.forEach(function (x) {
      var status = x.archived ? ' · เลิกขาย' : isStoreStock(x) ? '' : ' · ซื้อร้านอื่น';
      o += new Option(x.n + ' (' + x.u + ')' + status, x.id).outerHTML;
    });
    o += '</optgroup>';
  });
  var a = document.getElementById('biV'),
    b = document.getElementById('vpV');
  if (a && a.innerHTML !== o) {
    var k1 = a.value;
    a.innerHTML = o;
    if (k1) a.value = k1;
  }
  if (b && b.innerHTML !== o) {
    var k2 = b.value;
    b.innerHTML = o;
    if (k2) b.value = k2;
  }
}
function biHint() {
  var it = itm(val('biV')),
    box = document.getElementById('biHintBox');
  if (!box) return;
  if (!it) {
    box.innerHTML = '';
    return;
  }
  var pi = document.getElementById('biP');
  if (pi && (!pi.value || pi.value === '0')) pi.value = it.bp || it.p;
  box.innerHTML =
    '📌 ราคาซื้อล่าสุด <b>฿' +
    (it.bp || 0) +
    '/' +
    it.u +
    '</b> · ราคาขาย <b>฿' +
    it.p +
    '/' +
    it.u +
    '</b> · สต๊อก ' +
    fmt(it.s) +
    ' ' +
    it.u;
  biCalc();
}
function biCalc() {
  var it = itm(val('biV')),
    box = document.getElementById('biCalcBox');
  if (!it || !box) return;
  var q = parseFloat(val('biQ')) || 0,
    p = parseFloat(val('biP')) || 0;
  box.innerHTML =
    'มูลค่าซื้อรวม <b>฿' + (q * p).toFixed(0) + '</b> · สต๊อกใหม่ <b>' + fmt(it.s + q) + ' ' + it.u + '</b>';
}
function addBuy(id, q, p, s, ph) {
  var it = itm(id);
  if (!it) return null;
  it.s = Math.round((it.s + q) * 100) / 100;
  var oldBuy = parseFloat(it.bp) || 0;
  if (p > 0) it.bp = p;
  S.buys.unshift({
    id: id,
    n: it.n,
    c: it.c,
    u: it.u,
    q: q,
    p: p,
    sell: it.p,
    s: s,
    d: new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }),
    ph: ph || 0,
  });
  if (S.buys.length > 150) S.buys.length = 150;
  saveStock(id);
  badge();
  return { it: it, oldBuy: oldBuy, buyPrice: p };
}
let purchaseBusy = false;
async function savePurchaseEntry(id, q, p, s, photo, fromRestock) {
  if (purchaseBusy) return;
  if (!cloud || !cloudUser || !cloudReady) {
    toast('⚠️ กรุณาเข้าสู่ระบบคลาวด์ก่อนบันทึกซื้อเข้า');
    return;
  }
  purchaseBusy = true;
  try {
    const it = itm(id);
    if (!it) throw Error('ไม่พบสินค้า');
    const purchase = {
      id: id,
      n: it.n,
      c: it.c,
      u: it.u,
      q: q,
      p: p,
      sell: it.p,
      s: s,
      d: new Date().toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }),
    };
    const saved = await savePurchaseCloud(purchase, photo);
    // Only update stock after the purchase has been safely stored in Supabase.
    const o = addBuy(id, q, p, s, saved.url || 0);
    if (!o) throw Error('ไม่สามารถอัปเดตสต๊อก');
    S.buys[0].cloudId = saved.id;
    S.buys[0].photo_path = saved.path || null;
    save();
    if (fromRestock) {
      rsClose();
      restock();
    } else {
      biPhoto = '';
      paintPhoto('buy', '');
      biList();
      biHint();
    }
    say(
      '✅ บันทึกซื้อเข้าแล้ว',
      o.it.n +
        ' +' +
        q +
        ' ' +
        o.it.u +
        '\nสต๊อกใหม่ = ' +
        o.it.s +
        ' ' +
        o.it.u +
        '\nข้อมูลและรูปอยู่บน Supabase',
    );
  } catch (e) {
    console.error(e);
    alert('⚠️ ยังบันทึกซื้อเข้าไม่สำเร็จ: ' + e.message + '\nกรุณาลองใหม่ ไม่ต้องเพิ่มสต๊อกซ้ำ');
  } finally {
    purchaseBusy = false;
  }
}
function doSaveBuy(id, q, p, s) {
  return savePurchaseEntry(id, q, p, s, biPhoto, false);
}
function saveBuy() {
  var id = val('biV'),
    q = parseFloat(val('biQ')),
    p = parseFloat(val('biP')) || 0,
    s = val('biS') || 'ไม่ระบุแผง';
  if (!itm(id)) {
    toast('ไม่พบสินค้า');
    return;
  }
  if (!q || q <= 0) {
    toast('กรอกจำนวนให้ถูกต้อง');
    return;
  }
  if (!biPhoto) {
    ask('📷 ยังไม่มีรูป', 'บันทึกโดยไม่มีรูปหรือไม่?', function () {
      doSaveBuy(id, q, p, s);
    });
    return;
  }
  doSaveBuy(id, q, p, s);
}
function biList() {
  biOpts();
  var box = document.getElementById('bilist');
  if (!box) return;
  if (!S.buys.length) {
    box.innerHTML = '<div class="emp"><i>📭</i>ยังไม่มีประวัติ</div>';
    return;
  }
  var tot = S.buys.reduce(function (a, b) {
    return a + b.q * b.p;
  }, 0);
  box.innerHTML =
    '<div class="bar b"><div style="font-size:.78rem;opacity:.85">มูลค่าซื้อเข้าสะสม</div>' +
    '<div class="big">฿' +
    tot.toFixed(0) +
    '</div><div class="sub">' +
    S.buys.length +
    ' รายการ</div></div>' +
    S.buys
      .map(function (b, i) {
        var th =
          typeof b.ph === 'string' && b.ph.length > 100
            ? '<img alt="รูปใบซื้อสินค้า" class="pthumb" src="' + b.ph + '" onclick="lbShow(S.buys[' + i + '].ph)">'
            : '<div class="nophoto">📷</div>';
        return (
          '<div class="card"><div class="row nowrap">' +
          th +
          '<div class="grow"><div class="nm">' +
          b.n +
          '</div>' +
          '<div class="mu">' +
          b.q +
          ' ' +
          b.u +
          ' × ฿' +
          b.p +
          ' = <b>฿' +
          (b.q * b.p).toFixed(0) +
          '</b></div>' +
          '<div class="mini">🏪 ' +
          b.s +
          ' · ' +
          b.d +
          '</div></div>' +
          '<button class="btn r sm" onclick="delBuy(' +
          i +
          ')">ลบ</button></div></div>'
        );
      })
      .join('');
}
function delBuy(i) {
  var b = S.buys[i];
  if (!b) return;
  ask('🗑️ ลบรายการ', b.n + ' ' + b.q + ' ' + b.u + '\nระบบจะหักสต๊อกคืน', async function () {
    try {
      if (b.cloudId) {
        if (!cloud || !cloudUser) throw Error('ต้องเข้าสู่ระบบคลาวด์');
        const { error } = await cloud
          .from('purchase_records')
          .delete()
          .eq('id', b.cloudId)
          .eq('user_id', cloudUser.id);
        if (error) throw error;
        // Do not remove receipt file automatically: avoid orphaned history data loss on partial failure.
      }
      var it = itm(b.id);
      if (it) it.s = Math.max(0, Math.round((it.s - b.q) * 100) / 100);
      S.buys.splice(i, 1);
      if (it) saveStock(b.id);
      else save();
      biList();
      badge();
      if (onPage(9)) restock();
      toast('ลบแล้ว');
    } catch (e) {
      alert('ลบไม่สำเร็จ: ' + e.message);
    }
  });
}
