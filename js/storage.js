function save() {
  try {
    localStorage.setItem(LS, JSON.stringify({ ...S, auth: 0 }));
    return true;
  } catch (error) {
    console.warn(error);
    toast('บันทึกไม่ได้ กรุณาส่งออกข้อมูลก่อนปิดหน้า');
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
      if (Object.hasOwn(ALLCAT, o.c)) m.c = o.c;
      if (o.pd) m.pd = o.pd;
      if (o.src) m.src = o.src;
    }
    if (m.bp === undefined) m.bp = 0;
    if (m.clr >= m.p) m.clr = 0;
    return m;
  });
  // Products explicitly offered by the shop already live in S.V. Never
  // recreate the same ID as a recipe-only ingredient during startup.
  const offeredIds = new Set(oV.filter(Boolean).map(x => x.id));
  S.G = DEF_G.filter(d => !offeredIds.has(d.id)).map(function (d) {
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
      if (Object.hasOwn(ALLCAT, o.c)) m.c = o.c;
      if (o.pd) m.pd = o.pd;
    }
    if (m.bp === undefined) m.bp = 0;
    m.ok = 0;
    m.externalOnly = true;
    if (o?.archived) m.archived = true;
    m.clr = 0;
    m.t = 0;
    m.core = 0;
    m.src = 'external';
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
      !offeredIds.has(x.id) &&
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
    if (q > 0) c[k] = Number.isFinite(o.cash) && o.cash >= 5 ? { q, cash: o.cash } : { q };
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
  // Published recipes arrive after boot. Validate their IDs in dishApplyRows.
  S.sel = Array.isArray(S.sel) ? [...new Set(S.sel.filter(id => typeof id === "string" && id))] : [];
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
