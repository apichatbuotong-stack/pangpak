function applyFS() {
  document.documentElement.style.setProperty('--fs', S.fs + 'px');
  ['fs1', 'fs2', 'fs3'].forEach(function (k, i) {
    var el = document.getElementById(k);
    if (!el) return;
    el.className = 'fsbtn' + (S.fs === [14, 16, 18][i] ? ' on' : '');
  });
}
function setFS(n) {
  S.fs = n;
  save();
  applyFS();
  toast('🔤 ปรับขนาดตัวอักษรแล้ว');
}

var tmo = null;
function toast(t) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = t;
  el.classList.add('on');
  clearTimeout(tmo);
  tmo = setTimeout(function () {
    el.classList.remove('on');
  }, 2500);
}
var _askCb = null;
function dlg(t, m, mode, def, cb) {
  _askCb = cb || null;
  document.getElementById('askT').textContent = t;
  document.getElementById('askM').textContent = m || '';
  var inp = document.getElementById('askIn');
  if (mode === 'input') {
    inp.style.display = 'block';
    inp.value = def == null ? '' : def;
  } else inp.style.display = 'none';
  document.getElementById('askCancelWrap').style.display = mode === 'info' ? 'none' : 'block';
  document.getElementById('askYesBtn').textContent = mode === 'info' ? 'รับทราบ' : 'ตกลง';
  document.getElementById('askbox').classList.add('on');
  if (mode === 'input')
    setTimeout(function () {
      try {
        inp.focus();
        inp.select();
      } catch (e) {}
    }, 90);
}
function ask(t, m, cb) {
  dlg(t, m, 'confirm', null, cb);
}
function askVal(t, m, d, cb) {
  dlg(t, m, 'input', d, cb);
}
function say(t, m) {
  dlg(t, m, 'info', null, null);
}
function askYes() {
  var inp = document.getElementById('askIn');
  var out = inp.style.display !== 'none' ? inp.value : true;
  var cb = _askCb;
  _askCb = null;
  document.getElementById('askbox').classList.remove('on');
  if (cb) cb(out);
}
function askNo() {
  _askCb = null;
  document.getElementById('askbox').classList.remove('on');
}
var _sh = '';
function sendLine(msg) {
  _sh = msg;
  document.getElementById('shareM').textContent = msg;
  var t = msg.length > 780 ? msg.slice(0, 760) + '\n...' : msg;
  document.getElementById('shareA').href = 'https://line.me/R/msg/text/?' + encodeURIComponent(t);
  try {
    if (navigator.clipboard) navigator.clipboard.writeText(msg);
  } catch (e) {}
  document.getElementById('sharebox').classList.add('on');
}
function shareClose() {
  document.getElementById('sharebox').classList.remove('on');
}
function shareCopy() {
  try {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(_sh);
      toast('📋 คัดลอกแล้ว');
      return;
    }
  } catch (e) {}
  var ta = document.createElement('textarea');
  ta.value = _sh;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    toast('📋 คัดลอกแล้ว');
  } catch (e) {}
  document.body.removeChild(ta);
}

function v(id) {
  for (var i = 0; i < S.V.length; i++) if (S.V[i].id === id) return S.V[i];
  return null;
}
function gi(id) {
  for (var i = 0; i < S.G.length; i++) if (S.G[i].id === id) return S.G[i];
  return null;
}
function itm(id) {
  return v(id) || gi(id);
}
function isShop(id) {
  return !!v(id);
}
function mOf(id) {
  for (var i = 0; i < M.length; i++) if (M[i].id === id) return M[i];
  return null;
}
function pz(x) {
  return x.clr > 0 && x.clr < x.p ? x.clr : x.p;
}
function fmt(n) {
  return Number.isInteger(n) ? n : +Number(n).toFixed(1);
}
function stepOf(it) {
  return it.u === 'กก.' ? 0.5 : 1;
}
function prepOf(id) {
  return parseInt(S.prep[id], 10) || 0;
}
var TR = { 1: ['🔴 ปรับขึ้น', 'tr-up'], '-1': ['🟢 ปรับลด', 'tr-dn'], 0: ['⚪ คงที่', 'tr-eq'] };
var mf = 'all',
  hf = 'all',
  prf = 'all',
  af = 'G',
  scf = 'all',
  ssf = 'all',
  showAllH = false;
var vcatF = 'all',
  vtrendF = 'all',
  vsrcF = 'all',
  mode = {};
function inSel(id) {
  return S.sel.indexOf(id) > -1;
}
function bomOf(m) {
  return (m.b || []).concat(m.g || []);
}
function ingredientUseUnit(p, it) {
  return p[2] || (it && it.u === 'กก.' && Number(p[1]) >= 10 ? 'กรัม' : it ? it.u : 'หน่วย');
}
function ingredientRatio(p, it) {
  return Number(p[3]) > 0 ? Number(p[3]) : it && it.u === 'กก.' && Number(p[1]) >= 10 ? 1000 : 1;
}
function ingredientStockQty(p, it) {
  return Number(p[1] || 0) / ingredientRatio(p, it);
}
function ingredientCost(p) {
  var it = itm(p[0]);
  return it ? (Number(it.bp) > 0 ? Number(it.bp) : Number(it.p || 0)) * ingredientStockQty(p, it) : 0;
}
function ingredientLabel(p) {
  var it = itm(p[0]);
  return it ? fmt(Number(p[1])) + ' ' + ingredientUseUnit(p, it) : fmt(Number(p[1]));
}
function menuCost(m) {
  return bomOf(m).reduce(function (a, p) {
    return a + ingredientCost(p);
  }, 0);
}
function vegCost(m) {
  return (m.b || []).reduce(function (a, p) {
    return a + ingredientCost(p);
  }, 0);
}
function otherCost(m) {
  return (m.g || []).reduce(function (a, p) {
    return a + ingredientCost(p);
  }, 0);
}
function hasClr(m) {
  return (m.b || []).some(function (p) {
    var it = itm(p[0]);
    return !!(it && it.clr > 0);
  });
}
function hasDrop(m) {
  return bomOf(m).some(function (p) {
    var it = itm(p[0]);
    return !!(it && it.pd);
  });
}
function isLow(x) {
  return !!(x.core && x.s <= x.mn);
}
function lowG(x) {
  return x.s <= x.mn;
}
function yieldMin(m) {
  var n = Number(m && m.bgMin);
  return n > 0 ? n : Math.max(1, Number(m && m.bg) || 1);
}
function yieldMax(m) {
  var n = Number(m && m.bgMax);
  return n > 0 ? n : Math.max(yieldMin(m), Number(m && m.bg) || 1);
}
function yieldLabel(m) {
  var lo = yieldMin(m),
    hi = yieldMax(m);
  return lo === hi ? 'ประมาณ ' + lo + ' ถุง' : 'ประมาณ ' + lo + '–' + hi + ' ถุง';
}
function moneyBand(a, b, d) {
  var x = Number(a) || 0,
    y = Number(b) || 0,
    dec = d == null ? 0 : d;
  var fx = function (n) {
    return '฿' + n.toFixed(dec);
  };
  return Math.abs(x - y) < 0.000001 ? fx(x) : fx(Math.min(x, y)) + '–' + fx(Math.max(x, y));
}
function marginOf(m) {
  var y = yieldMin(m);
  return m.sp ? ((m.sp - menuCost(m) / y) / m.sp) * 100 : 0;
}
function isProfit(m) {
  return hasClr(m) || hasDrop(m) || marginOf(m) >= 45;
}
function today() {
  return new Date().toLocaleDateString('th-TH', { dateStyle: 'long' });
}
function val(id) {
  var e = document.getElementById(id);
  return e ? e.value : '';
}
function onPage(n) {
  var e = document.getElementById('p' + n);
  return !!(e && e.classList.contains('on'));
}
function lastPhoto(id) {
  for (var i = 0; i < S.buys.length; i++)
    if (S.buys[i].id === id && typeof S.buys[i].ph === 'string' && S.buys[i].ph.length > 100) return i;
  return -1;
}
function thumbOf(id) {
  var i = lastPhoto(id);
  if (i < 0) {
    var it = itm(id);
    return '<div class="nophoto">' + (it && it.ic ? it.ic : '📷') + '</div>';
  }
  return (
    '<img class="pthumb" src="' +
    S.buys[i].ph +
    '" onclick="event.stopPropagation();lbShow(S.buys[' +
    i +
    '].ph)">'
  );
}
var HTAGS = (function () {
  var o = [];
  M.forEach(function (m) {
    m.h.forEach(function (t) {
      if (o.indexOf(t) === -1) o.push(t);
    });
  });
  return o.sort();
})();
var HICON = {
  แคลอรีต่ำ: '🥗',
  ไฟเบอร์สูง: '🌾',
  โปรตีนสูง: '💪',
  ธาตุเหล็กสูง: '🩸',
  บำรุงเลือด: '🩸',
  แคลเซียมสูง: '🦴',
  บำรุงสายตา: '👁️',
  ต้านอักเสบ: '🛡️',
  ไขมันต่ำ: '💧',
  เบาหวาน: '🍬',
  ความดัน: '❤️',
  ผู้สูงอายุ: '👵',
  ย่อยง่าย: '🫧',
  มังสวิรัติ: '🌱',
  ประหยัด: '💰',
  วิตามินซีสูง: '🍋',
  บำรุงน้ำนม: '🍼',
  บรรเทาหวัด: '🤧',
  เมนูเด็ก: '👶',
};
var TOPH = ['เมนูเด็ก', 'แคลอรีต่ำ', 'โปรตีนสูง', 'ไฟเบอร์สูง', 'ผู้สูงอายุ', 'ย่อยง่าย'];

/* ========== NAV ========== */
function go(n, el) {
  var pg = document.querySelectorAll('.page');
  for (var i = 0; i < pg.length; i++) pg[i].classList.remove('on');
  var p = document.getElementById('p' + n);
  if (!p) return;
  p.classList.add('on');
  var bottomNav = document.querySelector('nav');
  if (bottomNav) bottomNav.style.display = n >= 6 ? 'none' : 'flex';
  var nb = document.querySelectorAll('nav button');
  for (var j = 0; j < nb.length; j++) nb[j].classList.remove('on');
  if (el) el.classList.add('on');
  else if (n <= 5) nb[n - 1].classList.add('on');
  window.scrollTo(0, 0);
  stopSlide();
  stopVSlide();
  if (n === 1) startSlide();
  if (n === 2) {
    sclUI();
    bom();
  }
  if (n === 3) {
    vslidePick();
    vslideRender();
    startVSlide();
    cartList();
    vfilters();
    vlist();
  }
  if (n === 4) {
    draw();
  }
  if (n === 5) {
    shopCatUI();
    shopList();
  }
  if (n === 6) {
    acat();
    adm();
  }
  if (n === 7) {
    biList();
    biHint();
  }
  if (n === 8) vpRender();
  if (n === 9) {
    restockOptions();
    restock();
  }
  if (n === 10) profit();
  if (n === 11) affRep();
  if (n === 12) priceProfitReport();
  if (n === 13) buyAnalysisReport();
  if (n === 14) dishAdminRender();
  renderAffSliders();
}
function dOpen() {
  document.getElementById('drw').classList.add('on');
  document.getElementById('authTx').textContent = S.auth ? 'แอดมิน ✅' : 'ยังไม่เข้าสู่ระบบ';
  applyFS();
}
function dClose() {
  document.getElementById('drw').classList.remove('on');
}
var pinTarget = 6;
function adminGo(n) {
  pinTarget = n;
  dClose();
  if (S.auth) {
    go(n, null);
    return;
  }
  document.getElementById('pinIn').value = '';
  document.getElementById('pinErr').textContent = '';
  document.getElementById('pinbox').classList.add('on');
  setTimeout(function () {
    try {
      document.getElementById('pinIn').focus();
    } catch (e) {}
  }, 90);
}
function pinOK() {
  if (document.getElementById('pinIn').value.trim() === '1234') {
    S.auth = 1;
    pinClose();
    go(pinTarget, null);
    toast('🔓 เข้าสู่ระบบแล้ว');
  } else document.getElementById('pinErr').textContent = '❌ PIN ไม่ถูกต้อง';
}
function pinClose() {
  document.getElementById('pinbox').classList.remove('on');
}
function logout() {
  S.auth = 0;
  dClose();
  go(1, null);
  toast('🔒 ออกจากระบบแล้ว');
}
function hardReset() {
  ask('🗑️ ล้างข้อมูลทั้งหมด', 'ข้อมูลทั้งหมดจะถูกลบ ยืนยัน?', function () {
    [LS, 'pangpak_v47', 'pangpak_v46', 'pangpak_v45', 'pangpak_v44'].forEach(function (k) {
      localStorage.removeItem(k);
    });
    location.reload();
  });
}
function exportJSON() {
  var b = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = 'pangpak-backup.json';
  a.click();
  dClose();
}
