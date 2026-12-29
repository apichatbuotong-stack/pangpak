/* ========== 6 สต๊อก ========== */
function acat() {
  var h = '';
  Object.keys(ALLCAT).forEach(function (k) {
    h +=
      '<div class="chip ' +
      (af === k ? 'on' : '') +
      '" onclick="af=\'' +
      k +
      '\';acat();adm()">' +
      ALLCAT[k] +
      '</div>';
  });
  h +=
    '<div class="chip ' +
    (af === 'ALL' ? 'on' : '') +
    '" onclick="af=\'ALL\';acat();adm()">📦 ทั้งหมด</div>' +
    '<div class="chip ' +
    (af === 'DROP' ? 'on' : '') +
    '" onclick="af=\'DROP\';acat();adm()">⬇️ ราคาลด</div>' +
    '<div class="chip ' +
    (af === 'LOW' ? 'on' : '') +
    '" onclick="af=\'LOW\';acat();adm()">⚠️ ใกล้หมด</div>';
  document.getElementById('acat').innerHTML = h;
}
function dropBox() {
  var box = document.getElementById('dropBox');
  if (!box) return;
  var D = S.V.concat(S.G).filter(function (x) {
    return isStoreStock(x) && !!x.pd;
  });
  if (!D.length) {
    box.innerHTML = '';
    return;
  }
  box.innerHTML =
    '<div class="bar b"><div style="font-size:.78rem;opacity:.85">⬇️ ราคาอัปเดตอัตโนมัติ</div>' +
    '<div class="big">' +
    D.length +
    ' รายการถูกลง</div></div>' +
    D.map(function (x) {
      return (
        '<div class="card drop"><div class="row nowrap">' +
        thumbOf(x.id) +
        '<div class="grow"><div class="nm">' +
        x.n +
        '</div>' +
        '<div class="mu"><span class="old">฿' +
        x.pd.o +
        '</span> → <b style="color:var(--g)">฿' +
        x.p +
        '</b> ' +
        '<span class="tag t-g">⬇️ ฿' +
        x.pd.d +
        '</span></div>' +
        '<div class="mini">🏪 ' +
        x.pd.s +
        ' · ' +
        x.pd.dt +
        '</div></div>' +
        '<button class="btn gh sm" onclick="clearDrop(\'' +
        x.id +
        '\')">รับทราบ</button></div></div>'
      );
    }).join('');
}
function clearDrop(id) {
  var it = itm(id);
  if (it) {
    delete it.pd;
    saveStock(id);
    adm();
  }
}
function toggleCore(id) {
  var it = itm(id);
  if (!it) return;
  it.core = it.core ? 0 : 1;
  saveStock(id);
  adm();
  badge();
  toast(it.core ? '✅ ' + it.n + ' เป็นสินค้าหลัก' : 'ยกเลิกสินค้าหลัก ' + it.n);
}
function toggleClr(id) {
  var it = itm(id);
  if (!it) return;
  if (it.clr > 0) {
    it.clr = 0;
    saveStock(id);
    adm();
    if (onPage(3)) vlist();
    badge();
    toast('ยกเลิกลดราคา');
  } else {
    askVal(
      '🏷️ ผักเหลือข้ามวัน',
      'ตั้งราคาลดระบายสำหรับ "' + it.n + '"\nราคาขายปกติ ฿' + it.p + ' / ' + it.u,
      String(Math.max(1, Math.round(it.p * 0.7))),
      function (inp) {
        var n = parseFloat(inp);
        if (!n || n <= 0 || n >= it.p) {
          toast('ราคาต้องต่ำกว่าราคาขายปกติ');
          return;
        }
        it.clr = n;
        saveStock(id);
        adm();
        if (onPage(3)) vlist();
        badge();
        toast('🏷️ ตั้งราคาลด ฿' + n + ' แล้ว');
      },
    );
  }
}
function setSrc(id, s) {
  var it = itm(id);
  if (!it) return;
  it.src = s;
  saveStock(id);
  adm();
  if (onPage(3)) vlist();
}
async function stkSet(id, raw) {
  return setF(id, 's', raw);
}
async function stkAdj(id, delta) {
  var it = itm(id);
  if (!it) return;
  var step = 1;
  var next = Math.round((Math.max(0, Number(it.s || 0) + delta * step) + Number.EPSILON) * 10) / 10;
  await setF(id, 's', next);
}
async function stockCounterSale(id) {
  var it = itm(id);
  if (!it) return;
  var raw = prompt('ขายหน้าร้านกี่ ' + it.u + '? (คงเหลือ ' + it.s + ' ' + it.u + ')', '1');
  if (raw === null) return;
  var qty = Number(raw);
  if (!Number.isFinite(qty) || qty <= 0) {
    toast('กรุณาระบุจำนวนที่ขายมากกว่า 0');
    return;
  }
  if (qty > Number(it.s)) {
    toast('สต๊อกไม่พอ คงเหลือ ' + it.s + ' ' + it.u);
    return;
  }
  await setF(id, 's', Math.round((Number(it.s) - qty) * 10) / 10, 'ขายหน้าร้าน ' + qty + ' ' + it.u);
}
function setK(id, ok) {
  var it = itm(id);
  if (!it) return;
  it.ok = ok ? 1 : 0;
  if (!ok) delete S.cart[id];
  saveStock(id);
  adm();
  if (onPage(3)) vlist();
  badge();
  toast(ok ? '✅ เปิดขาย ' + it.n : '⛔ ปิดขาย ' + it.n);
}
function htmlSafe(t) {
  return dishEsc(t);
}
// Product images are independent of private purchase receipts.
function stockPicture(item) {
  const url = item.img;
  if (typeof url !== 'string' || !url.startsWith(CLOUD_URL + '/storage/v1/object/public/dish-images/')) return '';
  return '<img class="pthumb" loading="lazy" src="' + htmlSafe(url) +
    '" alt="' + htmlSafe(item.n) + '" onclick="lbShow(this.src)" onerror="this.remove()">';
}
function adm() {
  dropBox();
  var box = document.getElementById('adm');
  if (!box) return;
  var q = (document.getElementById('stkQ') || {}).value || '';
  var ALL = S.V.concat(S.G).filter(function (x) {
      return !x.archived;
    }),
    L = ALL.slice();
  var archived = S.V.concat(S.G).filter(function (x) {
    return x.archived;
  });
  var archivedPanel = document.getElementById('archivedStockPanel');
  if (archivedPanel)
    archivedPanel.innerHTML = archived.length
      ? '<details><summary>🗃️ รายการเลิกขาย ' +
        archived.length +
        ' รายการ (กดเพื่อดูและนำกลับ)</summary>' +
        archived
          .map(function (x) {
            return (
              '<div class="row"><span class="grow">' +
              htmlSafe(x.n) +
              ' (' +
              htmlSafe(x.u) +
              ')</span><button class="btn gh sm" onclick="restoreStockItem(\'' +
              x.id +
              '\')">นำกลับมาใช้งาน</button></div>'
            );
          })
          .join('') +
        '</details>'
      : '';
  if (af === 'LOW')
    L = L.filter(function (x) {
      return isShop(x.id) ? isLow(x) : lowG(x);
    });
  else if (af === 'DROP')
    L = L.filter(function (x) {
      return isStoreStock(x) && !!x.pd;
    });
  else if (af !== 'ALL')
    L = L.filter(function (x) {
      return x.c === af;
    });
  if (q)
    L = L.filter(function (x) {
      return x.n.indexOf(q.trim()) > -1;
    });
  var low = S.V.filter(isLow).length,
    lg = S.G.filter(lowG).length;
  var inStore = ALL.filter(isStoreStock);
  var worth = inStore.reduce(function (a, x) {
    return a + x.s * (parseFloat(x.bp) || 0);
  }, 0);
  document.getElementById('stkSum').innerHTML =
    '<div class="bar ' +
    (low + lg ? 'o' : '') +
    '">' +
    '<div style="font-size:.78rem;opacity:.85">มูลค่าสต๊อกคงเหลือ (ตามราคาซื้อ)</div><div class="big">฿' +
    worth.toFixed(0) +
    '</div>' +
    '<div class="sub">' +
    inStore.length +
    ' รายการในร้าน · ⚠️ ผักหลักใกล้หมด ' +
    low +
    ' · 🥩 อื่น ' +
    lg +
    '</div></div>';
  box.innerHTML = L.length
    ? L.map(function (x) {
        if (!isStoreStock(x)) {
          return '<div class="card"><div class="nm">' + htmlSafe(x.n) +
            ' <span class="tag t-b">ซื้อร้านอื่น</span></div>' +
            '<label>ต้นทุนต่อ' + htmlSafe(x.u) +
            ' (บาท)<input type="number" min="0" step="0.01" data-id="' + htmlSafe(x.id) +
            '" value="' + Number(x.bp || 0) +
            '" onchange="setF(this.dataset.id,\'bp\',this.value)"></label>' +
            '<div class="mini">ใช้คำนวณสูตรอาหาร · เปิดขายได้ที่ตารางตรวจนับ → ซื้อร้านอื่น</div>' +
            '<div class="row"><button class="btn gh sm" data-id="' + htmlSafe(x.id) +
            '" onclick="editStockInfo(this.dataset.id)">แก้ชื่อ/หน่วย</button>' +
            '<button class="btn gh sm" data-id="' + htmlSafe(x.id) +
            '" onclick="archiveStockItem(this.dataset.id)">เลิกขาย</button></div></div>';
        }
        var sp = isShop(x.id),
          tr = TR[String(x.t)] || TR['0'];
        var warn0 = sp && x.ok === 1 && x.s <= 0;
        return (
          '<div class="card ' +
          (x.ok === 0 ? 'dng' : x.clr > 0 ? 'hl' : 'ok') +
          '">' +
          '<div class="stkhead">' + stockPicture(x) + '<div class="grow">' +
          '<div class="nm">' +
          x.n +
          '</div>' +
          (sp
            ? '<span class="tag ' +
              (x.t === 1 ? 't-r' : x.t === -1 ? 't-g' : 't-b') +
              '">' +
              tr[0] +
              '</span>'
            : '') +
          '</div>' +
          (sp
            ? '<div style="text-align:right"><div class="stat" style="color:' +
              (x.ok ? '#43a047' : 'var(--rd)') +
              '">' +
              '<span class="' +
              (x.ok ? 'dotg' : 'dotr') +
              '"></span>' +
              (x.ok ? 'พร้อมขาย' : 'หมด') +
              '</div>' +
              '<label class="sw" style="margin-top:5px"><input type="checkbox" ' +
              (x.ok ? 'checked' : '') +
              ' onchange="setK(\'' +
              x.id +
              '\',this.checked)"><span class="sl"></span></label></div>'
            : '') +
          '</div>' +
          '<div class="price-grid">' +
          '<div><span class="mini">ราคาซื้อ:</span>' +
          '<input class="pin2" type="number" min="0" value="' +
          (x.bp || 0) +
          '" onchange="setF(\'' +
          x.id +
          "','bp',this.value)\">" +
          '<span class="mini">฿/' +
          x.u +
          '</span></div>' +
          '<div><span class="mini">ราคาขาย:</span>' +
          '<input class="pin2" type="number" min="0" value="' +
          x.p +
          '" onchange="setF(\'' +
          x.id +
          "','p',this.value)\">" +
          '<span class="mini">฿/' +
          x.u +
          '</span></div>' +
          '</div>' +
          '<div class="row nowrap"><span class="mini" style="flex:0 0 auto">จำนวนคงเหลือจริง:</span>' +
          '<div class="qty"><button onclick="stkAdj(\'' +
          x.id +
          '\',-1)">-</button>' +
          '<input class="qnum" type="number" min="0" step="0.1" value="' +
          fmt(x.s) +
          '" onchange="stkSet(\'' +
          x.id +
          '\',this.value)">' +
          '<button onclick="stkAdj(\'' +
          x.id +
          '\',1)">+</button></div>' +
          '<span class="mini">' +
          x.u +
          '</span></div>' +
          '<div style="margin:6px 0 9px"><button class="btn gh sm" onclick="stockCounterSale(\'' +
          x.id +
          '\')">🏪 ขายหน้าร้าน / ตัดยอด</button><span class="mini" style="margin-left:6px">ปุ่ม +/- จะถามเหตุผลก่อนบันทึก</span></div>' +
          (warn0 ? '<div class="warn0">⚠️ สต็อกเป็น 0 แต่ยังเปิดขายอยู่ — ลองกดปิดขายไหม?</div>' : '') +
          (sp
            ? '<div class="corebox' +
              (x.core ? ' on' : '') +
              '">' +
              '<div class="prepline"><label><input class="ck" type="checkbox" ' +
              (x.core ? 'checked' : '') +
              ' onchange="toggleCore(\'' +
              x.id +
              '\')"><span>🏪 เป็นสินค้าหลักของร้าน (ขายจริง)</span></label></div>' +
              '<div class="mini" style="margin-top:4px;padding-left:29px">' +
              (x.core
                ? 'ถ้าใกล้หมด/หมด จะเข้าลิสต์ "ซื้อเข้าร้าน" อัตโนมัติ'
                : 'ยังไม่ได้ติ๊ก — จะไปอยู่ในระบบ "ฝากซื้อ" ให้ลูกค้าสั่งพิเศษแทน') +
              '</div></div>' +
              '<div class="srcrow">' +
              '<div class="srcchip ' +
              (x.src === 'market' ? 'on' : '') +
              '" onclick="setSrc(\'' +
              x.id +
              "','market')\">🏪 ตลาดศรีเมือง</div>" +
              '<div class="srcchip home ' +
              (x.src === 'home' ? 'on' : '') +
              '" onclick="setSrc(\'' +
              x.id +
              "','home')\">🌿 ผักบ้าน/ปลูกเอง</div></div>" +
              '<div class="clrbox' +
              (x.clr > 0 ? ' on' : '') +
              '">' +
              '<div class="prepline"><label><input class="ck" type="checkbox" ' +
              (x.clr > 0 ? 'checked' : '') +
              ' onchange="toggleClr(\'' +
              x.id +
              '\')"><span style="color:var(--or)">🏷️ ผักเหลือข้ามวัน / ลดราคาระบาย</span></label></div>' +
              (x.clr > 0
                ? '<div class="mini" style="margin-top:5px;padding-left:29px">ราคาลด <b style="color:var(--rd);font-size:1rem">฿' +
                  x.clr +
                  '</b>' +
                  ' / ' +
                  x.u +
                  ' (ลด ' +
                  Math.round((1 - x.clr / x.p) * 100) +
                  '%)</div>'
                : '') +
              '</div>'
            : '') +
          '<div class="row" style="margin-top:8px;gap:7px"><button class="btn gh sm" onclick="editStockInfo(\'' +
          x.id +
          '\')">✏️ แก้ชื่อ/หน่วย</button><button class="btn r sm" onclick="archiveStockItem(\'' +
          x.id +
          '\')">🗃️ เลิกขาย</button></div>' +
          '<div class="row nowrap" style="margin-top:7px"><span class="mini">จุดสั่งซื้อ (แจ้งเตือนเมื่อต่ำกว่า)</span>' +
          '<input class="pin2" type="number" min="0" step="0.1" value="' +
          x.mn +
          '" onchange="setF(\'' +
          x.id +
          "','mn',this.value)\"></div>" +
          '</div>'
        );
      }).join('')
    : '<div class="emp"><i>🔍</i>ไม่พบรายการ</div>';
}
function editStockInfo(id) {
  const it = itm(id);
  if (!it || !cloudUser || !cloudReady || previewOnly || !S.auth) return toast('กรุณาเข้าสู่ระบบคลาวด์ก่อน');
  if (stockBusy()) return toast('กำลังซิงค์สต๊อก กรุณาลองอีกครั้ง');
  const session = sync, owner = cloudUser.id, before = session.original.get(id);
  const dialog = document.getElementById('stockInfo');
  const form = document.getElementById('stockInfoForm');
  const message = document.getElementById('stockInfoMessage');
  const fields = form.elements;
  document.getElementById('stockInfoStatus').textContent = id + ' · ' +
    (isStoreStock(it) ? 'ของในร้าน' : 'ซื้อร้านอื่น');
  fields.product.value = it.n;
  fields.unit.value = it.u;
  message.textContent = '';
  let saving = false;
  document.getElementById('stockInfoCancel').onclick = () => dialog.close();
  dialog.oncancel = e => { if (saving) e.preventDefault(); };
  form.onsubmit = async e => {
    e.preventDefault();
    if (saving || !dialog.open) return;
    const n = fields.product.value.trim(), u = fields.unit.value.trim();
    if (!n || !u || /[<>]/.test(n + u)) {
      message.textContent = 'กรอกชื่อและหน่วยให้ครบ โดยไม่ใช้เครื่องหมาย < หรือ >';
      return;
    }
    if (session !== sync || owner !== cloudUser?.id || !cloudReady || stockBusy() ||
        !before || before !== JSON.stringify(it)) {
      message.textContent = 'ข้อมูลเปลี่ยน กรุณาโหลดสต๊อกล่าสุดก่อนแก้ไข';
      return;
    }
    if (n === it.n && u === it.u) return dialog.close();
    if (S.V.concat(S.G).some(x => x.id !== id && !x.archived && x.n.trim() === n)) {
      message.textContent = 'ชื่อสินค้าซ้ำกับรายการที่ใช้อยู่';
      return;
    }
    saving = session.busy = true;
    for (const field of fields) field.disabled = true;
    message.textContent = 'กำลังบันทึก…';
    try {
      const {data,error} = await stockTable().update({data:{...it,n,u},updated_by:owner})
        .eq('id',String(id)).eq('updated_by',owner).eq('data',before).select('id');
      if (session !== sync || owner !== cloudUser?.id) return;
      if (error) throw error;
      if (data?.length !== 1) {
        message.textContent = 'ข้อมูลเปลี่ยนหรือไม่มีสิทธิ์ กรุณาโหลดสต๊อกล่าสุด';
        return;
      }
      Object.assign(it,{n,u});
      rememberStock(it);
      save();
      dialog.close();
      toast('แก้ไขข้อมูลสินค้าแล้ว');
      adm();
      biOpts();
      if (onPage(3)) vlist();
    } catch {
      message.textContent = 'ยืนยันผลบันทึกไม่ได้ กรุณาตรวจการเชื่อมต่อและโหลดสต๊อกล่าสุด';
    } finally {
      saving = session.busy = false;
      for (const field of fields) field.disabled = false;
      if (session === sync && session.pending.size) void uploadStock();
    }
  };
  dialog.showModal();
}
function restoreStockItem(id) {
  var it = itm(id);
  if (!it || !cloudUser || !cloudReady) return alert('กรุณาเข้าสู่ระบบคลาวด์ก่อน');
  it.archived = false;
  it.ok = 0;
  saveStock(id);
  adm();
  toast('นำรายการกลับมาแล้ว กรุณาตรวจจำนวนและเปิดขายอีกครั้ง');
}
function archiveStockItem(id) {
  var it = itm(id);
  if (!it || !cloudUser || !cloudReady) return alert('กรุณาเข้าสู่ระบบคลาวด์ก่อน');
  if (!confirm('เลิกขาย ' + it.n + '? สินค้าจะถูกซ่อน แต่เก็บประวัติและข้อมูลไว้บน Supabase')) return;
  it.archived = true;
  it.ok = 0;
  delete S.cart[id];
  S.restockAdd = S.restockAdd.filter(function (r) {
    return r.id !== id;
  });
  saveStock(id);
  adm();
  if (onPage(3)) vlist();
  badge();
  toast('เก็บสินค้าเข้ารายการเลิกขายแล้ว');
}
async function setF(id, k, rv, reason) {
  var it = itm(id);
  if (!it) return;
  var n = parseFloat(String(rv).replace(/,/g, ''));
  if (!Number.isFinite(n) || n < 0) {
    toast('จำนวนไม่ถูกต้อง');
    adm();
    return;
  }
  if (k === 's') {
    if (!cloud || !cloudUser || !cloudReady) {
      toast('กรุณาเข้าสู่ระบบผู้ดูแลและรอซิงค์ข้อมูลก่อน');
      adm();
      return;
    }
    if (n === Number(it.s)) {
      adm();
      return;
    }
    var note = reason || prompt('เหตุผลการปรับสต๊อก เช่น ขายหน้าร้าน / สินค้าเสีย', 'ขายหน้าร้าน/ปรับยอด');
    if (note === null) {
      adm();
      return;
    }
    if (!String(note).trim()) {
      toast('กรุณาระบุเหตุผลการปรับสต๊อก');
      adm();
      return;
    }
    try {
      if (stockBusy()) return toast('กรุณารอบันทึกสต๊อก');
      if (!(await refreshCloud()) || Number(itm(id)?.s) !== Number(it.s))
        return alert('ยอดมีการเปลี่ยนแปลงหรือโหลดไม่ได้ โปรดตรวจสอบอีกครั้ง');
      var res = await cloud.rpc('adjust_stock_quantity', {
        p_item_id: id,
        p_new_quantity: n,
        p_note: note,
      });
      if (res.error) throw res.error;
      await refreshCloud();
      toast('บันทึกยอดสต๊อกบนคลาวด์แล้ว');
      return;
    } catch (e) {
      toast('ปรับสต๊อกไม่สำเร็จ: ' + e.message);
      await refreshCloud();
      return;
    }
  }
  it[k] = n;
  if (it.clr >= it.p) it.clr = 0;
  saveStock(id);
  adm();
  if (onPage(3)) vlist();
  badge();
}

/* ========== เพิ่มสินค้าใหม่ ========== */
function toggleNewStockForm() {
  var f = document.getElementById('newStockForm');
  if (!f) return;
  f.style.display = f.style.display === 'none' ? 'block' : 'none';
  if (f.style.display === 'block') document.getElementById('newStockName').focus();
}
function stockCategoryChanged() {
  var c = document.getElementById('newStockCategory').value;
  document.getElementById('newStockVegOptions').style.display =
    ['G', 'S', 'L'].indexOf(c) >= 0 ? 'block' : 'none';
}
async function createNewStock(event) {
  event.preventDefault();
  if (typeof cloud === 'undefined' || !cloud || !cloudUser || !cloudReady || cloudLoading) {
    alert('กรุณาเข้าสู่ระบบคลาวด์ และรอให้โหลดสต๊อกเสร็จก่อนเพิ่มสินค้า');
    return;
  }
  var name = document.getElementById('newStockName').value.trim();
  var c = document.getElementById('newStockCategory').value;
  var unit = document.getElementById('newStockUnit').value.trim();
  var isVeg = ['G', 'S', 'L'].indexOf(c) >= 0;
  var n = function (id) {
    return Number(document.getElementById(id).value);
  };
  var buy = n('newStockBuy'),
    sell = n('newStockSell'),
    qty = n('newStockQty'),
    min = n('newStockMin');
  if (
    !name ||
    !unit ||
    !ALLCAT[c] ||
    [buy, sell, qty, min].some(function (v) {
      return !Number.isFinite(v) || v < 0;
    })
  ) {
    alert('กรุณากรอกข้อมูลสินค้าและตัวเลขให้ถูกต้อง');
    return;
  }
  if (
    S.V.concat(S.G).some(function (x) {
      return x.n.trim().toLowerCase() === name.toLowerCase();
    })
  ) {
    alert('มีสินค้าชื่อนี้แล้ว กรุณาแก้ไขรายการเดิมแทน');
    return;
  }
  var id =
    'custom_' +
    (window.crypto && crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now() + '_' + Math.random().toString(36).slice(2));
  var item = {
    id: id,
    n: name,
    c: c,
    ic: isVeg ? '🥬' : '📦',
    p: sell,
    bp: buy,
    u: unit,
    s: qty,
    mn: min,
    ok: 1,
    clr: 0,
    t: 0,
    core: isVeg && document.getElementById('newStockCore').checked ? 1 : 0,
    src: 'market',
  };
  var btn = document.getElementById('newStockSubmit');
  btn.disabled = true;
  btn.textContent = '☁️ กำลังบันทึก...';
  try {
    var result = await cloud
      .from('stock_items')
      .insert({ id: id, kind: isVeg ? 'vegetable' : 'grocery', data: item, updated_by: cloudUser.id })
      .select('id')
      .single();
    if (result.error) throw result.error;
    (isVeg ? S.V : S.G).push(item);
    rememberStock(item);
    save();
    document.getElementById('newStockForm').reset();
    document.getElementById('newStockForm').style.display = 'none';
    document.getElementById('stkQ').value = '';
    af = 'ALL';
    acat();
    adm();
    biOpts();
    biHint();
    badge();
    if (onPage(3)) vlist();
    cloudStatus('☁️ เพิ่มสินค้าแล้ว: ' + name + ' (' + cloudUser.email + ')');
    toast('✅ เพิ่ม ' + name + ' ลง Supabase สำเร็จ');
  } catch (e) {
    alert('เพิ่มสินค้าไม่สำเร็จ: ' + e.message);
    cloudStatus('⚠️ เพิ่มสินค้าไม่สำเร็จ: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '💾 บันทึกสินค้าใหม่ลง Supabase';
  }
}
