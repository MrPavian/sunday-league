// Nahaufnahmen der Nebenfiguren aus dem echten Spiel (angehaltene Uhr): Trainer, Assistenten, 4. Offizieller, Schiri, Torwarte.
// node nahbild.mjs <Dev-Server> <venue> <seed> <Zeit s> <Teile|""> <png>
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, venue, seed, t0, an, out] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 800, height: 450 } });
await c.addInitScript(() => { let q = [], now = 0, id = 0; window.requestAnimationFrame = (f) => (q.push([++id, f]), id); window.cancelAnimationFrame = (i) => (q = q.filter((x) => x[0] !== i)); performance.now = () => now; window.__tick = (dt) => { now += dt; const l = q; q = []; for (const [, f] of l) f(now); }; let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); try { localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '0'); } catch {} });
const p = await c.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message)); await p.goto(`${base}/?venue=${venue}&notitle&debug&seed=${seed}&tiger=1`); await p.waitForTimeout(2500);
const r = await p.evaluate(async ([on, t]) => {
  const M = (await import((await (await fetch('/src/render/player/poses.js')).text()).match(/from "([^"]*motion\.js[^"]*)"/)[1])).MOTION; for (const k of on.split(',')) if (k) M[k] = true;
  for (let i = 0; i < 30; i++) __tick(16.7); let k = 0; while (__sl.match.time < t && k++ < 60000) __tick(50); for (let i = 0; i < 200; i++) __tick(16.7);
  const { view: v, THREE, scene, match } = __sl, F = [];
  for (const [i, x] of (v.coaches ?? []).entries()) F.push([`Trainer ${i + 1}`, x.model]);
  for (const [i, x] of (v.assistants ?? []).entries()) F.push([`Assistent ${i + 1}`, x.model]);
  if (v.tiger) F.push(['Tim', v.tiger]); if (v.fourth) F.push(['4. Offizieller', v.fourth.model]); if (v.referee) F.push(['Schiri', v.referee]);
  const mm = v.models ?? v.playerModels ?? v.players; match.players.forEach((q, i) => { if (q.role === 'gk') F.push([`Torwart ${q.team}`, Array.isArray(mm) ? mm[i] : mm?.get?.(q.id) ?? mm?.get?.(q)]); });
  const L = F.filter((f) => f[1]?.group?.visible), W = 190, H = 260, n = L.length;
  const g = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); g.setSize(W, H, false); g.setClearColor(0x9fb08a);
  const cv = document.createElement('canvas'); cv.width = W * n; cv.height = H + 20; const x = cv.getContext('2d'); x.fillStyle = '#1c2a20'; x.fillRect(0, 0, cv.width, cv.height);
  L.forEach(([name, m], i) => { const q = m.group.position, y = m.group.rotation.y + 0.5, cam = new THREE.PerspectiveCamera(26, W / H, 0.5, 60); cam.position.set(q.x + Math.sin(y) * 5.4, 1.5, q.z + Math.cos(y) * 5.4); cam.lookAt(q.x, 0.95, q.z); g.render(scene, cam); x.drawImage(g.domElement, i * W, 20); x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.textAlign = 'center'; x.fillText(name, (i + 0.5) * W, 14); });
  return { url: cv.toDataURL('image/png'), t: match.time, L: L.map((l) => l[0]), keys: Object.keys(v).filter((k) => /model|player|ref|coach|assist/i.test(k)) };
}, [an, +t0]);
fs.writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64')); console.log(r.t.toFixed(1), r.L.join(', '), '|', r.keys.join(' ')); await b.close();
