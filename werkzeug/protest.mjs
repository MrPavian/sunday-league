// protest.mjs <dir> <ziel>: echte Karriere (Level 6, Preise 200 %), Heimspiel mit Preisprotest öffnen und Spruchband je Platz fotografieren.
const [dir, out, orte = 'rasenplatz,ascheplatz,sportplatz,grossfeld'] = process.argv.slice(2);
const { launch, page, click } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch();
await Promise.all(orte.split(',').map(async (venue) => {
  const p = await page(b, 'land', { query: '?debug&notitle' });
  await p.waitForFunction(() => globalThis.__sl?.match);
  const info = await p.evaluate(async (venue) => {
    const { createCareer, humanClub, humanFixture } = await import('/src/career/career.js');
    const { setPrice, protestDue } = await import('/src/career/tickets.js');
    for (let seed = 1; seed < 60; seed++) {
      const c = createCareer({ seed });
      c.level = 6; humanClub(c).venue = venue; setPrice(c, 'stand', 1);
      if (humanFixture(c)?.home === humanClub(c).id && protestDue(c)) { localStorage.setItem('sunday-league:career', JSON.stringify(c)); return seed; }
    }
    return null;
  }, venue);
  await p.goto(`${process.env.E2E_BASE}/?notitle&debug`);
  await p.waitForTimeout(2500);
  await click(p, '.career [data-c="continue"]');
  await p.waitForTimeout(1500);
  const cup = await p.$('[data-action="onCupSkip"]');
  if (cup) { await click(p, '[data-action="onCupSkip"]'); await p.waitForTimeout(1500); }
  await p.locator('[data-action="onCoach"]').first().waitFor({ state: 'attached', timeout: 20000 });
  await click(p, '[data-action="onCoach"]');
  await p.waitForTimeout(4000);
  await p.screenshot({ path: `${out}/protest-${venue}.png` });
  const live = await p.evaluate(() => {
    let n = 0; __sl.scene.traverse((o) => { if (o.material?.map?.image?.width === 240) n++; });
    const c = __sl.crowd, m = __sl.match, r = { banner: n, stay: c?.stay, calls: __sl.renderer.info.render.calls, vorher: c?.shown - c?.crew, ort: m.pitch.id };
    const { rig } = __sl, z = -m.pitch.halfWidth - 3, x = m.pitch.id === 'ascheplatz' ? 16 : -0.62 * m.pitch.halfLength;
    document.head.insertAdjacentHTML('beforeend', '<style>body > *:not(canvas):not(:has(canvas)){visibility:hidden!important}</style>');
    rig.follow = rig.frame = (a, b, dt) => { rig.setZoom(0.55, 99); rig.stepZoom(typeof dt === 'number' ? dt : 0.016); rig.place(x, z + 3, 1); };
    return r;
  });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/protest-${venue}-nah.png` });
  console.log(venue, 'Seed', info, JSON.stringify(live), 'Fehler', p.errors.length, p.errors.slice(0, 2));
  await p.context().close();
}));
await b.close();
