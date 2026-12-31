/* ========== 4 ป้าย ========== */
var TH = {
  g: ['#1b5e20', '#66bb6a', '#fff', '#c5e1a5'],
  o: ['#bf360c', '#ff9800', '#fff', '#ffe0b2'],
  d: ['#101418', '#2c3438', '#fff', '#ffd54f'],
  p: ['#880e4f', '#ec407a', '#fff', '#f8bbd0'],
};
function rr(x, a, b, w, h, r) {
  x.beginPath();
  if (x.roundRect) x.roundRect(a, b, w, h, r);
  else x.rect(a, b, w, h);
}
function draw() {
  var c = document.getElementById('cv');
  if (!c) return;
  var x = c.getContext('2d'),
    th = val('sTheme') || 'g',
    T = TH[th] || TH.g;
  var g = x.createLinearGradient(0, 0, 540, 1920);
  g.addColorStop(0, T[0]);
  g.addColorStop(1, T[1]);
  x.fillStyle = g;
  x.fillRect(0, 0, 1080, 1920);
  x.globalAlpha = 0.07;
  x.font = '700px serif';
  x.fillStyle = T[2];
  x.fillText('🥬', 150, 900);
  x.globalAlpha = 1;
  x.textAlign = 'center';
  x.fillStyle = T[3];
  x.font = '700 42px "Noto Sans Thai"';
  x.fillText('◆ เมนูวันนี้ ◆', 540, 210);
  x.fillStyle = T[2];
  x.font = '800 84px "Noto Sans Thai"';
  var nm = val('sName');
  const split = nm.indexOf(' ');
  const names = x.measureText(nm).width > 920 && split>0 ? [nm.slice(0,split),nm.slice(split+1)] : [nm];
  names.forEach((line,i)=>x.fillText(line,540,(names.length===1 ? 377 : 324)+i*100,920));
  x.fillStyle = T[3];
  x.font = '600 38px "Noto Sans Thai"';
  x.fillText(val('sSub'), 540, 505, 930);
  x.strokeStyle = T[3];
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(180, 550);
  x.lineTo(900, 550);
  x.stroke();
  var L = S.sel.map(mOf).filter(Boolean).slice(0, 8),
    sp = val('sPrice') === '1';
  if (L.length) {
    x.textAlign = 'left';
    L.forEach(function (m, i) {
      const slot = 980 / L.length;
      const y = 590 + (i + .5) * slot;
      const height = Math.min(slot - 20, 540);
      if (L.length <= 3) {
        x.fillStyle = 'rgba(255,255,255,.14)';
        rr(x, 80, y - height / 2, 920, height, 36);
        x.fill();
        x.textAlign = 'center';
        x.fillStyle = T[2];
        x.font = '96px serif';
        x.fillText(m.ic || '🍽️',540,y - (sp ? 45 : 10));
        x.font = '800 66px "Noto Sans Thai"';
        x.fillText(m.n,540,y + (sp ? 38 : 88),830);
        if (sp) {
          x.fillStyle = 'rgba(0,0,0,.38)';
          rr(x,364,y+56,352,84,40);
          x.fill();
          x.fillStyle = T[2];
          x.font = '800 60px "Noto Sans Thai"';
          x.fillText('฿' + previewDishPrice(m),540,y + 119,310);
        }
        return;
      }
      x.fillStyle = 'rgba(255,255,255,.14)';
      rr(x, 110, y - 54, 860, 92, 20);
      x.fill();
      x.fillStyle = T[2];
      x.font = '42px serif';
      x.fillText(m.ic, 140, y + 10);
      x.font = '600 44px "Noto Sans Thai"';
      x.fillText(m.n, 208, y + 6, sp ? 570 : 710);
      if (sp) {
        x.textAlign = 'right';
        x.fillStyle = T[3];
        x.font = '800 44px "Noto Sans Thai"';
        x.fillText('฿' + previewDishPrice(m), 945, y + 6);
        x.textAlign = 'left';
      }
    });
  } else {
    x.fillStyle = T[2];
    x.font = '600 42px "Noto Sans Thai"';
    x.fillText('— เลือกเมนูก่อน —', 540, 740);
  }
  x.textAlign = 'center';
  x.fillStyle = 'rgba(0,0,0,.3)';
  x.fillRect(0, 1630, 1080, 290);
  x.fillStyle = T[3];
  x.font = '800 56px "Noto Sans Thai"';
  x.fillText('📞 ' + val('sTel'), 540, 1730);
  x.fillStyle = T[2];
  x.font = '600 42px "Noto Sans Thai"';
  x.fillText('LINE ' + val('sLine'), 540, 1805);
  x.font = '400 29px "Noto Sans Thai"';
  x.fillStyle = 'rgba(255,255,255,.65)';
  x.fillText(val('sFooter'), 540, 1868, 930);
  buildPrompt(S.sel.map(mOf).filter(Boolean));
}
function buildPrompt(selectedMenus) {
  var nm = val('sName'),
    tel = val('sTel'),
    li = val('sLine'),
    start = val('sStart') || '40';
  var telTx = val('sMask') === '1' ? '***-***-****' : tel;
  var L = selectedMenus && selectedMenus.length ? selectedMenus : M.slice(0, 3);
  if (selectedMenus?.some(m=>dishPricePreview[m.id]!==undefined)) start=Math.min(...L.map(previewDishPrice));
  var dishes = L.map(function (m, i) {
    var ing = (m.b || [])
      .concat(m.g || [])
      .slice(0, 3)
      .map(function (p) {
        var it = itm(p[0]);
        return it ? it.n : '';
      })
      .filter(Boolean)
      .join(', ');
    return 'Dish ' + (i + 1) + ': "' + m.n + '" priced at ' + previewDishPrice(m) + ' THB made with authentic ingredients (' + ing + ')';
  }).join(' | ');
  document.getElementById('ai').textContent =
    'A vertical 9:16 commercial food photography poster for Thai restaurant "' +
    nm +
    '". ' +
    'Featuring appetizing Thai home-cooked dishes, exactly ' +
    L.length +
    ' dishes: [' +
    dishes +
    ']. ' +
    'Arranged beautifully in traditional rustic clay pots and bowls on a wooden table, fresh herbs, aromatic steam, ' +
    'morning sunlight, ultra realistic 8k, appetizing menu presentation, start price ' +
    start +
    ' THB, ' +
    'contact banner overlay with Phone: "' +
    telTx +
    '" and LINE: "' +
    li +
    '", aesthetic story layout --ar 9:16 --v 6.0';
}
function dl() {
  var a = document.createElement('a');
  a.download = 'ป้ายร้าน-' + Date.now() + '.png';
  a.href = document.getElementById('cv').toDataURL('image/png');
  a.click();
}
function shareCap() {
  var L = S.sel.map(mOf).filter(Boolean);
  var lines = L.length
    ? L.map(function (m) {
        return m.ic + ' ' + m.n + ' ฿' + previewDishPrice(m) + ' — ' + m.w;
      }).join('\n')
    : '• (ยังไม่ได้เลือกเมนู)';
  sendLine(
    '🍲 ' +
      val('sName') +
      '\n' +
      val('sSub') +
      '\n\n📋 เมนูวันนี้\n' +
      lines +
      '\n\n📞 ' +
      val('sTel') +
      ' | LINE ' +
      val('sLine') +
      '\n#กับข้าวถุง #อาหารเพื่อสุขภาพ',
  );
}
function cp(id) {
  var t = document.getElementById(id).textContent;
  try {
    if (navigator.clipboard) navigator.clipboard.writeText(t);
  } catch (e) {}
  toast('📋 คัดลอกแล้ว');
}
