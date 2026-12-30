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
