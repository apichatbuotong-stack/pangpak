function buyerStatus(message) {
  const el = document.getElementById('buyerAuthStatus');
  if (el) el.textContent = message;
}
async function loadBuyerProfile() {
  if (!cloud || !cloudUser) {
    buyerStatus('ยังไม่เข้าสู่ระบบคลาวด์');
    return;
  }
  const { data, error } = await cloud
    .from('buyers')
    .select('display_name')
    .eq('user_id', cloudUser.id)
    .maybeSingle();
  if (error) {
    buyerStatus('โหลดผู้สั่งไม่สำเร็จ: ' + error.message);
    return;
  }
  if (data?.display_name) document.getElementById('orderBuyerName').value = data.display_name;
  buyerStatus('เข้าสู่ระบบ Supabase: ' + cloudUser.email + ' (ยังไม่ได้เชื่อม LINE Login)');
}
async function saveBuyerProfile() {
  const name = (document.getElementById('orderBuyerName').value || '').trim();
  if (!name) return alert('กรุณากรอกชื่อผู้สั่ง');
  localStorage.setItem(LS + '_buyer_name', name);
  if (!cloudUser) {
    toast('บันทึกชื่อในเครื่องแล้ว');
    return;
  }
  const { error } = await cloud
    .from('buyers')
    .upsert({ user_id: cloudUser.id, display_name: name }, { onConflict: 'user_id' });
  if (error) return alert('บันทึกชื่อไม่สำเร็จ: ' + error.message);
  toast('บันทึกชื่อผู้สั่งเรียบร้อย');
}
async function refreshOrderHistory() {
  const el = document.getElementById('orderHistory');
  if (!el) return;
  if (!cloud || !cloudUser) {
    el.textContent = 'กรุณาเข้าสู่ระบบคลาวด์';
    return;
  }
  const { data, error } = await cloud
    .from('purchase_orders')
    .select('id,buyer_name,total,status,created_at,items')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    el.textContent = 'โหลดประวัติไม่สำเร็จ: ' + error.message;
    return;
  }
  if (!data.length) {
    el.textContent = 'ยังไม่มีประวัติคำสั่งซื้อ';
    return;
  }
  el.innerHTML = data
    .map((o) => {
      const row = document.createElement('div');
      row.textContent = '';
      return (
        '<div class="order-history-item"><b>#' +
        o.id.slice(0, 8) +
        '</b> · ' +
        safeOrderText(o.buyer_name) +
        ' · ฿' +
        Number(o.total).toFixed(0) +
        '<div class="mini">' +
        new Date(o.created_at).toLocaleString('th-TH') +
        ' · ' +
        (o.items?.length || 0) +
        ' รายการ · เตรียมส่ง LINE (ยังไม่ยืนยันการส่ง)</div></div>'
      );
    })
    .join('');
}
function safeOrderText(s) {
  return String(s || '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
