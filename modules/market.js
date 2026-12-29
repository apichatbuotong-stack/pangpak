(function () {
  'use strict';

  if (typeof S === 'undefined' || typeof itm !== 'function') {
    console.warn('Interactive market: original app is unavailable.');

    return;
  }

  const $ = (id) => document.getElementById(id);

  const page = $('p3');

  if (!page) return;

  const stateFields = ['cart', 'prep', 'linePick', 'buyStore', 'sentLine'];

  const copy = (o) => JSON.parse(JSON.stringify(o));

  const currency = (n) =>
    new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB',

      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(n);

  const amount = (n) =>
    new Intl.NumberFormat('th-TH', {
      maximumFractionDigits: 3,
    }).format(n);

  let category = 'all',
    search = '',
    held = null,
    drag = null;

  let history = [],
    restoring = false,
    frame = 0,
    noticeTimer,
    printTimer;

  let previousFocus = null;

  const fine = matchMedia('(pointer:fine)');

  const reduceMotion = matchMedia('(prefers-reduced-motion:reduce)');

  function snapshot() {
    const out = {};

    stateFields.forEach((k) => (out[k] = copy(S[k] || {})));

    return out;
  }

  let tracked = snapshot();

  let trackedKey = JSON.stringify(tracked);

  const market = document.createElement('section');

  market.id = 'ppMarket';

  market.setAttribute('aria-label', 'หยิบผักใส่ตะกร้า');

  market.innerHTML = `

  <div class="pp-head">

    <div class="pp-brand">

      แผงผัก

      <em>หยิบความสด ใส่ตะกร้าของคุณ</em>

    </div>

    <div class="pp-sticker">สดใหม่ เลือกเองได้!</div>

  </div>

  <div class="pp-tools">

    <label class="pp-sr" for="ppSearch">ค้นหาสินค้า</label>

    <input id="ppSearch" type="search" placeholder="ค้นหาผักที่อยากได้…">

    <button class="pp-btn light" id="ppHelp" type="button">วิธีหยิบผัก ?</button>

  </div>

  <div class="pp-tools" id="ppFilters"></div>

  <div class="pp-layout">

    <div>

      <div class="pp-shelf" id="ppShelf"></div>

      <p class="pp-hint">

        ลากจากรูปผักลงตะกร้า หรือแตะผักแล้วแตะตะกร้า

        บนมือถือสามารถเลื่อนหน้าเพื่อดูสินค้าได้ตามปกติ

      </p>

    </div>

    <div class="pp-right">

      <div class="pp-basket" id="ppBasket" tabindex="0"

           role="button" aria-label="ตะกร้า: วางสินค้าที่หยิบไว้">

        <div class="pp-basket-title" id="ppDragHandle"><span>ตะกร้าความสด · ลากย้ายได้</span><div style="display:flex;gap:5px;align-items:center"><button class="pp-cancel-held" id="ppCancelHeld" type="button" disabled>ยกเลิกที่หยิบ</button><button class="pp-cancel-held" id="ppMobileCartClose" type="button" aria-label="ย่อตะกร้า" style="display:none">ย่อ ✕</button></div></div>

        <div class="pp-liner" id="ppLiner"></div>

      </div>

      <div class="pp-summary">

        <div class="pp-total-row">

          <div>

            <b id="ppCount">0 รายการ</b>

            <div class="mini" id="ppSaving">เลือกรายการที่ต้องการ</div>

          </div>

          <output class="pp-total" id="ppTotal">฿0.00</output>

        </div>

        <div class="pp-actions">

          <button class="pp-btn coral" id="ppReview" type="button">

            สรุปตะกร้า ↗

          </button>

          <button class="pp-btn light" id="ppUndo" type="button">

            ↶ ย้อนกลับ

          </button>

        </div>

        <div class="pp-hint">

          เพิ่มครั้งละ 0.5 กก. สำหรับสินค้าหน่วยกิโลกรัม

          หรือ 1 หน่วยสำหรับสินค้าอื่น

          ปรับจำนวนละเอียด บริการเตรียม และร้านผู้ขายได้ด้านล่าง

        </div>

      </div>

    </div>

  </div>`;

  page.prepend(market);

  const mobileCartBar = document.createElement('button');
  mobileCartBar.type = 'button';
  mobileCartBar.id = 'ppMobileCartBar';
  mobileCartBar.innerHTML =
    '<span><span class="pp-mobile-count" id="ppMobileCartCount">ตะกร้าของฉัน · 0 รายการ</span><br><span style="font-size:.7rem;font-weight:400">แตะเพื่อเปิดตะกร้า</span></span><span class="pp-mobile-total" id="ppMobileCartTotal">฿0</span>';
  document.body.append(mobileCartBar);
  mobileCartBar.addEventListener('click', () => {
    const panel = market.querySelector('.pp-right');
    if (!page.classList.contains('on')) go(3, null);
    panel.classList.toggle('pp-mobile-open');
    mobileCartBar.hidden = panel.classList.contains('pp-mobile-open');
  });
  $('ppMobileCartClose').addEventListener('click', (e) => {
    e.stopPropagation();
    market.querySelector('.pp-right').classList.remove('pp-mobile-open');
    mobileCartBar.hidden = false;
  });
  if (matchMedia('(max-width:600px)').matches) {
    $('ppMobileCartClose').style.display = 'inline-flex';
  }

  page.classList.add('pp-simple');

  const toggle = document.createElement('button');

  toggle.type = 'button';

  toggle.className = 'pp-btn light pp-original-toggle';

  toggle.textContent = 'แสดงรายการแบบละเอียด';

  market.after(toggle);

  toggle.onclick = () => {
    const simple = page.classList.toggle('pp-simple');

    toggle.textContent = simple ? 'แสดงรายการแบบละเอียด' : 'ซ่อนรายการแบบละเอียด';
  };

  const ghost = document.createElement('div');

  ghost.id = 'ppGhost';

  ghost.hidden = true;

  ghost.setAttribute('aria-hidden', 'true');

  document.body.append(ghost);

  const glove = document.createElement('div');

  glove.id = 'ppGlove';

  glove.hidden = true;

  glove.setAttribute('aria-hidden', 'true');

  glove.innerHTML = `<svg viewBox="0 0 58 62" width="48" height="55">

  <path d="M16 57 12 45 9 31Q8 25 13 24L17 29 16 19

    Q16 14 21 14L26 19Q26 13 31 15L36 21Q38 15 42 19

    L46 26Q52 23 53 30L50 45 41 57Z"

    fill="#f2766a" stroke="#a8392f" stroke-width="2.2"

    stroke-linejoin="round"/>

  <path d="M13 32Q23 24 31 29L37 35Q38 39 34 41L24 36"

    fill="none" stroke="#a8392f" stroke-width="2.2"/>

</svg>`;

  document.body.append(glove);

  const notice = document.createElement('div');

  notice.className = 'pp-announce';

  notice.hidden = true;

  notice.setAttribute('role', 'status');

  notice.setAttribute('aria-live', 'polite');

  document.body.append(notice);

  const receipt = document.createElement('dialog');

  receipt.id = 'ppReceipt';

  receipt.setAttribute('aria-labelledby', 'ppReceiptTitle');

  receipt.innerHTML = `

  <div class="pp-paper">

    <h2 id="ppReceiptTitle">แผงผัก</h2>

    <div class="pp-paper-sub">ความสดเต็มตะกร้า · สรุปรายการที่เลือกส่ง</div>

    <div id="ppReceiptLines"></div>

    <div class="pp-total-row" style="margin-top:18px">

      <b>ยอดรวม</b>

      <output class="pp-total" id="ppReceiptTotal"></output>

    </div>

    <label for="ppBuyer">ชื่อผู้สั่งซื้อ</label>

    <input id="ppBuyer" autocomplete="name" maxlength="100"

           placeholder="กรอกชื่อผู้สั่งซื้อ">

    <p class="pp-hint">

      ขั้นตอนถัดไปใช้ระบบเดิม: บันทึกคำสั่งซื้อบน Supabase

      แล้วเปิดหน้าต่างแชร์ LINE คุณต้องเลือกผู้รับและกดส่งเอง

      ไม่ใช่การยืนยันชำระเงินหรือยืนยันการจัดส่ง

    </p>

    <div class="pp-actions">

      <button id="ppSend" class="pp-btn" type="button">

        บันทึกแล้วแชร์ LINE ↗

      </button>

      <button id="ppCloseReceipt" class="pp-btn light" type="button">

        กลับไปเลือกผัก

      </button>

    </div>

  </div>`;

  document.body.append(receipt);

  function announce(text) {
    clearTimeout(noticeTimer);

    notice.textContent = text;

    notice.hidden = false;

    noticeTimer = setTimeout(() => (notice.hidden = true), 1800);
  }

  /* All product/user strings are inserted as text, not HTML. */

  function produce(it) {
    const node = document.createElement('div');

    node.className = 'pp-produce';

    const index = typeof lastPhoto === 'function' ? lastPhoto(it.id) : -1;

    const url = index >= 0 && S.buys[index] ? S.buys[index].ph : null;

    if (typeof url === 'string' && /^(https:\/\/|data:image\/(?:jpeg|png|webp);base64,)/i.test(url)) {
      const img = document.createElement('img');

      img.src = url;

      img.alt = '';

      img.loading = 'lazy';

      img.draggable = false;

      img.onerror = () => {
        node.replaceChildren(document.createTextNode(it.ic || '🥬'));
      };

      node.append(img);
    } else {
      node.textContent = it.ic || '🥬';
    }

    return node;
  }

  function visibleItems() {
    return S.V.filter((it) => {
      if (it.ok !== 1 || it.archived) return false;

      if (category !== 'all' && it.c !== category) return false;

      return !search || String(it.n).toLowerCase().includes(search);
    });
  }

  function cartItems() {
    return Object.keys(S.cart || {})

      .map((id) => ({ it: itm(id), order: itm(id) ? cartQuote(itm(id), S.cart[id]) : null }))

      .filter((x) => x.it && Number(x.order?.q) > 0);
  }

  function renderFilters() {
    $('ppFilters').replaceChildren();

    [
      ['all', 'สินค้าทั้งหมด'],
      ['G', 'ผักทั่วไป'],
      ['S', 'ผักปรุงรส'],
      ['L', 'ผักพื้นบ้าน'],
      ['P', 'เนื้อสัตว์/ไข่'],
      ['D', 'ของแห้ง'],
      ['O', 'บรรจุภัณฑ์'],
    ].forEach(([key, name]) => {
      const button = document.createElement('button');

      button.type = 'button';

      button.className = 'pp-btn pp-filter' + (category === key ? ' active' : '');

      button.textContent = name;

      button.setAttribute('aria-pressed', String(category === key));

      button.onclick = () => {
        category = key;

        renderFilters();

        renderShelf();
      };

      $('ppFilters').append(button);
    });
  }

  function renderShelf() {
    const shelf = $('ppShelf');

    shelf.replaceChildren();

    const list = visibleItems();

    if (!list.length) {
      const empty = document.createElement('p');

      empty.textContent = 'ไม่พบสินค้าในหมวดหรือคำค้นนี้';

      shelf.append(empty);

      return;
    }

    list.forEach((it) => {
      const button = document.createElement('button');

      button.type = 'button';

      button.dataset.product = it.id;

      button.className =
        'pp-product' + (S.cart[it.id] ? ' used' : '') + (held === it.id ? ' selected' : '');

      button.setAttribute(
        'aria-label',

        `หยิบ ${it.n} ราคา ${pz(it)} บาทต่อ ${it.u}`,
      );

      button.setAttribute('aria-pressed', String(held === it.id));

      const pan = document.createElement('div');

      pan.className = 'pp-pan';

      const inner = document.createElement('div');

      inner.className = 'pp-pan-inner';

      inner.append(produce(it));

      pan.append(inner);

      const tag = document.createElement('span');

      tag.className = 'pp-tag';

      const name = document.createElement('b');

      name.textContent = it.n;

      const price = document.createElement('small');

      price.textContent =
        currency(pz(it)) + ' / ' + it.u + (it.clr > 0 && it.clr < it.p ? ' · ลดราคา' : '');

      tag.append(name, price);

      const stock = document.createElement('span');

      stock.className = 'pp-stock' + (it.s <= 0 ? ' low' : '');

      stock.textContent = it.s <= 0 ? 'สต๊อก 0 · ยังเปิดรับสั่ง' : 'คงเหลือ ' + amount(it.s) + ' ' + it.u;

      button.append(pan, tag, stock);

      shelf.append(button);
    });
  }

  function animateTotal(value) {
    const output = $('ppTotal');

    cancelAnimationFrame(output._raf);

    const start = output._value || 0;

    const started = performance.now();

    function tick(time) {
      const p = reduceMotion.matches ? 1 : Math.min(1, (time - started) / 450);

      output._value = start + (value - start) * (1 - Math.pow(1 - p, 3));

      output.textContent = currency(output._value);

      if (p < 1) output._raf = requestAnimationFrame(tick);
    }

    output._raf = requestAnimationFrame(tick);
  }

  function adjust(id, delta) {
    const it = itm(id);

    if (!it) return;

    qc(id, delta);

    scheduleRender();
  }

  function renderBasket() {
    const items = cartItems();

    const liner = $('ppLiner');

    const focused = document.activeElement;
    const signature = JSON.stringify(
      items.map(({ it, order }) => [
        it.id,
        it.n,
        it.u,
        it.c,
        it.p,
        it.clr,
        order.q,
        mode[it.id] || 'weight',
        prepOf(it.id),
      ]),
    );
    if (liner.dataset.renderSignature === signature) {
      $('ppCancelHeld').disabled = !held;
      $('ppUndo').disabled = !history.length;
      return;
    }
    liner.dataset.renderSignature = signature;

    const focusId = liner.contains(focused) ? focused.dataset.id : null;

    const focusAction = liner.contains(focused) ? focused.dataset.action : null;

    $('ppCancelHeld').disabled = !held;

    const panel = liner.closest('.pp-right');
    const oldGrid = liner.querySelector('.pp-basket-items');
    const scrollGrid = oldGrid?.scrollTop || 0,
      scrollPanel = panel?.scrollTop || 0;
    const oldTile = focused?.closest('.pp-basket-item');
    const anchorId = oldTile?.dataset.productId;
    const anchorTop = oldTile?.getBoundingClientRect().top;
    liner.replaceChildren();

    if (!items.length) {
      const empty = document.createElement('div');

      empty.className = 'pp-empty';

      const icon = document.createElement('span');

      icon.textContent = '🧺';

      empty.append(
        icon,
        document.createTextNode(held ? 'แตะที่นี่เพื่อวางผักที่หยิบไว้' : 'ตะกร้ายังว่าง หยิบผักที่ชอบได้เลย'),
      );

      liner.append(empty);
    } else {
      const grid = document.createElement('div');

      grid.className = 'pp-basket-items';

      let lastGroup = '';
      const groupOf = (it) =>
        ['G', 'S', 'L'].includes(it.c) ? 0 : it.c === 'P' ? 1 : it.c === 'D' ? 2 : 3;
      items
        .slice()
        .sort((a, b) => groupOf(a.it) - groupOf(b.it))
        .forEach(({ it, order }) => {
          const group = ['🥬 ผักสด', '🥩 เนื้อสัตว์/ไข่', '🧂 ของแห้งและเครื่องปรุง', '📦 อื่น ๆ'][groupOf(it)];
          if (group !== lastGroup) {
            const h = document.createElement('h4');
            h.className = 'pp-group-heading';
            h.textContent = group;
            grid.append(h);
            lastGroup = group;
          }

          const tile = document.createElement('div');

          tile.className = 'pp-basket-item';
          tile.dataset.productId = it.id;

          tile.append(produce(it));

          const name = document.createElement('b');

          name.textContent = it.n;

          const quantity = document.createElement('div');

          quantity.className = 'pp-item-qty';

          quantity.textContent = qtyText(it, order.q) + (externalIngredient(it) ? ' · ร้านอื่น' : '');

          const controls = document.createElement('div');

          controls.className = 'pp-qty';

          [-1, 1].forEach((delta) => {
            const btn = document.createElement('button');

            btn.type = 'button';

            btn.textContent = delta === 1 ? '+' : '−';

            btn.dataset.id = it.id;

            btn.dataset.action = delta === 1 ? 'plus' : 'minus';

            btn.setAttribute(
              'aria-label',

              (delta === 1 ? 'เพิ่ม ' : 'ลด ') + it.n,
            );

            btn.onclick = (e) => {
              e.stopPropagation();

              if (held) cancelHeld();

              adjust(it.id, delta);
            };

            controls.append(btn);
          });

          const remove = document.createElement('button');

          remove.type = 'button';

          remove.className = 'pp-remove';

          remove.textContent = '×';

          remove.dataset.id = it.id;

          remove.dataset.action = 'remove';

          remove.setAttribute('aria-label', 'นำ ' + it.n + ' ออกจากตะกร้า');

          remove.onclick = (e) => {
            e.stopPropagation();

            cancelHeld();

            delCart(it.id);

            announce('นำ ' + it.n + ' ออกแล้ว');
          };

          tile.append(name, quantity, controls);

          const modeRow = document.createElement('div');
          modeRow.className = 'pp-basket-mode';
          [
            ['weight', '⚖️ น้ำหนัก'],
            ['money', '💰 จำนวนเงิน'],
          ].forEach(([value, label]) => {
            const modeButton = document.createElement('button');
            modeButton.type = 'button';
            modeButton.dataset.id = it.id;
            modeButton.dataset.action = 'mode-' + value;
            modeButton.textContent = label;
            modeButton.classList.toggle('on', (mode[it.id] || 'weight') === value);
            if (value === 'money') modeButton.classList.add('money');
            modeButton.addEventListener('click', (e) => {
              e.stopPropagation();
              mode[it.id] = value;
              renderBasket();
            });
            modeRow.append(modeButton);
          });
          if (!externalIngredient(it)) tile.append(modeRow);

          if (!externalIngredient(it) && (mode[it.id] || 'weight') === 'money') {
            const moneyRow = document.createElement('div');
            moneyRow.className = 'pp-basket-money';
            [5, 10, 15, 20].forEach((amountValue) => {
              const moneyButton = document.createElement('button');
              moneyButton.type = 'button';
              moneyButton.dataset.id = it.id;
              moneyButton.dataset.action = 'money-' + amountValue;
              moneyButton.textContent = amountValue + ' บาท';
              moneyButton.addEventListener('click', (e) => {
                e.stopPropagation();
                moneyAdd(it.id, amountValue);
                mode[it.id] = 'money';
              });
              moneyRow.append(moneyButton);
            });
            const custom = document.createElement('button');
            custom.type = 'button';
            custom.textContent = 'กำหนดเอง';
            custom.onclick = (e) => {
              e.stopPropagation();
              moneyCustom(it.id);
            };
            moneyRow.append(custom);
            tile.append(moneyRow);
          }

          if (isShop(it.id)) {
            const prepBox = document.createElement('div');
            prepBox.className = 'pp-prep-control';
            const prepLabel = document.createElement('label');
            const prepCheck = document.createElement('input');
            prepCheck.type = 'checkbox';
            prepCheck.dataset.id = it.id;
            prepCheck.dataset.action = 'prep-toggle';
            prepCheck.checked = prepOf(it.id) > 0;
            const prepText = document.createElement('span');
            prepText.textContent = '✂️ บริการเตรียม';
            prepCheck.addEventListener('click', (e) => e.stopPropagation());
            prepCheck.addEventListener('change', () => {
              setPrepVal(it.id, prepCheck.checked ? prepOf(it.id) || 1 : 0);
            });
            prepLabel.append(prepCheck, prepText);
            const prepSelectBox = document.createElement('select');
            prepSelectBox.dataset.id = it.id;
            prepSelectBox.dataset.action = 'prep-method';
            prepSelectBox.disabled = prepOf(it.id) === 0;
            PREP.forEach((label, index) => {
              if (index === 0) return;
              const option = document.createElement('option');
              option.value = String(index);
              option.textContent = label;
              option.selected = prepOf(it.id) === index;
              prepSelectBox.append(option);
            });
            prepSelectBox.addEventListener('click', (e) => e.stopPropagation());
            prepSelectBox.addEventListener('change', () => setPrepVal(it.id, prepSelectBox.value));
            prepBox.addEventListener('click', (e) => e.stopPropagation());
            prepBox.append(prepLabel, prepSelectBox);
            tile.append(prepBox);
          }

          tile.append(remove);
          grid.append(tile);
        });

      liner.append(grid);
    }

    const total = items.reduce((sum, x) => sum + (externalIngredient(x.it) ? 0 : x.order.total), 0);

    const saving = items.reduce((sum, x) => sum + Math.max(0, x.it.p - pz(x.it)) * x.order.q, 0);

    $('ppCount').textContent = items.length + ' รายการ';
    const mobileCount = $('ppMobileCartCount');
    const mobileTotal = $('ppMobileCartTotal');
    if (mobileCount) mobileCount.textContent = 'ตะกร้าของฉัน · ' + items.length + ' รายการ';
    if (mobileTotal) mobileTotal.textContent = currency(total);

    $('ppSaving').textContent =
      saving > 0 ? 'ประหยัด ' + currency(saving) : 'เลือกบริการเตรียมได้ในแต่ละรายการ';

    if (items.some((x) => externalIngredient(x.it)))
      $('ppSaving').textContent = 'ยอดรวมไม่รวมรายการซื้อร้านอื่น';
    $('ppReview').disabled = !items.length;

    $('ppUndo').disabled = !history.length;

    animateTotal(total);

    if (focusId && focusAction) {
      const next = [...liner.querySelectorAll('[data-id][data-action]')].find(
        (btn) => btn.dataset.id === focusId && btn.dataset.action === focusAction,
      );

      if (next) next.focus({ preventScroll: true });
      else if (anchorId) {
        const tile = [...liner.querySelectorAll('.pp-basket-item')].find(
          (t) => t.dataset.productId === anchorId,
        );
        tile?.querySelector('button')?.focus({ preventScroll: true });
      }
    }
    const newGrid = liner.querySelector('.pp-basket-items');
    if (newGrid) newGrid.scrollTop = scrollGrid;
    if (panel) panel.scrollTop = scrollPanel;
    if (anchorId && Number.isFinite(anchorTop) && newGrid) {
      const tile = [...newGrid.querySelectorAll('.pp-basket-item')].find(
        (t) => t.dataset.productId === anchorId,
      );
      if (tile) {
        const delta = tile.getBoundingClientRect().top - anchorTop;
        newGrid.scrollTop += delta;
      }
    }
  }

  function render() {
    document.body.classList.toggle('pp-mode', page.classList.contains('on'));

    renderShelf();

    renderBasket();
  }

  function scheduleRender() {
    if (frame) return;

    frame = requestAnimationFrame(() => {
      frame = 0;

      render();
    });
  }

  /* Track cart-related state only; Undo never restores stock or cloud orders. */

  const originalSave = window.save;

  window.save = function () {
    const next = snapshot();

    const key = JSON.stringify(next);

    if (key !== trackedKey) {
      if (!restoring) {
        history.push(tracked);

        if (history.length > 40) history.shift();
      }

      tracked = next;

      trackedKey = key;
    }

    const result = originalSave.apply(this, arguments);

    scheduleRender();

    return result;
  };

  function undoCart() {
    if (!history.length) return;

    if (receipt.open) receipt.close();

    cancelHeld();

    const old = history.pop();

    restoring = true;

    try {
      stateFields.forEach((k) => (S[k] = copy(old[k] || {})));

      /* Do not restore references to products removed by cloud refresh. */

      Object.keys(S.cart).forEach((id) => {
        if (!itm(id)) {
          stateFields.forEach((k) => delete S[k][id]);
        }
      });

      save();

      cartList();

      vlist();

      badge();

      vslideRender();
    } finally {
      restoring = false;
    }

    render();

    announce('ย้อนกลับการเปลี่ยนแปลงตะกร้าแล้ว');
  }

  function isInsideBasket(x, y) {
    const rect = $('ppBasket').getBoundingClientRect();

    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function moveGhost(x, y, type) {
    ghost.style.left = x + 'px';

    ghost.style.top = y + 'px';

    glove.style.left = x + 'px';

    glove.style.top = y + 'px';

    glove.hidden = type === 'touch' || !fine.matches;

    $('ppBasket').classList.toggle('hover', isInsideBasket(x, y));
  }

  function openCartPopup() {
    const panel = $('ppMarket').querySelector('.pp-right');
    if (!panel) return;
    panel.classList.add('pp-popup-open');
    if (matchMedia('(max-width:600px)').matches) {
      panel.classList.remove('pp-mobile-open');
      if ($('ppMobileCartBar')) $('ppMobileCartBar').hidden = false;
    }
    if (!panel.dataset.positioned) {
      panel.style.left = 'auto';
      panel.style.top = 'auto';
      panel.style.right = '12px';
      panel.style.bottom = 'calc(78px + env(safe-area-inset-bottom))';
    }
  }

  function selectProduct(id, x, y, type) {
    const it = itm(id);

    if (!it || it.ok !== 1) return;

    cancelHeld();

    held = id;

    ghost.replaceChildren(produce(it));

    const caption = document.createElement('small');

    caption.textContent = it.n;

    ghost.append(caption);

    ghost.hidden = false;

    moveGhost(x, y, type);

    renderShelf();
  }

  function cancelHeld() {
    held = null;

    drag = null;

    ghost.hidden = true;

    glove.hidden = true;

    $('ppBasket').classList.remove('hover');

    $('ppShelf')
      .querySelectorAll('.selected')
      .forEach((node) => {
        node.classList.remove('selected');

        node.setAttribute('aria-pressed', 'false');
      });
  }

  function addHeld() {
    if (!held) return;

    const id = held,
      it = itm(id);

    cancelHeld();

    if (!it || it.ok !== 1) {
      announce('สินค้านี้ไม่ได้เปิดขายแล้ว');

      return;
    }

    adjust(id, 1);

    announce('ใส่ ' + it.n + ' ลงตะกร้าแล้ว');
  }

  function armDrag() {
    if (!drag || drag.active) return;

    const d = drag;

    d.active = true;

    d.source.style.touchAction = 'none';

    selectProduct(d.id, d.lastX, d.lastY, d.type);

    /* selectProduct clears gesture state; restore this gesture. */

    drag = d;

    try {
      d.source.setPointerCapture(d.pointerId);
    } catch (e) {}
  }

  $('ppShelf').addEventListener('pointerdown', (e) => {
    if (matchMedia('(max-width:600px)').matches) return;
    const source = e.target.closest('[data-product]');

    if (!source || e.button !== 0) return;

    /* Clicking the product already held cancels the selection. */
    if (held === source.dataset.product) {
      cancelHeld();
      renderShelf();
      announce('ยกเลิกการหยิบแล้ว');
      e.preventDefault();
      return;
    }

    const gesture = {
      id: source.dataset.product,
      source,
      pointerId: e.pointerId,

      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,

      type: e.pointerType,
      active: false,
      timer: null,
    };

    drag = gesture;

    if (e.pointerType === 'touch') {
      /* Hold briefly to drag; quick swipes remain native page scrolling. */

      gesture.timer = setTimeout(armDrag, 220);
    } else {
      armDrag();

      e.preventDefault();
    }
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (panelDrag && panelDrag.id === e.pointerId) return;

      if (drag && e.pointerId === drag.pointerId) {
        drag.lastX = e.clientX;

        drag.lastY = e.clientY;

        const distance = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);

        if (!drag.active && distance > 8) {
          clearTimeout(drag.timer);

          drag = null;

          return;
        }

        if (drag.active) {
          if (e.cancelable) e.preventDefault();

          moveGhost(e.clientX, e.clientY, e.pointerType);
        }
      } else if (held && e.pointerType !== 'touch') {
        moveGhost(e.clientX, e.clientY, e.pointerType);
      }
    },
    { passive: false },
  );

  window.addEventListener('pointerup', (e) => {
    if (!drag || drag.pointerId !== e.pointerId) return;

    const d = drag;

    clearTimeout(d.timer);

    d.source.style.touchAction = 'pan-y';

    drag = null;

    const moved = Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8;

    if (d.active && moved) {
      if (isInsideBasket(e.clientX, e.clientY)) addHeld();
      else {
        cancelHeld();

        announce('วางลงในตะกร้าทางด้านขวาหรือด้านล่าง');
      }
    } else if (!d.active) {
      selectProduct(d.id, e.clientX, e.clientY, e.pointerType);

      announce('หยิบแล้ว แตะตะกร้าเพื่อวาง');
    } else {
      announce('หยิบแล้ว แตะตะกร้าเพื่อวาง');
    }
  });

  window.addEventListener('pointercancel', () => {
    if (drag) {
      clearTimeout(drag.timer);

      drag.source.style.touchAction = 'pan-y';
    }

    cancelHeld();
  });

  $('ppShelf').addEventListener('click', (e) => {
    if (matchMedia('(max-width:600px)').matches) {
      const source = e.target.closest('[data-product]');
      if (!source) return;
      const it = itm(source.dataset.product);
      if (!it || it.ok !== 1) return;
      const dlg = document.createElement('dialog');
      dlg.className = 'pp-mobile-order';
      const title = document.createElement('h3');
      title.textContent = it.n + ' · ' + currency(pz(it)) + '/' + it.u;
      dlg.append(title);
      const label = document.createElement('p');
      label.textContent = 'ตามจำนวนเงิน';
      dlg.append(label);
      [5, 10, 15, 20].forEach((n) => {
        const btn = document.createElement('button');
        btn.textContent = n + ' บาท';
        btn.disabled = !(pz(it) > 0);
        btn.onclick = () => {
          moneyAdd(it.id, n);
          dlg.close();
        };
        dlg.append(btn);
      });
      const custom = document.createElement('button');
      custom.textContent = 'กำหนดเอง (ขั้นต่ำ 5 บาท)';
      custom.onclick = () => {
        dlg.close();
        moneyCustom(it.id);
      };
      dlg.append(custom);
      const wt = document.createElement('p');
      wt.textContent = 'ตามน้ำหนัก / จำนวน (' + it.u + ')';
      dlg.append(wt);
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0.001';
      input.step = '0.001';
      input.value = S.cart[it.id] ? fmt(cartQuote(it, S.cart[it.id]).q) : 0.5;
      dlg.append(input);
      const add = document.createElement('button');
      add.textContent = 'เพิ่มลงตะกร้า';
      add.onclick = () => {
        if (input.checkValidity() && Number(input.value) > 0) {
          wSet(it.id, input.value);
          dlg.close();
        } else input.reportValidity();
      };
      dlg.append(add);
      const cancel = document.createElement('button');
      cancel.textContent = 'ยกเลิก';
      cancel.onclick = () => dlg.close();
      dlg.append(cancel);
      dlg.addEventListener('close', () => dlg.remove());
      document.body.append(dlg);
      dlg.showModal();
      return;
    }
    /* Keyboard and assistive-technology activation. */

    if (e.detail !== 0) return;

    const source = e.target.closest('[data-product]');

    if (!source) return;

    const rect = source.getBoundingClientRect();

    selectProduct(
      source.dataset.product,

      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      'keyboard',
    );

    announce('หยิบแล้ว เลื่อนไปที่ตะกร้าและกด Enter เพื่อวาง');
  });

  $('ppBasket').addEventListener('click', (e) => {
    if (e.target.closest('button,input,select,.pp-prep-control,.pp-basket-item,.pp-qty,.pp-remove'))
      return;

    if (held) addHeld();
  });

  $('ppBasket').addEventListener('keydown', (e) => {
    if (e.target !== $('ppBasket')) return;

    if ((e.key === 'Enter' || e.key === ' ') && held) {
      e.preventDefault();

      addHeld();
    }
  });

  $('ppSearch').addEventListener('input', (e) => {
    search = e.target.value.trim().toLowerCase();

    renderShelf();
  });

  $('ppHelp').onclick = () => {
    say(
      'วิธีหยิบผักใส่ตะกร้า',

      'คอมพิวเตอร์: ลากรูปผักลงตะกร้า หรือคลิกผักแล้วคลิกตะกร้า\n\n' +
        'มือถือ: แตะผักแล้วแตะตะกร้า หรือแตะค้างประมาณครู่หนึ่งเพื่อเริ่มลาก\n\n' +
        'กด + / − ในตะกร้าเพื่อปรับจำนวน\n' +
        'ตั้งค่าน้ำหนักละเอียด บริการเตรียม และร้านผู้ขายในรายการด้านล่าง\n\n' +
        'สต๊อกที่แสดงเป็นข้อมูลอ้างอิง การใส่ตะกร้าไม่จองหรือตัดสต๊อก',
    );
  };

  function selectedOrderItems() {
    return cartItems().filter((x) => lineIsPicked(x.it.id));
  }

  function review() {
    cancelHeld();

    const items = selectedOrderItems();

    if (!items.length) {
      announce('กรุณาติ๊กรายการที่จะส่งในรายการด้านล่างก่อน');

      $('cartBox').scrollIntoView({ behavior: 'smooth', block: 'start' });

      return;
    }

    previousFocus = document.activeElement;

    clearInterval(printTimer);

    $('ppReceiptLines').replaceChildren();

    $('ppReceiptTotal').textContent = currency(
      items.reduce((sum, x) => sum + (externalIngredient(x.it) ? 0 : x.order.total), 0),
    );

    $('ppBuyer').value = $('orderBuyerName').value || '';

    receipt.showModal();

    let index = 0;

    const print = () => {
      if (!receipt.open || index >= items.length) {
        clearInterval(printTimer);

        return;
      }

      const { it, order } = items[index++];

      const row = document.createElement('div');

      row.className = 'pp-receipt-line';

      const left = document.createElement('div');

      left.textContent = it.n;

      const detail = document.createElement('small');

      const prep = prepOf(it.id);

      detail.textContent =
        qtyText(it, order.q) + ' · ' + defaultBuyStore(it) + (prep ? ' · ' + PREP[prep] : '');

      left.append(detail);

      const right = document.createElement('b');

      right.textContent = externalIngredient(it) ? 'เช็กราคา' : currency(order.total);

      row.append(left, right);

      $('ppReceiptLines').append(row);
    };

    print();

    printTimer = setInterval(print, 110);
  }

  $('ppReview').onclick = review;

  $('ppUndo').onclick = undoCart;
  $('ppCancelHeld').onclick = (e) => {
    e.stopPropagation();
    if (!held) return;
    cancelHeld();
    renderBasket();
    announce('ยกเลิกผักที่หยิบไว้แล้ว ยังไม่ได้เพิ่มลงตะกร้า');
  };

  let panelDrag = null;
  const panelHandle = $('ppDragHandle');
  panelHandle.addEventListener('pointerdown', (e) => {
    if (matchMedia('(max-width:600px)').matches || e.target.closest('button')) return;
    const panel = panelHandle.closest('.pp-right');
    const rect = panel.getBoundingClientRect();
    panelDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
    panel.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  window.addEventListener('pointermove', (e) => {
    if (!panelDrag || panelDrag.id !== e.pointerId) return;
    const panel = panelHandle.closest('.pp-right');
    const maxLeft = Math.max(8, document.documentElement.clientWidth - panel.offsetWidth - 8);
    const maxTop = Math.max(8, document.documentElement.clientHeight - panel.offsetHeight - 8);
    const left = Math.max(8, Math.min(maxLeft, panelDrag.left + e.clientX - panelDrag.x));
    const top = Math.max(8, Math.min(maxTop, panelDrag.top + e.clientY - panelDrag.y));
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
    panel.dataset.positioned = '1';
  });
  window.addEventListener('pointerup', (e) => {
    if (panelDrag && panelDrag.id === e.pointerId) panelDrag = null;
  });
  window.addEventListener('pointercancel', (e) => {
    if (panelDrag && panelDrag.id === e.pointerId) panelDrag = null;
  });

  $('ppCloseReceipt').onclick = () => receipt.close();

  receipt.addEventListener('close', () => {
    clearInterval(printTimer);

    previousFocus?.focus({ preventScroll: true });
  });

  receipt.addEventListener('click', (e) => {
    if (e.target === receipt) {
      const r = receipt.getBoundingClientRect();

      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        receipt.close();
    }
  });

  $('ppSend').onclick = async () => {
    if (previewOnly) return toast('โหมดทดลอง ยังไม่ส่งคำสั่งซื้อหรือเปิด LINE');
    const input = $('ppBuyer');

    const name = input.value.trim();

    if (!name) {
      input.focus();

      announce('กรุณากรอกชื่อผู้สั่งซื้อ');

      return;
    }

    if (typeof cloud === 'undefined' || !cloud) {
      announce('ระบบร้านค้ายังไม่พร้อม');

      return;
    }

    $('orderBuyerName').value = name;

    /* Original toLine retains its Supabase insertion and LINE sharing logic. */

    receipt.close();

    await toLine();
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      cancelHeld();

      return;
    }

    const editing = e.target.closest('input,textarea,select,[contenteditable=true]');

    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === 'z' &&
      !editing &&
      page.classList.contains('on') &&
      !receipt.open
    ) {
      e.preventDefault();

      undoCart();
    }
  });

  /* Refresh when original cart, admin or cloud routines change the DOM. */

  new MutationObserver(scheduleRender).observe($('cartBox'), {
    childList: true,
    subtree: true,
  });

  new MutationObserver(scheduleRender).observe(page, {
    attributes: true,
    attributeFilter: ['class'],
  });

  const originalGo = window.go;

  window.go = function () {
    cancelHeld();

    const result = originalGo.apply(this, arguments);

    scheduleRender();

    return result;
  };

  renderFilters();

  render();
  openCartPopup();

  /* Keep the original home page (กับข้าว) as the startup screen. */
})();
