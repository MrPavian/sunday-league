// ladezeit.mjs <url> [mal]: Zeit bis zum Menü bei gebremstem Prozessor (1x, 4x) und Netz (ohne Bremse, 4G 9 Mbit/s, 3G 1,6 Mbit/s); getrennt nach Laden und Rechnen.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [url, n = '3'] = process.argv.slice(2);
const b = await chromium.launch();
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
for (const [net, down, lat] of [['ohne', 0, 0], ['4G', 9e6, 85], ['3G', 1.6e6, 150]]) for (const cpu of net === 'ohne' ? [1, 4] : [4]) {
  const r = [];
  for (let i = 0; i < +n; i++) {
    const c = await b.newContext({ viewport: { width: 800, height: 360 } }), p = await c.newPage(), s = await c.newCDPSession(p);
    await s.send('Network.enable'); await s.send('Performance.enable');
    if (down) await s.send('Network.emulateNetworkConditions', { offline: false, latency: lat, downloadThroughput: down / 8, uploadThroughput: down / 16 });
    await s.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const t0 = Date.now();
    await p.goto(url, { waitUntil: 'commit' });
    await p.waitForSelector('.career button, [data-c]', { state: 'visible', timeout: 90000 });
    const menu = Date.now() - t0, js = await p.evaluate(() => { const e = performance.getEntriesByType('resource').find((x) => /index-.*js/.test(x.name)); return { da: e.responseEnd, kb: e.transferSize / 1024 }; });
    r.push({ menu, da: js.da, kb: js.kb }); await c.close();
  }
  console.log(`${net} Netz, Prozessor 1/${cpu}: Menü nach ${med(r.map((x) => x.menu))} ms · Datei da nach ${Math.round(med(r.map((x) => x.da)))} ms · danach ${Math.round(med(r.map((x) => x.menu - x.da)))} ms · übertragen ${Math.round(r[0].kb)} KB`);
}
await b.close();
