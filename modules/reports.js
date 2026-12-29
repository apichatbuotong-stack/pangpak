/* ========== 10 กำไร ========== */
var simPrices = {};
function simPriceChange(id, val) {
  var p = parseFloat(val);
  if (isNaN(p) || p < 0) delete simPrices[id];
  else simPrices[id] = p;
  profit();
}
function profit() {
  var box = document.getElementById('prof');
  if (!box) return;
  var gas = parseFloat(val('cGas')) || 0,
    lab = parseFloat(val('cLab')) || 0,
    pk = parseFloat(val('cPack')) || 0;
  var L =
    val('cFlt') === 'sel'
      ? M.filter(function (m) {
          return inSel(m.id);
        })
      : M;
  if (!L.length) {
    box.innerHTML = '<div class="emp"><i>💰</i>ยังไม่ได้เลือกเมนู</div>';
    return;
  }
  var rows = L.map(function (m) {
    var cost = bomOf(m).reduce(function (a, p) {
      var it = itm(p[0]);
      return a + (it ? (parseFloat(it.bp) || 0) * p[1] : 0);
    }, 0);
    var vg = vegCost(m),
      og = otherCost(m),
      tc = cost + gas + lab + pk * m.bg;
    var currentSp = simPrices[m.id] !== undefined ? simPrices[m.id] : m.sp;
    var rev = currentSp * m.bg;
    return {
      m: m,
      vg: vg,
      og: og,
      tc: tc,
      rev: rev,
      pf: rev - tc,
      cpb: tc / m.bg,
      mg: rev ? ((rev - tc) / rev) * 100 : 0,
      sp: currentSp,
    };
  }).sort(function (a, b) {
    return b.pf - a.pf;
  });
  var tp = rows.reduce(function (a, r) {
    return a + r.pf;
  }, 0);
  var tr = rows.reduce(function (a, r) {
    return a + r.rev;
  }, 0);
  var tc2 = rows.reduce(function (a, r) {
    return a + r.tc;
  }, 0);
  box.innerHTML =
    '<div class="bar ' +
    (tp >= 0 ? '' : 'o') +
    '"><div style="font-size:.78rem;opacity:.85">กำไรรวมโดยประมาณ (อิงราคาจำลองปัจจุบัน)</div>' +
    '<div class="big">฿' +
    tp.toFixed(0) +
    '</div>' +
    '<div class="sub">รายได้ ฿' +
    tr.toFixed(0) +
    ' − ต้นทุน ฿' +
    tc2.toFixed(0) +
    ' · ' +
    (tr ? ((tp / tr) * 100).toFixed(1) : 0) +
    '%</div></div>' +
    '<div class="card"><div class="tw"><table><tr><th>เมนู</th><th>ทุน/ถุง</th><th>ราคาขาย (฿)</th><th>กำไร</th><th>%</th></tr>' +
    rows
      .map(function (r) {
        return (
          '<tr><td>' +
          r.m.ic +
          ' ' +
          (r.m.n.length > 9 ? r.m.n.slice(0, 9) + '…' : r.m.n) +
          '</td>' +
          '<td>' +
          r.cpb.toFixed(1) +
          '</td>' +
          '<td><input class="sim-price-input" type="number" min="0" value="' +
          r.sp +
          '" onchange="simPriceChange(\'' +
          r.m.id +
          '\',this.value)"></td>' +
          '<td class="' +
          (r.pf >= 0 ? 'pos' : 'neg') +
          '">' +
          (r.pf >= 0 ? '+' : '') +
          r.pf.toFixed(0) +
          '</td>' +
          '<td class="' +
          (r.mg >= 25 ? 'pos' : 'neg') +
          '">' +
          r.mg.toFixed(0) +
          '%</td></tr>'
        );
      })
      .join('') +
    '</table></div></div>';
}

/* ========== 12 สรุปราคาซื้อขายและกำไร ========== */
function priceProfitReport() {
  var summary = document.getElementById('priceProfitSummary');
  var box = document.getElementById('priceProfitTable');
  if (!summary || !box) return;
  var cat = val('priceProfitCat') || 'ALL';
  var search = (val('priceProfitSearch') || '').trim().toLowerCase();
  var rows = S.V.concat(S.G).filter(isStoreStock)
    .filter(function (it) {
      if (cat !== 'ALL' && it.c !== cat) return false;
      if (search && it.n.toLowerCase().indexOf(search) === -1) return false;
      return true;
    })
    .map(function (it) {
      var buy = parseFloat(it.bp) || 0;
      var sell = parseFloat(it.p) || 0;
      var profit = sell - buy;
      var margin = sell > 0 ? (profit / sell) * 100 : 0;
      var stock = parseFloat(it.s) || 0;
      return {
        it: it,
        buy: buy,
        sell: sell,
        profit: profit,
        margin: margin,
        stock: stock,
        stockCost: stock * buy,
        stockSale: stock * sell,
        stockProfit: stock * profit,
      };
    });
  var all = S.V.concat(S.G).filter(isStoreStock);
  var totalCost = all.reduce(function (sum, it) {
    return sum + (parseFloat(it.s) || 0) * (parseFloat(it.bp) || 0);
  }, 0);
  var totalSale = all.reduce(function (sum, it) {
    return sum + (parseFloat(it.s) || 0) * (parseFloat(it.p) || 0);
  }, 0);
  var totalProfit = totalSale - totalCost;
  summary.innerHTML =
    '<div class="bar">' +
    '<div style="font-size:.78rem;opacity:.85">กำไรขั้นต้นที่คาดจากสต๊อกปัจจุบัน</div>' +
    '<div class="big">฿' +
    totalProfit.toFixed(0) +
    '</div>' +
    '<div class="sub">ต้นทุนสต๊อก ฿' +
    totalCost.toFixed(0) +
    ' · มูลค่าขาย ฿' +
    totalSale.toFixed(0) +
    ' · ' +
    all.length +
    ' รายการ</div>' +
    '</div>';
  if (!rows.length) {
    box.innerHTML = '<div class="emp"><i>🔍</i>ไม่พบรายการตามเงื่อนไข</div>';
    return;
  }
  var filteredCost = rows.reduce(function (sum, row) {
    return sum + row.stockCost;
  }, 0);
  var filteredSale = rows.reduce(function (sum, row) {
    return sum + row.stockSale;
  }, 0);
  var filteredProfit = rows.reduce(function (sum, row) {
    return sum + row.stockProfit;
  }, 0);
  box.innerHTML =
    '<div class="card"><div class="row"><div><b>' +
    rows.length +
    ' รายการ</b>' +
    '<div class="mini">เฉพาะข้อมูลตามตัวกรอง</div></div><div style="text-align:right">' +
    '<div class="pos">กำไรคาดการณ์ ฿' +
    filteredProfit.toFixed(0) +
    '</div>' +
    '<div class="mini">ทุน ฿' +
    filteredCost.toFixed(0) +
    ' · ขาย ฿' +
    filteredSale.toFixed(0) +
    '</div>' +
    '</div></div></div>' +
    '<div class="card report-scroll"><table class="report-table"><thead><tr>' +
    '<th>รายการ</th><th>หมวด</th><th>หน่วย</th><th>ราคาซื้อ</th><th>ราคาขาย</th>' +
    '<th>กำไร/หน่วย</th><th>กำไร %</th><th>คงเหลือ</th><th>กำไรจากสต๊อก</th>' +
    '</tr></thead><tbody>' +
    rows
      .map(function (row) {
        return (
          '<tr><td>' +
          row.it.n +
          '</td><td>' +
          (ALLCAT[row.it.c] || row.it.c) +
          '</td><td>' +
          row.it.u +
          '</td>' +
          '<td>฿' +
          row.buy.toFixed(2) +
          '</td><td>฿' +
          row.sell.toFixed(2) +
          '</td>' +
          '<td class="' +
          (row.profit >= 0 ? 'pos' : 'neg') +
          '">' +
          (row.profit >= 0 ? '+' : '') +
          '฿' +
          row.profit.toFixed(2) +
          '</td>' +
          '<td class="' +
          (row.margin >= 0 ? 'pos' : 'neg') +
          '">' +
          row.margin.toFixed(1) +
          '%</td>' +
          '<td>' +
          fmt(row.stock) +
          '</td>' +
          '<td class="' +
          (row.stockProfit >= 0 ? 'pos' : 'neg') +
          '">' +
          (row.stockProfit >= 0 ? '+' : '') +
          '฿' +
          row.stockProfit.toFixed(0) +
          '</td>' +
          '</tr>'
        );
      })
      .join('') +
    '</tbody><tfoot><tr><th colspan="7">รวมตามรายการที่แสดง</th><th></th>' +
    '<th class="' +
    (filteredProfit >= 0 ? 'pos' : 'neg') +
    '">฿' +
    filteredProfit.toFixed(0) +
    '</th>' +
    '</tr></tfoot></table></div>';
}

/* ========== 13 วิเคราะห์รายการซื้อเข้าร้าน ========== */
function buyAnalysisReport() {
  var summary = document.getElementById('buyAnalysisSummary');
  var list = document.getElementById('buyAnalysisList');
  if (!summary || !list) return;
  var category = val('buyAnalysisCat') || 'ALL';
  var query = (val('buyAnalysisSearch') || '').trim().toLowerCase();
  var buys = S.buys.filter(function (item) {
    if (category !== 'ALL' && item.c !== category) return false;
    var text = (item.n + ' ' + item.s).toLowerCase();
    if (query && text.indexOf(query) === -1) return false;
    return true;
  });
  var total = buys.reduce(function (sum, item) {
    return sum + item.q * item.p;
  }, 0);
  var productMap = {},
    shopMap = {};
  buys.forEach(function (item) {
    if (!productMap[item.id]) {
      productMap[item.id] = {
        name: item.n,
        unit: item.u,
        category: item.c,
        quantity: 0,
        total: 0,
        count: 0,
      };
    }
    productMap[item.id].quantity += item.q;
    productMap[item.id].total += item.q * item.p;
    productMap[item.id].count++;
    var shop = item.s || 'ไม่ระบุแผง';
    if (!shopMap[shop]) {
      shopMap[shop] = { total: 0, count: 0 };
    }
    shopMap[shop].total += item.q * item.p;
    shopMap[shop].count++;
  });
  var productRows = Object.keys(productMap)
    .map(function (id) {
      return productMap[id];
    })
    .sort(function (a, b) {
      return b.total - a.total;
    });
  var shopRows = Object.keys(shopMap)
    .map(function (name) {
      return { name: name, total: shopMap[name].total, count: shopMap[name].count };
    })
    .sort(function (a, b) {
      return b.total - a.total;
    });
  summary.innerHTML =
    '<div class="bar b">' +
    '<div style="font-size:.78rem;opacity:.85">สรุปประวัติการรับเข้าสินค้า</div>' +
    '<div class="big">฿' +
    total.toFixed(0) +
    '</div>' +
    '<div class="sub">' +
    buys.length +
    ' รายการซื้อ · ' +
    productRows.length +
    ' สินค้า · ' +
    shopRows.length +
    ' ร้าน/แผง</div>' +
    '</div>';
  if (!buys.length) {
    list.innerHTML = '<div class="emp"><i>📭</i>ยังไม่มีข้อมูลซื้อเข้าตามเงื่อนไขนี้</div>';
    return;
  }
  list.innerHTML =
    '<div class="card buy-report-card"><div class="nm">📦 สรุปตามสินค้า</div><div class="tw"><table>' +
    '<tr><th>สินค้า</th><th>จำนวนรวม</th><th>ต้นทุนรวม</th><th>เฉลี่ย/หน่วย</th></tr>' +
    productRows
      .map(function (row) {
        return (
          '<tr><td>' +
          row.name +
          '</td><td>' +
          fmt(row.quantity) +
          ' ' +
          row.unit +
          '</td><td class="neg">฿' +
          row.total.toFixed(0) +
          '</td><td>฿' +
          (row.total / row.quantity).toFixed(2) +
          '</td></tr>'
        );
      })
      .join('') +
    '</table></div></div>' +
    '<div class="card buy-report-card"><div class="nm">🏪 สรุปตามร้านหรือแผง</div><div class="tw"><table>' +
    '<tr><th>ร้าน/แผง</th><th>จำนวนบิล</th><th>ยอดซื้อรวม</th></tr>' +
    shopRows
      .map(function (row) {
        return (
          '<tr><td>' +
          row.name +
          '</td><td>' +
          row.count +
          '</td><td class="neg">฿' +
          row.total.toFixed(0) +
          '</td></tr>'
        );
      })
      .join('') +
    '</table></div></div>' +
    '<div class="card buy-report-card"><div class="nm">🧾 ประวัติรับเข้าล่าสุด</div>' +
    buys
      .slice(0, 30)
      .map(function (item) {
        return (
          '<div class="cartrow"><div class="grow"><div style="font-weight:800">' +
          item.n +
          '</div>' +
          '<div class="mini">' +
          item.q +
          ' ' +
          item.u +
          ' × ฿' +
          item.p +
          ' · ' +
          item.s +
          '</div>' +
          '<div class="mini">' +
          item.d +
          '</div></div><b class="neg">฿' +
          (item.q * item.p).toFixed(0) +
          '</b></div>'
        );
      })
      .join('') +
    '</div>';
}
