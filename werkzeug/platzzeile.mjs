// Vorschauzeile mit dem längsten Platznamen auf schmalen Bildschirmen. E2E_BASE=<Server> node platzzeile.mjs <Repo> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2), lib = await import(repo + '/scripts/e2e/lib.mjs'); globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { createCareer, startWeek, humanClub } = await import(repo + '/src/career/career.js'); const c = createCareer({ seed: 7 }), me = humanClub(c).id;
const { groundLook } = await import(repo + '/src/render/venues/looks.js'), k = c.fixtures.findIndex((d) => d.some((f) => f.away === me && groundLook(c.clubs.find((x) => x.id === f.home), c.clubs.find((x) => x.id === f.home).venue, 1)?.scene === 'garten')); c.round = k < 0 ? 1 : k; c.week = null; startWeek(c);
const b = await lib.launch();
await Promise.all([['port', ''], ['tiny', ''], ['land', '&lang=en']].map(async ([size, q]) => { const p = await lib.page(b, size, { query: '?notitle&debug&quality=ANDROID_LOW' + q, store: { 'sunday-league:coachlevel': 'profi', 'sunday-league:career': JSON.stringify(c) } }), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.waitForTimeout(2500);
  await p.evaluate(() => [...document.querySelectorAll('button')].find((e) => e.offsetParent && /fortsetzen|Continue/i.test(e.innerText))?.click()); await p.waitForTimeout(1500);
  console.log(size, await p.evaluate(() => { const e = document.querySelector('[data-testid="ground-line"]'); e?.scrollIntoView({ block: 'center' }); const r = e?.getBoundingClientRect(); return e ? `${e.innerText} · Zeilen ${Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight))} · ${r.right <= innerWidth ? 'passt' : 'ZU BREIT'}` : 'fehlt'; }), err.join() || 'ok'); await p.screenshot({ path: `${dir}/platzzeile_${size}.png` }); }));
await b.close();
