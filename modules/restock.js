/* ========== 9 เติมของ ========== */
function restockOptions() {
  var el = document.getElementById('rsItem');
  if (!el) return;
  var all = S.V.concat(S.G);
  el.innerHTML = all
    .map(function (x) {
      return '<option value="' + x.id + '">' + x.n + ' · ' + ALLCAT[x.c] + '</option>';
    })
    .join('');
  restockCategory();
}
function restockCategory() {
  var it = itm(val('rsItem'));
  var box = document.getElementById('rsCat');
  if (box) box.value = it ? ALLCAT[it.c] || it.c : '';
}
function addRestockItem() {
  var id = val('rsItem');
  var q = parseFloat(val('rsQty')) || 0;
  var it = itm(id);
  if (!it || q <= 0) {
    toast('กรุณาเลือกรายการและระบุจำนวน');
    return;
  }
  var old = S.restockAdd.find(function (x) {
    return x.id === id;
  });
  if (old) old.q = q;
  else S.restockAdd.push({ id: id, q: q, c: it.c });
  S.restockHide = S.restockHide.filter(function (x) {
    return x !== id;
  });
  save();
  restock();
  toast('เพิ่มในรายการซื้อแล้ว');
}
function removeRestockItem(id) {
  if (S.restockHide.indexOf(id) === -1) S.restockHide.push(id);
  S.restockAdd = S.restockAdd.filter(function (x) {
    return x.id !== id;
  });
  save();
  restock();
  toast('ลบออกจากรายการซื้อแล้ว');
}
function restock() {
  var box = document.getElementById('restock');
  if (!box) return;
  var lowV = S.V.filter(function (x) {
    return isLow(x) && S.restockHide.indexOf(x.id) === -1;
  });
  var lowG = S.G.filter(function (x) {
    return lowGCheck(x) && S.restockHide.indexOf(x.id) === -1;
  });
  var addedItems = S.restockAdd
    .map(function (r) {
      var it = itm(r.id);
      return it ? { item: it, q: r.q } : null;
    })
    .filter(Boolean);
  var L = lowV,
    G = lowG;
  if (!L.length && !G.length && !addedItems.length) {
    box.innerHTML = '<div class="emp"><i>✅</i>สินค้าทุกรายการมีสต๊อกเพียงพอ</div>';
    return;
  }
  var h =
    '<div class="bar o"><div style="font-size:.78rem;opacity:.85">ต้องเติมสต๊อก</div>' +
    '<div class="big">' +
    (L.length + G.length + addedItems.length) +
    ' รายการ</div></div>';
  function cd(x, customQ) {
    var sug = customQ !== undefined ? customQ : Math.max(0, Math.round((x.mn * 2 - x.s) * 10) / 10);
    return (
      '<div class="card tapcard ' +
      (x.s <= 0 ? 'dng' : 'hl') +
      '" onclick="rsOpen(\'' +
      x.id +
      '\')"><div class="row nowrap">' +
      thumbOf(x.id) +
      '<div class="grow"><div class="nm">' +
      x.n +
      ' ' +
      (x.s <= 0 ? '<span class="tag t-r">หมดสต๊อก</span>' : '<span class="tag t-o">ใกล้หมด</span>') +
      '</div>' +
      '<div class="mu">เหลือ ' +
      fmt(x.s) +
      ' ' +
      x.u +
      ' · หมวด: ' +
      ALLCAT[x.c] +
      '</div>' +
      '<div class="mini" style="color:var(--bl);font-weight:700">👆 แตะเพื่อบันทึกซื้อเข้า</div></div>' +
      '<div style="text-align:right"><div class="pz" style="color:var(--or)">เติม ' +
      sug +
      '</div>' +
      '<button class="btn ghr sm" onclick="event.stopPropagation();removeRestockItem(\'' +
      x.id +
      '\')" style="margin-top:4px">ลบรายการ</button>' +
      '</div></div></div>'
    );
  }
  if (addedItems.length) {
    h += '<div class="sec">📌 รายการที่เพิ่มเอง</div>';
    h += addedItems
      .map(function (ai) {
        return cd(ai.item, ai.q);
      })
      .join('');
  }
  if (L.length) {
    h += '<div class="sec">🥬 ผักหลัก</div>';
    h += L.map(function (x) {
      return cd(x);
    }).join('');
  }
  if (G.length) {
    h += '<div class="sec">🥩 เนื้อสัตว์ / ของแห้ง</div>';
    h += G.map(function (x) {
      return cd(x);
    }).join('');
  }
  h += '<button class="btn o" onclick="restockLine()">💬 ส่งรายการเข้า LINE</button>';
  box.innerHTML = h;
}
function lowGCheck(x) {
  return lowG(x);
}
var rsId = '';
function rsOpen(id) {
  var x = itm(id);
  if (!x) return;
  rsId = id;
  rsPhoto = '';
  var sug = Math.max(0, Math.round((x.mn * 2 - x.s) * 10) / 10) || stepOf(x);
  document.getElementById('rsBody').innerHTML =
    '<div class="row nowrap" style="margin-bottom:9px"><b style="font-size:1rem">📥 บันทึกซื้อเข้า</b>' +
    '<button class="btn gh sm" onclick="rsClose()">✕</button></div>' +
    '<div class="card ok"><div class="row nowrap">' +
    thumbOf(id) +
    '<div class="grow"><div class="nm">' +
    x.n +
    '</div>' +
    '<div class="mini">เหลือ ' +
    fmt(x.s) +
    ' ' +
    x.u +
    ' · ราคาซื้อเดิม ฿' +
    (x.bp || 0) +
    '</div></div></div></div>' +
    '<div class="f2"><div class="f"><label>จำนวน (' +
    x.u +
    ')</label>' +
    '<input id="rsQ" type="number" step="0.1" min="0" value="' +
    sug +
    '"></div>' +
    '<div class="f"><label>ราคาซื้อ/หน่วย</label><input id="rsP" type="number" min="0" value="' +
    (x.bp || x.p) +
    '"></div></div>' +
    '<div class="f"><label>ซื้อจากแผง</label><input id="rsS" placeholder="เช่น แผงเจ๊หมวย"></div>' +
    '<div class="f"><label>รูปหลักฐาน</label>' +
    '<img alt="รูปสินค้าที่เติมสต๊อก" id="rsImg" class="photo" style="display:none" onclick="lbShow(rsPhoto)">' +
    '<button class="btn b" id="rsCamBtn" onclick="camOpenRS()">📷 ถ่ายรูป</button></div>' +
    '<div class="card mini" id="rsCalc"></div>' +
    '<button class="btn" onclick="rsSave()">💾 บันทึก</button>' +
    '<button class="btn gh" onclick="rsClose()">ยกเลิก</button>';
  var qi = document.getElementById('rsQ'),
    pi = document.getElementById('rsP');
  function upd() {
    var q = parseFloat(qi.value) || 0,
      p = parseFloat(pi.value) || 0;
    document.getElementById('rsCalc').innerHTML =
      'รวม <b>฿' + (q * p).toFixed(0) + '</b> · สต๊อกใหม่ <b>' + fmt(x.s + q) + ' ' + x.u + '</b>';
  }
  qi.oninput = upd;
  pi.oninput = upd;
  upd();
  document.getElementById('rsbox').classList.add('on');
}
function rsClose() {
  document.getElementById('rsbox').classList.remove('on');
  rsId = '';
  rsPhoto = '';
}
function camOpenRS() {
  camTarget = 'rs';
  if (!liveCamOK()) {
    document.getElementById('camFallback').click();
    return;
  }
  document.getElementById('camErr').textContent = '';
  document.getElementById('cambox').classList.add('on');
  camStart();
}
function rsSave() {
  var x = itm(rsId);
  if (!x) return;
  var q = parseFloat(val('rsQ')),
    p = parseFloat(val('rsP')) || 0,
    s = val('rsS') || 'ไม่ระบุแผง';
  if (!q || q <= 0) {
    toast('กรอกจำนวนให้ถูกต้อง');
    return;
  }
  return savePurchaseEntry(rsId, q, p, s, rsPhoto, true);
}
function restockLine() {
  var lowV = S.V.filter(function (x) {
    return isLow(x) && S.restockHide.indexOf(x.id) === -1;
  });
  var lowG = S.G.filter(function (x) {
    return lowGCheck(x) && S.restockHide.indexOf(x.id) === -1;
  });
  var addedItems = S.restockAdd
    .map(function (r) {
      var it = itm(r.id);
      return it ? { item: it, q: r.q } : null;
    })
    .filter(Boolean);
  var L = lowV.concat(lowG),
    t = 0;
  var l = L.map(function (x, i) {
    var q = Math.max(0, Math.round((x.mn * 2 - x.s) * 10) / 10);
    t += q * (x.bp || x.p);
    return i + 1 + '. ' + x.n + ' ' + q + ' ' + x.u + ' = ฿' + (q * (x.bp || x.p)).toFixed(0);
  });
  sendLine('🔄 สั่งของเข้าร้าน\n📅 ' + today() + '\n' + l.join('\n') + '\n\n💰 รวม ฿' + t.toFixed(0));
}
