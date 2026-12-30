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
      say('⚠️ เกิดข้อผิดพลาด', e.message + '\n\nกรุณาโหลดหน้าใหม่ หากยังพบปัญหาให้ส่งภาพนี้ให้ผู้ดูแล โดยไม่ต้องล้างข้อมูล');
    } catch (e2) {}
  }
})();
