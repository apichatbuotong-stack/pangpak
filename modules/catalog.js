/* ========== 3 สั่งผัก ========== */
function vfilters() {
  var box = document.getElementById('vfilters');
  if (!box) return;
  var r1 =
    '<div class="chip sm2 ' +
    (vcatF === 'all' ? 'on' : '') +
    '" onclick="vcatF=\'all\';vfilters();vlist()">🛒 สินค้าทั้งหมด</div>' +
    '<div class="chip sm2 ' +
    (vcatF === 'G' ? 'on' : '') +
    '" onclick="vcatF=\'G\';vfilters();vlist()">🥗 ผักทั่วไป</div>' +
    '<div class="chip sm2 ' +
    (vcatF === 'S' ? 'on' : '') +
    '" onclick="vcatF=\'S\';vfilters();vlist()">🌶️ ผักปรุงรส</div>' +
    '<div class="chip sm2 ' +
    (vcatF === 'L' ? 'on' : '') +
    '" onclick="vcatF=\'L\';vfilters();vlist()">🌿 ผักพื้นบ้าน</div>';
  for (const key of ['P','D','O']) {
    r1 += '<div class="chip sm2 ' + (vcatF === key ? 'on' : '') +
      '" onclick="vcatF=\'' + key + '\';vfilters();vlist()">' + ALLCAT[key] + '</div>';
  }
  var r2 =
    '<div class="chip sm2 ' +
    (vtrendF === 'all' ? 'on' : '') +
    '" onclick="vtrendF=\'all\';vfilters();vlist()">💹 ราคาทั้งหมด</div>' +
    '<div class="chip sm2 ' +
    (vtrendF === 'down' ? 'on' : '') +
    '" onclick="vtrendF=\'down\';vfilters();vlist()">🟢 ปรับลดราคา</div>' +
    '<div class="chip sm2 ' +
    (vtrendF === 'up' ? 'on' : '') +
    '" onclick="vtrendF=\'up\';vfilters();vlist()">🔴 ปรับขึ้นราคา</div>' +
    '<div class="chip sm2 ' +
    (vtrendF === 'eq' ? 'on' : '') +
    '" onclick="vtrendF=\'eq\';vfilters();vlist()">⚪ ราคาคงที่</div>';
  var r3 =
    '<div class="chip sm2 ' +
    (vsrcF === 'all' ? 'on' : '') +
    '" onclick="vsrcF=\'all\';vfilters();vlist()">📍 ทุกแหล่งที่มา</div>' +
    '<div class="chip sm2 ' +
    (vsrcF === 'home' ? 'on' : '') +
    '" onclick="vsrcF=\'home\';vfilters();vlist()">🌱 เฉพาะผักบ้าน/ปลูกเอง</div>' +
    '<div class="chip sm2 gold ' +
    (vsrcF === 'clr' ? 'on' : '') +
    '" onclick="vsrcF=\'clr\';vfilters();vlist()">🏷️ เฉพาะผักลดราคา</div>';
  box.innerHTML =
    '<div class="wchips">' +
    r1 +
    '</div><div class="wchips">' +
    r2 +
    '</div><div class="wchips">' +
    r3 +
    '</div>';
}
function setMode(id, m) {
  mode[id] = mode[id] === m ? '' : m;
  vlist();
}
function moneyAdd(id, amt) {
  var x = itm(id);
  if (!x) return;
  if (!Number.isFinite(amt) || amt < MIN_BAHT) return toast('สั่งขั้นต่ำ 5 บาทต่อสินค้า');
  var pr = pz(x);
  if (!(pr > 0) || externalIngredient(x)) return toast('กรุณาตรวจราคาและร้านค้า');
  amt = satang(amt);
  S.cart[id] = cartEntry(x, amt / pr, amt);
  var q = S.cart[id].q;
  if (S.linePick[id] === undefined) S.linePick[id] = 1;
  delete S.sentLine[id];
  mode[id] = '';
  vlist();
  cartList();
  badge();
  save();
  toast('✅ ' + x.n + ' ฿' + amt + ' ≈ ' + qtyText(x, q));
}
function moneyCustom(id) {
  var x = itm(id);
  if (!x) return;
  askVal(
    '💰 ระบุยอดเงิน',
    'ซื้อ "' + x.n + '" ราคา ฿' + pz(x) + '/' + x.u + '\nระบุยอดเงิน (บาท)',
    '30',
    function (inp) {
      var m = parseFloat(inp);
      if (!m || m <= 0) return;
      moneyAdd(id, m);
    },
  );
}
function wAdj(id, d) {
  qc(id, d);
}
function wSet(id, rv) {
  var it = itm(id);
  if (!it) return;
  var n = parseFloat(String(rv).replace(/,/g, ''));
  n = isNaN(n) ? 0 : Math.max(0, volumeFactor(it)>1 ? n : Math.round(n * 1000) / 1000);
  if (n <= 0) {
    delete S.cart[id];
    delete S.linePick[id];
    delete S.buyStore[id];
    delete S.sentLine[id];
  } else {
    S.cart[id] = cartEntry(it, n);
    if (S.linePick[id] === undefined) S.linePick[id] = 1;
    delete S.sentLine[id];
  }
  vlist();
  cartList();
  badge();
  save();
}
function vlist() {
  var box = document.getElementById('vlist');
  if (!box) return;
  var L = S.V.filter(function (x) {
    return x.ok === 1;
  });
  if (vcatF !== 'all')
    L = L.filter(function (x) {
      return x.c === vcatF;
    });
  if (vtrendF === 'down')
    L = L.filter(function (x) {
      return x.t === -1 || x.clr > 0 || x.pd;
    });
  else if (vtrendF === 'up')
    L = L.filter(function (x) {
      return x.t === 1;
    });
  else if (vtrendF === 'eq')
    L = L.filter(function (x) {
      return x.t === 0;
    });
  if (vsrcF === 'home')
    L = L.filter(function (x) {
      return x.src === 'home';
    });
  else if (vsrcF === 'clr')
    L = L.filter(function (x) {
      return x.clr > 0;
    });
  box.innerHTML = L.length
    ? L.map(function (x) {
        var c = S.cart[x.id],
          q = c ? cartQuote(x, c).q : 0,
          tr = TR[String(x.t)] || TR['0'],
          md = mode[x.id] || '';
        var moneyBar =
          md === 'money'
            ? '<div class="moneybar">' +
              [5, 10, 15, 20]
                .map(function (a) {
                  return (
                    '<button class="mbtn" onclick="moneyAdd(\'' +
                    x.id +
                    "'," +
                    a +
                    ')">' +
                    a +
                    '.-</button>'
                  );
                })
                .join('') +
              '<button class="mbtn" onclick="moneyCustom(\'' +
              x.id +
              '\')">กำหนดเอง</button></div>'
            : '';
        var wBar =
          md === 'weight' || q > 0
            ? '<div class="wbox">' +
              '<span class="wlab">จำนวน:</span>' +
              '<div class="qty"><button onclick="wAdj(\'' +
              x.id +
              '\',-1)">-</button>' +
              '<input class="qnum" type="number" min="0" step="0.001" value="' +
              fmt(q) +
              '" onchange="wSet(\'' +
              x.id +
              '\',this.value)">' +
              '<button onclick="wAdj(\'' +
              x.id +
              '\',1)">+</button></div>' +
              '<span class="wlab">' +
              x.u +
              '</span></div>'
            : '';
        var prTx =
          x.clr > 0
            ? '<span class="old">฿' +
              x.p +
              '</span> <b class="pz" style="color:var(--rd)">' +
              x.clr +
              '.-</b><span class="unit"> / ' +
              x.u +
              '</span>'
            : '<b class="pz">' + x.p + '.-</b><span class="unit"> / ' + x.u + '</span>';
        var prepRow =
          q > 0 && isShop(x.id)
            ? '<div class="prepbox' +
              (prepOf(x.id) ? ' on' : '') +
              '" id="vpfx_' +
              x.id +
              '"><div class="prepline">' +
              '<label><input class="ck" type="checkbox" id="vpck_' +
              x.id +
              '" ' +
              (prepOf(x.id) ? 'checked' : '') +
              ' onchange="vTogglePrep(\'' +
              x.id +
              '\')"><span>✂️ บริการเตรียม</span></label>' +
              '<span id="vpwr_' +
              x.id +
              '" style="display:' +
              (prepOf(x.id) ? 'inline-block' : 'none') +
              '">' +
              prepSelect(x.id) +
              '</span>' +
              '</div></div>'
            : '';

        var photoIndex = lastPhoto(x.id);
        var thumbHTML =
          photoIndex >= 0
            ? '<img alt="รูปสินค้าจากการซื้อครั้งล่าสุด" class="order-photo" src="' +
              S.buys[photoIndex].ph +
              '" onclick="event.stopPropagation();lbShow(S.buys[' +
              photoIndex +
              '].ph)">'
            : '';

        return (
          '<div class="card ' +
          (x.clr > 0 ? 'hl' : x.pd ? 'drop' : 'ok') +
          '">' +
          '<div class="row nowrap" style="align-items:flex-start">' +
          thumbHTML +
          '<div class="veg-info"><div class="nm">' +
          x.n +
          '</div>' +
          '<div style="margin:3px 0"><span class="tag ' +
          (x.t === 1 ? 't-r' : x.t === -1 ? 't-g' : 't-b') +
          '">' +
          tr[0] +
          '</span>' +
          (x.clr > 0 ? '<span class="tag t-o">🏷️ ลดระบาย</span>' : '') +
          (x.src === 'home' ? '<span class="tag t-g">🌱 ผักบ้าน</span>' : '') +
          '</div>' +
          '<div>' +
          prTx +
          '</div>' +
          '<div class="mini" style="margin-top:3px">📦 คงเหลือ: <b>' +
          fmt(x.s) +
          ' ' +
          x.u +
          '</b>' +
          (x.s <= 0 ? ' <b style="color:var(--rd)">(หมดสต็อก)</b>' : '') +
          '</div>' +
          (q > 0
            ? '<div class="mini" style="color:var(--g);font-weight:700;margin-top:2px">🛒 ในตะกร้า ' +
              fmt(q) +
              ' ' +
              x.u +
              ' = ฿' +
              cartQuote(x, c).total.toFixed(2) +
              (prepOf(x.id) ? ' · ✂️ ' + PREP[prepOf(x.id)] : '') +
              '</div>'
            : '') +
          '</div>' +
          '</div><div class="veg-quantity">' +
          wBar +
          moneyBar +
          '</div></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">' +
          '<button class="modebtn ' +
          (md === 'weight' ? 'on' : '') +
          '" onclick="setMode(\'' +
          x.id +
          "','weight')\">⚖️ ตามน้ำหนัก</button>" +
          '<button class="modebtn money ' +
          (md === 'money' ? 'on' : '') +
          '" onclick="setMode(\'' +
          x.id +
          "','money')\">💰 ระบุยอดเงิน</button>" +
          (q > 0
            ? '<button class="modebtn" style="color:var(--rd);border-color:#ffcdd2" onclick="delCart(\'' +
              x.id +
              '\')">✕ เอาออก</button>'
            : '') +
          '</div>' +
          prepRow +
          '</div>'
        );
      }).join('')
    : '<div class="emp"><i>🥬</i>ไม่พบผักตามตัวกรองนี้</div>';
}
function vTogglePrep(id) {
  var ck = document.getElementById('vpck_' + id),
    wr = document.getElementById('vpwr_' + id),
    bx = document.getElementById('vpfx_' + id);
  if (!ck || !wr) return;
  if (ck.checked) {
    wr.style.display = 'inline-block';
    bx.className = 'prepbox on';
    if (!prepOf(id)) setPrepVal(id, 1);
  } else {
    wr.style.display = 'none';
    bx.className = 'prepbox';
    setPrepVal(id, 0);
  }
  cartList();
}
