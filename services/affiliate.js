const partnerEl = (id) => document.getElementById(id);
const partnerForm = partnerEl('partnerForm');
const partnerFields = partnerForm.elements;
let partnerEdit = null,
  partnerGeneration = 0,
  partnerRequest = 0;
const partnerStatus = (msg) => (partnerEl('partnerStatus').textContent = msg);
async function loadPartners() {
  if (!cloud) return;
  const request = ++partnerRequest;
  const { data, error } = await cloud
    .from('affiliate_links')
    .select('id,store,category,title,price,original_price,image_url,url,featured')
    .eq('active', true)
    .order('featured', { ascending: false })
    .order('created_at', { ascending: false });
  if (request !== partnerRequest) return;
  SHOP = error ? [] : data.filter((p) => Object.hasOwn(STORES, p.store) && partnerURL(p.url));
  shopCatUI();
  shopList();
  if (error) partnerEl('shopCount').textContent = 'โหลดลิงก์ไม่สำเร็จ';
  renderAffSliders();
}
function resetPartnerPanel() {
  partnerGeneration++;
  partnerEl('partnerPanel').hidden = true;
  partnerEl('partnerRows').replaceChildren();
  partnerForm.reset();
  partnerEl('affRep').textContent = 'กรุณาเข้าสู่ระบบคลาวด์ด้วยบัญชีเจ้าของร้าน';
}
function showPartnerURL() {
  const raw = partnerFields.url.value.trim();
  const link = partnerEl('partnerPreview'),
    url = partnerURL(raw);
  link.hidden = !url;
  if (url) {
    link.href = raw;
    link.textContent = 'ตรวจลิงก์ที่ ' + url.hostname + ' ↗';
  } else link.removeAttribute('href');
}
for (const [value, label] of Object.entries(SCAT)) partnerFields.category.add(new Option(label, value));
for (const item of partnerSuggestionsData)
  partnerEl('partnerSuggestions').append(new Option(item.n, item.n));
partnerFields.url.oninput = showPartnerURL;
const photo = partnerEl('partnerPhoto');
function showPartnerPhoto() {
  const url = partnerURL(partnerFields.image_url.value.trim());
  photo.hidden = true;
  if (url) photo.src = url.href;
  else photo.removeAttribute('src');
}
photo.onload = () => { photo.hidden = false; };
photo.onerror = () => { photo.hidden = true; partnerStatus('เปิดรูปไม่ได้ กรุณาตรวจลิงก์รูป'); };
partnerFields.image_url.onchange = showPartnerPhoto;
partnerForm.onreset = () => {
  partnerEdit = null;
  photo.hidden = true;
  photo.removeAttribute('src');
  partnerEl('partnerTitle').textContent = 'เพิ่มลิงก์สินค้า';
  partnerEl('partnerPreview').hidden = true;
  partnerStatus('');
};
function editPartner(p) {
  partnerForm.reset();
  partnerEdit = p.id;
  for (const name of ['store', 'category', 'title', 'url', 'price', 'original_price', 'image_url'])
    partnerFields[name].value = p[name] ?? '';
  for (const name of ['featured', 'active']) partnerFields[name].checked = p[name];
  partnerEl('partnerTitle').textContent = 'แก้ไขลิงก์สินค้า';
  showPartnerURL();
  showPartnerPhoto();
  partnerForm.scrollIntoView({ block: 'center' });
}
async function affRep() {
  const msg = partnerEl('affRep');
  if (!cloud || !cloudUser) {
    resetPartnerPanel();
    return;
  }
  const generation = ++partnerGeneration;
  msg.textContent = 'กำลังตรวจสิทธิ์…';
  const role = await cloud.from('affiliate_managers').select('user_id').maybeSingle();
  if (generation !== partnerGeneration) return;
  if (role.error || !role.data) {
    resetPartnerPanel();
    msg.textContent = role.error ? 'ตรวจสิทธิ์ไม่สำเร็จ กรุณาลองใหม่' : 'เฉพาะบัญชีเจ้าของร้านเท่านั้น';
    return;
  }
  const [links, stats] = await Promise.all([
    cloud.from('affiliate_links').select('*').order('created_at', { ascending: false }),
    cloud.from('affiliate_clicks').select('link_id,clicks'),
  ]);
  if (generation !== partnerGeneration) return;
  if (links.error || stats.error) {
    msg.textContent = 'โหลดข้อมูลไม่สำเร็จ กรุณาเปิดหน้านี้อีกครั้ง';
    return;
  }
  partnerEl('partnerPanel').hidden = false;
  const counts = new Map(stats.data.map((r) => [r.link_id, r.clicks]));
  const list = partnerEl('partnerRows');
  list.replaceChildren();
  msg.textContent =
    'เผยแพร่ ' +
    links.data.filter((p) => p.active).length +
    ' จาก ' +
    links.data.length +
    ' รายการ · คลิกรวม ' +
    stats.data.reduce((sum, r) => sum + Number(r.clicks), 0) +
    ' ครั้ง';
  for (const p of links.data) {
    const row = partnerNode('div', 'prow'),
      info = partnerNode('div', 'grow');
    info.append(
      partnerNode('b', '', p.title),
      partnerNode(
        'div',
        'mini',
        STORES[p.store].n +
          ' · ' +
          (p.active ? 'เผยแพร่' : 'ซ่อน') +
          ' · ' +
          (counts.get(p.id) || 0) +
          ' คลิก',
      ),
    );
    const edit = partnerNode('button', 'btn gh sm', 'แก้ไข');
    edit.onclick = () => editPartner(p);
    row.append(info, edit);
    list.append(row);
  }
}
partnerForm.onsubmit = async (e) => {
  e.preventDefault();
  if (!cloudUser || partnerEl('partnerPanel').hidden || previewOnly) return;
  const fields = Object.fromEntries(new FormData(partnerForm));
  const row = {
    store: fields.store,
    category: fields.category,
    title: fields.title.trim(),
    price: fields.price ? Number(fields.price) : null,
    original_price: fields.original_price ? Number(fields.original_price) : null,
    image_url: fields.image_url.trim() || null,
    url: fields.url.trim(),
    active: !!fields.active,
    featured: !!fields.featured,
  };
  if (row.image_url && !partnerURL(row.image_url)) return partnerStatus('กรุณาใช้ลิงก์รูป https://');
  if (row.original_price != null && (!row.price || row.original_price <= row.price))
    return partnerStatus('ราคาก่อนลดต้องสูงกว่าราคาขาย');
  if (!row.title || !partnerURL(row.url)) return partnerStatus('กรุณาระบุชื่อและลิงก์ https:// ที่ถูกต้อง');
  if (
    row.active &&
    !confirm('เผยแพร่ ' + row.title + ' ผ่าน ' + new URL(row.url).hostname + ' ให้ลูกค้าเห็นหรือไม่?')
  )
    return;
  const button = partnerEl('partnerSave');
  if (button.disabled) return;
  button.disabled = true;
  const user = cloudUser.id;
  try {
    const table = cloud.from('affiliate_links');
    const result = await (partnerEdit ? table.update(row).eq('id', partnerEdit) : table.insert(row))
      .select('id')
      .single();
    if (cloudUser?.id !== user) return;
    if (result.error)
      return partnerStatus(
        result.error.code === '23505'
          ? 'มีลิงก์นี้แล้ว กรุณาแก้ไขรายการเดิม'
          : 'บันทึกไม่สำเร็จ ตรวจสอบสิทธิ์และข้อมูลอีกครั้ง',
      );
    partnerForm.reset();
    partnerStatus(row.active ? 'เผยแพร่แล้ว' : 'บันทึกแล้ว ลูกค้ายังไม่เห็นรายการนี้');
    await Promise.all([loadPartners(), affRep()]);
  } finally {
    button.disabled = false;
  }
};
loadPartners();
