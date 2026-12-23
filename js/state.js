/* ========== STATE ========== */
var LS = 'pangpak_v47';
var S = {
  V: [],
  G: [],
  sel: [],
  cart: {},
  prep: {},
  buys: [],
  vps: [],
  books: [],
  done: [],
  hid: [],
  buyq: {},
  restockAdd: [],
  restockHide: [],
  linePick: {},
  buyStore: {},
  sentLine: {},
  scale: 1,
  auth: 0,
  clicks: {},
  fs: 15,
};
var dishPricePreview = {};
try {
  var raw =
    localStorage.getItem(LS) ||
    localStorage.getItem('pangpak_v46') ||
    localStorage.getItem('pangpak_v45');
  if (raw) S = Object.assign(S, JSON.parse(raw));
} catch (e) {
  console.warn(e);
  var unreadableState = true;
}
