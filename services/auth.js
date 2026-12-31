function accountForm(signup) {
  const dialog = document.createElement('dialog');
  dialog.className = 'account-dialog';
  dialog.setAttribute('aria-labelledby','accountTitle');
  const title = signup ? 'สมัครบัญชี' : 'เข้าสู่ระบบ';
  dialog.innerHTML = `<form method="dialog">
    <h2 id="accountTitle">${title}</h2>
    <label>อีเมล<input type="email" name="email" autocomplete="username" required></label>
    <label>รหัสผ่าน<input type="password" name="password" autocomplete="${signup ? 'new-password' : 'current-password'}" required></label>
    <button class="btn" value="submit">${title}</button>
    <button class="btn gh" formnovalidate value="cancel">ยกเลิก</button>
  </form>`;
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.onclose = () => {
      const data = new FormData(dialog.querySelector('form'));
      dialog.remove();
      resolve(dialog.returnValue === 'submit' ? Object.fromEntries(data) : {});
    };
    dialog.showModal();
  });
}
async function cloudLogin() {
  if (previewOnly) return toast('โหมดทดลอง ปิดการเข้าสู่ระบบและสมัครบัญชี');
  if (!cloud) return alert('ไม่สามารถเชื่อมต่อ Supabase SDK ได้');
  const { email, password } = await accountForm(false);
  if (!password) return;
  const { error } = await cloud.auth.signInWithPassword({ email: email.trim(), password });
  if (error) alert('เข้าสู่ระบบไม่สำเร็จ: ' + error.message);
}
async function cloudSignup() {
  if (previewOnly) return toast('โหมดทดลอง ปิดการเข้าสู่ระบบและสมัครบัญชี');
  if (!cloud) return alert('ไม่สามารถเชื่อมต่อ Supabase SDK ได้');
  const { email, password } = await accountForm(true);
  if (!password) return;
  if (password.length < 8) return alert('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
  const { data, error } = await cloud.auth.signUp({ email: email.trim(), password });
  if (error) return alert('สมัครไม่สำเร็จ: ' + error.message);
  alert(data.session ? 'สมัครสำเร็จ กำลังเชื่อมต่อสต๊อก' : 'สมัครแล้ว กรุณาตรวจอีเมลยืนยันบัญชีก่อนเข้าสู่ระบบ');
}
async function cloudLogout() {
  if (!cloud) return;
  if (stockBusy()) return toast('กรุณารอการบันทึก');
  resetStockSync();
  cloudReady = false;
  await cloud.auth.signOut();
}
if (cloud)
  cloud.auth.onAuthStateChange((_event, session) => {
    const next = session?.user || null;
    if (next?.id === cloudUser?.id) return;
    resetStockSync();
    stockCount.close();
    document.getElementById('stockInfo').close();
    publicCatalogReady = false;
    cloudUser = next;
    resetPartnerPanel();
    if(onPage(11))setTimeout(affRep,0);
    cloudReady = false;
    cloudStatus(cloudUser ? '☁️ เข้าสู่ระบบแล้ว: ' + cloudUser.email : '☁️ ยังไม่เชื่อมต่อ');
    if (cloudUser) {
      if (publicCatalogTimer) clearInterval(publicCatalogTimer);
      setTimeout(refreshCloud, 0);
      setTimeout(loadBuyerProfile, 0);
      setTimeout(refreshOrderHistory, 0);
      setTimeout(refreshDishes, 0);
    } else {
      startPublicCatalogRefresh();
      buyerStatus('สั่งซื้อได้โดยไม่ต้องเข้าสู่ระบบ');
      const h = document.getElementById('orderHistory');
      if (h) h.textContent = 'กรุณาเข้าสู่ระบบคลาวด์';
    }
  });
if (cloud)
  cloud.auth
    .getSession()
    .then(({ data }) => {
      if (!data.session) startPublicCatalogRefresh();
    })
    .catch(console.warn);
setTimeout(refreshDishes, 0);
