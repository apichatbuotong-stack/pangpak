async () => {
  const stock = {id:'ext_test',u:'กก.',c:'D',n:'ข่า',src:'external',s:0,p:0,ok:0};
  S.G.push(stock);
  if (isStoreStock(stock) || lowG(stock) || lowGCheck(stock)) throw Error('external in stock totals');
  const outside = document.getElementById('dishNewOutside');
  if (!outside.checked || !document.getElementById('dishNewIngQty').disabled) throw Error('recipe default');
  outside.click();
  if (document.getElementById('dishNewIngQty').disabled) throw Error('shop opt-in');
  outside.click();
  if (!planExternal({...S.V[0],s:0})) throw Error('missing alternative store');
  if (defaultBuyStore(stock)!=='ร้านอื่น' || isShop(stock.id)) throw Error('external routing');
  const dish={id:'test',n:'ต้ม',c:'ต้ม',bg:5,sp:40,g:[[stock.id,100,'กรัม',1000]],source:{row:2},
    unitReview:[{id:stock.id,unit:'แว่น',quantity:5,stockUnit:'กก.',raw:'ข่า 5 แว่น'}]};
  dishAdminCache=[dish];
  let saved;
  cloudUser={id:'test'};
  cloud={from:()=>({upsert:async row=>{saved=row;return {}}})};
  dishAdminRender=async()=>{};
  refreshDishes=async()=>{};
  window.alert=msg=>{throw Error(msg)};
  dishEdit(dish.id);
  const find=()=>document.querySelector('#dishIngRows [data-review] .dish-ing-ratio');
  if(find().value!=='')throw Error('fabricated ratio');
  await dishSave();
  if(saved.is_published || saved.data.unitReview.length!==1||saved.data.source.row!==2)throw Error('draft');
  dishEdit(dish.id);
  find().value='100';
  await dishSave();
  return saved.data.unitReview.length===0 && saved.data.g[1][3]===100;
}
