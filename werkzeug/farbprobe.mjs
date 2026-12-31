// Farben der Figuren: Werkzeugbild (ohne Farbstufe) gegen echtes Spielbild, nah und in der Spielkamera. node farbprobe.mjs <Dev-Server> <venue> <seed> <Bild n> <Spieler-id> <Ordner>
import { createRequire } from 'node:module'; import fs from 'node:fs'; const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, venue, seed, nn, id, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 1000, height: 600 } });
await c.addInitScript(() => { let q = [], now = 0, id = 0; window.requestAnimationFrame = (f) => (q.push([++id, f]), id); window.cancelAnimationFrame = (i) => (q = q.filter((x) => x[0] !== i)); performance.now = () => now; window.__tick = (dt) => { now += dt; const l = q; q = []; for (const [, f] of l) f(now); }; let s = 7; Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647); try { localStorage.setItem('sunday-league:lang', 'de'); localStorage.setItem('sunday-league:fx', '1'); } catch {} });
const p = await c.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message)); await p.goto(`${base}/?venue=${venue}&notitle&debug&seed=${seed}`); await p.waitForTimeout(2500);
const r = await p.evaluate(async ([n, id]) => { for (let i = 0; i < 30 + n; i++) __tick(1000 / 60); const { THREE, view, scene, pixel, rig } = __sl, m = view.models.get(id).group, q = m.position, W = 1000, H = 600, res = {};
  const info = { time: pixel.lighting?.time, post: pixel.postParams, sun: pixel.lighting?.sun, hemi: pixel.lighting?.hemi, rim: pixel.lighting?.rim, q: pixel.quality.internalHeight };
  const cam = (d) => { const y = m.rotation.y + d, k = new THREE.PerspectiveCamera(26, W / H, 0.5, 80); k.position.set(q.x + Math.sin(y) * 5.2, 1.3, q.z + Math.cos(y) * 5.2); k.lookAt(q.x, 0.8, q.z); k.updateMatrixWorld(true); return k; };
  const g = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); g.setSize(W, H, false); g.setClearColor(0x9fb08a);
  for (const [k, d] of [['vorn', 1.15], ['hinten', 1.15 + Math.PI]]) { const K = cam(d); pixel.shadowDirty = true; pixel.render(scene, K); res[`${k}_spiel`] = pixel.renderer.domElement.toDataURL('image/png'); g.render(scene, K); res[`${k}_werkzeug`] = g.domElement.toDataURL('image/png'); }
  pixel.shadowDirty = true; pixel.render(scene, rig.camera); res.kamera_spiel = pixel.renderer.domElement.toDataURL('image/png');
  return { info, res }; }, [+nn, id]);
console.log(JSON.stringify(r.info)); for (const k in r.res) fs.writeFileSync(`${out}/${k}.png`, Buffer.from(r.res[k].split(',')[1], 'base64')); await b.close();
