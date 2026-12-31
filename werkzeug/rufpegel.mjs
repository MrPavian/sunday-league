// Aufgenommene Zurufe im echten Browser: laden, entpacken, Pegel gegen die künstliche Rufstimme. node rufpegel.mjs <Server>
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const b = await chromium.launch(), p = await b.newPage(), errors = [];
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(process.argv[2] + '/datenschutz.html');
const r = await p.evaluate(async () => {
  window.AudioContext = function () { return new OfflineAudioContext(2, 48000 * 1.5, 48000); };
  const { Sound } = await import('/src/audio/Sound.js'), { VOICES } = await import('/src/audio/voices.js'), { LINES } = await import('/src/render/calls.js');
  const texts = Object.values(LINES).flatMap(([de]) => de), out = { alt: [], neu: [], laut: [], ms: [] };
  const rms = (buf) => { const a = buf.getChannelData(0), c = buf.getChannelData(1); let s = 0, n = 0, m = 0; for (let i = 0; i < a.length; i++) { const x = Math.hypot(a[i], c[i]); m = Math.max(m, x); if (x > 0.004) (s += x * x), n++; } return [Math.sqrt(s / Math.max(1, n)), m]; };
  for (const on of [false, true])
    for (let line = 0; line < texts.length; line++) {
      VOICES.on = on;
      const s = new Sound(); s.muted = false; s.volume = 0.8; s.start();
      const player = { id: '0-' + line, age: 20 + line, traits: [], look: { height: 1 }, pos: { x: 0, z: 0 } };
      const t0 = performance.now();
      await s.call({ text: texts[line], player, voice: 0.5, line });
      out.ms.push(on ? performance.now() - t0 : 0);
      const [e, m] = rms(await s.ctx.startRendering());
      out[on ? 'neu' : 'alt'].push(e); if (on) out.laut.push(m);
    }
  return out;
});
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], f = (a) => `Mitte ${med(a).toFixed(4)} (${Math.min(...a).toFixed(4)}–${Math.max(...a).toFixed(4)})`;
console.log('künstlich', f(r.alt)); console.log('aufgenommen', f(r.neu), 'Spitze', Math.max(...r.laut).toFixed(3)); console.log('Verhältnis', (med(r.alt) / med(r.neu)).toFixed(2));
const ms = r.ms.slice(18); console.log('bis zum Ton: erster', ms[0].toFixed(0), 'ms, danach Mitte', med(ms.slice(1)).toFixed(0), 'ms, höchstens', Math.max(...ms.slice(1)).toFixed(0), 'ms'); console.log('Fehler', errors);
await b.close();
