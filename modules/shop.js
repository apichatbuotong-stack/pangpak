/* ========== 5 ร้านค้า ========== */
function shopCatUI() {
  var h =
    '<div class="chip ' +
    (scf === 'all' ? 'on' : '') +
    '" onclick="scf=\'all\';shopCatUI();shopList()">ทั้งหมด</div>' +
    '<div class="chip gold ' +
    (scf === 'hot' ? 'on' : '') +
    '" onclick="scf=\'hot\';shopCatUI();shopList()">⭐ แนะนำ</div>';
  Object.keys(SCAT).forEach(function (k) {
    h +=
      '<div class="chip ' +
      (scf === k ? 'on' : '') +
      '" onclick="scf=\'' +
      k +
      '\';shopCatUI();shopList()">' +
      SCAT[k] +
      '</div>';
  });
  document.getElementById('shopCat').innerHTML = h;
  var s =
    '<div class="chip ' +
    (ssf === 'all' ? 'on' : '') +
    '" onclick="ssf=\'all\';shopCatUI();shopList()">ทุกร้าน</div>';
  Object.keys(STORES).forEach(function (k) {
    s +=
      '<div class="chip ' +
      (ssf === k ? 'on' : '') +
      '" onclick="ssf=\'' +
      k +
      '\';shopCatUI();shopList()">' +
      STORES[k].ic +
      ' ' +
      STORES[k].n +
      '</div>';
  });
  document.getElementById('shopStore').innerHTML = s;
}
function partnerNode(tag, cls, label) {
  const el = document.createElement(tag);
  el.className = cls;
  if (label != null) el.textContent = label;
  return el;
}
function partnerURL(raw) {
  try {
    const url = new URL(raw);
    if (
      !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}([/?#]|$)/i.test(raw) ||
      /[\s\\]/.test(raw) ||
      url.username ||
      url.password ||
      url.protocol !== 'https:'
    )
      return null;
    return url;
  } catch {
    return null;
  }
}
function partnerLink(p, slide = false) {
  const store = STORES[p.store];
  const a = partnerNode('a', slide ? 'aff-slide-item' : 'partner-link');
  a.href = p.url;
  a.target = '_blank';
  a.rel = 'noopener sponsored';
  a.addEventListener('click', () => {
    if (cloud)
      cloud.rpc('record_affiliate_click', { p_link_id: p.id }).then(({ error }) => {
        if (error) console.warn(error.message);
      }, console.warn);
  });
  const info = partnerNode('div', 'grow');
  info.append(
    partnerNode('div', slide ? 'aff-name' : 'nm', p.title),
    partnerNode('div', slide ? 'aff-note' : 'mini', store.n + ' · ' + new URL(p.url).hostname),
    partnerNode(
      'div',
      'aff-price',
      p.price == null ? 'ดูราคาที่ร้าน' : 'ประมาณ ฿' + Number(p.price).toLocaleString('th-TH'),
    ),
  );
  a.append(partnerNode('span', 'aff-icon', store.ic), info);
  if (!slide) a.append(partnerNode('span', 'btn b sm', 'ไปซื้อ ↗'));
  return a;
}
function shopList() {
  const box = document.getElementById('shopList');
  const rows = SHOP.filter(
    (p) =>
      (ssf === 'all' || p.store === ssf) &&
      (scf === 'all' || (scf === 'hot' ? p.featured : p.category === scf)),
  );
  document.getElementById('shopCount').textContent = rows.length + ' รายการ';
  document.getElementById('partnerDisclosure').hidden = !rows.length;
  box.replaceChildren();
  if (!SHOP.length) {
    box.append(partnerNode('p', 'card', 'ยังไม่มีสินค้าพันธมิตร ลิงก์ด้านล่างเปิดหน้าร้านทั่วไป'));
    for (const [key, store] of Object.entries(STORES)) {
      if (ssf !== 'all' && ssf !== key) continue;
      const link = partnerNode('a', 'btn gh', store.ic + ' ' + store.n + ' ↗');
      link.href = store.u;
      link.target = '_blank';
      link.rel = 'noopener';
      box.append(link);
    }
  } else if (!rows.length) box.append(partnerNode('div', 'emp', 'ไม่พบสินค้าในหมวดนี้'));
  else rows.forEach((p) => box.append(partnerLink(p)));
}
const affTimers = new Map();
function renderAffSliders() {
  document.querySelectorAll('.aff-slide').forEach((sl) => {
    clearInterval(affTimers.get(sl));
    sl.closest('.aff-slide-wrap').hidden = !SHOP.length;
    sl.replaceChildren(...SHOP.slice(0, 10).map((p) => partnerLink(p, true)));
    if (sl.children.length > 1) {
      let pos = 0;
      affTimers.set(
        sl,
        setInterval(() => {
          if (!sl.offsetWidth || sl.matches(':hover,:focus-within')) return;
          pos = (pos + 1) % sl.children.length;
          sl.scrollTo({ left: (pos * sl.scrollWidth) / sl.children.length, behavior: 'smooth' });
        }, 4000),
      );
    }
  });
}
