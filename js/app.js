/* ========== BOOT ========== */
(function boot() {
  try {
    applyFS();
    pickSlides();
    renderSlides();
    startSlide();
    vslidePick();
    mcat();
    mlist();
    sclUI();
    bom();
    vfilters();
    vlist();
    cartList();
    shopCatUI();
    shopList();
    acat();
    adm();
    biOpts();
    biHint();
    paintPhoto('buy', '');
    paintPhoto('vp', '');
    badge();
    draw();
    save();
    renderAffSliders();
  } catch (e) {
    console.error(e);
    try {
      say('⚠️ เกิดข้อผิดพลาด', e.message + '\n\nลองกด ☰ → ล้างข้อมูลทั้งหมด');
    } catch (e2) {}
  }
})();
