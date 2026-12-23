async function cloudLogin() {
  if (!cloud) return alert('ปิดการเชื่อมต่อคลาวด์หรือโหลด SDK ไม่สำเร็จ');
  const email = prompt('อีเมลผู้ดูแล Supabase');
  if (!email) return;
  const password = prompt('รหัสผ่าน');
  if (!password) return;
  const { error } = await cloud.auth.signInWithPassword({ email: email.trim(), password });
  if (error) alert('เข้าสู่ระบบไม่สำเร็จ: ' + error.message);
}
async function cloudSignup() {
  if (!cloud) return alert('ปิดการเชื่อมต่อคลาวด์หรือโหลด SDK ไม่สำเร็จ');
  const email = prompt('อีเมลที่ต้องการสมัครบัญชี Supabase');
  if (!email) return;
  const password = prompt('ตั้งรหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)');
  if (!password) return;
  if (password.length < 8) return alert('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
  const { data, error } = await cloud.auth.signUp({ email: email.trim(), password });
  if (error) return alert('สมัครไม่สำเร็จ: ' + error.message);
  alert(data.session ? 'สมัครสำเร็จ กำลังเชื่อมต่อสต๊อก' : 'สมัครแล้ว กรุณาตรวจอีเมลยืนยันบัญชีก่อนเข้าสู่ระบบ');
}
async function cloudLogout() {
  if (!cloud) return;
  if (sync.busy || (sync.pending.size && cloudReady)) return toast('กรุณารอการบันทึก');
  resetStockSync();
  await cloud.auth.signOut();
}
if (cloud)
  cloud.auth.onAuthStateChange((_event, session) => {
    const next = session?.user || null;
    if (next?.id === cloudUser?.id) return;
    resetStockSync();
    cloudUser = next;
    cloudReady = false;
    cloudStatus(cloudUser ? '☁️ เข้าสู่ระบบแล้ว: ' + cloudUser.email : '☁️ ยังไม่เชื่อมต่อ');
    if (cloudUser) {
      setTimeout(refreshCloud, 0);
      setTimeout(loadBuyerProfile, 0);
      setTimeout(refreshOrderHistory, 0);
      setTimeout(refreshDishes, 0);
    } else {
      buyerStatus('ยังไม่เข้าสู่ระบบคลาวด์');
      const h = document.getElementById('orderHistory');
      if (h) h.textContent = 'กรุณาเข้าสู่ระบบคลาวด์';
    }
  });
setTimeout(refreshDishes, 0);
