// Bildfolge Grätsche/Stochern/Sturz/Aufstehen: node graetschbild.mjs <Dev-Server> <Ausgabe.png> <Teile> [Ansicht rad]; Zeilen: Grätsche Ball links, rechts, Stochern, Sturz
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, teile = '', view = '1.2'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message)); await p.goto(`${base}/src/ds.css`);
const url = await p.evaluate(async ([teile, a]) => {
  const { MOTION } = await import((await (await fetch('/src/render/player/poses.js')).text()).match(/from "([^"]*motion\.js[^"]*)"/)[1]); for (const k of teile.split(',')) if (k) MOTION[k] = true;
  const PM = await import('/src/render/PlayerModel.js'), TK = await import('/src/render/player/tackle.js'), mod = await (await fetch('/src/render/player/model.js')).text(), THREE = await import(mod.match(/from "([^"]*three[^"]*)"/)[1]);
  const W = 230, H = 190, at = [0, 3, 5, 8, 12, 18, 26, 32, 40, 50], rows = [['tackle', -0.3, 0.9, 5, 27], ['tackle', 0.3, 0.9, 5, 27], ['poke', 0.3, 0.75, 1.5, 17], ['down', 0, 9, 4, 72]];
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * at.length, H * rows.length, false); r.setClearColor(0x9fb08a); r.setScissorTest(true);
  const scene = new THREE.Scene(); scene.add(new THREE.AmbientLight(0xffffff, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(3, 5, 2); scene.add(sun);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x6f8a52 })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const bm = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })); scene.add(bm);
  const cam = new THREE.PerspectiveCamera(20, W / H, 0.1, 80);
  rows.forEach(([state, x, z, v, len], q) => {
    const m = PM.createPlayerModel({ skin: 0xe0b090, hair: 0x3a2a1a, height: 1 }, { shirt: 0xc0392b, shorts: 0xffffff, socks: 0x1f4e9c, pattern: 'uni' }, { number: 7 }); scene.add(m.group);
    const T = TK.newTackle(), P = { state: 'normal', stateTimer: 0, tackleWon: false }, dt = 1 / 60, hold = len / 60, touch = 5 / 60; let slow = v;
    for (let i = -60; i <= 50; i++) {
      const t = (i + 1) * dt; P.state = i < 0 ? 'normal' : i < len ? state : state === 'poke' ? 'normal' : 'recover'; P.stateTimer = hold - t; P.tackleWon = i >= 0 && t >= touch;
      if (i > 6 && state !== 'poke') slow *= 0.95; m.group.position.z += slow * dt;
      bm.position.set(x, 0.11, t < touch || i < 0 ? 0 : 6 * (t - touch)); if (i <= 4) bm.position.z = m.group.position.z + z + v * Math.max(0, touch - t); else bm.position.z = (m.bz ??= m.group.position.z + z) + 7 * (t - touch); if (state === 'down') bm.position.set(5, 0.11, 0);
      const ball = { pos: bm.position }, tk = MOTION.tackle ? TK.planTackle(T, P, ball, { at: m.group.position, yaw: 0, scale: 1, dt }) : null, up = P.state === 'recover' ? { from: state, k: Math.max(0, 1 - (i - len) / 36) } : null;
      PM.animatePlayer(m, { dt, speed: slow, headAnim: 0, holding: null, state: P.state === 'recover' ? 'recover' : P.state, tackle: tk, getUp: up, slideT: state === 'tackle' && P.state === 'tackle' ? t / hold : -1, kickAnim: state === 'poke' && i >= 0 ? Math.max(0, 0.3 - t) : 0 });
      const k = at.indexOf(i); if (k < 0) continue; const c = m.group.position; cam.position.set(c.x + Math.sin(a) * 7.5, 1.5, c.z + 0.35 + Math.cos(a) * 7.5); cam.lookAt(c.x, 0.72, c.z + 0.35);
      r.setViewport(k * W, (rows.length - 1 - q) * H, W, H); r.setScissor(k * W, (rows.length - 1 - q) * H, W, H); r.render(scene, cam);
    } scene.remove(m.group);
  }); return r.domElement.toDataURL('image/png');
}, [teile, +view]); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('fertig');
