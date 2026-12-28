async () => {
  const counts = [23, 30, 30, 22, 24, 20, 2, 1];
  const rows = Object.keys(MIC)
    .flatMap((category, i) =>
      Array.from({ length: counts[i] }, (_, j) => {
        const id = 'sample_' + i + '_' + j;
        return { id, data: { ...M[0], id, c: category }, is_published: true };
      }),
    )
    .reverse();
  const header = document.getElementById('hd');
  function check(expected) {
    const total = expected.reduce((a, b) => a + b, 0);
    const values = Array.from(header.querySelectorAll('.mcount b'), (el) => Number(el.textContent));
    if (
      !header.textContent.includes('เมนูในระบบ ' + total + ' รายการ') ||
      values.join() !== expected.join()
    )
      throw Error(header.textContent);
    if (document.body.scrollWidth > innerWidth && header.scrollWidth > header.clientWidth + 1)
      throw Error('Header overflow');
  }
  const query = {
    select() {
      return this;
    },
    eq() {
      return this;
    },
    order() {
      return { data: rows };
    },
  };
  cloud = { from: () => query };
  await refreshDishes();
  check(counts);
  const latest = rows.map((row) => ({ ...row }));
  latest.push({ id: '__legacy_seeded__', is_published: false });
  latest[0].is_published = false;
  const delayed = refreshDishes();
  dishApplyRows(latest);
  await delayed;
  check(counts.slice(0, -1));
  latest[0].is_published = true;
  dishApplyRows(latest);
  check(counts);
  query.order = () => ({ data: [] });
  await refreshDishes();
  check([]);
  return true;
};
