// Keep consumption separate from shopping. Round once per combined product.
const MIN_BAHT = 5;
function satang(value) {
  return Math.round((value + 1e-9) * 100) / 100;
}
function unitCost(item) {
  return Number(item?.bp) || Number(item?.p) || 0;
}
function quoteBuy(item, quantity, outside, cash = 0) {
  const rate = outside ? unitCost(item) : Number(pz(item));
  const requested = Number(quantity);
  if (!(requested > 0) || !Number.isFinite(requested)) return { q: 0, total: 0 };
  if (!(rate > 0)) return { q: requested, total: 0, unknown: true };
  const exact = requested * rate;
  const total = satang(Math.max(MIN_BAHT, cash || exact));
  // Preserve the requested amount in baht. Round for display only.
  const fixed = cash > 0 || exact < MIN_BAHT;
  const q = fixed ? Number((total / rate).toFixed(10)) : requested;
  return { q, total, cash: fixed ? total : 0, extra: Math.max(0, total - exact), rate };
}
function cartQuote(item, order) {
  return quoteBuy(item, order.q, externalIngredient(item), Number(order.cash) || 0);
}
function cartEntry(item, q, cash = 0) {
  const quote = quoteBuy(item, q, externalIngredient(item), cash);
  return quote.cash ? { q: quote.q, cash: quote.cash } : { q: quote.q };
}
function qtyText(item, q) {
  if (item.u === 'กก.' && q < 1) return fmt(q * 1000) + ' กรัม';
  return fmt(q) + ' ' + item.u;
}
function reservedCost(m) {
  return (m.unitReview || []).reduce((n, e) => n + Number(e.estimatedUnitCost || 0) * e.quantity, 0);
}
