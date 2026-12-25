/* Supabase stock: authenticate before reading or writing. */
const CLOUD_URL = 'https://vpswgsblkszcaddxjapo.supabase.co';
const CLOUD_KEY = 'sb_publishable_ehaGx3a3k3UzyFzFnS7lTA_u_iQu1zC';
let cloud = null,
  cloudUser = null,
  cloudTimer = null,
  cloudLoading = false,
  cloudReady = false;
const cloudStatus = (message) => {
  const el = document.getElementById('cloudStatus');
  if (el) el.textContent = message;
};
try {
  if (window.supabase?.createClient)
    cloud = window.supabase.createClient(CLOUD_URL, CLOUD_KEY, previewOnly ? previewOptions : {});
  else cloudStatus('⚠️ โหลด Supabase SDK ไม่สำเร็จ');
} catch (e) {
  cloudStatus('⚠️ Supabase เริ่มต้นไม่สำเร็จ');
  console.error(e);
}
