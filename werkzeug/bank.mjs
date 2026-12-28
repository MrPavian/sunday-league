// bank.mjs <dir> <ziel> [orte] [grösse]: Bilder der Trainerbänke je Platz, Kamera nah auf der Bank; Umgebung E2E_BASE, SEITE (nah|fern), TEAM (0|1), EXTRA (Adresszusatz), WARTE (ms), CREW (JSON: match.benchCrew).
const [dir, out, orte = 'rasenplatz,ascheplatz,sportplatz,grossfeld,stadion', size = 'land'] = process.argv.slice(2);
const { launch, page } = await import(`file://${dir}/scripts/e2e/lib.mjs`);
const b = await launch(), E = process.env;
await Promise.all(orte.split(',').map(async (venue) => {
  const p = await page(b, size, { query: `?venue=${venue}&notitle&debug&seed=8${E.EXTRA ?? ''}` });
  await p.waitForFunction(() => globalThis.__sl?.match && __sl.crowd !== undefined);
  const info = await p.evaluate(({ seite, team, zoom, dz, jubel }) => {
    const { rig, match: m } = __sl, h = m.pitch, k = h.halfLength / 26, s = team ? 1 : -1;
    const X = seite === 'nah' ? s * h.halfLength * 0.2 : s * 5.5 * k, Z = seite === 'nah' ? h.halfWidth + 1.9 : -h.halfWidth - 1.5;
    rig.follow = rig.frame = (a, c, dt) => { rig.setZoom(zoom, 99); rig.stepZoom(typeof dt === 'number' ? dt : 0.016); rig.place(X, Z + dz, 1); };
    if (jubel) setInterval(() => __sl.crowd.react((i) => i < __sl.crowd.crew, 2, 1, 3), 1500);
    return { X, Z, calls: __sl.renderer.info.render.calls, n: __sl.crowd?.n, shown: __sl.crowd?.shown };
  }, { seite: E.SEITE ?? 'fern', team: +(E.TEAM ?? 0), zoom: +(E.ZOOM ?? 0.3), dz: +(E.DZ ?? 0), jubel: !!E.JUBEL });
  await p.waitForTimeout(+(E.WARTE ?? 3000));
  await p.screenshot({ path: `${out}/${venue}-${E.SEITE ?? 'fern'}${E.NAME ?? ''}.png` });
  console.log(venue, JSON.stringify(info), 'Fehler', p.errors.length, p.errors.slice(0, 2));
  await p.context().close();
}));
await b.close();
