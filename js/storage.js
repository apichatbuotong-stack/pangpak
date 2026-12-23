function save() {
  if (unreadableState) {
    toast('อ่านข้อมูลเดิมไม่ได้ จึงหยุดการบันทึกทับ');
    return false;
  }
  try {
    // Signed receipt URLs expire. Keep the storage path and all local photos.
    const buys = S.buys.map((b) =>
      b.cloudId && b.photo_path && typeof b.ph === 'string' && b.ph.startsWith('https:')
        ? { ...b, ph: 0 }
        : b,
    );
    localStorage.setItem(LS, JSON.stringify({ ...S, buys, auth: 0 }));
    return true;
  } catch (error) {
    console.warn(error);
    toast('⚠️ บันทึกในเครื่องไม่ได้ กรุณาส่งออกข้อมูลก่อนปิดหน้า');
    return false;
  }
}
(function migrate() {
  var oV = Array.isArray(S.V) ? S.V : [],
    oG = Array.isArray(S.G) ? S.G : [];
  S.V = DEF_V.map(function (d) {
    var o = null;
    for (var i = 0; i < oV.length; i++)
      if (oV[i] && oV[i].id === d.id) {
        o = oV[i];
        break;
      }
    var m = Object.assign({}, d);
    if (o) {
      ['p', 'bp', 's', 'clr', 'mn', 'ok', 'core', 't'].forEach(function (k) {
        if (typeof o[k] === 'number' && isFinite(o[k])) m[k] = o[k];
      });
      if (o.pd) m.pd = o.pd;
      if (o.src) m.src = o.src;
    }
    if (m.bp === undefined) m.bp = 0;
    if (m.clr >= m.p) m.clr = 0;
    return m;
  });
  S.G = DEF_G.map(function (d) {
    var o = null;
    for (var i = 0; i < oG.length; i++)
      if (oG[i] && oG[i].id === d.id) {
        o = oG[i];
        break;
      }
    var m = Object.assign({}, d);
    if (o) {
      ['p', 'bp', 's', 'mn'].forEach(function (k) {
        if (typeof o[k] === 'number' && isFinite(o[k])) m[k] = o[k];
      });
      if (o.pd) m.pd = o.pd;
    }
    if (m.bp === undefined) m.bp = 0;
    m.ok = 1;
    m.clr = 0;
    m.t = 0;
    m.core = 0;
    m.src = 'market';
    return m;
  });
  // Keep user-created products across reloads; default items are still migrated above.
  oV.forEach(function (x) {
    if (
      x &&
      x.id &&
      !S.V.some(function (y) {
        return y.id === x.id;
      })
    )
      S.V.push(x);
  });
  oG.forEach(function (x) {
    if (
      x &&
      x.id &&
      !S.G.some(function (y) {
        return y.id === x.id;
      })
    )
      S.G.push(x);
  });
  if (!S.prep) S.prep = {};
  if (!S.clicks) S.clicks = {};
  if (!S.fs) S.fs = 15;
  if (!Array.isArray(S.hid)) S.hid = [];
  if (!Array.isArray(S.restockAdd)) S.restockAdd = [];
  if (!Array.isArray(S.restockHide)) S.restockHide = [];
  if (!S.linePick || typeof S.linePick !== 'object') S.linePick = {};
  if (!S.buyStore || typeof S.buyStore !== 'object') S.buyStore = {};
  if (!S.sentLine || typeof S.sentLine !== 'object') S.sentLine = {};
  if (!S.buyq || typeof S.buyq !== 'object') S.buyq = {};
  var c = {};
  Object.keys(S.cart || {}).forEach(function (k) {
    if (!itm(k)) return;
    var o = S.cart[k];
    var q = typeof o === 'number' ? o : parseFloat(o.q) || 0;
    if (q > 0) c[k] = { q: q };
  });
  S.cart = c;
  Object.keys(S.prep).forEach(function (k) {
    if (!itm(k) || !S.prep[k]) delete S.prep[k];
  });
  Object.keys(S.buyq).forEach(function (k) {
    if (!itm(k)) delete S.buyq[k];
  });
  Object.keys(S.linePick).forEach(function (id) {
    if (!itm(id)) delete S.linePick[id];
  });
  Object.keys(S.buyStore).forEach(function (id) {
    if (!itm(id)) delete S.buyStore[id];
  });
  Object.keys(S.sentLine).forEach(function (id) {
    if (!itm(id)) delete S.sentLine[id];
  });
  S.hid = S.hid.filter(function (k) {
    return !!itm(k);
  });
  S.sel = (S.sel || []).filter(function (i) {
    return !!mOf(i);
  });
  S.done = (S.done || []).filter(function (i) {
    return !!itm(i);
  });
  S.buys = (S.buys || []).filter(function (b) {
    return b && itm(b.id);
  });
  S.vps = (S.vps || []).filter(function (x) {
    return x && itm(x.id);
  });
  S.books = (S.books || []).filter(function (x) {
    return x && itm(x.id);
  });
  S.vps.forEach(function (x) {
    if (!x.qt) x.qt = 2;
  });
  var ok = false;
  SCALES.forEach(function (x) {
    if (x[0] === S.scale) ok = true;
  });
  if (!ok) S.scale = 1;
  S.auth = 0;
})();
