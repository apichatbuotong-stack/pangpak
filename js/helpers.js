function pz(x) {
  return x.clr > 0 && x.clr < x.p ? x.clr : x.p;
}
function fmt(n) {
  return Number.isInteger(n) ? n : +Number(n).toFixed(3);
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
  return unitCost(it) * ingredientStockQty(p, it);
}
function ingredientLabel(p) {
  var it = itm(p[0]);
  if (it && ingredientUseUnit(p,it)==='ขวด' && volumeFactor(it)>1) return qtyText(it,ingredientStockQty(p,it));
  return it ? fmt(Number(p[1])) + ' ' + ingredientUseUnit(p, it) : fmt(Number(p[1]));
}
function completeRecipeCost(m) {
  const lines = bomOf(m);
  return lines.length>0 && lines.every(p=>ingredientCost(p)>0) &&
    (m.unitReview||[]).every(p=>Number(p.estimatedUnitCost)>0);
}
function menuCost(m) {
  return (
    reservedCost(m) +
    bomOf(m).reduce(function (a, p) {
      return a + ingredientCost(p);
    }, 0)
  );
}
function vegCost(m) {
  return (m.b || []).reduce(function (a, p) {
    return a + ingredientCost(p);
  }, 0);
}
function otherCost(m) {
  return (
    reservedCost(m) +
    (m.g || []).reduce(function (a, p) {
      return a + ingredientCost(p);
    }, 0)
  );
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
// Store inventory is independent of the customer's selected shopping location.
function isStoreStock(x) {
  return !!x && !x.archived && !x.externalOnly && x.src !== 'external';
}
function isLow(x) {
  return isStoreStock(x) && !!x.core && x.s <= x.mn;
}
function lowG(x) {
  return isStoreStock(x) && x.s <= x.mn;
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
  return m.sp && completeRecipeCost(m) ? ((m.sp - menuCost(m) / y) / m.sp) * 100 : 0;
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
    '<img alt="รูปจากการซื้อครั้งล่าสุด" class="pthumb" src="' +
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
var TOPH = ['เมนูสุขภาพ', 'เมนูเด็ก', 'แคลอรีต่ำ', 'โปรตีนสูง', 'ไฟเบอร์สูง', 'ผู้สูงอายุ', 'ย่อยง่าย'];
