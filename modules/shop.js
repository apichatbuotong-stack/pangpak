/* ========== 5 ร้านค้า ========== */
function shopCatUI() {
  var h =
    '<div class="chip ' +
    (scf === 'all' ? 'on' : '') +
    '" onclick="scf=\'all\';shopCatUI();shopList()">ทั้งหมด</div>' +
    '<div class="chip gold ' +
    (scf === 'hot' ? 'on' : '') +
    '" onclick="scf=\'hot\';shopCatUI();shopList()">🔥 ขายดี</div>';
  Object.keys(SCAT).forEach(function (k) {
    h +=
      '<div class="chip ' +
      (scf === k ? 'on' : '') +
      '" onclick="scf=\'' +
      k +
      '\';shopCatUI();shopList()">' +
      SCAT[k] +
      '</div>';
  });
  document.getElementById('shopCat').innerHTML = h;
  var s =
    '<div class="chip ' +
    (ssf === 'all' ? 'on' : '') +
    '" onclick="ssf=\'all\';shopCatUI();shopList()">ทุกร้าน</div>';
  Object.keys(STORES).forEach(function (k) {
    s +=
      '<div class="chip ' +
      (ssf === k ? 'on' : '') +
      '" onclick="ssf=\'' +
      k +
      '\';shopCatUI();shopList()">' +
      STORES[k].ic +
      ' ' +
      STORES[k].n +
      '</div>';
  });
  document.getElementById('shopStore').innerHTML = s;
}
function shopList() {
  var box = document.getElementById('shopList');
  if (!box) return;
  var L = SHOP.slice();
  if (scf === 'hot')
    L = L.filter(function (p) {
      return p.hot;
    });
  else if (scf !== 'all')
    L = L.filter(function (p) {
      return p.c === scf;
    });
  if (ssf !== 'all')
    L = L.filter(function (p) {
      return p.st === ssf;
    });
  document.getElementById('shopCount').textContent = L.length + ' รายการ';
  if (!L.length) {
    box.innerHTML = '<div class="emp"><i>🔍</i>ไม่พบสินค้า</div>';
    return;
  }
  var by = {};
  L.forEach(function (p) {
    if (!by[p.st]) by[p.st] = [];
    by[p.st].push(p);
  });
  box.innerHTML =
    Object.keys(by)
      .map(function (sk) {
        var st = STORES[sk],
          its = by[sk];
        return (
          '<div class="shopcard"><div class="shophd ' +
          st.cls +
          '">' +
          '<div style="font-size:1.3rem">' +
          st.ic +
          '</div>' +
          '<div class="grow"><b>' +
          st.n +
          '</b><div class="mini" style="color:rgba(255,255,255,.85)">' +
          st.dl +
          '</div></div>' +
          '<span class="mini" style="color:#fff">' +
          its.length +
          ' รายการ</span></div><div class="shopbody">' +
          its
            .map(function (p) {
              var cl = S.clicks[p.id] || 0;
              return (
                '<div class="prow ' +
                (p.hot ? 'hot' : '') +
                '"><div class="pic">' +
                p.ic +
                '</div>' +
                '<div class="grow"><div class="nm">' +
                p.n +
                (p.hot ? ' <span class="tag t-o">🔥</span>' : '') +
                '</div>' +
                '<div class="mini">' +
                p.note +
                (cl ? ' · 👆 ' + cl + ' ครั้ง' : '') +
                '</div>' +
                '<div class="pz" style="margin-top:3px">฿' +
                p.p +
                '</div></div>' +
                '<a class="btn b sm" href="' +
                st.u +
                '" target="_blank" rel="noopener sponsored" onclick="trackClick(\'' +
                p.id +
                '\')">สั่งซื้อ →</a></div>'
              );
            })
            .join('') +
          '<a class="btn gh" href="' +
          st.u +
          '" target="_blank" rel="noopener sponsored" onclick="trackClick(\'store_' +
          sk +
          '\')">🏬 เปิดหน้าร้าน ' +
          st.n +
          '</a></div></div>'
        );
      })
      .join('') +
    '<div class="card mini" style="text-align:center">🤝 ลิงก์พันธมิตร — คุณไม่เสียค่าใช้จ่ายเพิ่ม</div>';
}
function trackClick(id) {
  S.clicks[id] = (S.clicks[id] || 0) + 1;
  save();
  toast('🛒 กำลังเปิดหน้าร้าน...');
}
function affRep() {
  var box = document.getElementById('affRep');
  if (!box) return;
  var ks = Object.keys(S.clicks).filter(function (k) {
    return S.clicks[k] > 0;
  });
  if (!ks.length) {
    box.innerHTML = '<div class="emp"><i>📊</i>ยังไม่ได้คลิกสินค้า</div>';
    return;
  }
  var rows = ks
    .map(function (k) {
      var p = null;
      for (var i = 0; i < SHOP.length; i++) if (SHOP[i].id === k) p = SHOP[i];
      return { n: p ? p.n : k, c: S.clicks[k], p: p ? p.p : 0 };
    })
    .sort(function (a, b) {
      return b.c - a.c;
    });
  var tot = rows.reduce(function (a, r) {
    return a + r.c;
  }, 0);
  var est = rows.reduce(function (a, r) {
    return a + r.c * r.p * 0.03;
  }, 0);
  box.innerHTML =
    '<div class="bar v"><div style="font-size:.78rem;opacity:.85">คลิกสะสม</div>' +
    '<div class="big">' +
    tot +
    ' ครั้ง</div><div class="sub">ประมาณการค่าคอม ฿' +
    est.toFixed(0) +
    ' (3%)</div></div>' +
    '<div class="card"><div class="tw"><table><tr><th>สินค้า</th><th>คลิก</th><th>ค่าคอม</th></tr>' +
    rows
      .map(function (r) {
        return (
          '<tr><td>' +
          (r.n.length > 18 ? r.n.slice(0, 18) + '…' : r.n) +
          '</td>' +
          '<td><b>' +
          r.c +
          '</b></td><td class="pos">฿' +
          (r.c * r.p * 0.03).toFixed(0) +
          '</td></tr>'
        );
      })
      .join('') +
    '</table></div></div><button class="btn gh" onclick="resetClicks()">🗑️ ล้างสถิติ</button>';
}
function resetClicks() {
  ask('🗑️ ล้างสถิติ', 'ล้างข้อมูลคลิกทั้งหมด?', function () {
    S.clicks = {};
    save();
    affRep();
  });
}
