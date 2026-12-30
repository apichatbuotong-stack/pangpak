/* ========== NAV ========== */
function go(n, el) {
  var pg = document.querySelectorAll('.page');
  for (var i = 0; i < pg.length; i++) pg[i].classList.remove('on');
  var p = document.getElementById('p' + n);
  if (!p) return;
  p.classList.add('on');
  var bottomNav = document.querySelector('nav');
  if (bottomNav) bottomNav.style.display = n >= 6 ? 'none' : 'flex';
  var nb = document.querySelectorAll('nav button');
  for (var j = 0; j < nb.length; j++) nb[j].classList.remove('on');
  if (el) el.classList.add('on');
  else if (n <= 5) nb[n - 1].classList.add('on');
  window.scrollTo(0, 0);
  stopSlide();
  stopVSlide();
  if (n === 1) startSlide();
  if (n === 2) {
    sclUI();
    bom();
  }
  if (n === 3) {
    if (typeof cloudUser !== 'undefined' && !cloudUser) refreshPublicCatalog();
    vslidePick();
    vslideRender();
    startVSlide();
    cartList();
    vfilters();
    vlist();
  }
  if (n === 4) {
    draw();
  }
  if (n === 5) {
    loadPartners();
    shopCatUI();
    shopList();
  }
  if (n === 6) {
    acat();
    adm();
  }
  if (n === 7) {
    biList();
    biHint();
  }
  if (n === 8) vpRender();
  if (n === 9) {
    restockOptions();
    restock();
  }
  if (n === 10) profit();
  if (n === 11) affRep();
  if (n === 12) priceProfitReport();
  if (n === 13) buyAnalysisReport();
  if (n === 14) dishAdminRender();
  renderAffSliders();
}
function dOpen() {
  document.getElementById('drw').classList.add('on');
  document.getElementById('authTx').textContent = S.auth ? 'แอดมิน ✅' : 'ยังไม่เข้าสู่ระบบ';
  applyFS();
}
function dClose() {
  document.getElementById('drw').classList.remove('on');
}
var pinTarget = 6;
function adminGo(n) {
  pinTarget = n;
  dClose();
  if (S.auth) {
    go(n, null);
    return;
  }
  document.getElementById('pinIn').value = '';
  document.getElementById('pinErr').textContent = '';
  document.getElementById('pinbox').classList.add('on');
  setTimeout(function () {
    try {
      document.getElementById('pinIn').focus();
    } catch (e) {}
  }, 90);
}
function pinOK() {
  if (document.getElementById('pinIn').value.trim() === '1234') {
    S.auth = 1;
    pinClose();
    go(pinTarget, null);
    toast('🔓 เข้าสู่ระบบแล้ว');
  } else document.getElementById('pinErr').textContent = '❌ PIN ไม่ถูกต้อง';
}
function pinClose() {
  document.getElementById('pinbox').classList.remove('on');
}
function logout() {
  S.auth = 0;
  dClose();
  go(1, null);
  toast('🔒 ออกจากระบบแล้ว');
}
function hardReset() {
  ask('🗑️ ล้างข้อมูลทั้งหมด', 'ตะกร้า เมนูที่เลือก การตั้งค่า และข้อมูลที่ยังไม่ได้ซิงก์ในเบราว์เซอร์นี้จะหายไป ข้อมูลบนคลาวด์และร่างตรวจนับยังอยู่ ยืนยันล้างข้อมูลในเครื่อง?', function () {
    ['pangpak_v47', 'pangpak_v46', 'pangpak_v45', 'pangpak_v44'].forEach(function (k) {
      localStorage.removeItem(k);
    });
    location.reload();
  });
}
function exportJSON() {
  var b = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = 'pangpak-backup.json';
  a.click();
  dClose();
}
