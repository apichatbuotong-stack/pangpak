function shopCategory(p) {
  return p.category === 'other' && /ล้างจาน|ซักผ้า|ทำความสะอาด/.test(p.title) ? 'clean' : p.category;
}
function shopPhoto(p, category = false) {
  const img = partnerNode('img', 'shop-photo');
  img.alt = '';
  img.referrerPolicy = 'no-referrer';
  if (!category) img.loading = 'lazy';
  const key = /ข้าวหอมมะลิ/.test(p.title) ? 'rice' : /ถั่วเขียวซีก/.test(p.title) ? 'beans' : shopCategory(p);
  const fallback = () => {
    img.onerror = null;
    img.src = shopArt(key);
    if (!category) img.alt = 'ภาพประกอบ';
  };
  if (p.image_url && partnerURL(p.image_url)) {
    img.onerror = fallback;
    img.src = p.image_url;
  } else fallback();
  return img;
}
function shopCatUI() {
  const cats=document.getElementById('shopCat'), stores=document.getElementById('shopStore');
  cats.replaceChildren();
  stores.replaceChildren();
  const populated = new Set(SHOP.map(shopCategory));
  const names={all:'ทั้งหมด'};
  if (SHOP.some(p=>p.featured)) names.hot='แนะนำ';
  for (const key of Object.keys(SCAT).sort((a,b)=>Number(populated.has(b))-Number(populated.has(a)))) {
    names[key]=SCAT[key];
  }
  if (!names[scf]) scf='all';
  for (const [key,label] of Object.entries(names)) {
    const button=partnerNode('button','shop-cat');
    const icon=partnerNode('span','shop-icon');
    const sample=SHOP.find(p=>shopCategory(p)===key && partnerURL(p.image_url));
    if (sample) icon.append(shopPhoto(sample,true));
    else {
      const img=partnerNode('img','');
      img.src=shopArt(key);
      img.alt='';
      icon.append(img);
    }
    button.append(icon,partnerNode('span','',label.replace(/^[^ก-๙]+ /,'')));
    button.setAttribute('aria-pressed',String(scf===key));
    button.onclick=()=>{scf=key;select(button);};
    cats.append(button);
  }
  for (const [key,store] of Object.entries({all:{n:'ทุกร้าน'},...STORES})) {
    const button=partnerNode('button','shop-store',store.n);
    button.setAttribute('aria-pressed',String(ssf===key));
    button.onclick=()=>{ssf=key;select(button);};
    stores.append(button);
  }
  function select(button) {
    const start = document.getElementById('shopFilterStart');
    const pinned = matchMedia('(max-width:600px)').matches &&
      start.getBoundingClientRect().top <= menuHeader.getBoundingClientRect().bottom + 1;
    for(const b of button.parentElement.children) b.setAttribute('aria-pressed',String(b===button));
    button.scrollIntoView({block:'nearest',inline:'nearest'});
    shopList();
    if (pinned) start.scrollIntoView({block:'start',behavior:'instant'});
  }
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
function partnerLink(p, slide = false, detail = false) {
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
  const price = value => '฿'+Number(value).toLocaleString('th-TH',{maximumFractionDigits:2});
  const current = p.price == null ? 'ดูราคาที่ร้าน' : price(p.price);
  if (detail) {
    a.className='btn shop-go';
    a.textContent='ไปซื้อที่ '+store.n+' ↗';
    return a;
  }
  if (slide) {
    const info=partnerNode('div','grow');
    info.append(partnerNode('div','aff-name',p.title),partnerNode('div','aff-note',store.n),
      partnerNode('div','aff-price',current));
    a.append(shopPhoto(p),info);
    return a;
  }
  const media=partnerNode('div','shop-media');
  media.append(shopPhoto(p));
  if (p.featured) media.append(partnerNode('span','shop-star','แนะนำ'));
  const prices=partnerNode('div','shop-prices');
  prices.append(partnerNode('strong','',current));
  if (p.price && Number(p.original_price)>Number(p.price)) {
    const percent=Math.floor(100*(p.original_price-p.price)/p.original_price);
    if (percent) prices.append(partnerNode('span','shop-sale','−'+percent+'%'));
    prices.append(partnerNode('del','',price(p.original_price)));
  }
  a.title=p.title+' · ไปซื้อที่ '+store.n;
  a.append(media,partnerNode('span','shop-title',p.title),partnerNode('span','shop-seller',store.n),prices);
  const card=partnerNode('article','shop-card');
  const plus=partnerNode('button','shop-plus','+');
  plus.setAttribute('aria-label','ดูรายละเอียด '+p.title);
  plus.setAttribute('aria-haspopup','dialog');
  plus.onclick=()=>{
    const title=partnerNode('h3','',p.title);
    title.id='shopDetailTitle';
    document.getElementById('shopDetailContent').replaceChildren(shopPhoto(p),title,prices.cloneNode(true),
      partnerNode('p','mini','สั่งซื้อและชำระเงินที่ '+store.n+' · ตรวจสอบราคาล่าสุดที่ร้านก่อนซื้อ'),
      partnerLink(p,false,true));
    document.getElementById('shopDetail').showModal();
  };
  card.append(a,plus);
  return card;
}
function shopList() {
  const box = document.getElementById('shopList');
  const query = document.getElementById('shopSearch').value.trim().toLowerCase();
  const rows = SHOP.filter(
    (p) =>
      p.title.toLowerCase().includes(query) &&
      (ssf === 'all' || p.store === ssf) &&
      (scf === 'all' || (scf === 'hot' ? p.featured : shopCategory(p) === scf)),
  );
  document.getElementById('shopCount').textContent = rows.length + ' รายการ';
  document.getElementById('partnerDisclosure').hidden = !rows.length;
  box.replaceChildren();
  box.classList.toggle('shop-grid', !!rows.length);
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
  } else if (!rows.length) {
    const reset=partnerNode('button','btn gh','ดูสินค้าทั้งหมด');
    reset.onclick=()=>{scf=ssf='all';document.getElementById('shopSearch').value='';shopCatUI();shopList();};
    box.append(partnerNode('div','emp','ไม่พบสินค้าที่ตรงกับตัวกรอง'),reset);
  }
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
