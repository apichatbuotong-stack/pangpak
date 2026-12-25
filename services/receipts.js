const PURCHASE_BUCKET = 'purchase-receipts';
const purchaseStatus = (m) => {
  const el = document.getElementById('purchaseCloudStatus');
  if (el) el.textContent = m;
};
function legacyBackup() {
  const key = LS + '_buys_backup';
  if (!localStorage.getItem(key) && S.buys.some((b) => !b.cloudId)) {
    try {
      localStorage.setItem(key, JSON.stringify(S.buys.filter((b) => !b.cloudId)));
    } catch (e) {
      console.warn('Backup purchase history failed', e);
    }
  }
}
async function uploadReceipt(dataUrl, uid) {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  const blob = await (await fetch(dataUrl)).blob();
  if (blob.size > 10 * 1024 * 1024) throw Error('รูปมีขนาดเกิน 10 MB');
  const path = uid + '/' + crypto.randomUUID() + '.jpg';
  const { error } = await cloud.storage
    .from(PURCHASE_BUCKET)
    .upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}
async function signedReceipt(path) {
  if (!path) return '';
  const { data, error } = await cloud.storage.from(PURCHASE_BUCKET).createSignedUrl(path, 3600);
  if (error) {
    console.warn('Signed receipt URL failed', error);
    return '';
  }
  return data.signedUrl;
}
async function savePurchaseCloud(b, photo, forcedId) {
  if (!cloud || !cloudUser) throw Error('ยังไม่ได้เข้าสู่ระบบ Supabase');
  const id = forcedId || crypto.randomUUID();
  // A stable id allows safe retry without duplicating a purchase record.
  const path = await uploadReceipt(photo, cloudUser.id);
  const data = { ...b };
  delete data.ph;
  delete data.cloudId;
  delete data.photo_path;
  const { error } = await cloud
    .from('purchase_records')
    .upsert({ id, user_id: cloudUser.id, data, photo_path: path }, { onConflict: 'id' });
  if (error) throw error;
  return { id, path, url: path ? await signedReceipt(path) : '' };
}
async function refreshPurchases() {
  if (!cloud || !cloudUser) return;
  try {
    legacyBackup();
    purchaseStatus('☁️ กำลังโหลดประวัติซื้อเข้า...');
    const { data, error } = await cloud
      .from('purchase_records')
      .select('id,data,photo_path,created_at')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) throw error;
    const remote = await Promise.all(
      data.map(async (r) => ({
        ...r.data,
        cloudId: r.id,
        photo_path: r.photo_path,
        ph: await signedReceipt(r.photo_path),
      })),
    );
    const local = S.buys.filter((b) => !b.cloudId);
    S.buys = [...remote, ...local];
    save();
    biList();
    purchaseStatus(
      '☁️ ประวัติบน Supabase ' +
        remote.length +
        ' รายการ' +
        (local.length ? ' · มีประวัติเก่าในเครื่อง ' + local.length + ' รายการ กดนำเข้าเพื่อซิงค์' : '') +
        ' · รูปพร้อมดูข้ามเครื่อง',
    );
  } catch (e) {
    purchaseStatus('⚠️ โหลดประวัติซื้อเข้าไม่สำเร็จ: ' + e.message);
    console.error(e);
  }
}
async function importLegacyPurchases() {
  if (!cloud || !cloudUser) return alert('กรุณาเข้าสู่ระบบคลาวด์ก่อน');
  const key = LS + '_buys_backup';
  let backup = [];
  try {
    backup = JSON.parse(localStorage.getItem(key) || '[]');
  } catch (e) {}
  const pending = [...backup, ...S.buys.filter((b) => !b.cloudId)];
  const unique = new Map();
  pending.forEach((b) => {
    const k = [b.id, b.d, b.q, b.p, b.s].join('|');
    if (!unique.has(k)) unique.set(k, b);
  });
  if (!unique.size) return alert('ไม่มีประวัติซื้อเข้าเก่าที่ต้องนำเข้า');
  if (
    !confirm(
      'นำเข้าประวัติเก่า ' + unique.size + ' รายการไป Supabase?\nจะไม่บวกสต๊อกซ้ำ และจะเก็บข้อมูลสำรองในเครื่องไว้',
    )
  )
    return;
  let ok = 0,
    failed = 0;
  purchaseStatus('☁️ กำลังนำเข้าประวัติซื้อเข้าเก่า...');
  for (const [keyValue, b] of unique) {
    try {
      // Deterministic ID per user and legacy record to prevent duplicates on repeated imports.
      const bytes = new TextEncoder().encode(cloudUser.id + '|' + keyValue);
      const hash = await crypto.subtle.digest('SHA-256', bytes);
      const h = [...new Uint8Array(hash)]
        .slice(0, 16)
        .map((x) => x.toString(16).padStart(2, '0'))
        .join('');
      const uuid =
        h.slice(0, 8) +
        '-' +
        h.slice(8, 12) +
        '-4' +
        h.slice(13, 16) +
        '-a' +
        h.slice(17, 20) +
        '-' +
        h.slice(20, 32);
      const existing = await cloud.from('purchase_records').select('id').eq('id', uuid).maybeSingle();
      if (existing.error) throw existing.error;
      if (!existing.data)
        await savePurchaseCloud(
          b,
          typeof b.ph === 'string' && b.ph.startsWith('data:image/') ? b.ph : '',
          uuid,
        );
      ok++;
    } catch (e) {
      failed++;
      console.warn('Import purchase failed', e);
    }
  }
  await refreshPurchases();
  alert('นำเข้าสำเร็จ ' + ok + ' รายการ · ไม่สำเร็จ ' + failed + ' รายการ\nเก็บสำรองเดิมไว้ในเบราว์เซอร์แล้ว');
}
