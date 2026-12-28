// Vergleichsfilm: links wie bisher, Mitte neue Teile, rechts dazu fließend. node bewegungsfilm.mjs <Dev-Server> <Bildordner>; danach ffmpeg (30 Bilder/s)
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out] = process.argv.slice(2); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message)); await p.goto(`${base}/src/ds.css`);
await p.evaluate(async () => {
  const { MOTION } = await import((await (await fetch('/src/render/player/poses.js')).text()).match(/from "([^"]*motion\.js[^"]*)"/)[1]);
  const PM = await import('/src/render/PlayerModel.js'), mod = await (await fetch('/src/render/player/model.js')).text(), THREE = await import(mod.match(/from "([^"]*three[^"]*)"/)[1]);
  const W = 320, H = 400, COL = [{}, { run: 1, kick: 1, stand: 1 }, { run: 1, kick: 1, stand: 1, smooth: 1 }], LAB = ['bisher', 'neu', 'neu + fließend'];
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * 3, H, false); r.setClearColor(0x9fb08a); r.setScissorTest(true);
  const cv = document.createElement('canvas'); cv.width = W * 3; cv.height = H + 44; const g = cv.getContext('2d');
  const O = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
  const kick = (kind, surf) => (t) => { const o = { kick: kind, kickFoot: 1, kickSurf: surf }; t -= 0.35; return t < 0 ? {} : t < 0.14 ? { ...o, kickPrep: t / 0.14 } : t < 0.44 ? { ...o, kickAnim: 0.53 * (0.3 - (t - 0.14)) } : t < 0.62 ? { ...o, kickTail: 1 - (t - 0.44) / 0.18 } : {}; };
  const S = [{ name: 'Gehen', v: 1.4, sec: 2.5 }, { name: 'Traben', v: 3.5, sec: 2.5 }, { name: 'Sprint', v: 7, sec: 2 }, { name: 'Schuss, halbes Tempo', v: 3.5, sec: 1.05, slow: 2, fix: 1, at: kick('shot', 'spann') }, { name: 'Pass, halbes Tempo', v: 3, sec: 1.05, slow: 2, fix: 1, at: kick('pass', 'innen') }, { name: 'Stehen, Ball weit weg', v: 0, sec: 5, crowd: 1 }, { name: 'Stehen, Ball nah', v: 0, sec: 2.5, crowd: 1, alert: 0.7 }];
  const scene = new THREE.Scene(); scene.add(new THREE.AmbientLight(0xffffff, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(3, 5, 2); scene.add(sun);
  const c2 = document.createElement('canvas'); c2.width = c2.height = 64; const k2 = c2.getContext('2d'); k2.fillStyle = '#6f8a52'; k2.fillRect(0, 0, 64, 64); k2.fillStyle = '#7b9760'; k2.fillRect(0, 0, 64, 32);
  const tx = new THREE.CanvasTexture(c2); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1, 100); tx.colorSpace = THREE.SRGBColorSpace;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 200), new THREE.MeshBasicMaterial({ map: tx })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 80); let list = [], cur = -1, t = 0;
  const set = (i) => { for (const k in MOTION) MOTION[k] = !!COL[i][k]; };
  window.next = () => {
    if (cur < 0 || t >= S[cur].sec) { if (++cur >= S.length) return null; t = 0; for (const q of list) for (const m of q) scene.remove(m.group); list = COL.map((_, i) => { set(i); const n = S[cur].crowd ? 4 : 1; return Array.from({ length: n }, (_, k) => { const m = PM.createPlayerModel({ skin: 0xe0b090 - k * 0x101010, hair: 0x3a2a1a + k * 0x050301, height: 0.98 + 0.01 * k }, { shirt: 0xc0392b, shorts: 0xffffff, socks: 0x1f4e9c, pattern: 'uni' }, { number: k + 7 }); scene.add(m.group); m.group.position.x = n > 1 ? (k - 1.5) * 0.85 : 0; if (S[cur].fix) m.group.position.z = -2.4; for (let j = 0; j < 40; j++) PM.animatePlayer(m, { ...O, speed: S[cur].v }); return m; }); }); }
    const z = S[cur], steps = z.slow ? 1 : 2;
    list.forEach((q, i) => { set(i); for (const m of q) for (let j = 0; j < steps; j++) { m.group.position.z += z.v / 60; PM.animatePlayer(m, { ...O, speed: z.v, alert: z.alert ?? 0, ...(z.at ? z.at(t + j / 60) : {}) }); } });
    t += steps / 60;
    list.forEach((q, i) => { for (const [k, o] of list.entries()) for (const m of o) m.group.visible = k === i; const gz = z.fix ? 0 : q[0].group.position.z, d = z.crowd ? 11 : z.fix ? 10.5 : 6, a = z.crowd ? 0.25 : z.fix ? Math.PI / 2 : 1.25; cam.position.set(Math.sin(a) * d, 1.4, gz + Math.cos(a) * d); cam.lookAt(0, 0.95, gz); r.setViewport(i * W, 0, W, H); r.setScissor(i * W, 0, W, H); r.render(scene, cam); });
    g.fillStyle = '#1c2a20'; g.fillRect(0, 0, cv.width, 44); g.drawImage(r.domElement, 0, 44); g.fillStyle = '#fff'; g.font = '16px sans-serif'; g.textAlign = 'center'; LAB.forEach((l, i) => g.fillText(l, W * (i + 0.5), 38)); g.font = 'bold 15px sans-serif'; g.fillText(z.name, cv.width / 2, 17);
    return cv.toDataURL('image/jpeg', 0.9);
  };
});
let n = 0; for (;;) { const L = await p.evaluate(() => { const o = []; for (let i = 0; i < 20; i++) { const u = window.next(); if (!u) break; o.push(u); } return o; }); for (const u of L) fs.writeFileSync(`${out}/${String(n++).padStart(4, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); if (L.length < 20) break; }
await b.close(); console.log(n, 'Bilder');
