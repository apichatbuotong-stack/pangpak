/* ========== SLIDER ========== */
var slideIds = [],
  slT = null,
  slIdx = 0;
function pickSlides() {
  var sc = M.map(function (m) {
    var s = marginOf(m);
    if (hasClr(m)) s += 25;
    if (hasDrop(m)) s += 15;
    s += Math.random() * 18;
    return { m: m, s: s };
  }).sort(function (a, b) {
    return b.s - a.s;
  });
  slideIds = sc.slice(0, 5).map(function (x) {
    return x.m.id;
  });
}
function renderSlides() {
  var sl = document.getElementById('slider'),
    dt = document.getElementById('dots');
  if (!sl) return;
  sl.innerHTML = slideIds
    .map(function (id) {
      var m = mOf(id);
      if (!m) return '';
      var mg = marginOf(m),
        cpbLow = menuCost(m) / yieldMax(m),
        cpbHigh = menuCost(m) / yieldMin(m);
      var bd = hasClr(m) ? '💸 ผักลดราคา' : hasDrop(m) ? '⬇️ ต้นทุนลด' : mg >= 45 ? '💰 กำไรดี' : '⭐ แนะนำ';
      var selected = inSel(m.id);
      return (
        '<div class="slide sl-' +
        m.c +
        '" onclick="recOpen(\'' +
        m.id +
        '\')">' +
        '<span class="slbadge">' +
        bd +
        '</span><div class="slic">' +
        dishVisual(m) +
        '</div>' +
        '<div class="sltx"><div class="t1">' +
        m.n +
        '</div>' +
        '<div class="t2">⏱️ ' +
        m.tm +
        ' · ' +
        yieldLabel(m) +
        '</div>' +
        '<div class="t2">ทุน ' +
        moneyBand(cpbLow, cpbHigh, 1) +
        '/ถุง → ขาย ฿' +
        m.sp +
        ' · กำไรขั้นต่ำ ' +
        mg.toFixed(0) +
        '%</div></div>' +
        '<button class="slbtn ' +
        (selected ? 'selected' : '') +
        '" onclick="event.stopPropagation();tog(\'' +
        m.id +
        '\');renderSlides()">' +
        (selected ? 'เลือกแล้ว' : 'เลือก') +
        '</button></div>'
      );
    })
    .join('');
  dt.innerHTML = slideIds
    .map(function (_, i) {
      return '<i class="' + (i === 0 ? 'on' : '') + '"></i>';
    })
    .join('');
  slIdx = 0;
  sl.onscroll = function () {
    var w = sl.scrollWidth / slideIds.length,
      i = Math.round(sl.scrollLeft / w);
    if (i !== slIdx && i >= 0 && i < slideIds.length) {
      slIdx = i;
      updDots('dots', i);
    }
  };
}
function updDots(id, ix) {
  var d = document.getElementById(id);
  if (!d) return;
  for (var i = 0; i < d.children.length; i++) d.children[i].className = i === ix ? 'on' : '';
}
function startSlide() {
  stopSlide();
  slT = setInterval(function () {
    var sl = document.getElementById('slider');
    if (!sl || !slideIds.length) return;
    slIdx = (slIdx + 1) % slideIds.length;
    sl.scrollTo({ left: slIdx * (sl.scrollWidth / slideIds.length), behavior: 'smooth' });
    updDots('dots', slIdx);
  }, 4200);
}
function stopSlide() {
  if (slT) {
    clearInterval(slT);
    slT = null;
  }
}
function refreshSlides() {
  pickSlides();
  renderSlides();
  toast('🔄 สุ่มใหม่แล้ว');
}

var vIds = [],
  vT = null,
  vIdx = 0;
function vslidePick() {
  var sc = S.V.filter(function (x) {
    return x.ok === 1;
  })
    .map(function (x) {
      var s = Math.random() * 10;
      if (x.clr > 0) s += 60;
      if (x.pd) s += 45;
      if (x.c === 'L') s += 25;
      if (x.t === -1) s += 12;
      return { x: x, s: s };
    })
    .sort(function (a, b) {
      return b.s - a.s;
    });
  vIds = sc.slice(0, 5).map(function (o) {
    return o.x.id;
  });
}
function vslideRender() {
  var sl = document.getElementById('vslider'),
    dt = document.getElementById('vdots');
  if (!sl) return;
  sl.innerHTML = vIds
    .map(function (id) {
      var x = v(id);
      if (!x) return '';
      var bd =
        x.clr > 0
          ? '💸 ลด ' + Math.round((1 - x.clr / x.p) * 100) + '%'
          : x.pd
            ? '⬇️ ถูกลง'
            : x.c === 'L'
              ? '🌿 ผักพื้นบ้าน'
              : '⭐ แนะนำ';
      var q = S.cart[id] ? S.cart[id].q : 0;
      var pr =
        x.clr > 0
          ? '<span style="text-decoration:line-through;opacity:.7">฿' +
            x.p +
            '</span> <b>฿' +
            x.clr +
            '</b>'
          : '<b>฿' + x.p + '</b>';
      return (
        '<div class="slide sl-' +
        x.c +
        '"><span class="slbadge">' +
        bd +
        '</span>' +
        '<div class="slic">' +
        (x.ic || '🥬') +
        '</div>' +
        '<div class="sltx"><div class="t1">' +
        x.n +
        '</div>' +
        '<div class="t2">' +
        pr +
        ' /' +
        x.u +
        ' · มีอยู่ ' +
        fmt(x.s) +
        ' ' +
        x.u +
        '</div>' +
        '<div class="t2">' +
        (q > 0 ? '🛒 ในตะกร้า ' + fmt(q) : 'แตะปุ่มเพื่อเพิ่ม') +
        '</div></div>' +
        '<button class="slbtn" onclick="event.stopPropagation();qc(\'' +
        id +
        '\',1);vslideRender()">+ ใส่ตะกร้า</button></div>'
      );
    })
    .join('');
  dt.innerHTML = vIds
    .map(function (_, i) {
      return '<i class="' + (i === 0 ? 'on' : '') + '"></i>';
    })
    .join('');
  vIdx = 0;
  sl.onscroll = function () {
    var w = sl.scrollWidth / vIds.length,
      i = Math.round(sl.scrollLeft / w);
    if (i !== vIdx && i >= 0 && i < vIds.length) {
      vIdx = i;
      updDots('vdots', i);
    }
  };
}
function startVSlide() {
  stopVSlide();
  vT = setInterval(function () {
    var sl = document.getElementById('vslider');
    if (!sl || !vIds.length) return;
    vIdx = (vIdx + 1) % vIds.length;
    sl.scrollTo({ left: vIdx * (sl.scrollWidth / vIds.length), behavior: 'smooth' });
    updDots('vdots', vIdx);
  }, 4600);
}
function stopVSlide() {
  if (vT) {
    clearInterval(vT);
    vT = null;
  }
}
function refreshVSlides() {
  vslidePick();
  vslideRender();
  toast('🔄 สุ่มใหม่แล้ว');
}
