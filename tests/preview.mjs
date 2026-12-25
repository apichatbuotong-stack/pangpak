import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const requests = [];
const ctx = vm.createContext({
  URL, CLOUD_URL: 'https://example.invalid',
  fetch: async input => requests.push(input),
  toast: () => {},
});
for (const file of ['services/preview.js','modules/checkout.js']) {
  vm.runInContext(readFileSync(file,'utf8'),ctx);
}
assert.equal(vm.runInContext('previewOnly',ctx),false);
const base = ctx.CLOUD_URL + '/rest/v1/';
await ctx.publicRead(base+'store_catalog?select=id');
await ctx.publicRead(base+'dishes');
await assert.rejects(ctx.publicRead(base+'store_catalog',{method:'POST'}));
await assert.rejects(ctx.publicRead(base+'stock_items'));
await assert.rejects(ctx.publicRead(base+'rpc/place_stock_order',{method:'POST'}));
await assert.rejects(ctx.publicRead('https://other.invalid/rest/v1/dishes'));
vm.runInContext('const cloud=null',ctx);
await ctx.toLine();
assert.equal(requests.length,2);
console.log('Live mode enabled, fallback read-only filter and offline checkout verified');
