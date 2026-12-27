// speicher10.mjs <Verzeichnis> <Spiele>: Speicherreihe wie scripts/e2e/memory.mjs (career), aber mit klarer Ausgabe je Spiel und Bild, wenn der Anpfiff-Knopf fehlt.
const [dir, n] = process.argv.slice(2); const L = await import(`${dir}/scripts/e2e/lib.mjs`);
const b = await L.launch(), p = await L.page(b, 'land', { query: '?notitle&debug&dauer=30' }); await L.newCareer(p);
const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
let wochen = 0, spiele = 0;
while (spiele < +n && wochen < 40) {
  wochen++;
  // Pokalwoche: gleicher Ablauf, der Anpfiff heißt dort onPokalCoach. Danach steht das Ligaspiel derselben Woche an.
  if (await p.$('[data-action="onPokalCoach"]')) await p.evaluate(() => { const k = document.querySelector('[data-action="onPokalCoach"]'); const l = document.createElement('i'); l.hidden = true; l.dataset.action = 'onCoach'; l.id = 'pruef-anpfiff'; l.onclick = () => { k.click(); l.remove(); }; document.body.append(l); });
  if (!(await p.$('[data-action="onCoach"]'))) {
    const s = await p.evaluate(() => ({ knoepfe: [...document.querySelectorAll('#club [data-action]')].filter((x) => x.offsetParent && x.tagName === 'BUTTON').map((x) => `${x.dataset.action}:${x.textContent.trim().slice(0, 30)}`).slice(0, 14), kopf: document.querySelector('#club header')?.innerText.slice(0, 120), dialog: [...document.querySelectorAll('dialog[open], [role=dialog]:not([hidden])')].map((x) => x.innerText.slice(0, 160)) }));
    console.log('kein Anpfiff-Knopf', JSON.stringify(s)); await p.screenshot({ path: `${process.env.BILD}-${wochen}.png` });
    const weiter = await p.evaluate(() => { const k = document.querySelector('[data-action="onCupSkip"], [data-action="onBreakDone"], [data-action="onNextWeek"], [data-action="breakWeek"], [data-action="onBreakWeek"], [data-action="onSeason"], [data-action="onNextSeason"]'); k?.click(); return k?.dataset.action ?? null; });
    console.log('Weiter mit', weiter); await p.waitForTimeout(1500); if (!weiter) break; continue;
  }
  await L.playCareerMatch(p); spiele++;
  for (let i = 0; i < 4; i++) { await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(500); }
  const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])), gl = await p.evaluate(() => ({ dom: document.getElementsByTagName('*').length, tex: __sl.renderer.info.memory.textures, geo: __sl.renderer.info.memory.geometries }));
  console.log(JSON.stringify({ spiel: spiele, heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), listener: m.JSEventListeners, ...gl }));
  await p.evaluate(() => document.querySelector('[data-action="onNextWeek"]')?.click()); await p.waitForTimeout(1200);
}
console.log('Seitenfehler', p.errors.length, p.errors.slice(0, 3).join(' | ')); await b.close();
