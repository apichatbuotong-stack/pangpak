/* ========== 8 ราคาแม่ค้า ========== */
function saveVP() {
  var id = val('vpV'),
    s = val('vpS').trim(),
    p = parseFloat(val('vpP')),
    qt = parseInt(val('vpQ'), 10) || 2;
  if (!s || !p || p <= 0) {
    toast('กรอกข้อมูลให้ครบ');
    return;
  }
  var it = itm(id);
  if (!it) return;
  S.vps.unshift({
    id: id,
    n: it.n,
    u: it.u,
    s: s,
    p: p,
    qt: qt,
    ph: vpPhoto || 0,
    d: new Date().toLocaleDateString('th-TH', { dateStyle: 'short' }),
  });
  document.getElementById('vpS').value = '';
  document.getElementById('vpP').value = '';
  vpPhoto = '';
  paintPhoto('vp', '');
  save();
  vpRender();
  toast('➕ บันทึกแล้ว');
}
function vpRender() {
  biOpts();
  var box = document.getElementById('vpList');
  if (!box) return;
  var grp = {};
  S.vps.forEach(function (x, i) {
    x._i = i;
    if (!grp[x.id]) grp[x.id] = [];
    grp[x.id].push(x);
  });
  var ks = Object.keys(grp);
  box.innerHTML = ks.length
    ? ks
        .map(function (k) {
          var L = grp[k].slice().sort(function (a, b) {
              return a.p - b.p;
            }),
            best = L[0],
            cur = itm(k);
          var rows = L.map(function (x) {
            var st = '';
            for (var z = 0; z < (x.qt || 2); z++) st += '⭐';
            var th =
              typeof x.ph === 'string' && x.ph.length > 100
                ? '<img alt="ภาพราคาจากผู้ขาย" class="pthumb" src="' + x.ph + '" onclick="lbShow(S.vps[' + x._i + '].ph)">'
                : '<div class="nophoto">📷</div>';
            return (
              '<div class="row nowrap" style="margin-top:7px">' +
              th +
              '<div class="grow"><div style="font-weight:700">' +
              (x === best ? '🥇 ' : '') +
              x.s +
              '</div>' +
              '<div class="mini">' +
              st +
              ' · ' +
              x.d +
              '</div></div>' +
              '<b style="color:' +
              (x === best ? 'var(--g)' : 'var(--mut)') +
              '">฿' +
              x.p +
              '</b>' +
              '<button class="btn r sm" onclick="delVP(' +
              x._i +
              ')">ลบ</button></div>'
            );
          }).join('');
          var vs = cur
            ? '<div class="mini" style="margin-top:6px">ราคาขายในระบบ ฿' + cur.p + '</div>'
            : '';
          return (
            '<div class="card ok"><div class="nm">' +
            best.n +
            ' <span class="unit">/' +
            best.u +
            '</span></div>' +
            rows +
            vs +
            '<button class="btn sm" style="margin-top:8px;width:100%" onclick="book(\'' +
            k +
            "','" +
            best.s.replace(/'/g, '') +
            "'," +
            best.p +
            ')">📌 จองกับ ' +
            best.s +
            '</button></div>'
          );
        })
        .join('')
    : '<div class="emp"><i>🏷️</i>ยังไม่มีข้อมูลราคา</div>';
  bkRender();
}
function delVP(i) {
  S.vps.splice(i, 1);
  save();
  vpRender();
}
function book(id, s, p) {
  var it = itm(id);
  if (!it) return;
  askVal(
    '📌 จองล่วงหน้า',
    'จอง ' + it.n + ' กับ ' + s + '\n฿' + p + '/' + it.u + '\nระบุจำนวน',
    '5',
    function (inp) {
      var q = parseFloat(inp);
      if (!q || q <= 0) return;
      S.books.unshift({
        id: id,
        n: it.n,
        u: it.u,
        s: s,
        p: p,
        q: q,
        d: new Date().toLocaleDateString('th-TH', { dateStyle: 'short' }),
        st: 0,
      });
      save();
      vpRender();
      say('📌 จองแล้ว', it.n + ' ' + q + ' ' + it.u + '\nมูลค่า ฿' + (q * p).toFixed(0));
    },
  );
}
function bkRender() {
  var box = document.getElementById('bkList');
  if (!box) return;
  box.innerHTML = S.books.length
    ? S.books
        .map(function (b, i) {
          return (
            '<div class="card ' +
            (b.st ? 'ok' : 'hl') +
            '"><div class="row nowrap">' +
            '<div class="grow"><div class="nm">' +
            b.n +
            ' ' +
            (b.st ? '<span class="tag t-g">รับแล้ว</span>' : '<span class="tag t-o">รอรับ</span>') +
            '</div>' +
            '<div class="mu">' +
            b.q +
            ' ' +
            b.u +
            ' × ฿' +
            b.p +
            ' = ฿' +
            (b.q * b.p).toFixed(0) +
            ' · 🏪 ' +
            b.s +
            '</div></div>' +
            (b.st
              ? '<button class="btn r sm" onclick="delBk(' + i + ')">ลบ</button>'
              : '<button class="btn sm" onclick="recv(' + i + ')">รับของ</button>') +
            '</div></div>'
          );
        })
        .join('')
    : '<div class="emp"><i>📌</i>ยังไม่มีรายการจอง</div>';
}
function recv(i) {
  var b = S.books[i];
  if (!b) return;
  var it = itm(b.id);
  if (!it) return;
  ask('📦 ยืนยันรับของ', b.n + ' ' + b.q + ' ' + b.u + ' จาก ' + b.s, function () {
    var o = addBuy(b.id, b.q, b.p, b.s, 0);
    b.st = 1;
    save();
    bkRender();
    badge();
    say('✅ รับของแล้ว', 'สต๊อก ' + o.it.n + ' = ' + o.it.s + ' ' + o.it.u);
  });
}
function delBk(i) {
  S.books.splice(i, 1);
  save();
  bkRender();
}
