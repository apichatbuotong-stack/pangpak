async () => {
  const calls = [];
  const item = {...S.V[0], s: 12, ok: 1};
  const rows = () => [{id:item.id,kind:'vegetable',data:{...item}}];
  sendLine = () => calls.push('share');
  refreshPurchases = async () => {};
  cloud = {
    auth:{signInWithPassword:async () => {calls.push('login');return {}}},
    from(table){
      if (!['stock_items','store_catalog'].includes(table)) throw Error(table);
      return {select:async()=>({data:rows()}),update(change){
        let conditions={};
        return {eq(k,v){conditions[k]=v;return this},select(){
          if(conditions.id!==item.id || conditions.data!==JSON.stringify(item)) return {data:[]};
          Object.assign(item,change.data);
          calls.push('update');return {data:[{id:item.id}]};
        }};
      }};
    },
    async rpc(name,args){
      calls.push(name);
      if(name==='adjust_stock_quantity')item.s=args.p_new_quantity;
      if(name==='place_stock_order'&&!args.p_items[0].quantity)throw Error('missing order');
      return {};
    }
  };
  await refreshPublicCatalog();
  S.cart={[item.id]:{q:1}};
  S.linePick={[item.id]:1};
  document.getElementById('orderBuyerName').value='test';
  await toLine();
  const login=cloudLogin();
  const form=document.querySelector('dialog[open] form[method="dialog"]');
  form.elements.email.value='test@example.invalid';
  form.elements.password.value='test-only';
  form.requestSubmit(form.querySelector('button'));
  await login;
  cloudUser={id:'test'};
  await refreshCloud();
  qc(item.id,1);
  await setF(item.id,'s',10,'test');
  await setF(item.id,'p',item.p+1);
  await new Promise(resolve=>setTimeout(resolve,10));
  return calls;
}
