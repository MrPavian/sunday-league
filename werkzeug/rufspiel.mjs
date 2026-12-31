// Aufgenommene Zurufe im laufenden Spiel mitschreiben. node rufspiel.mjs <Server> <de|en> <Platz> <Sekunden>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [srv, lang, venue, sec] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }), errors = [], net = [];
p.on('pageerror', (e) => errors.push(e.message)); p.on('response', (r) => /\.ogg/.test(r.url()) && net.push(r.url().split('/').pop() + ' ' + r.status()));
await p.addInitScript((l) => {
  localStorage.setItem('sunday-league:lang', l); localStorage.setItem('sunday-league:fx', '0');
  const S = AudioBufferSourceNode.prototype.start, D = BaseAudioContext.prototype.decodeAudioData, clips = new WeakSet(); window.__rufe = [];
  BaseAudioContext.prototype.decodeAudioData = function (d) { return D.call(this, d).then((x) => (clips.add(x), x)); };
  AudioBufferSourceNode.prototype.start = function (...a) { if (clips.has(this.buffer)) __rufe.push([+performance.now().toFixed(0), +this.buffer.duration.toFixed(2)]); return S.apply(this, a); };
}, lang);
await p.goto(`${srv}/?venue=${venue}&notitle&debug&trainer&seed=4&quality=ANDROID_LOW&lang=${lang}`);
await p.waitForTimeout(1500); await p.mouse.click(320, 180);
const seen = new Map();
for (let i = 0; i < +sec * 5; i++) { await p.waitForTimeout(200); for (const t of await p.evaluate(() => [...document.querySelectorAll('.call-bubble, .shout, [class*="call"]')].filter((e) => e.offsetParent && e.textContent.trim()).map((e) => e.textContent.trim().slice(0, 24)))) if (!seen.has(t)) seen.set(t, i / 5); }
console.log(lang, venue, 'Datei', net.join(', ') || '–', '| Aufnahmen gespielt', JSON.stringify(await p.evaluate(() => __rufe)), '| Blasen', JSON.stringify([...seen]), '| Fehler', errors.length, errors.slice(0, 2));
await b.close();
