// Compare the previous JSONB value in the same UPDATE that changes it.
// Keep one queue per session so a delayed response cannot change another user's state.
const stockTable = () => cloud.from('stock_items');
function newSync() {
  return { original: new Map(), pending: new Set(), busy: false };
}
let sync = newSync();
function resetStockSync() {
  clearTimeout(cloudTimer);
  sync = newSync();
  cloudReady = cloudLoading = false;
}
function rememberStock(item) {
  sync.original.set(item.id, JSON.stringify(item));
}
function saveStock(id) {
  save();
  if (!cloudUser || previewOnly) return;
  if (!cloudReady || cloudLoading) {
    toast('ยังไม่พร้อมซิงค์ กรุณาตรวจสอบสต๊อกอีกครั้ง');
    return;
  }
  sync.pending.add(id);
  clearTimeout(cloudTimer);
  void uploadStock();
}
async function uploadStock() {
  const session = sync;
  if (!cloudReady || session.busy || !cloudUser) return;
  session.busy = true;
  try {
    while (session === sync && session.pending.size) {
      const id = session.pending.values().next().value;
      const before = session.original.get(id);
      const item = itm(id);
      if (!before || !item) throw Error('ไม่พบข้อมูลตั้งต้น');
      const next = JSON.stringify(item);
      session.pending.delete(id);
      if (next === before) continue;
      cloudStatus('กำลังบันทึก ' + item.n);
      const { data, error } = await stockTable()
        .update({ data: JSON.parse(next), updated_by: cloudUser.id })
        .eq('id', String(id))
        .eq('data', before)
        .select('id');
      if (session !== sync) return;
      if (error) throw error;
      if (data?.length !== 1) throw Error('สต๊อก ' + item.n + ' เปลี่ยนจากเครื่องอื่นหรือไม่มีสิทธิ์');
      session.original.set(id, next);
    }
    if (session === sync) cloudStatus('บันทึกสต๊อกแล้ว');
  } catch (error) {
    if (session !== sync) return;
    cloudReady = false;
    cloudStatus('ไม่ได้ซิงค์: ' + error.message);
    alert('ยังไม่ได้ซิงค์สต๊อก: ' + error.message + ' กรุณาส่งออกข้อมูลก่อนโหลดสต๊อกล่าสุดและตรวจยอด อย่าบันทึกใบซื้อซ้ำ');
  } finally {
    session.busy = false;
  }
}
async function refreshCloud(manual = false) {
  if (!cloudUser || cloudLoading) return;
  if (sync.busy || (sync.pending.size && cloudReady)) {
    toast('กรุณารอการบันทึก');
    return;
  }
  if (manual && !cloudReady && !confirm('โหลดข้อมูลคลาวด์ทับสต๊อกในเครื่องหรือไม่?')) return;
  resetStockSync();
  const session = sync;
  cloudLoading = true;
  try {
    cloudStatus('กำลังโหลดสต๊อก...');
    let { data, error } = await stockTable().select('id,kind,data');
    if (session !== sync) return;
    if (error) throw error;
    if (!data.length) {
      cloudStatus('บัญชีนี้ไม่มีสต๊อกของร้าน กำลังโหลดสินค้าสาธารณะ');
      await refreshPublicCatalog(true);
      return;
    }
    if (
      data.some(
        (r) =>
          !r.data || String(r.data.id) !== String(r.id) || !['vegetable', 'grocery'].includes(r.kind),
      )
    )
      throw Error('รูปแบบสต๊อกไม่ถูกต้อง');
    S.V = data.filter((r) => r.kind === 'vegetable').map((r) => r.data);
    S.G = data.filter((r) => r.kind === 'grocery').map((r) => r.data);
    data.forEach((row) => rememberStock(row.data));
    save();
    cloudReady = true;
    cloudStatus('โหลดสต๊อกแล้ว ' + data.length + ' รายการ');
  } catch (error) {
    if (session === sync) cloudStatus('โหลดสต๊อกไม่สำเร็จ: ' + error.message);
    return;
  } finally {
    if (session === sync) cloudLoading = false;
  }
  acat();
  if (onPage(1)) mlist();
  adm();
  vlist();
  cartList();
  biOpts();
  badge();
  await refreshPurchases();
  return session === sync && cloudReady;
}

function stockBusy() {
  return cloudLoading || sync.busy || (cloudReady && sync.pending.size > 0);
}
let publicCatalogTimer = null,
  publicCatalogReady = false;
async function refreshPublicCatalog(allowBuyer = false) {
  const session = sync;
  if (!cloud || (cloudUser && !allowBuyer)) {
    publicCatalogReady = false;
    return false;
  }
  const { data, error } = await cloud.from('store_catalog').select('id,kind,data');
  if (session !== sync) return false;
  if (error) {
    publicCatalogReady = false;
    cloudStatus('⚠️ โหลดสินค้าสาธารณะไม่สำเร็จ: ' + error.message);
    return false;
  }
  const rows = Array.isArray(data) ? data : [];
  const previousMenuPrices = JSON.stringify([S.V,S.G]);
  // Replace the cached catalog even when the store has zero active products.
  // This prevents an old local stock snapshot from appearing orderable.
  S.V = rows.filter((r) => r.kind === 'vegetable').map((r) => r.data);
  S.G = rows.filter((r) => r.kind === 'grocery').map((r) => r.data);
  for (const [id,n,u,estimate] of recipeSubstitutes) {
    if (!itm(id)) S.G.push({id,n,u,estimate,src:'external',archived:true,ok:0,p:0,s:0,c:'D'});
  }
  localStorage.setItem(LS, JSON.stringify({ ...S, auth: 0 }));
  try {
    if (onPage(2) && previousMenuPrices !== JSON.stringify([S.V,S.G])) bom();
    if (onPage(1) && previousMenuPrices !== JSON.stringify([S.V,S.G])) mlist();
    adm();
    vlist();
    cartList();
    badge();
  } catch (e) {
    console.warn(e);
  }
  publicCatalogReady = true;
  cloudStatus('☁️ สต๊อกล่าสุดสำหรับลูกค้า ' + rows.length + ' รายการ');
  return true;
}
function startPublicCatalogRefresh() {
  if (publicCatalogTimer) clearInterval(publicCatalogTimer);
  refreshPublicCatalog();
  publicCatalogTimer = setInterval(refreshPublicCatalog, 30000);
}
