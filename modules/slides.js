// Compare like-for-like ingredient costs per bag. Missing catalog prices
// must not make a partially priced recipe look cheaper than a complete one.
const LOW_COST_LIMIT=22;
function dishUnitCost(m) {
  const lines=bomOf(m);
  const complete=lines.length && lines.every(p=>ingredientCost(p)>0) &&
    (m.unitReview||[]).every(p=>Number(p.estimatedUnitCost)>0);
  const cost=complete ? menuCost(m)/yieldMin(m) : Number(m.ingredientCostPerBag);
  return cost>0 && Number.isFinite(cost) ? cost : Infinity;
}
function dishCover(m, lazy = false) {
  const box=document.createElement('span');
  box.className='dish-cover';
  box.textContent=MIC[m.c] || m.ic || '🍽️';
  const video=typeof dishYouTubeId==='function' && dishYouTubeId(m.yt);
  const sources=[m.img,video && 'https://i.ytimg.com/vi/'+video+'/mqdefault.jpg'].filter(Boolean);
  if (sources.length) {
    const img=new Image();
    img.alt='';
    if (lazy) img.loading='lazy';
    img.decoding='async';
    img.referrerPolicy='no-referrer';
    img.onerror=()=>{ if(sources.length) img.src=sources.shift(); else img.remove(); };
    img.src=sources.shift();
    box.append(img);
  }
  return box;
}
function renderSlides(menus,costs) {
  const slider=document.getElementById('slider');
  const picks=menus.map(m=>({m,cost:costs.get(m)})).filter(p=>p.cost<=LOW_COST_LIMIT)
    .sort((a,b)=>a.cost-b.cost).slice(0,8);
  document.getElementById('dishDeals').hidden=!picks.length;
  const key=JSON.stringify(picks.map(({m,cost})=>[m.id,m.n,m.img,m.yt,m.c,m.sp,cost]));
  if (slider.dataset.key!==key) {
    slider.dataset.key=key;
    slider.replaceChildren();
    slider.scrollLeft=0;
    for(const {m,cost} of picks) {
      const card=document.createElement('article');
      const open=document.createElement('button');
      open.className='dish-open';
      open.onclick=()=>recOpen(m.id);
      const title=document.createElement('b');
      title.textContent=m.n;
      const price=document.createElement('span');
      price.className='dish-rate';
      price.textContent='฿'+Number(cost.toFixed(2)).toLocaleString('th-TH')+' / ถุง';
      const meta=document.createElement('small');
      meta.textContent=m.c+(m.sp>0?' · ขาย ฿'+Number(m.sp):'');
      open.append(dishCover(m),title,meta,price);
      const add=document.createElement('button');
      add.className='dish-add';
      add.onclick=()=>tog(m.id);
      add.setAttribute('aria-label','เลือก '+m.n);
      card.append(open,add);
      slider.append(card);
    }
  }
  for(const [i,button] of slider.querySelectorAll('.dish-add').entries()) {
    const selected=inSel(picks[i].m.id);
    button.setAttribute('aria-pressed',String(selected));
    button.textContent=selected?'✓':'+';
  }
}
function updDots(id, ix) {
  var d = document.getElementById(id);
  if (!d) return;
  for (var i = 0; i < d.children.length; i++) d.children[i].className = i === ix ? 'on' : '';
}
var vIds = [],
  vT = null,
  vIdx = 0;
function vslidePick() {
  var sc = S.V.filter(function (x) {
    return x.ok === 1;
  })
    .map(function (x) {
      var s = Math.random() * 10;
      if (x.clr > 0) s += 60;
      if (x.pd) s += 45;
      if (x.c === 'L') s += 25;
      if (x.t === -1) s += 12;
      return { x: x, s: s };
    })
    .sort(function (a, b) {
      return b.s - a.s;
    });
  vIds = sc.slice(0, 5).map(function (o) {
    return o.x.id;
  });
}
function vslideRender() {
  var sl = document.getElementById('vslider'),
    dt = document.getElementById('vdots');
  if (!sl) return;
  sl.innerHTML = vIds
    .map(function (id) {
      var x = v(id);
      if (!x) return '';
      var bd =
        x.clr > 0
          ? '💸 ลด ' + Math.round((1 - x.clr / x.p) * 100) + '%'
          : x.pd
            ? '⬇️ ถูกลง'
            : x.c === 'L'
              ? '🌿 ผักพื้นบ้าน'
              : '⭐ แนะนำ';
      var q = S.cart[id] ? S.cart[id].q : 0;
      var pr =
        x.clr > 0
          ? '<span style="text-decoration:line-through;opacity:.7">฿' +
            x.p +
            '</span> <b>฿' +
            x.clr +
            '</b>'
          : '<b>฿' + x.p + '</b>';
      return (
        '<div class="slide sl-' +
        x.c +
        '"><span class="slbadge">' +
        bd +
        '</span>' +
        '<div class="slic">' +
        (x.ic || '🥬') +
        '</div>' +
        '<div class="sltx"><div class="t1">' +
        x.n +
        '</div>' +
        '<div class="t2">' +
        pr +
        ' /' +
        x.u +
        ' · มีอยู่ ' +
        fmt(x.s) +
        ' ' +
        x.u +
        '</div>' +
        '<div class="t2">' +
        (q > 0 ? '🛒 ในตะกร้า ' + fmt(q) : 'แตะปุ่มเพื่อเพิ่ม') +
        '</div></div>' +
        '<button class="slbtn" onclick="event.stopPropagation();qc(\'' +
        id +
        '\',1);vslideRender()">+ ใส่ตะกร้า</button></div>'
      );
    })
    .join('');
  dt.innerHTML = vIds
    .map(function (_, i) {
      return '<i class="' + (i === 0 ? 'on' : '') + '"></i>';
    })
    .join('');
  vIdx = 0;
  sl.onscroll = function () {
    var w = sl.scrollWidth / vIds.length,
      i = Math.round(sl.scrollLeft / w);
    if (i !== vIdx && i >= 0 && i < vIds.length) {
      vIdx = i;
      updDots('vdots', i);
    }
  };
}
function startVSlide() {
  stopVSlide();
  vT = setInterval(function () {
    var sl = document.getElementById('vslider');
    if (!sl || !vIds.length) return;
    vIdx = (vIdx + 1) % vIds.length;
    sl.scrollTo({ left: vIdx * (sl.scrollWidth / vIds.length), behavior: 'smooth' });
    updDots('vdots', vIdx);
  }, 4600);
}
function stopVSlide() {
  if (vT) {
    clearInterval(vT);
    vT = null;
  }
}
function refreshVSlides() {
  vslidePick();
  vslideRender();
  toast('🔄 สุ่มใหม่แล้ว');
}
