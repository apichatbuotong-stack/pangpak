/* ========== CAMERA ========== */
var biPhoto = '',
  vpPhoto = '',
  rsPhoto = '',
  camStream = null,
  camTarget = 'buy',
  camFacing = 'environment';
function secureOK() {
  if (window.isSecureContext === true) return true;
  var h = location.hostname;
  return location.protocol === 'https:' || h === 'localhost' || h === '127.0.0.1';
}
function liveCamOK() {
  return !!(secureOK() && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}
function camInfo() {
  dClose();
  say(
    '📷 สถานะกล้อง',
    (liveCamOK() ? '✅ กล้องสดใช้งานได้' : '📱 ใช้กล้องระบบของเครื่อง') + '\n\nโปรโตคอล: ' + location.protocol,
  );
}
function camOpen(t) {
  camTarget = t;
  if (!liveCamOK()) {
    toast('📱 เปิดกล้องระบบ...');
    document.getElementById('camFallback').click();
    return;
  }
  document.getElementById('camErr').textContent = '';
  document.getElementById('cambox').classList.add('on');
  camStart();
}
function camStart() {
  camStop();
  navigator.mediaDevices
    .getUserMedia({ video: { facingMode: { ideal: camFacing } }, audio: false })
    .then(function (st) {
      camStream = st;
      var vd = document.getElementById('camVid');
      vd.srcObject = st;
      var pr = vd.play();
      if (pr && pr.catch) pr.catch(function () {});
    })
    .catch(function () {
      document.getElementById('camErr').innerHTML = '⚠️ เปิดกล้องไม่ได้ — แตะ 🖼️';
    });
}
function camStop() {
  if (camStream) {
    camStream.getTracks().forEach(function (t) {
      t.stop();
    });
    camStream = null;
  }
  var vd = document.getElementById('camVid');
  if (vd) vd.srcObject = null;
}
function camClose() {
  camStop();
  document.getElementById('cambox').classList.remove('on');
}
function camFlip() {
  camFacing = camFacing === 'environment' ? 'user' : 'environment';
  camStart();
}
function camFile() {
  document.getElementById('camFallback').click();
}
function camPick(el) {
  var f = el.files[0];
  if (!f) return;
  var r = new FileReader();
  r.onload = function (e) {
    var im = new Image();
    im.onload = function () {
      camApply(shrink(im, im.width, im.height));
    };
    im.src = e.target.result;
  };
  r.readAsDataURL(f);
  el.value = '';
}
function camSnap() {
  var vd = document.getElementById('camVid');
  if (!vd.videoWidth) {
    toast('กล้องยังไม่พร้อม');
    return;
  }
  camApply(shrink(vd, vd.videoWidth, vd.videoHeight));
}
function shrink(src, w, h) {
  var r = Math.min(1, 900 / Math.max(w, h));
  var cv = document.createElement('canvas');
  cv.width = Math.round(w * r);
  cv.height = Math.round(h * r);
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.6);
}
function camApply(d) {
  if (camTarget === 'rs') {
    rsPhoto = d;
    var im = document.getElementById('rsImg');
    if (im) {
      im.src = d;
      im.style.display = 'block';
    }
    var b = document.getElementById('rsCamBtn');
    if (b) b.textContent = '📷 ถ่ายใหม่';
    camClose();
    toast('📸 ได้รูปแล้ว');
    return;
  }
  if (camTarget === 'buy') {
    biPhoto = d;
    paintPhoto('buy', d);
  } else {
    vpPhoto = d;
    paintPhoto('vp', d);
  }
  camClose();
  toast('📸 ได้รูปแล้ว');
}
function paintPhoto(p, d) {
  var im = document.getElementById(p + 'Img');
  if (!im) return;
  im.src = d || '';
  im.style.display = d ? 'block' : 'none';
  document.getElementById(p + 'CamBtn').textContent = d ? '📷 ถ่ายใหม่' : '📷 เปิดกล้องถ่ายรูป';
  document.getElementById(p + 'ClrBtn').style.display = d ? 'block' : 'none';
}
function camReset(t) {
  if (t === 'buy') {
    biPhoto = '';
    paintPhoto('buy', '');
  } else {
    vpPhoto = '';
    paintPhoto('vp', '');
  }
}
function lbShow(s) {
  if (!s || s.length < 100) return;
  document.getElementById('lbImg').src = s;
  document.getElementById('lbImg').classList.add('on');
}
