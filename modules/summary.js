/* ========== SHARED ========== */
function renderMenuHeader() {
  const header = document.getElementById('hd');
  const counts = new Map(Object.keys(MIC).map(category => [category, 0]));
  for (const menu of M) {
    counts.set(menu.c, (counts.get(menu.c) || 0) + 1);
  }
  const categories = document.createElement('span');
  categories.className = 'mcount';
  for (const [category, count] of counts) {
    if (!count) continue;
    const label = document.createElement('span');
    const number = document.createElement('b');
    number.textContent = count;
    label.append((MIC[category] || '') + ' ' + category + ' ', number);
    categories.append(label);
  }
  header.replaceChildren(today() + ' · เมนูในระบบ ' + M.length + ' รายการ', categories);
}
function badge() {
  document.getElementById('mc').textContent = S.sel.length;
  var mc = 0;
  S.sel.forEach(function (id) {
    var m = mOf(id);
    if (m) mc += menuCost(m);
  });
  document.getElementById('mcost').textContent = 'ต้นทุน ฿' + mc.toFixed(0);
  var profitBanner = document.getElementById('profitBannerSummary');
  if (profitBanner) {
    if (!S.sel.length) profitBanner.textContent = 'เลือกเมนูเพื่อดูต้นทุน รายรับ และกำไรรวม';
    else {
      var e = selectedEstimate();
      profitBanner.textContent =
        'กำไรขั้นต้นประมาณ ' + moneyBand(e.profitLo, e.profitHi, 0) + ' · ' + S.sel.length + ' เมนู';
    }
  }
  var n = Object.keys(S.cart).length;
  var d2 = document.getElementById('d2'),
    d3 = document.getElementById('d3');
  d2.style.display = S.sel.length ? 'block' : 'none';
  d2.textContent = S.sel.length;
  d3.style.display = n ? 'block' : 'none';
  d3.textContent = n;
  renderMenuHeader();
}
