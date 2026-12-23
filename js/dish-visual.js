/* Define dish visual renderer BEFORE the main app script runs. */
window.dishVisual = function (m) {
  var esc = function (v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };
  return m && m.img
    ? '<img class="dish-img" src="' +
        esc(m.img) +
        '" alt="' +
        esc(m.n || 'รูปอาหาร') +
        '" loading="lazy">'
    : esc((m && m.ic) || '🍲');
};
