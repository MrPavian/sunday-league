// Ganzes Spiel im Browser mit eingeschaltetem Sprecher: Welche Durchsage wann, was spricht wirklich, welche Einblendungen. node sprecherspiel.mjs <Server> <Seed> <de|en> [Dauer]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, seed, lang, dauer = '40', tore = ''] = process.argv.slice(2); // tore: Spielzeiten (s), zu denen der Ball ins Tor gelegt wird, h Heim, g Gast, z. B. 12h,20g
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await (await b.newContext({ viewport: { width: 640, height: 300 } })).newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.route('**/src/audio/speaker.js*', async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('SPEAKER = { on: false', 'SPEAKER = { on: true') }); });
await p.addInitScript((lang) => { localStorage.setItem('sunday-league:lang', lang); localStorage.setItem('sunday-league:announcer', 'stimme'); localStorage.setItem('sunday-league:fx', '0');
  window.__log = []; const t = () => (performance.now() / 1000).toFixed(1);
  const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (at, ...r) { if (this.buffer?.sampleRate && at && window.__watch) window.__watch.push([at, this.buffer.duration]); return start.call(this, at, ...r); };
  window.__t = t; }, lang);
await p.goto(`${base}/?venue=stadion&notitle&trainer&debug&dauer=${dauer}&seed=${seed}&lang=${lang}&quality=ANDROID_LOW`);
await p.waitForFunction(() => globalThis.__sl?.match); await p.mouse.click(320, 150);
const early = await p.evaluate(() => {
  const s = __sl.sound; window.__state = () => ({ ctx: s.ctx?.state, silent: s.silent() });
  const orig = s.announce.bind(s); s.announce = (l, f) => { const ok = orig(l, () => (__log.push(`${__t()}   die Leute antworten`), f?.())); __log.push(`${__t()} ${l.kind}${l.home ? ' (Heimtor)' : ''} angenommen=${ok}`); return ok; };
  const an = s.ctx.createAnalyser(); an.fftSize = 2048; s.master.connect(an); const buf = new Float32Array(2048); window.__lev = { an: [], aus: [] };
  setInterval(() => { an.getFloatTimeDomainData(buf); (s.speaker?.busy() ? __lev.an : __lev.aus).push(Math.sqrt(buf.reduce((x, v) => x + v * v, 0) / 2048)); }, 60);
  let was = false; setInterval(() => { const now = !!s.speaker?.busy(); if (now !== was) __log.push(`${__t()}   Sprecher ${now ? 'spricht' : 'fertig'}`); was = now; }, 50);
  new MutationObserver(() => { for (const el of document.querySelectorAll('#hud *')) { const x = el.childElementCount ? '' : el.textContent; if (/Stadionsprecher|Announcer|Die Fans|The fans/.test(x) && !__log.some((l) => l.endsWith(x))) __log.push(`${__t()}   Bild: ${x}`); } }).observe(document.getElementById('hud'), { subtree: true, childList: true, characterData: true });
  return window.__state();
});
if (tore) await p.evaluate((tore) => { // Ball vor die Torlinie legen, das Tor fällt dann nach den Regeln des Spiels
  const todo = tore.split(',').map((x) => [parseFloat(x), x.endsWith('h')]);
  setInterval(() => { const m = __sl.match; if (!todo.length || m.phase !== 'play' || m.time < todo[0][0]) return; const home = todo.shift()[1], team = home ? m.humanTeam ?? 0 : 1 - (m.humanTeam ?? 0);
    const foe = m.players.find((q) => q.team !== team && q.role === 'gk'), side = Math.sign(foe.pos.x) || 1, sc = m.players.filter((q) => q.team === team && q.role !== 'gk')[home ? 6 : 3], hl = m.pitch.halfLength;
    foe.pos.z = 9; Object.assign(m.ball, { holder: null, lastTouch: sc.id }); Object.assign(m.ball.pos, { x: side * (hl - 0.6), y: 0.3, z: 1 }); Object.assign(m.ball.vel, { x: side * 18, y: 0, z: 0 }); __log.push(`${__t()} Ball ins Tor gelegt (${home ? 'Heim' : 'Gast'}, ${sc.name})`); }, 100);
}, tore);
const until = Date.now() + 62000; while (Date.now() < until) { // Halbzeit weiterklicken bis zum Ende
  await p.waitForTimeout(500);
  if (await p.evaluate(() => { const h = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Weiter|Anpfiff|2\. Halbzeit|Zweite|Continue|Second half|Kick/i.test(x.textContent)); h?.click(); return __sl.match.phase === 'ended'; })) break;
}
await p.waitForTimeout(6000);
console.log(`Seed ${seed} ${lang}`, JSON.stringify(early), JSON.stringify(await p.evaluate(() => window.__state())), 'Fehler:', errors.join(' | ') || 'keine'); console.log((await p.evaluate(() => __log)).join('\n'));
console.log('Pegel (Median, 90 %, Spitze):', JSON.stringify(await p.evaluate(() => Object.fromEntries(Object.entries(__lev).map(([k, v]) => { const x = v.sort((a, b) => a - b), q = (f) => +(x[Math.floor(x.length * f)] ?? 0).toFixed(3); return [k === 'an' ? 'mit Sprecher' : 'ohne', [q(0.5), q(0.9), q(0.999)]]; })))));
await b.close();
