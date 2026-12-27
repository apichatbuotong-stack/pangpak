async () => {
  const check = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  const item = {
    id: 'pricetest',
    n: 'พริก',
    ok: 1,
    p: 250,
    bp: 140,
    c: 'S',
    u: 'กก.',
    s: 4,
    clr: 0,
    ic: '🌶️',
  };
  S.V.push(item);
  const first = { id: 'price_a', n: 'A', c: 'ต้ม', sp: 40, bg: 5, b: [[item.id, 8, 'เม็ด', 1000]], g: [] };
  const second = { ...first, id: 'price_b', n: 'B', b: [[item.id, 12, 'เม็ด', 1000]] };
  M.push(first, second);
  S.sel = [first.id, second.id];
  S.cart = {};
  S.done = [];
  S.hid = [];
  S.scale = 1;
  S.buyq = {};
  check(satang(selectedEstimate().cost) === 2.8, 'recipe cost');
  check(
    menuCost({ ...first, b: [], unitReview: [{ quantity: 1, estimatedUnitCost: 0.2 }] }) === 0.2,
    'salt',
  );
  check(needMap()[item.id] === 0.02, 'aggregate');
  go(2);
  toCart();
  check(S.cart[item.id].q === 0.02, 'single minimum');
  S.cart = {};
  S.done = [item.id];
  toCart();
  check(!S.cart[item.id], 'skip checked');
  S.done = [];
  S.sel = [first.id];
  toCart();
  check(S.cart[item.id].q === 0.02, 'minimum converted quantity');
  moneyAdd(item.id, 5);
  check(S.cart[item.id].cash === 5 && qtyText(item, S.cart[item.id].q) === '20 กรัม', '5 baht');
  moneyAdd(item.id, 1);
  check(S.cart[item.id].cash === 5, 'invalid minimum');
  item.p = 70;
  const changed = cartQuote(item, S.cart[item.id]);
  check(changed.total === 5 && satang(changed.q * 70) === 5, 'preserve money on price change');
  item.p = 250;
  let rpc, body;
  cloudUser = null;
  publicCatalogReady = true;
  cloud = {
    rpc: async (name, args) => {
      rpc = args;
      return { error: null };
    },
  };
  refreshPublicCatalog = async () => true;
  sendLine = (msg) => (body = msg);
  document.getElementById('orderBuyerName').value = 'test';
  await toLine();
  check(
    rpc.p_items[0].quantity === 0.02 && body.includes('20 กรัม') && body.includes('฿5.00'),
    'checkout',
  );
  return true;
};
