// Filmkamera: Spiel läuft Bild für Bild mit angehaltener Uhr, der Ton wird im Gleichschritt mitgerechnet (OfflineAudioContext).
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
export const PORT = process.env.PORT ?? 4219;
export async function open({ query, store = {}, audio = 0, w = 1920, h = 1080, dsf = 1 }) {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf });
  await c.addInitScript(([st, dur]) => {
    let q = [], now = 0, id = 0, seed = 7; const T = []; let tid = 1e6;
    const real = { st: window.setTimeout.bind(window), ct: window.clearTimeout.bind(window), si: window.setInterval.bind(window), ci: window.clearInterval.bind(window) };
    window.__real = real; window.__virtual = false;
    window.requestAnimationFrame = (f) => (q.push([++id, f]), id); window.cancelAnimationFrame = (i) => (q = q.filter((x) => x[0] !== i)); performance.now = () => now;
    window.setTimeout = (f, ms = 0, ...a) => { if (!window.__virtual || typeof f !== 'function') return real.st(f, ms, ...a); T.push({ id: ++tid, at: now + ms, f: () => f(...a) }); return tid; };
    window.setInterval = (f, ms = 0, ...a) => { if (!window.__virtual) return real.si(f, ms, ...a); T.push({ id: ++tid, at: now + ms, every: Math.max(1, ms), f: () => f(...a) }); return tid; };
    window.clearTimeout = window.clearInterval = (i) => { const k = T.findIndex((x) => x.id === i); if (k >= 0) T.splice(k, 1); else { real.ct(i); real.ci(i); } };
    window.__tick = (dt, css = true) => {
      now += dt;
      for (const t of T.filter((x) => x.at <= now).sort((x, y) => x.at - y.at)) { if (!T.includes(t)) continue; if (t.every) t.at += t.every; else T.splice(T.indexOf(t), 1); try { t.f(); } catch (e) { console.error('Timer ' + e.message); } }
      const l = q; q = []; for (const [, f] of l) f(now);
      if (css) for (const a of document.getAnimations()) { if (a.__t === undefined) { a.__t = +a.currentTime || 0; a.pause(); } a.__t += dt; const e = a.effect?.getComputedTiming().endTime; if (Number.isFinite(e) && a.__t >= e) { try { a.finish(); } catch {} } else a.currentTime = a.__t; }
    };
    Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (dur) {
      const Off = window.OfflineAudioContext, SR = 44100, S = Off.prototype.suspend, R = Off.prototype.resume; let off = null, t = 0, done = null;
      window.AudioContext = window.webkitAudioContext = function () { off = new Off(2, Math.ceil(SR * dur), SR); off.resume = () => Promise.resolve(); off.suspend = () => Promise.resolve(); off.close = () => Promise.resolve(); Object.defineProperty(off, 'state', { get: () => 'running' }); return off; };
      window.__audioStart = async () => { if (!off) return false; const p = S.call(off, 0); done = off.startRendering(); await p; return true; };
      window.__audioStep = async (dt) => { if (!done) return; t += dt; if (t >= dur - 0.05) throw new Error('Ton zu kurz'); const p = S.call(off, t); R.call(off); await p; };
      window.__audioTime = () => t;
      window.__audioEnd = async (from, to, peak = 0) => { R.call(off); const buf = await done, a = Math.floor(from * SR), n = Math.floor((to - from) * SR), L = buf.getChannelData(0), Rr = buf.getChannelData(1), o = new Int16Array(n * 2); let g = 1; if (peak) { let m = 1e-6; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(L[a + i]), Math.abs(Rr[a + i])); g = peak / m; } for (let i = 0; i < n; i++) { o[i * 2] = Math.max(-1, Math.min(1, L[a + i] * g)) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, Rr[a + i] * g)) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    }
    if (!localStorage.getItem('film')) { for (const [k, v] of Object.entries({ film: '1', 'sunday-league:lang': 'en', 'sunday-league:fx': '1', ...st })) localStorage.setItem(k, v); }
  }, [store, audio]);
  const p = await c.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message)); p.on('console', (m) => m.type() === 'error' && !m.text().includes('sl-diag') && console.log(m.text().slice(0, 300)));
  await p.goto(`http://localhost:${PORT}/${query}`); await p.waitForFunction(() => globalThis.__sl, null, { polling: 200 }); await p.waitForTimeout(1200);
  p.fin = async () => { await b.close(); };
  p.settle = (n = 20) => p.evaluate((k) => { for (let i = 0; i < k; i++) __tick(1000 / 60); }, n);
  p.audioOn = () => p.evaluate(async () => { __virtual = true; window.dispatchEvent(new Event('pointerdown')); return window.__audioStart ? __audioStart() : false; });
  return p;
}
// Aufnahme: rec.frame() nach jedem Schritt; Ton am Ende dazu
export async function recorder(p, out, fps = 30) {
  const cdp = await p.context().newCDPSession(p), v = p.viewportSize();
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: v.width, height: v.height, deviceScaleFactor: await p.evaluate(() => devicePixelRatio), mobile: false }); // sonst liefert die eigene Sitzung nur einfache Auflösung
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-pix_fmt', 'yuv444p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const end = new Promise((r) => ff.on('close', r)); let n = 0;
  return {
    async frame() { const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true }); if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); n++; },
    get n() { return n; },
    async stop() { ff.stdin.end(); await end; },
  };
}
export const saveWav = (file, b64) => { const d = Buffer.from(b64, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(file, Buffer.concat([h, d])); };
