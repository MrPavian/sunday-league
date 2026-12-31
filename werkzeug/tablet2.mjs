// tablet2.mjs <dir> <ziel>: Tabelle (abgeschnitten?), verdeckte Spielkarte, Mannschaftsseite auf Tablet-Größen; sichtbare Platzbreite im Spiel
const [dir, out] = process.argv.slice(2);
const lib = await import(`file://${dir}/scripts/e2e/lib.mjs`);
Object.assign(lib.SIZES, { tabquer: { width: 1280, height: 800, touch: true }, tabhoch: { width: 800, height: 1280, touch: true }, klein: { width: 960, height: 600, touch: true }, pixel: { width: 915, height: 412, touch: true }, kante: { width: 921, height: 600, touch: true } });
const b = await lib.launch();
await Promise.all(['port', 'land', 'tabhoch', 'klein', 'pixel', 'kante'].map(async (size) => {
  const p = await lib.page(b, size, { query: '?notitle' });
  await lib.newCareer(p); await p.waitForTimeout(1500);
  const go = (x) => p.evaluate((y) => [...document.querySelectorAll('nav button, button')].find((e) => y.includes(e.textContent.replace(/\d/g, '').trim()))?.click(), x);
  await go(['Saison']); await p.waitForTimeout(1500);
  const t = await p.evaluate(() => { const t = document.querySelector('table'); if (!t) return 'keine Tabelle'; let e = t.parentElement; while (e && getComputedStyle(e).overflowX === 'visible') e = e.parentElement; return { tabelle: t.scrollWidth, platz: e?.clientWidth, inhalt: e?.scrollWidth, klasse: e?.className, art: e && getComputedStyle(e).overflowX, spalten: [...t.querySelectorAll('th')].map((h) => [h.textContent.trim(), Math.round(h.getBoundingClientRect().right)]).join(' | '), rand: Math.round(e.getBoundingClientRect().right) }; });
  console.log(size, JSON.stringify(t)); await p.screenshot({ path: `${out}/${size}-4-Saison.png` });
  await go(['Mannschaft', 'Team']); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${size}-3-Team.png` });
  await p.context().close();
}));
await b.close();
