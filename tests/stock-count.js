async () => {
  const check=(v,msg)=>{if(!v) throw Error(msg);};
  const realAlert=window.alert;
  const notices=[];
  window.alert=t=>notices.push(t);
  const rows=S.V.slice(0,3).map((v,i)=>({...v,n:'ผัก'+i,s:i+1}));
  rows.push({...S.V[3],n:'ทดสอบ (ร้านอื่น)',c:'D',src:'external',externalOnly:true,ok:0,p:0},{...S.V[4],n:'ผักที่เลิกขาย',archived:true,ok:0});
  cloudUser={id:'test-counter'};
  S.auth=1;
  const changes=[];
  refreshPurchases=async()=>{};
  cloud={
    from:()=>({
      update:patch=>{
        const where={};
        return {
          eq(k,v){where[k]=v;return this;},
          async select(){
            const row=rows.find(r=>String(r.id)===where.id);
            if(where.updated_by!==cloudUser.id || where.data!==JSON.stringify(row))return {data:[]};
            Object.assign(row,patch.data);
            return {data:[{id:row.id}]};
          }
        };
      },
      select:async()=>({data:rows.map(x=>({id:x.id,kind:x.externalOnly?'grocery':'vegetable',data:{...x}}))})}),
    rpc:async(name,{p_counts})=>{
      check(name==='apply_stock_count','wrong procedure');
      changes.push(p_counts);
      for(const x of p_counts)rows.find(r=>r.id===x.id).s=x.actual;
      return {data:p_counts.length};
    }
  };
  const get=id=>document.getElementById('count'+id);
  const list=()=>[...get('Body').querySelectorAll('input')];
  const set=(i,n)=>{const input=list()[i];input.value=n;input.oninput();};
  localStorage.removeItem('pangpak-count-v1-test-counter');
  go(6);
  await stockCount.open();
  check(list().length===3,'scope');
  const info=document.getElementById('stockInfo'), form=document.getElementById('stockInfoForm');
  const ext=rows[3], old={...ext};
  const submitInfo=()=>form.onsubmit({preventDefault(){}});
  const promptBefore=window.prompt;
  window.prompt=()=>{throw Error('blocking prompt');};
  editStockInfo(ext.id);
  check(info.open && form.elements.product.value===ext.n && info.scrollWidth<=info.clientWidth+1,'edit form');
  form.elements.product.value='เปลี่ยน';
  document.getElementById('stockInfoCancel').click();
  check(!info.open && itm(ext.id).n===old.n,'cancel rename');
  editStockInfo(ext.id);
  form.elements.product.value=rows[0].n;
  await submitInfo();
  check(info.open && ext.n===old.n,'duplicate name');
  form.elements.product.value='ทดสอบ';
  await submitInfo();
  check(!info.open && JSON.stringify(ext)===JSON.stringify({...old,n:'ทดสอบ'}) && !isShop(ext.id),'rename external');
  editStockInfo(ext.id);
  form.elements.unit.value='กำใหม่';
  ext.bp=12345;
  await submitInfo();
  check(info.open && ext.bp===12345 && itm(ext.id).u===old.u,'stale edit');
  document.getElementById('stockInfoCancel').click();
  window.prompt=promptBefore;
  stockCount.close();
  await stockCount.open();
  check(get('Scroll').scrollWidth<=get('Scroll').clientWidth+1,'overflow');
  get('Body').querySelector('td:last-child button').click();
  set(1,'0');set(2,'-1');
  check(get('Save').disabled,'invalid');
  set(2,'3.125');
  check(!changes.length && get('Progress').value===3,'draft');
  const edit=()=>get('Body').querySelector('.count-category').click();
  const move=async c=>{
    edit();
    check(get('Apply').disabled && get('Editor').scrollWidth<=get('Editor').clientWidth+1,'category dialog');
    get('Choice').value=c;
    get('Choice').onchange();
    await get('EditForm').onsubmit({preventDefault(){}});
    check(!get('Editor').open,'category saved');
  };
  edit();get('Cancel').click();
  await move('L');
  check(rows[0].c==='L' && list()[2].value==='3.125','category preserves draft');
  get('Close').click();
  await stockCount.open();
  check(list()[1].value==='0','restore');
  get('Filters').querySelector('[data-filter=diff]').click();
  check(list().length===2,'diff');
  await get('Save').onclick();
  check(!changes.length && !list().length,'review');
  await get('Save').onclick();
  check(changes.length===1 && changes[0].length===2 && rows[1].s===0 && rows[2].s===3.125,'submit');
  get('Close').click();
  rows[0].s=5;
  await stockCount.open();
  check(get('Body').querySelector('[data-status=stale]') && get('Save').disabled,'stale');
  set(0,'');set(0,'5');
  get('Scope').value='all';get('Scope').onchange();
  check(list().length===3 && get('Body').rows.length===5,'read only');
  const field=id=>document.getElementById('offer'+id);
  const offerButton=()=>get('Body').querySelector('.count-offer');
  const scope=value=>{get('Scope').value=value;get('Scope').onchange();};
  const calls=[];
  cloud.rpc=async (name,args)=>{
    check(name==='offer_stock_item','offer procedure');
    calls.push(args);
    const item=rows.find(x=>x.id===args.p_item_id);
    Object.assign(item,{n:item.n.replace(' (ร้านอื่น)',''),s:args.p_quantity,c:args.p_category,
      bp:args.p_cost,p:args.p_price,src:'market',ok:1,externalOnly:false,archived:false});
    return {data:item.id};
  };
  scope('archived');
  rows[4].s=88;
  await move('S');
  check(rows[4].s===88 && rows[4].archived && get('Info').textContent.includes('บันทึกไม่ได้'),'conflict');
  await move('S');
  check(rows[4].archived && rows[4].c==='S','still archived');
  scope('outside');
  get('Cat').value='D';get('Cat').onchange();
  const previous={...rows[3]};
  await move('G');
  check(!offerButton() && get('Cat').value==='D','moved out of filter');
  check(JSON.stringify(rows[3])===JSON.stringify({...previous,c:'G'}),'only category changed');
  get('Cat').value='';get('Cat').onchange();
  offerButton().click();
  check(field('Cat').value==='G','offer uses category');
  check(field('Dialog').open && !field('Qty').value,'no stale quantity');
  check(!field('Form').checkValidity(),'quantity required');
  field('Cancel').click();
  check(!calls.length && !field('Dialog').open,'cancel');
  for (const group of ['outside','archived']) {
    scope(group);
    const item=group==='outside'?rows[3]:rows[4];
    const oldName=item.n;
    get('Search').value=oldName;
    get('Search').oninput();
    offerButton().click();
    check(field('Dialog').scrollWidth<=field('Dialog').clientWidth+1,'popup width');
    field('Qty').value='1.25';
    field('Price').value='0';
    field('Cost').value='10';
    check(!field('Form').checkValidity(),'zero price');
    field('Price').value='30';
    check(field('Form').checkValidity() && !field('Submit').disabled,'valid offer');
    await field('Form').onsubmit({preventDefault(){}});
    check(!field('Dialog').open && get('Scope').value===group && get('Search').value===oldName,'return to table');
    check(item.s===1.25 && item.p===30 && item.ok===1 && !item.archived,'reopened');
    check(isShop(item.id) && !planExternal(itm(item.id)) && defaultBuyStore(itm(item.id))==='แผงผักตลาดศรีเมือง','checkout route');
    get('Search').value='';
  }
  scope('shop');
  check(calls.length===2 && list().length===5 && get('Progress').value===5,'draft preserved');
  stockCount.close();
  window.alert=realAlert;
  return true;
}
