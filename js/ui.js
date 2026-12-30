// Used by cached stock and meal plans during boot, before cloud modules load.
function dishEsc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}
function applyFS() {
  document.documentElement.style.setProperty('--fs', S.fs + 'px');
  ['fs1', 'fs2', 'fs3'].forEach(function (k, i) {
    var el = document.getElementById(k);
    if (!el) return;
    el.className = 'fsbtn' + (S.fs === [14, 16, 18][i] ? ' on' : '');
  });
}
function setFS(n) {
  S.fs = n;
  save();
  applyFS();
  toast('🔤 ปรับขนาดตัวอักษรแล้ว');
}

var tmo = null;
function toast(t) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = t;
  el.classList.add('on');
  clearTimeout(tmo);
  tmo = setTimeout(function () {
    el.classList.remove('on');
  }, 2500);
}
var _askCb = null;
function dlg(t, m, mode, def, cb) {
  _askCb = cb || null;
  document.getElementById('askT').textContent = t;
  document.getElementById('askM').textContent = m || '';
  var inp = document.getElementById('askIn');
  if (mode === 'input') {
    inp.style.display = 'block';
    inp.value = def == null ? '' : def;
  } else inp.style.display = 'none';
  document.getElementById('askCancelWrap').style.display = mode === 'info' ? 'none' : 'block';
  document.getElementById('askYesBtn').textContent = mode === 'info' ? 'รับทราบ' : 'ตกลง';
  document.getElementById('askbox').classList.add('on');
  if (mode === 'input')
    setTimeout(function () {
      try {
        inp.focus();
        inp.select();
      } catch (e) {}
    }, 90);
}
function ask(t, m, cb) {
  dlg(t, m, 'confirm', null, cb);
}
function askVal(t, m, d, cb) {
  dlg(t, m, 'input', d, cb);
}
function say(t, m) {
  dlg(t, m, 'info', null, null);
}
function askYes() {
  var inp = document.getElementById('askIn');
  var out = inp.style.display !== 'none' ? inp.value : true;
  var cb = _askCb;
  _askCb = null;
  document.getElementById('askbox').classList.remove('on');
  if (cb) cb(out);
}
function askNo() {
  _askCb = null;
  document.getElementById('askbox').classList.remove('on');
}
var _sh = '';
function sendLine(msg) {
  _sh = msg;
  document.getElementById('shareM').textContent = msg;
  var t = msg.length > 780 ? msg.slice(0, 760) + '\n...' : msg;
  document.getElementById('shareA').href = 'https://line.me/R/msg/text/?' + encodeURIComponent(t);
  try {
    if (navigator.clipboard) navigator.clipboard.writeText(msg);
  } catch (e) {}
  document.getElementById('sharebox').classList.add('on');
}
function shareClose() {
  document.getElementById('sharebox').classList.remove('on');
}
function shareCopy() {
  try {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(_sh);
      toast('📋 คัดลอกแล้ว');
      return;
    }
  } catch (e) {}
  var ta = document.createElement('textarea');
  ta.value = _sh;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    toast('📋 คัดลอกแล้ว');
  } catch (e) {}
  document.body.removeChild(ta);
}

function v(id) {
  for (var i = 0; i < S.V.length; i++) if (S.V[i].id === id) return S.V[i];
  return null;
}
function gi(id) {
  for (var i = 0; i < S.G.length; i++) if (S.G[i].id === id) return S.G[i];
  return null;
}
function itm(id) {
  return v(id) || gi(id);
}
function isShop(id) {
  return !!v(id);
}
function mOf(id) {
  for (var i = 0; i < M.length; i++) if (M[i].id === id) return M[i];
  return null;
}
