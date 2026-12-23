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
  if (!cloudUser) return;
  if (!cloudReady || cloudLoading) {
    toast('ยังไม่พร้อมซิงค์ กรุณาตรวจสอบสต๊อกอีกครั้ง');
    return;
  }
  sync.pending.add(id);
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(uploadStock, 900);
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
      if (!confirm('ไม่พบสต๊อกบนคลาวด์ ต้องการนำเข้าสินค้าจากเครื่องนี้หรือไม่?')) {
        cloudStatus('ยกเลิกการนำเข้า');
        return;
      }
      const rows = [
        ...S.V.map((data) => ({ kind: 'vegetable', data })),
        ...S.G.map((data) => ({ kind: 'grocery', data })),
      ].map((row) => ({ ...row, id: String(row.data.id), updated_by: cloudUser.id }));
      // INSERT only. Another device may already have completed initialization.
      const result = await stockTable().insert(rows).select('id,kind,data');
      if (session !== sync) return;
      if (result.error) throw result.error;
      data = result.data;
      if (data.length !== rows.length) throw Error('นำเข้าไม่ครบ');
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
  adm();
  vlist();
  cartList();
  biOpts();
  badge();
  await refreshPurchases();
}
