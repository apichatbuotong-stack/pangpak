import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = (path) => readFileSync(path, 'utf8');
let rows = [],
  writes = 0,
  insertions = 0,
  alerts = 0,
  stored;
const noop = () => {};
function device() {
  const ctx = vm.createContext({
    cloudUser: { id: 'test' },
    cloudLoading: false,
    cloudReady: false,
    cloudTimer: null,
    cloud: {
      from(table) {
        assert.equal(table, 'stock_items');
        return {
          select: () => ({ data: structuredClone(rows) }),
          insert(batch) {
            insertions++;
            rows = structuredClone(batch);
            return this;
          },
          update(change) {
            const filters = {};
            return {
              eq(k, v) {
                filters[k] = v;
                return this;
              },
              select() {
                const row = rows.find(
                  (r) =>
                    r.id === filters.id &&
                    JSON.stringify(r.data) === filters.data,
                );
                if (row) {
                  writes++;
                  row.data = structuredClone(change.data);
                }
                return { data: row ? [{ id: row.id }] : [] };
              },
            };
          },
        };
      },
    },
    S: {
      V: [
        { id: 'a', s: 10 },
        { id: 'b', s: 12 },
      ],
      G: [],
      buys: [],
    },
    LS: 'test',
    unreadableState: false,
    localStorage: {
      setItem(k, v) {
        stored = JSON.parse(v);
      },
    },
    setTimeout: noop,
    clearTimeout: noop,
    toast: noop,
    cloudStatus: noop,
    alert: () => alerts++,
    confirm: () => true,
    acat: noop,
    adm: noop,
    vlist: noop,
    cartList: noop,
    biOpts: noop,
    badge: noop,
    refreshPurchases: noop,
    console: { warn: noop },
  });
  vm.runInContext(
    read('js/storage.js').split('(function migrate')[0] +
      '\nfunction itm(id){return S.V.find(x=>x.id===id)}\n' +
      read('services/stock.js'),
    ctx,
  );
  return ctx;
}
const a = device(),
  b = device();
await a.refreshCloud();
await b.refreshCloud();
assert.equal(insertions, 1);
a.S.cart = { a: { q: 1 } };
a.save();
await a.uploadStock();
assert.equal(writes, 0);
a.S.V[0].s = 8;
a.saveStock('a');
await a.uploadStock();
assert.equal(writes, 1);
b.S.V[1].s = 5;
b.saveStock('b');
await b.uploadStock();
b.S.V[0].s = 6;
b.saveStock('a');
await b.uploadStock();
assert.deepEqual(
  rows.map((r) => r.data.s),
  [8, 5],
);
assert.equal(alerts, 1);
assert.equal(b.cloudReady, false);
a.S.buys = [
  { ph: 'data:image/jpeg;base64,test' },
  { ph: 'https://signed', cloudId: 'x', photo_path: 'receipt' },
];
a.save();
assert.equal(stored.buys[1].ph, 0);
assert.equal(stored.buys[0].ph, a.S.buys[0].ph);
a.localStorage.setItem = () => {
  throw Error('quota');
};
assert.equal(a.save(), false);
assert.equal(a.S.buys[0].ph, 'data:image/jpeg;base64,test');
const c = device();
c.cloud.from = () => ({ select: () => ({ error: Error('offline') }) });
await c.refreshCloud();
assert.equal(c.cloudReady, false);
assert.equal(c.cloudLoading, false);
console.log(
  'PASS: first import, local cart, independent edits, stale write, receipts, quota, offline',
);
