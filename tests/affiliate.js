async () => {
  const products = [], stats = [];
  let owner = true;
  cloudUser = {id:'test'};
  cloud = {
    from(name) {
      let set = name==='affiliate_links'?products:stats;
      let row, id;
      return {
        insert(values){row=values;return this},
        update(values){row=values;return this},
        select(){return this},
        eq(key,value){
          if(key==='id') id=value;
          else set=set.filter(p=>p[key]===value);
          return this;
        },
        order(){return this},
        then(ok){ok({data:set})},
        maybeSingle(){return {data:owner?cloudUser:null}},
        single(){
          if(id)Object.assign(products.find(p=>p.id===id),row);
          else products.push({...row,id:String(products.length+1)});
          return {data:{id}};
        }
      }
    },
    async rpc(name,{p_link_id}) {
      if(name!=='record_affiliate_click')throw Error(name);
      stats.push({link_id:p_link_id,clicks:1});return {};
    }
  };
  window.confirm=()=>true;
  await affRep();
  if(partnerEl('partnerPanel').hidden)throw Error('manager access');
  const submit=()=>partnerForm.onsubmit({preventDefault(){}});
  for(const key of ['s711','makro','bigc']){
    partnerFields.store.value=key;
    partnerFields.title.value='<test> '+key;
    partnerFields.url.value='https://example.invalid/'+key+'?ref=1&campaign=abc%2B22';
    partnerFields.active.checked=true;
    partnerFields.category.value=key==='bigc'?'clean':'dry';
    partnerFields.price.value='75';
    partnerFields.original_price.value='100';
    await submit();
  }
  go(5);
  await loadPartners();
  const links=document.querySelectorAll('#shopList .partner-link');
  if(links.length!==3||links[0].href!==products[0].url||links[0].querySelector('test'))throw Error('render');
  if(document.querySelectorAll('.aff-slide-item').length!==18)throw Error('sliders');
  if(links[0].textContent.includes('ประมาณ')||!links[0].textContent.includes('฿75')||!links[0].querySelector('del'))throw Error('prices');
  document.querySelector('.shop-plus').click();
  if(!partnerEl('shopDetail').open||partnerEl('shopDetailContent').querySelector('a').href!==products[0].url||stats.length)throw Error('detail');
  partnerEl('shopDetail').close();
  const filter=(id,name)=>[...partnerEl(id).children].find(x=>x.textContent===name).click();
  filter('shopCat','ทำความสะอาด');
  if(partnerEl('shopList').children.length!==1)throw Error('category');
  filter('shopCat','ทั้งหมด');
  filter('shopStore','Big C');
  if(partnerEl('shopList').children.length!==1)throw Error('store');
  partnerEl('shopSearch').value='s711';shopList();
  partnerEl('shopList').querySelector('button').click();
  if(partnerEl('shopList').children.length!==3)throw Error('reset');
  links[0].onclick=e=>e.preventDefault();
  links[0].click();
  await affRep();
  if(!partnerEl('affRep').textContent.includes('คลิกรวม 1 ครั้ง'))throw Error('stats');
  editPartner(products[0]);
  partnerFields.active.checked=false;
  await submit();
  if(SHOP.length!==2)throw Error('hide');
  owner=false;
  await affRep();
  if(!partnerEl('partnerPanel').hidden||partnerURL('javascript:alert(1)'))throw Error('access or url');
  return true;
}
