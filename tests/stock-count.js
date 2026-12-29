async () => {
  const check=(v,msg)=>{if(!v) throw Error(msg);};
  const realAlert=window.alert;
  const notices=[];
  window.alert=t=>notices.push(t);
  const rows=S.V.slice(0,3).map((v,i)=>({...v,n:'ผัก'+i,s:i+1}));
  rows.push({...S.V[3],src:'external',externalOnly:true},{...S.V[4],archived:true});
  cloudUser={id:'test-counter'};
  S.auth=1;
  const changes=[];
  refreshPurchases=async()=>{};
  cloud={
    from:()=>({select:async()=>({data:rows.map(x=>({id:x.id,kind:'vegetable',data:{...x}}))})}),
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
  check(get('Scroll').scrollWidth<=get('Scroll').clientWidth+1,'overflow');
  get('Body').querySelector('button').click();
  set(1,'0');set(2,'-1');
  check(get('Save').disabled,'invalid');
  set(2,'3.125');
  check(!changes.length && get('Progress').value===3,'draft');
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
  stockCount.close();
  window.alert=realAlert;
  return true;
}
