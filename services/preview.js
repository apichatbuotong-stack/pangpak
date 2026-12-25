// A preview can read the public storefront, but never submit a real order.
const previewOnly = false;
async function publicRead(input, init = {}) {
  const url = new URL(typeof input === 'string' ? input : input.url || input);
  const method = (init.method || input.method || 'GET').toUpperCase();
  if (
    url.origin !== CLOUD_URL ||
    method !== 'GET' ||
    !['/rest/v1/store_catalog', '/rest/v1/dishes'].includes(url.pathname)
  ) {
    throw new Error('โหมดทดลอง อ่านได้เฉพาะสินค้าและเมนูสาธารณะ');
  }
  return fetch(input, { ...init, redirect: 'error' });
}
const previewOptions = {
  auth: { persistSession: false, detectSessionInUrl: false, autoRefreshToken: false },
  global: { fetch: publicRead },
};
