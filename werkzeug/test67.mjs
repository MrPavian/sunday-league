// Testspiele vor der Saison im Browser: E2E_BASE=<Server> node test67.mjs <Repo-Kopie mit Schalter an> <Ausgabeordner>
const [repo, dir] = process.argv.slice(2), lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch();
const wide = (p) => p.evaluate(() => [...document.querySelectorAll('.friendlies *')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName));
const card = (p) => p.evaluate(() => { const d = document.querySelector('[data-testid="friendlies"]'); if (!d) return null; d.open = true; d.scrollIntoView({ block: 'start' }); return d.innerText.replace(/\s+/g, ' '); });
const run = async (size, how) => {
  const p = await lib.page(b, size, { query: '?notitle&debug&dauer=20&quality=ANDROID_LOW', store: { 'sunday-league:coachlevel': 'profi' } }), err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await lib.newCareer(p); await p.waitForTimeout(500);
  console.log(size, 'vorher:', await card(p)); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/karte_${size}.png` });
  console.log(size, 'zu breit:', JSON.stringify(await wide(p)));
  if (how) {
    await p.evaluate((a) => document.querySelector(`[data-action="${a}"]`).click(), how); await p.waitForTimeout(4000); await p.screenshot({ path: `${dir}/spiel_${size}.png` });
    for (let i = 0; i < 70; i++) {
      const back = await p.evaluate(() => { const c = document.querySelector('[data-testid="friendlies"]'); if (c?.offsetParent) return 'da'; const x = [...document.querySelectorAll('button')].filter((e) => e.offsetParent && /^(Weiter|Zurück ins Vereinsheim|Zum Vereinsheim|Überspringen|Abpfiff|Weiterspielen|2\. Halbzeit|Anpfiff)/.test(e.textContent.trim()))[0]; x?.click(); return x?.textContent.trim() ?? ''; });
      if (back === 'da') break;
      if (back) console.log(size, 'Knopf:', back.slice(0, 40));
      if (i % 3 === 2) await p.keyboard.press('Enter');
      await p.waitForTimeout(1000);
    }
    console.log(size, how, 'nachher:', await card(p)); await p.waitForTimeout(200); await p.screenshot({ path: `${dir}/nachher_${size}.png` });
  }
  console.log(size, err.length ? 'FEHLER ' + err.join(' | ') : 'keine Seitenfehler');
};
await Promise.all([run('port', 'onFriendlyTicker'), run('land', 'onFriendly')]);
await b.close();
