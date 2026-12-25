/* ========== 1 เมนู ========== */
function mcat() {
  var seen = [],
    cs = ['all'];
  M.forEach(function (m) {
    if (seen.indexOf(m.c) === -1) {
      seen.push(m.c);
      cs.push(m.c);
    }
  });
  document.getElementById('mcat').innerHTML = cs
    .map(function (c) {
      return (
        '<div class="chip ' +
        (mf === c ? 'on' : '') +
        '" onclick="mf=\'' +
        c +
        '\';mcat();mlist()">' +
        (c === 'all' ? 'ทุกประเภท' : (MIC[c] || '') + ' ' + c) +
        '</div>'
      );
    })
    .join('');
  document.getElementById('mprofit').innerHTML =
    '<div class="chip ' +
    (prf === 'all' ? 'on' : '') +
    '" onclick="setPRF(\'all\')">ทั้งหมด</div>' +
    '<div class="chip gold ' +
    (prf === 'profit' ? 'on' : '') +
    '" onclick="setPRF(\'profit\')">💰 เพิ่มกำไร</div>' +
    '<div class="chip gold ' +
    (prf === 'save' ? 'on' : '') +
    '" onclick="setPRF(\'save\')">🏷️ ประหยัด</div>' +
    '<div class="chip ' +
    (prf === 'cheap' ? 'on' : '') +
    '" onclick="setPRF(\'cheap\')">💵 ทุนต่ำ</div>' +
    '<div class="chip ' +
    (prf === 'fast' ? 'on' : '') +
    '" onclick="setPRF(\'fast\')">⚡ ทำเร็ว</div>';
  var h = '<div class="chip ' + (hf === 'all' ? 'on' : '') + '" onclick="setHF(\'all\')">ทั้งหมด</div>';
  (showAllH ? HTAGS : TOPH).forEach(function (t) {
    h +=
      '<div class="chip ' +
      (hf === t ? 'on' : '') +
      '" onclick="setHF(\'' +
      t +
      '\')">' +
      (HICON[t] || '💚') +
      ' ' +
      t +
      '</div>';
  });
  document.getElementById('mflt').innerHTML = h;
  var mb = document.getElementById('moreBtn');
  if (mb) mb.textContent = showAllH ? 'ย่อ ▴' : 'ดูทั้งหมด (' + HTAGS.length + ') ▾';
}
function toggleMore() {
  showAllH = !showAllH;
  mcat();
}
function setHF(k) {
  hf = k;
  mcat();
  mlist();
}
function setPRF(k) {
  prf = k;
  mcat();
  mlist();
}
function mlist() {
  var L =
    mf === 'all'
      ? M.slice()
      : M.filter(function (m) {
          return m.c === mf;
        });
  if (prf === 'profit')
    L = L.filter(isProfit).sort(function (a, b) {
      return marginOf(b) - marginOf(a);
    });
  else if (prf === 'save')
    L = L.filter(function (m) {
      return hasClr(m) || m.h.indexOf('ประหยัด') > -1;
    });
  else if (prf === 'cheap')
    L = L.filter(function (m) {
      return menuCost(m) / m.bg <= 22;
    });
  else if (prf === 'fast')
    L = L.filter(function (m) {
      return parseInt(m.tm, 10) <= 15;
    });
  if (hf !== 'all')
    L = L.filter(function (m) {
      return m.h.indexOf(hf) > -1;
    });
  document.getElementById('mlist').innerHTML = L.length
    ? L.map(function (m) {
        var s = inSel(m.id),
          mg = marginOf(m);
        var veg = (m.b || [])
          .map(function (p) {
            var it = itm(p[0]);
            return it ? it.n + ' ' + ingredientLabel(p) : '';
          })
          .filter(Boolean)
          .join(' · ');
        var tags = m.h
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
          '"><div class="row nowrap">' +
          '<div class="mimg mi-' +
          m.c +
          '" onclick="recOpen(\'' +
          m.id +
          '\')">' +
          dishVisual(m) +
          '</div>' +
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
          '<div class="mu">🥬 ' +
          veg +
          '</div>' +
          '<div class="mu">💵 ทุน ฿' +
          menuCost(m).toFixed(0) +
          ' (ผัก ฿' +
          vegCost(m).toFixed(0) +
          ' + อื่น ฿' +
          otherCost(m).toFixed(0) +
          ')</div>' +
          '<span class="tag t-g">💚 ' +
          m.w +
          '</span>' +
          tags +
          '</div>' +
          '<button class="add ' +
          (s ? 'rm' : '') +
          '" onclick="tog(\'' +
          m.id +
          '\')">' +
          (s ? '−' : '+') +
          '</button></div>' +
          '<button class="btn gh" style="margin-top:6px" onclick="recOpen(\'' +
          m.id +
          '\')">📖 ดูสูตร &amp; วิธีทำ</button></div>'
        );
      }).join('')
    : '<div class="emp"><i>🔍</i>ไม่พบเมนูตามตัวกรองนี้</div>';
  affBanner();
}
function affBanner() {
  var box = document.getElementById('affBanner');
  if (!box) return;
  var pick = SHOP.filter(function (p) {
    return p.hot;
  }).slice(0, 5);
  box.innerHTML =
    '<div class="affb"><div class="ah">' +
    '<b>🛒 ของใช้ร้านกับข้าว ราคาส่ง</b><span class="tag t-o">โฆษณา</span></div>' +
    '<div class="mini" style="color:rgba(255,255,255,.85)">สั่งออนไลน์ส่งถึงร้าน — Big C · 7-Eleven · Makro</div>' +
    '<div class="affgrid">' +
    pick
      .map(function (p) {
        return (
          '<a class="affit" href="' +
          STORES[p.st].u +
          '" target="_blank" rel="noopener sponsored" onclick="trackClick(\'' +
          p.id +
          '\')">' +
          '<div class="ai">' +
          p.ic +
          '</div><div class="an">' +
          p.n +
          '</div><div class="ap">฿' +
          p.p +
          '</div></a>'
        );
      })
      .join('') +
    '</div>' +
    '<a class="btn b" href="https://www.makro.pro" target="_blank" rel="noopener sponsored" onclick="trackClick(\'banner\')">' +
    '🛍️ ดูสินค้าทั้งหมดในหน้าร้านค้า →</a>' +
    '<div class="mini" style="color:rgba(255,255,255,.6);text-align:center;margin-top:7px">ลิงก์พันธมิตร — คุณไม่เสียค่าใช้จ่ายเพิ่ม</div></div>';
}

var affTimers = {};
function renderAffSliders() {
  for (var i = 1; i <= 7; i++) {
    var sl = document.getElementById('affSlider' + i);
    if (!sl) continue;
    var shuffled = SHOP.slice()
      .sort(function () {
        return Math.random() - 0.5;
      })
      .slice(0, 5);
    sl.innerHTML = shuffled
      .map(function (p) {
        var store = STORES[p.st];
        return (
          '<a class="aff-slide-item" href="' +
          store.u +
          '" target="_blank" rel="noopener sponsored" onclick="trackClick(\'' +
          p.id +
          '\')">' +
          '<div class="aff-icon">' +
          p.ic +
          '</div>' +
          '<div class="grow"><div class="aff-name">' +
          p.n +
          '</div>' +
          '<div class="aff-note">' +
          store.n +
          ' · ' +
          p.note +
          '</div>' +
          '<div class="aff-price">฿' +
          p.p +
          '</div></div></a>'
        );
      })
      .join('');

    if (affTimers[i]) clearInterval(affTimers[i]);
    (function (el, idx) {
      var pos = 0;
      affTimers[idx] = setInterval(function () {
        if (!el || !el.children.length) return;
        pos = (pos + 1) % el.children.length;
        var w = el.scrollWidth / el.children.length;
        el.scrollTo({ left: pos * w, behavior: 'smooth' });
      }, 4000);
    })(sl, i);
  }
}

function recOpen(id) {
  var m = mOf(id);
  if (!m) return;
  var s = inSel(m.id);
  var ing = bomOf(m)
    .map(function (p) {
      var it = itm(p[0]);
      if (!it) return '';
      return (
        '<div class="ingrow"><span>' +
        (it.ic || '•') +
        ' ' +
        it.n +
        '</span>' +
        '<b style="white-space:nowrap">' +
        ingredientLabel(p) +
        ' · ฿' +
        ingredientCost(p).toFixed(2) +
        '</b></div>'
      );
    })
    .join('');
  var steps = m.r
    .map(function (t) {
      return '<li>' + t + '</li>';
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
    '<div class="bigimg mi-' +
    m.c +
    '">' +
    dishVisual(m) +
    '</div>' +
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
      ? '<div class="sec">▶️ วิดีโอสาธิตวิธีทำ</div>' +
        dishVideoEmbed(dishYouTubeId(m.yt), m.n) +
        '<a class="btn gh" style="display:block;text-align:center;text-decoration:none;margin-top:8px" href="https://www.youtube.com/watch?v=' +
        dishYouTubeId(m.yt) +
        '" target="_blank" rel="noopener">เปิดวิดีโอบน YouTube ↗</a>'
      : '') +
    '<div style="margin:6px 0"><span class="tag t-g">💚 ' +
    m.w +
    '</span>' +
    tags +
    '</div>' +
    '<div class="card ' +
    (mg >= 45 ? 'drop' : 'ok') +
    '">' +
    '<div class="row nowrap"><span class="mini">ต้นทุนวัตถุดิบต่อหม้อ/สูตร</span><b>฿' +
    cost.toFixed(0) +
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
    '<div class="mini" style="margin-top:6px">คำนวณจากต้นทุนวัตถุดิบและราคาขาย ยังไม่รวมค่าแก๊ส ค่าแรง บรรจุภัณฑ์ ของเสีย และถุงที่ขายไม่หมด</div></div>' +
    '<div class="sec">🧺 ส่วนผสมตามสูตรมาตรฐาน</div>' +
    ing +
    '<div class="sec">👩‍🍳 วิธีทำ</div><ol class="steps">' +
    steps +
    '</ol>' +
    '<div class="card hl"><div class="mini"><b>💡 เคล็ดลับ</b><br>' +
    m.tip +
    '</div></div>' +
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
  var st = m.r
    .map(function (t, i) {
      return i + 1 + '. ' + t;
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
function tog(id) {
  if (inSel(id))
    S.sel = S.sel.filter(function (x) {
      return x !== id;
    });
  else S.sel.push(id);
  S.hid = [];
  S.buyq = {};
  mlist();
  renderSlides();
  badge();
  save();
  if (onPage(2)) bom();
}
function rand() {
  var cats = [];
  M.forEach(function (m) {
    if (cats.indexOf(m.c) === -1) cats.push(m.c);
  });
  cats = cats.sort(function () {
    return Math.random() - 0.5;
  });
  var c1 = cats[0],
    c2 = cats[1];
  var p1 = M.filter(function (m) {
    return m.c === c1;
  }).sort(function () {
    return Math.random() - 0.5;
  })[0];
  var p2 = M.filter(function (m) {
    return m.c === c2;
  }).sort(function () {
    return Math.random() - 0.5;
  })[0];
  var pick = [p1, p2].filter(Boolean);
  if (pick.length < 2) {
    pick = M.slice()
      .sort(function () {
        return Math.random() - 0.5;
      })
      .slice(0, 2);
  }
  S.sel = pick.map(function (m) {
    return m.id;
  });
  S.done = [];
  S.hid = [];
  S.buyq = {};
  mlist();
  renderSlides();
  badge();
  save();
  if (onPage(2)) bom();
  say(
    '🎲 สุ่มเมนูวันนี้ 2 อย่าง',
    pick
      .map(function (m, i) {
        return (
          i +
          1 +
          '. ' +
          m.ic +
          ' ' +
          m.n +
          '\n     ประเภท: ' +
          m.c +
          ' · ทุน ฿' +
          menuCost(m).toFixed(0) +
          ' · ขาย ฿' +
          m.sp
        );
      })
      .join('\n\n') + '\n\n✅ เลือกคนละประเภท ไม่ซ้ำกัน',
  );
}
function clearSel() {
  if (!S.sel.length) {
    toast('ยังไม่ได้เลือกเมนู');
    return;
  }
  ask('🧹 ล้างเมนู', 'ล้างเมนูทั้งหมด ' + S.sel.length + ' เมนู?', function () {
    S.sel = [];
    S.done = [];
    S.hid = [];
    S.buyq = {};
    mlist();
    renderSlides();
    badge();
    save();
    if (onPage(2)) bom();
    toast('🧹 ล้างแล้ว');
  });
}
