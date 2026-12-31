// film.mjs <Szene> [fps]: nimmt eine Szene auf → szene_<Name>.mp4 + .wav (Ton im Gleichschritt)
import { open, recorder, saveWav } from './kamera.mjs'; import { anpfiff, STORE } from './menues.mjs';
const click = (sel) => ({ click: sel }), scroll = (to, dur = 1) => ({ scroll: to, dur });
// Spielszenen: Tor bei „goal“ (Spielzeit), Aufnahme ab lead Sekunden davor; zoom: Faktor auf die Kamera des Spiels ([s, Faktor], >1 weiter weg)
const MATCH = {
  hof: { car: 'b1.json', goal: 65.7, lead: 4.2, dur: 7, zoom: [[0, 1.05], [2.5, 0.8], [7, 0.7]] },
  kreis: { car: 'hc4.json', q: '&zeit=abend', goal: 403.7, lead: 5, dur: 8.2, zoom: [[0, 1.8], [2.6, 0.9], [8, 0.75]] },
  arena: { car: 'hb12.json', q: '&zeit=abend', goal: 449.3, lead: 6.7, dur: 8.8, zoom: [[0, 2.6], [1.2, 2.5], [4.6, 1.5], [6.4, 0.95], [8.8, 0.7]] },
};
const area = (a) => click(`[data-action="area"][data-value="${a}"]`), tab = (t) => click(`[data-action="tab"][data-value="${t}"]`);
const MENU = {
  titel: { car: 'hc4.json', q: '?debug', dur: 3.6, title: true, steps: [] },
  heute: { car: 'hc4.json', dur: 2.6, steps: [[0.9, scroll(190, 1.3)]] },
  kader: { car: 'hc4.json', dur: 3.2, pre: [area('team'), tab('squad')], steps: [[0.5, scroll(330, 1.7)], [2.3, { flip: 6 }]] },
  aufstellung: { car: 'hc4.json', dur: 5.6, pre: [area('team'), tab('lineup')], steps: [[0.8, { token: 5 }], [1.4, { token: 8 }], [2.2, scroll('.m-tcard', 1.9)], [4.6, click('.m-tcard[data-value="pressing"]')]] },
  kneipe: { car: 'hc4.json', dur: 6.4, pre: [area('pub')], steps: [[2.0, click('.pub-who [data-value="wirt"]')], [3.4, scroll(420, 1.6)], [5.3, click('[data-action="pubRound"]')]] },
  transfers: { car: 'hc4.json', dur: 2.6, pre: [area('team'), tab('transfers')], steps: [[0.5, scroll(260, 1.6)]] },
  tabelle: { car: 'hc4.json', dur: 2.4, pre: [area('season'), tab('table')], steps: [[0.5, scroll(260, 1.5)]] },
  handy: { car: 'hc4.json', dur: 3, pre: [area('phone')], steps: [[0.6, click('[data-action="phone-open"]')]] },
  musik: { car: 'hc4.json', dur: 62, stumm: true, steps: [] },
};
const [name, fpsArg = '30', still = ''] = process.argv.slice(2), fps = +fpsArg, S = MATCH[name] ?? MENU[name], isMatch = !!MATCH[name], t0 = Date.now(), dt = 1 / fps;
const store = { ...STORE(S.car), 'sunday-league:tempo': 'schnell', 'sunday-league:music': name === 'musik' ? '1' : '0', 'sunday-league:speech': '0', ...(name === 'musik' ? { 'sunday-league:levels': '{"fx":0,"music":1,"speech":0}' } : {}) };
const p = await open({ query: (S.q?.startsWith('?') ? S.q : '?notitle&debug' + (S.q ?? '')), store, audio: isMatch ? S.goal * 1.35 + 160 : S.dur + 8, w: 1280, h: 720, dsf: 1.5 });
await p.evaluate(() => {
  window.__ignore = () => { document.querySelector('[data-answer="skip"]')?.click(); };
  window.__run = (c) => {
    if (c.click) { const e = document.querySelector(c.click); if (!e) console.error('fehlt ' + c.click); e?.click(); }
    if (c.token != null) document.querySelectorAll('.lp-token')[c.token]?.click();
    if (c.flip != null) document.querySelectorAll('.squad-deck [data-flip]')[c.flip]?.click();
    if (c.scroll != null) { const s = [document.scrollingElement, ...document.querySelectorAll('#club, #club *')].find((e) => e.scrollHeight > e.clientHeight + 40 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY))) ?? document.scrollingElement; window.__sc = { s, a: s.scrollTop, b: Math.min(typeof c.scroll === 'string' ? s.scrollTop + document.querySelector(c.scroll).getBoundingClientRect().top - 330 : c.scroll, s.scrollHeight - s.clientHeight), t: 0, d: c.dur }; }
  };
  window.__scrollStep = (dt) => { const c = window.__sc; if (!c) return; c.t += dt; const u = Math.min(1, c.t / c.d), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; c.s.scrollTop = c.a + (c.b - c.a) * e; if (u >= 1) window.__sc = null; };
});
if (isMatch) await anpfiff(p);
else if (!S.title) { await p.settle(); await p.evaluate(() => document.querySelector('.career [data-c="continue"]').click()); await p.waitForTimeout(1200); await p.settle(20); for (const c of S.pre ?? []) { await p.evaluate((x) => __run(x), c); await p.waitForTimeout(name === 'kneipe' ? 1200 : 250); await p.settle(20); } }
await p.settle(20); if (!(await p.audioOn())) console.log(name, 'ohne Ton');
if (process.env.KURZ) S.dur = +process.env.KURZ;
let from = 0; if (S.stumm) await p.evaluate(() => { __sl.pixel.render = () => {}; });
if (isMatch) {
  // Vorspulen im Gleichschritt mit dem Ton (Bilder aus)
  from = await p.evaluate(async ([until]) => { const S = __sl, r = S.rig, sz = r.setZoom.bind(r); window.__zf = 1; r.setZoom = (z, rate) => sz(z * __zf, 30); S.pixel.render = () => {}; let k = 0; while (S.match.time < until && k++ < 30000) { __tick(50, false); await __audioStep(0.05); __ignore(); const go = document.querySelector('.half-panel [data-action="go"]'); if (go && !document.getElementById('halfpanel').hidden) go.click(); } delete S.pixel.render; for (const a of document.getAnimations()) try { a.finish(); } catch {} return __audioTime(); }, [S.goal - S.lead]);
}
const n = Math.round(S.dur * fps), rec = still || S.stumm ? null : await recorder(p, `szene_${name}.mp4`, fps), done = new Set();
for (let i = 0; i < n; i++) {
  const t = i * dt;
  await p.evaluate(async ([t, dt, zoom, todo]) => {
    if (zoom) { let k = 0; while (k < zoom.length - 2 && t > zoom[k + 1][0]) k++; const [a, b] = [zoom[k], zoom[k + 1]], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), e = u * u * (3 - 2 * u); window.__zf = Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * e); __ignore(); }
    for (const c of todo) __run(c);
    __scrollStep(dt); __tick(dt * 1000, !zoom || 1); await window.__audioStep?.(dt);
  }, [t, dt, S.zoom, (S.steps ?? []).filter(([at], k) => at <= t && !done.has(k) && done.add(k)).map((x) => x[1])]);
  if (rec) await rec.frame(); else if (still && i % Math.round(fps * +still) === 0) await p.screenshot({ path: `st_${name}_${String(Math.round(t * 10)).padStart(3, '0')}.png` });
}
await rec?.stop(); const to = await p.evaluate(() => __audioTime()); saveWav(`szene_${name}.wav`, await p.evaluate(([a, b, g]) => __audioEnd(a, b, g), [from, to, S.stumm ? 0.7 : 0]));
console.log(name, n, 'Bilder', (to - from).toFixed(2), 's Ton', (Date.now() - t0) / 1000, 's'); await p.fin();
