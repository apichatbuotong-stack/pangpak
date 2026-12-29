// ===== ฐานข้อมูลกับข้าวบน Supabase =====
var dishDbInitialized = false,
  dishAdminCache = [];
function dishEsc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}
function dishVisual(m) {
  return m && m.img
    ? '<img class="dish-img" src="' +
        dishEsc(m.img) +
        '" alt="' +
        dishEsc(m.n || 'รูปอาหาร') +
        '" loading="lazy">'
    : dishEsc((m && m.ic) || '🍲');
}
function dishYouTubeId(raw) {
  try {
    var u = new URL(String(raw || '').trim());
    var host = u.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      var shortId = u.pathname.split('/').filter(Boolean)[0] || '';
      return /^[A-Za-z0-9_-]{11}$/.test(shortId) ? shortId : '';
    }
    if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'music.youtube.com') return '';
    var id = u.searchParams.get('v') || '';
    if (!id) {
      var parts = u.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].indexOf(parts[0]) >= 0) id = parts[1];
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
  } catch (e) {
    return '';
  }
}
function dishVideoEmbed(id, title) {
  return (
    '<div style="position:relative;width:100%;aspect-ratio:16/9;background:#111;border-radius:12px;overflow:hidden"><iframe src="https://www.youtube-nocookie.com/embed/' +
    id +
    '" title="' +
    dishEsc(title || 'วิดีโอวิธีทำอาหาร') +
    '" style="position:absolute;inset:0;width:100%;height:100%;border:0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>'
  );
}
function dishVideoPreview() {
  var input = document.getElementById('dishYouTube'),
    box = document.getElementById('dishVideoPreview');
  if (!input || !box) return;
  var raw = input.value.trim();
  if (!raw) {
    box.innerHTML = '';
    return;
  }
  var id = dishYouTubeId(raw);
  box.innerHTML = id
    ? '<div class="mini" style="margin-bottom:6px;color:#247a36">✓ ลิงก์ถูกต้อง · ตัวอย่างวิดีโอ</div>' +
      dishVideoEmbed(id, 'ตัวอย่างวิดีโอวิธีทำ')
    : '<div class="mini" style="color:#b42318">ลิงก์นี้ยังไม่ใช่ลิงก์ YouTube ที่รองรับ กรุณาวางลิงก์จาก YouTube อีกครั้ง</div>';
}

const DISH_BUCKET = 'dish-images';
var dishCurrentImageUrl = '',
  dishCurrentImagePath = '',
  dishPendingImage = null;
function dishPreviewImage(input) {
  var file = input && input.files && input.files[0];
  if (!file) return;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    alert('รองรับเฉพาะ JPG, PNG หรือ WebP');
    input.value = '';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    alert('รูปต้องมีขนาดไม่เกิน 5 MB');
    input.value = '';
    return;
  }
  dishPendingImage = file;
  var reader = new FileReader();
  reader.onload = function () {
    var box = document.getElementById('dishImagePreview');
    if (box) box.innerHTML = '<img src="' + reader.result + '" alt="ตัวอย่างรูปอาหาร">';
  };
  reader.readAsDataURL(file);
}
function dishClearImage() {
  dishPendingImage = null;
  dishCurrentImageUrl = '';
  dishCurrentImagePath = '';
  var input = document.getElementById('dishImageFile');
  if (input) input.value = '';
  var box = document.getElementById('dishImagePreview');
  if (box) box.textContent = 'ยังไม่ได้เลือกรูปอาหาร';
}
async function dishUploadImage() {
  if (!dishPendingImage) return { url: dishCurrentImageUrl, path: dishCurrentImagePath };
  if (!cloud || !cloudUser) throw Error('กรุณาเข้าสู่ระบบผู้ดูแลก่อนอัปโหลดรูป');
  var ext =
    dishPendingImage.type === 'image/png'
      ? 'png'
      : dishPendingImage.type === 'image/webp'
        ? 'webp'
        : 'jpg';
  var path =
    cloudUser.id +
    '/' +
    (window.crypto && crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now() + '_' + Math.random().toString(36).slice(2)) +
    '.' +
    ext;
  var { error } = await cloud.storage
    .from(DISH_BUCKET)
    .upload(path, dishPendingImage, { contentType: dishPendingImage.type, upsert: false });
  if (error) throw error;
  var pub = cloud.storage.from(DISH_BUCKET).getPublicUrl(path);
  return { url: pub.data.publicUrl, path: path };
}
const initialDishTemplates = M.slice();
let dishRequest = 0;
function dishApplyRows(rows) {
  dishRequest++;
  dishDbInitialized = true;
  M = (rows || [])
    .filter(function (row) {
      return row.id !== '__legacy_seeded__' && row.is_published;
    })
    .map(function (row) {
      return row.data;
    });
  const valid = S.sel.filter(id => mOf(id));
  if (valid.length !== S.sel.length) {
    S.sel = valid;
    save();
  }
  renderMenuHeader();
  var tags = [];
  M.forEach(function (m) {
    (m.h || []).forEach(function (t) {
      if (tags.indexOf(t) === -1) tags.push(t);
    });
  });
  HTAGS = tags.sort();
  if (typeof mf === 'undefined') mf = 'all';
  try {
    mcat();
    mlist();
    renderSlides();
    badge();
    if (onPage(2)) bom();
  } catch (e) {
    console.warn('Dish display refresh:', e);
  }
}
async function refreshDishes() {
  if (!cloud) return;
  const request = ++dishRequest;
  try {
    const { data, error } = await cloud
      .from('dishes')
      .select('id,data,is_published')
      .eq('is_published', true)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    if (request === dishRequest) dishApplyRows(data);
  } catch (e) {
    console.warn('โหลดฐานข้อมูลกับข้าวไม่สำเร็จ:', e.message);
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshDishes();
});
async function openDishAdmin() {
  if (!cloudUser) {
    await cloudLogin();
  }
  if (!cloudUser) {
    alert('กรุณาเข้าสู่ระบบ Supabase ด้วยบัญชีผู้ดูแลก่อนจัดการฐานข้อมูลกับข้าว');
    return;
  }
  dClose();
  go(14, null);
}
function dishCategoryLabel(c) {
  return (
    { P: 'เนื้อสัตว์/ไข่', D: 'ของแห้ง', S: 'ผักปรุงรส', G: 'ผักทั่วไป', L: 'ผักพื้นบ้าน', O: 'บรรจุภัณฑ์' }[c] || 'อื่นๆ'
  );
}
function dishIngredientOptions(selected, category, search) {
  var items = (S.V || []).concat(S.G || []),
    q = (search || '').trim().toLowerCase();
  items = items.filter(function (it) {
    var catOk = !category || category === 'all' || it.c === category;
    var nameOk = !q || (it.n || '').toLowerCase().indexOf(q) >= 0;
    return (catOk && nameOk) || it.id === selected;
  });
  return (
    '<option value="">เลือกวัตถุดิบ (' +
    items.length +
    ' รายการ)</option>' +
    items
      .map(function (it) {
        return (
          '<option value="' +
          dishEsc(it.id) +
          '" ' +
          (it.id === selected ? 'selected' : '') +
          '>' +
          dishEsc(it.ic || '') +
          ' ' +
          dishEsc(it.n) +
          ' · ' +
          dishEsc(dishCategoryLabel(it.c)) +
          (it.archived ? ' · เลิกขาย' : isStoreStock(it) ? '' : ' · ซื้อร้านอื่น') +
          ' · ซื้อเป็น ' +
          dishEsc(it.u || 'หน่วย') +
          '</option>'
        );
      })
      .join('')
  );
}
function dishIngredientFilter(el) {
  var row = el.closest('.dish-ing-row'),
    sel = row.querySelector('.dish-ing-id'),
    old = sel.value,
    cat = row.querySelector('.dish-ing-category').value,
    search = row.querySelector('.dish-ing-search').value;
  sel.innerHTML = dishIngredientOptions(old, cat, search);
  sel.value = old;
  if (
    old &&
    !Array.from(sel.options).some(function (o) {
      return o.value === old;
    })
  )
    sel.value = '';
}
function dishRenderStockItems() {
  var box = document.getElementById('dishStockItemsList');
  if (!box) return;
  var items = (S.V || [])
    .concat(S.G || [])
    .filter(function (it) {
      return (it.id || '').indexOf('custom_') === 0;
    })
    .sort(function (a, b) {
      return (a.n || '').localeCompare(b.n || '', 'th');
    });
  if (!items.length) {
    box.innerHTML = '<div class="emp">ยังไม่มีวัตถุดิบที่เพิ่มผ่านหน้านี้</div>';
    return;
  }
  box.innerHTML =
    '<div class="mini" style="margin:8px 0">พบ ' +
    items.length +
    ' รายการ · บันทึกในสต๊อกวัตถุดิบ</div>' +
    items
      .map(function (it) {
        return (
          '<div class="row nowrap" style="padding:7px 0;border-bottom:1px dashed var(--ln)"><div class="grow"><b>' +
          dishEsc(it.ic || '📦') +
          ' ' +
          dishEsc(it.n) +
          '</b><div class="mini">' +
          dishEsc(dishCategoryLabel(it.c)) +
          ' · หน่วยซื้อ ' +
          dishEsc(it.u || 'หน่วย') +
          ' · ราคาซื้อ ฿' +
          Number(it.bp || 0).toFixed(2) +
          '</div></div><span class="mini">' +
          (it.archived ? 'เลิกขาย' : isStoreStock(it) ? 'สต๊อก ' + fmt(Number(it.s || 0)) : 'ซื้อร้านอื่น') +
          '</span></div>'
        );
      })
      .join('');
}
function dishUnitOptions(it, selected) {
  var units = [
    (it && it.u) || 'หน่วย',
    selected,
    'กก.',
    'กรัม',
    'ลิตร',
    'มล.',
    'ใบ',
    'กำ',
    'ลูก',
    'ชิ้น',
    'ฟอง',
    'ถุง',
    'ขวด',
    'ช้อนโต๊ะ',
    'ช้อนชา',
  ];
  units = units.filter(function (x, i) {
    return x && units.indexOf(x) === i;
  });
  return units
    .map(function (u) {
      return (
        '<option value="' +
        dishEsc(u) +
        '" ' +
        (u === selected ? 'selected' : '') +
        '>' +
        dishEsc(u) +
        '</option>'
      );
    })
    .join('');
}
function dishDefaultRatio(stockUnit, useUnit) {
  if (stockUnit === useUnit) return 1;
  if (stockUnit === 'กก.' && useUnit === 'กรัม') return 1000;
  if (stockUnit === 'ลิตร' && useUnit === 'มล.') return 1000;
  return 0;
}
function dishUnitChanged(sel) {
  var row = sel.closest('.dish-ing-row'),
    it = itm(row.querySelector('.dish-ing-id').value);
  if (!it) return;
  var ratio = row.querySelector('.dish-ing-ratio'),
    v = dishDefaultRatio(it.u, sel.value);
  ratio.value = v || '';
  ratio.placeholder = v ? '' : 'กรอกจำนวนเอง';
}
function dishRefreshIngredientSelects() {
  document.querySelectorAll('#dishIngRows .dish-ing-row').forEach(function (row) {
    var sel = row.querySelector('.dish-ing-id'),
      old = sel.value;
    sel.innerHTML = dishIngredientOptions(
      old,
      row.querySelector('.dish-ing-category').value,
      row.querySelector('.dish-ing-search').value,
    );
    sel.value = old;
  });
  dishRenderStockItems();
}
function dishAddIngredientRow(id, qty, useUnit, ratio) {
  var box = document.getElementById('dishIngRows');
  if (!box) return;
  var it = itm(id || ''),
    q = qty == null ? 1 : Number(qty);
  if (!useUnit && it && it.u === 'กก.' && q >= 10) {
    useUnit = 'กรัม';
    ratio = ratio || 1000;
  }
  if (!useUnit) useUnit = it ? it.u : 'หน่วย';
  if (!ratio && it) ratio = dishDefaultRatio(it.u, useUnit);
  var row = document.createElement('div');
  row.className = 'dish-ing-row';
  row.innerHTML =
    '<div class="f"><label>หมวดวัตถุดิบ</label><select class="dish-ing-category" onchange="dishIngredientFilter(this)"><option value="all">ทุกหมวด</option><option value="P">เนื้อสัตว์/ไข่</option><option value="D">ของแห้ง</option><option value="S">ผักปรุงรส</option><option value="G">ผักทั่วไป</option><option value="L">ผักพื้นบ้าน</option><option value="O">บรรจุภัณฑ์</option></select></div><div class="f"><label>ค้นหาชื่อวัตถุดิบ</label><input class="dish-ing-search" type="search" placeholder="พิมพ์ เช่น หมู น้ำปลา ใบมะกรูด" oninput="dishIngredientFilter(this)"></div><div class="f"><label>เลือกวัตถุดิบ</label><select class="dish-ing-id" onchange="dishIngredientChanged(this)">' +
    dishIngredientOptions(id || '', 'all', '') +
    '</select></div>' +
    '<div class="f2"><div class="f"><label>ปริมาณที่ใช้</label><input class="dish-ing-qty" type="number" min="0.001" step="0.001" value="' +
    dishEsc(q || 1) +
    '"></div>' +
    '<div class="f"><label>หน่วยที่ใช้</label><select class="dish-ing-unit" onchange="dishUnitChanged(this)">' +
    dishUnitOptions(it, useUnit) +
    '</select></div></div>' +
    '<div class="f2"><div class="f"><label>หน่วยใช้ต่อ 1 หน่วยซื้อ</label><input class="dish-ing-ratio" type="number" min="0.0001" step="any" value="' +
    (ratio ? dishEsc(ratio) : '') +
    '" placeholder="กรอกจำนวนเอง"><div class="dish-ing-ratio-note">เช่น 1 กก. = 1,000 กรัม หรือ 1 กำ = จำนวนใบจริง</div></div>' +
    '<div class="f" style="flex:0 0 48px"><button class="btn gh sm" type="button" onclick="this.parentNode.parentNode.parentNode.remove()">✕</button></div></div>';
  box.appendChild(row);
  if (it) {
    row.querySelector('.dish-ing-category').value = it.c || 'all';
    row.querySelector('.dish-ing-search').value = '';
    row.querySelector('.dish-ing-id').innerHTML = dishIngredientOptions(id || '', it.c || 'all', '');
    row.querySelector('.dish-ing-id').value = id;
  }
}
function dishIngredientChanged(sel) {
  var row = sel.closest('.dish-ing-row'),
    it = itm(sel.value);
  if (!it) return;
  var unit = row.querySelector('.dish-ing-unit'),
    ratio = row.querySelector('.dish-ing-ratio'),
    next = it.u === 'กก.' ? 'กรัม' : it.u;
  unit.innerHTML = dishUnitOptions(it, next);
  unit.value = next;
  ratio.value = dishDefaultRatio(it.u, next) || '';
}
function dishToggleNewIngredient() {
  var f = document.getElementById('dishNewIngredientForm');
  if (f) f.style.display = f.style.display === 'none' ? 'block' : 'none';
}
function dishOutsideMode() {
  const outside = document.getElementById('dishNewOutside').checked;
  for (const id of ['dishNewIngSell','dishNewIngQty']) document.getElementById(id).disabled = outside;
}
async function dishQuickAddIngredient() {
  var status = document.getElementById('dishNewIngStatus'),
    button = document.getElementById('dishNewIngButton');
  if (!cloud || !cloudUser || !cloudReady || cloudLoading) {
    status.textContent = 'ยังเพิ่มไม่ได้: กรุณาเข้าสู่ระบบผู้ดูแลและรอโหลดสต๊อกให้เสร็จก่อน';
    return;
  }
  const outside = document.getElementById('dishNewOutside').checked;
  var name = val('dishNewIngName').trim(),
    cat = val('dishNewIngCat'),
    unit = val('dishNewIngUnit').trim(),
    buy = Number(val('dishNewIngBuy')),
    sell = outside ? 0 : Number(val('dishNewIngSell')),
    qty = outside ? 0 : Number(val('dishNewIngQty'));
  if (!name || !unit || ![buy, sell, qty].every(Number.isFinite) || buy < 0 || sell < 0 || qty < 0) {
    status.textContent = 'กรุณาตรวจสอบชื่อ หน่วย และราคาให้ถูกต้อง';
    return;
  }
  if (
    S.V.concat(S.G).some(function (x) {
      return x.n.trim().toLowerCase() === name.toLowerCase();
    })
  ) {
    status.textContent = 'มีวัตถุดิบชื่อนี้ในสต๊อกแล้ว สามารถค้นหาและเลือกจากรายการได้เลย';
    return;
  }
  var veg = !outside && ['G', 'S', 'L'].indexOf(cat) >= 0,
    id =
      'custom_' +
      (window.crypto && crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now() + '_' + Math.random().toString(36).slice(2)),
    icon = { G: '🥬', S: '🌶️', L: '🌿', P: '🥩', D: '🧂', O: '📦' }[cat] || '📦',
    item = {
      id: id,
      n: name,
      c: cat,
      ic: icon,
      p: sell,
      bp: buy,
      u: unit,
      s: qty,
      mn: 0,
      ok: outside ? 0 : 1,
      clr: 0,
      t: 0,
      core: 0,
      src: outside ? 'external' : 'market',
      externalOnly: outside,
    };
  button.disabled = true;
  button.textContent = 'กำลังบันทึก...';
  status.textContent = 'กำลังบันทึก ' + name + ' ลงฐานข้อมูลสต๊อก...';
  try {
    var { error } = await cloud
      .from('stock_items')
      .insert({ id: id, kind: veg ? 'vegetable' : 'grocery', data: item, updated_by: cloudUser.id });
    if (error) throw error;
    (veg ? S.V : S.G).push(item);
    rememberStock(item);
    save();
    dishRefreshIngredientSelects();
    biOpts();
    badge();
    var form = document.getElementById('dishNewIngredientForm');
    form.querySelectorAll('input').forEach(function (x) {
      if (x.type === 'number') x.value = x.id === 'dishNewIngQty' ? '0' : '0';
      else x.value = '';
    });
    document.getElementById('dishNewOutside').checked = true;
    dishOutsideMode();
    document.getElementById('dishNewIngUnit').value = 'กก.';
    document.getElementById('dishNewIngBuy').value = '0';
    document.getElementById('dishNewIngSell').value = '0';
    status.textContent = '✓ เพิ่ม ' + name + ' สำเร็จแล้ว · บันทึกในฐานข้อมูลสต๊อกวัตถุดิบ · เลือกใช้ในสูตรได้ทันที';
    status.style.color = '#247a36';
    toast('เพิ่ม ' + name + ' เข้าสต๊อกแล้ว');
  } catch (e) {
    status.textContent = '✕ บันทึกไม่สำเร็จ: ' + (e.message || e);
    status.style.color = '#b42318';
  } finally {
    button.disabled = false;
    button.textContent = '💾 เพิ่มวัตถุดิบลงฐานข้อมูลสต๊อก';
  }
}
function dishReset() {
  var form = document.getElementById('dishForm');
  if (form) form.reset();
  document.getElementById('dishId').value = '';
  dishClearImage();
  document.getElementById('dishYield').value = '5';
  document.getElementById('dishYieldMin').value = '';
  document.getElementById('dishYieldMax').value = '';
  document.getElementById('dishPrice').value = '40';
  document.getElementById('dishIngRows').innerHTML = '';
  dishAddIngredientRow();
  document.getElementById('dishSaveStatus').textContent = 'พร้อมเพิ่มเมนูใหม่ · กดบันทึกแล้วระบบจะแจ้งผลที่นี่';
  document.getElementById('dishSaveStatus').style.color = '';
  var videoInput = document.getElementById('dishYouTube');
  if (videoInput) videoInput.value = '';
  dishVideoPreview();
}
function dishEdit(id) {
  var m = dishAdminCache.find(function (x) {
    return x.id === id;
  });
  if (!m) return;
  document.getElementById('dishId').value = m.id;
  document.getElementById('dishName').value = m.n || '';
  document.getElementById('dishCat').value = m.c || 'ต้ม';
  document.getElementById('dishYouTube').value = m.yt || '';
  dishVideoPreview();
  dishCurrentImageUrl = m.img || '';
  dishCurrentImagePath = m.imgPath || '';
  dishPendingImage = null;
  document.getElementById('dishImageFile').value = '';
  document.getElementById('dishImagePreview').innerHTML = m.img
    ? '<img src="' + dishEsc(m.img) + '" alt="รูปอาหาร">'
    : 'ยังไม่ได้เลือกรูปอาหาร';
  document.getElementById('dishYield').value = m.bg || 5;
  document.getElementById('dishYieldMin').value = m.bgMin || '';
  document.getElementById('dishYieldMax').value = m.bgMax || '';
  document.getElementById('dishPrice').value = m.sp || 0;
  document.getElementById('dishTime').value = m.tm || '20 นาที';
  document.getElementById('dishLevel').value = m.lv || 'ง่าย';
  document.getElementById('dishBenefit').value = m.w || '';
  document.getElementById('dishTags').value = (m.h || []).join(', ');
  document.getElementById('dishSteps').value = (m.r || []).join('\n');
  document.getElementById('dishTip').value = m.tip || '';
  document.getElementById('dishPublished').checked = !!m.is_published;
  var box = document.getElementById('dishIngRows');
  box.innerHTML = '';
  (m.b || []).concat(m.g || []).forEach(function (p) {
    dishAddIngredientRow(p[0], p[1], ingredientUseUnit(p, itm(p[0])), ingredientRatio(p, itm(p[0])));
  });
  for (const entry of m.estimatedConversions || []) {
    const row = Array.from(box.children).find(
      (el) =>
        el.querySelector('.dish-ing-id').value === entry.id &&
        el.querySelector('.dish-ing-unit').value === entry.unit,
    );
    if (!row) continue;
    row.querySelector('.dish-ing-ratio-note').textContent = 'อัตราประมาณ · ' + entry.raw + ' (แก้ไขได้)';
  }
  for (const entry of m.unitReview || []) {
    dishAddIngredientRow(entry.id, entry.quantity, entry.unit, null);
    const row = box.lastElementChild;
    row.dataset.review = JSON.stringify(entry);
    const note = document.createElement('b');
    note.textContent = 'รอตรวจ · ' + entry.raw + ' — 1 ' + entry.stockUnit + ' มีกี่' + entry.unit + '?';
    if (entry.estimatedUnitCost)
      note.textContent += ' เผื่อต้นทุน ' + entry.estimatedUnitCost + ' บาท/' + entry.unit;
    row.prepend(note);
    row.querySelector('.dish-ing-ratio').placeholder = 'เว้นว่างเพื่อรอตรวจ';
  }
  if (!box.children.length) dishAddIngredientRow();
  document.getElementById('dishSaveStatus').textContent =
    'กำลังแก้ไข: ' + m.n + ' · เมื่อบันทึกสำเร็จจะแสดงสถานะที่นี่';
  document.getElementById('dishSaveStatus').style.color = '';
  document.getElementById('dishForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function dishSave(ev) {
  if (ev) ev.preventDefault();
  if (!cloud || !cloudUser) return alert('กรุณาเข้าสู่ระบบ Supabase ด้วยบัญชีผู้ดูแล');
  var name = val('dishName').trim(),
    yieldCount = parseFloat(val('dishYield')),
    yieldMinInput = val('dishYieldMin').trim() === '' ? yieldCount : parseFloat(val('dishYieldMin')),
    yieldMaxInput = val('dishYieldMax').trim() === '' ? yieldCount : parseFloat(val('dishYieldMax')),
    price = parseFloat(val('dishPrice'));
  if (
    !name ||
    !yieldCount ||
    yieldCount < 1 ||
    !isFinite(price) ||
    price < 0 ||
    !Number.isFinite(yieldMinInput) ||
    !Number.isFinite(yieldMaxInput) ||
    yieldMinInput < 1 ||
    yieldMaxInput < yieldMinInput ||
    yieldCount < yieldMinInput ||
    yieldCount > yieldMaxInput
  )
    return alert('กรุณาตรวจจำนวนถุง: ค่ากลางต้องอยู่ระหว่างจำนวนต่ำสุดและสูงสุด');
  var youtubeRaw = val('dishYouTube').trim(),
    youtubeId = youtubeRaw ? dishYouTubeId(youtubeRaw) : '';
  if (youtubeRaw && !youtubeId) {
    alert('กรุณาตรวจสอบลิงก์ YouTube ให้ถูกต้อง');
    document.getElementById('dishYouTube').focus();
    return;
  }
  const pending = [];
  var b = [],
    g = [],
    invalid = '';
  document.querySelectorAll('#dishIngRows .dish-ing-row').forEach(function (row) {
    var id = row.querySelector('.dish-ing-id').value,
      q = parseFloat(row.querySelector('.dish-ing-qty').value),
      unit = row.querySelector('.dish-ing-unit').value,
      ratio = parseFloat(row.querySelector('.dish-ing-ratio').value);
    if (row.dataset.review && !row.querySelector('.dish-ing-ratio').value) {
      const entry = JSON.parse(row.dataset.review);
      if (id !== entry.id || q !== entry.quantity || unit !== entry.unit)
        invalid = 'กรุณาระบุอัตราแปลงของรายการที่แก้ไข';
      else pending.push(entry);
      return;
    }
    if (!id) return;
    if (!q || q <= 0 || !unit || !ratio || ratio <= 0) {
      invalid = 'กรุณากรอกปริมาณ หน่วยใช้ และอัตราแปลงให้ถูกต้อง';
      return;
    }
    (S.V.some(function (x) {
      return x.id === id;
    })
      ? b
      : g
    ).push([id, q, unit, ratio]);
  });
  if (invalid) return alert(invalid);
  if (pending.length && document.getElementById('dishPublished').checked)
    return alert('ยังมีหน่วยรอตรวจ ' + pending.length + ' รายการ กรุณาบันทึกเป็นฉบับร่าง');
  if (!b.length && !g.length) return alert('กรุณาเพิ่มวัตถุดิบอย่างน้อย 1 รายการ');
  var id =
      val('dishId') || 'dish_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
    status = document.getElementById('dishSaveStatus');
  status.textContent = 'กำลังอัปโหลดรูปและบันทึก...';
  var uploaded;
  try {
    uploaded = await dishUploadImage();
  } catch (e) {
    status.textContent = 'อัปโหลดรูปไม่สำเร็จ';
    return alert('อัปโหลดรูปไม่สำเร็จ: ' + e.message);
  }
  var data = {
    id: id,
    n: name,
    c: val('dishCat'),
    ic: '🍲',
    img: uploaded.url || '',
    imgPath: uploaded.path || '',
    yt: youtubeId ? 'https://www.youtube.com/watch?v=' + youtubeId : '',
    b: b,
    g: g,
    bg: yieldCount,
    sp: price,
    tm: val('dishTime').trim() || '20 นาที',
    lv: val('dishLevel'),
    w: val('dishBenefit').trim(),
    h: val('dishTags')
      .split(',')
      .map(function (x) {
        return x.trim();
      })
      .filter(Boolean),
    r: val('dishSteps')
      .split('\\n')
      .map(function (x) {
        return x.trim();
      })
      .filter(Boolean),
    tip: val('dishTip').trim(),
    bgMin: yieldMinInput,
    bgMax: yieldMaxInput,
  };
  const prior = dishAdminCache.find((d) => d.id === id);
  if (prior?.source) {
    data.source = prior.source;
    data.ingredientCostPerBag = prior.ingredientCostPerBag;
    data.laborCostPerBag = prior.laborCostPerBag;
    data.estimatedConversions = (prior.estimatedConversions || []).filter((e) =>
      b.concat(g).some((p) => p[0] === e.id && p[2] === e.unit && p[3] === e.ratio),
    );
    data.unitReview = pending;
    data.ingredientReview = pending.map((x) => x.raw);
  }
  var { error } = await cloud.from('dishes').upsert(
    {
      id: id,
      data: data,
      is_published: document.getElementById('dishPublished').checked,
      updated_by: cloudUser.id,
    },
    { onConflict: 'id' },
  );
  if (error) {
    status.textContent = 'บันทึกไม่สำเร็จ: ' + error.message;
    return alert('บันทึกไม่สำเร็จ: ' + error.message);
  }
  dishCurrentImageUrl = uploaded.url || '';
  dishCurrentImagePath = uploaded.path || '';
  var savedName = name;
  dishReset();
  status = document.getElementById('dishSaveStatus');
  status.textContent = '✓ บันทึกเมนู “' + savedName + '” สำเร็จแล้ว · ' + new Date().toLocaleString('th-TH');
  status.style.color = '#247a36';
  toast('💾 บันทึกเมนูแล้ว');
  await dishAdminRender();
  await refreshDishes();
}
async function dishDelete(id) {
  var m = dishAdminCache.find(function (x) {
    return x.id === id;
  });
  if (!m) return;
  ask('ลบเมนูนี้?', 'ต้องการลบ “' + m.n + '” ออกจากฐานข้อมูลใช่หรือไม่', async function () {
    const { error } = await cloud.from('dishes').delete().eq('id', id);
    if (error) return alert('ลบไม่สำเร็จ: ' + error.message);
    await dishAdminRender();
    await refreshDishes();
    toast('ลบเมนูแล้ว');
  });
}
async function dishAdminRender() {
  dishRenderStockItems();
  var list = document.getElementById('dishAdminList');
  if (!list) return;
  if (!cloud || !cloudUser) {
    list.innerHTML = '<div class="emp">🔒 กรุณาเข้าสู่ระบบ Supabase ก่อนจัดการเมนู</div>';
    return;
  }
  list.innerHTML = '<div class="emp">กำลังโหลดฐานข้อมูลกับข้าว...</div>';
  try {
    var result = await cloud
      .from('dishes')
      .select('id,data,is_published,updated_at')
      .order('updated_at', { ascending: false });
    if (result.error) throw result.error;
    var rows = result.data || [];
    var marker = rows.some(function (r) {
      return r.id === '__legacy_seeded__';
    });
    if (!marker) {
      var seed = (rows.length ? M : initialDishTemplates).map(function (m) {
        return { id: m.id, data: m, is_published: true, updated_by: cloudUser.id };
      });
      seed.push({
        id: '__legacy_seeded__',
        data: { seeded: true },
        is_published: false,
        updated_by: cloudUser.id,
      });
      const seeded = await cloud.from('dishes').upsert(seed, { onConflict: 'id' });
      if (seeded.error) throw seeded.error;
      result = await cloud
        .from('dishes')
        .select('id,data,is_published,updated_at')
        .order('updated_at', { ascending: false });
      if (result.error) throw result.error;
      rows = result.data || [];
    }
    dishDbInitialized = true;
    dishAdminCache = rows
      .filter(function (r) {
        return r.id !== '__legacy_seeded__';
      })
      .map(function (r) {
        return Object.assign({}, r.data, { is_published: r.is_published });
      });
    dishApplyRows(
      rows.filter(function (r) {
        return r.id !== '__legacy_seeded__';
      }),
    );
    list.innerHTML = dishAdminCache.length
      ? dishAdminCache
          .map(function (m) {
            return (
              '<div class="card ' +
              (m.is_published ? 'ok' : 'hl') +
              '"><div class="row nowrap"><div class="dish-admin-thumb">' +
              dishVisual(m) +
              '</div><div class="grow"><b>' +
              dishEsc(m.n) +
              (m.unitReview?.length ? ' · รอตรวจหน่วย ' + m.unitReview.length : '') +
              '</b><div class="mini">' +
              dishEsc(m.c) +
              ' · ทำได้ ' +
              dishEsc(yieldLabel(m)) +
              ' · ขาย ฿' +
              dishEsc(m.sp) +
              '</div><span class="tag ' +
              (m.is_published ? 't-g' : 't-y') +
              '">' +
              (m.is_published ? 'เผยแพร่หน้าบ้าน' : 'ยังไม่เผยแพร่') +
              '</span></div><button class="btn gh sm" onclick="dishEdit(\'' +
              dishEsc(m.id) +
              '\')">แก้ไข</button><button class="btn gh sm" style="color:var(--rd)" onclick="dishDelete(\'' +
              dishEsc(m.id) +
              '\')">ลบ</button></div></div>'
            );
          })
          .join('')
      : '<div class="emp">ยังไม่มีเมนูในฐานข้อมูล</div>';
    document.getElementById('dishSaveStatus').textContent =
      'เชื่อมต่อฐานข้อมูลแล้ว · ' + dishAdminCache.length + ' เมนู';
    if (!document.getElementById('dishIngRows').children.length) dishAddIngredientRow();
  } catch (e) {
    list.innerHTML = '<div class="emp">⚠️ โหลดฐานข้อมูลไม่สำเร็จ: ' + dishEsc(e.message) + '</div>';
  }
}
