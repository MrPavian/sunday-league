// Neue Spielweisen im 3D-Spiel: E2E_BASE=<Server> node stil63spiel.mjs <Repo> <Ausgabeordner> <Spielweise>
const [repo, dir, style] = process.argv.slice(2);
const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch(), err = [];
const p = await lib.page(b, 'land', { query: '?venue=grossfeld&notitle&debug&trainer&quality=ANDROID_LOW&dauer=240&seed=4', store: { 'sunday-league:coachlevel': 'profi' } });
p.on('pageerror', (e) => err.push(e.message)); p.setDefaultTimeout(90000);
await p.waitForSelector('[data-tap="plan"]', { state: 'visible' }); await p.waitForTimeout(1500); await p.click('[data-tap="plan"]'); await p.waitForTimeout(800);
console.log(style, 'Auswahl:', await p.evaluate(() => [...document.querySelectorAll('[data-action="style"]')].map((e) => e.textContent.trim()).join(' · ')));
await p.evaluate((s) => document.querySelector(`[data-action="style"][data-value="${s}"]`)?.click(), style); await p.waitForTimeout(400);
console.log(style, 'aktiv:', await p.evaluate(() => document.querySelector('[data-action="style"].active')?.textContent.trim())); await p.screenshot({ path: `${dir}/plan_${style}.png` });
await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(Schließen|Weiter|Fertig|×|OK)$/.test(x.textContent.trim()))?.click());
for (let i = 0; i < 4; i++) { await p.waitForTimeout(5000); await p.screenshot({ path: `${dir}/spiel_${style}_${i}.png` }); }
console.log(style, err.length ? 'FEHLER ' + err.join(' | ') : 'keine Seitenfehler'); await b.close();
