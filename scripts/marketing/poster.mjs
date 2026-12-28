// Werbeplakate neu erzeugen: node scripts/marketing/poster.mjs [Zielordner]   (Standard: docs/marketing)
// Startet Vite und Chromium selbst, lädt den Rasenplatz am Abend, stellt die Szene aus poster.js mit den Figuren, Trikots,
// Banden und Gebäuden des Spiels, zeichnet sie mit der Pixel-Pipeline des Spiels und legt den Schriftzug (overlay.html) darüber.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { launch } from '../e2e/lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.resolve(process.argv[2] ?? path.join(root, 'docs/marketing'));
fs.mkdirSync(out, { recursive: true });
const PX = 540; // innere Auflösung (Zeilen); das Endbild ist ein ganzzahliges Vielfaches davon, damit die Pixel scharf bleiben
const SHOTS = [
  { shot: 'wide', w: 1920, text: 'sunday-league-hero-16x9.png', clean: 'sunday-league-hero-clean.png' },
  { shot: 'square', w: 1080, text: 'sunday-league-social-square.png' },
];

const server = await createServer({ root, logLevel: 'error', server: { port: 4230, fs: { allow: [root, fs.realpathSync(path.join(root, 'node_modules'))] } } });
await server.listen();
const base = `http://localhost:${server.config.server.port}`;
const browser = await launch();
try {
  for (const s of SHOTS) {
    const page = await browser.newPage({ viewport: { width: s.w, height: 1080 } });
    page.on('pageerror', (e) => console.log('Fehler:', e.message));
    // Uhr und Zufall anhalten: gleiches Bild bei jedem Lauf
    await page.addInitScript(() => {
      let q = [], now = 0, id = 0, seed = 7;
      window.requestAnimationFrame = (f) => (q.push([++id, f]), id);
      window.cancelAnimationFrame = (i) => (q = q.filter((x) => x[0] !== i));
      performance.now = () => now;
      window.__tick = (dt) => { now += dt; const l = q; q = []; for (const [, f] of l) f(now); };
      Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      localStorage.setItem('sunday-league:lang', 'en');
      localStorage.setItem('sunday-league:fx', '0');
    });
    await page.goto(`${base}/?venue=rasenplatz&seed=3&zeit=abend&notitle&debug&nomerge&px=${PX}`);
    await page.waitForFunction(() => globalThis.__sl?.view, null, { polling: 200 });
    await page.evaluate(() => {
      const { pixel, scene } = globalThis.__sl;
      pixel.applyQuality('PC_ULTRA', scene);
      pixel.render = () => {};
      for (let i = 0; i < 90; i++) globalThis.__tick(1000 / 60);
      delete pixel.render;
    });
    const { url, ball } = await page.evaluate(async (shot) => {
      const m = await import('/scripts/marketing/poster.js');
      const img = m.default({ shot });
      return { url: await img, ball: globalThis.__marks.ball };
    }, s.shot);
    await page.close();

    const png = Buffer.from(url.split(',')[1], 'base64');
    const k = 1080 / PX;
    const layer = await browser.newPage({ viewport: { width: s.w, height: 1080 }, deviceScaleFactor: 2 });
    layer.on('pageerror', (e) => console.log('Fehler:', e.message));
    await layer.route('**/__img.png', (r) => r.fulfill({ contentType: 'image/png', body: png }));
    for (const [name, plain] of [[s.text, 0], [s.clean, 1]]) {
      if (!name) continue;
      const circle = [ball[0] * k, ball[1] * k, ball[2] * k + 2].map((v) => v.toFixed(1)).join(',');
      await layer.goto(`${base}/scripts/marketing/overlay.html?layout=${s.shot}&img=/__img.png&ball=${circle}&plain=${plain}`);
      await layer.waitForSelector('body[data-ready]');
      await layer.screenshot({ path: path.join(out, name) });
      console.log(name);
    }
    await layer.close();
  }
} finally {
  await browser.close();
  await server.close();
}
