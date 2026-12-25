window.stockCloudReady = true;
function stockRows() {
  return [
    ...S.V.map((x) => ({ id: String(x.id), kind: 'vegetable', data: x, updated_by: cloudUser.id })),
    ...S.G.map((x) => ({ id: String(x.id), kind: 'grocery', data: x, updated_by: cloudUser.id })),
  ];
}
async function uploadStock() {
  if (!cloud || !cloudUser || !cloudReady || cloudLoading) return;
  const rows = stockRows();
  if (!rows.length) return;
  cloudStatus('☁️ กำลังบันทึกสต๊อก...');
  const { error } = await cloud.from('stock_items').upsert(rows, { onConflict: 'id' });
  if (error) {
    cloudStatus('⚠️ บันทึกไม่สำเร็จ: ' + error.message);
    toast('⚠️ ซิงค์สต๊อกไม่สำเร็จ');
    return;
  }
  cloudStatus('☁️ บันทึกสต๊อกแล้ว: ' + cloudUser.email);
}
function scheduleCloudSave() {
  if (!cloudReady || !cloudUser || cloudLoading) return;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(uploadStock, 900);
}
let publicCatalogTimer = null,
  publicCatalogReady = false;
async function refreshPublicCatalog() {
  if (!cloud || cloudUser) {
    publicCatalogReady = false;
    return false;
  }
  publicCatalogReady = false;
  const { data, error } = await cloud.from('store_catalog').select('id,kind,data');
  if (error) {
    cloudStatus('⚠️ โหลดสินค้าสาธารณะไม่สำเร็จ: ' + error.message);
    return false;
  }
  const rows = Array.isArray(data) ? data : [];
  // Replace the cached catalog even when the store has zero active products.
  // This prevents an old local stock snapshot from appearing orderable.
  S.V = rows.filter((r) => r.kind === 'vegetable').map((r) => r.data);
  S.G = rows.filter((r) => r.kind === 'grocery').map((r) => r.data);
  localStorage.setItem(LS, JSON.stringify({ ...S, auth: 0 }));
  try {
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
async function refreshCloud() {
  if (!cloud || !cloudUser) return;
  clearTimeout(cloudTimer);
  cloudReady = false;
  cloudLoading = true;
  cloudStatus('☁️ กำลังโหลดข้อมูล...');
  try {
    const { data, error } = await cloud.from('stock_items').select('id,kind,data');
    if (error) throw error;
    if (data.length) {
      const veg = data.filter((r) => r.kind === 'vegetable').map((r) => r.data);
      const gro = data.filter((r) => r.kind === 'grocery').map((r) => r.data);
      S.V = veg;
      S.G = gro;
      localStorage.setItem(LS, JSON.stringify({ ...S, auth: 0 }));
      cloudStatus('☁️ โหลดสต๊อกแล้ว ' + data.length + ' รายการ: ' + cloudUser.email);
    } else {
      cloudStatus('☁️ สต๊อกบนคลาวด์ว่าง กำลังนำเข้าข้อมูลในเครื่อง...');
      cloudReady = true;
      await uploadStock();
    }
    try {
      acat();
      adm();
      vlist();
      cartList();
      biOpts();
      badge();
    } catch (e) {
      console.warn(e);
    }
    toast('☁️ สต๊อกพร้อมใช้งาน');
    await refreshPurchases();
  } catch (e) {
    cloudStatus('⚠️ โหลดข้อมูลไม่สำเร็จ: ' + e.message);
    toast('⚠️ โหลดสต๊อกไม่สำเร็จ');
    return;
  } finally {
    cloudLoading = false;
    cloudReady = true;
  }
}
