// Zehn verschiedene Figuren im Stand: node standbild.mjs <Dev-Server> <Ausgabe.png> <Teile> [Ansicht]; Zeilen: Ruhe nach 1 s, nach 5 s, Ball nah
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, teile = '', view = '0.35'] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.goto(`${base}/src/ds.css`);
const url = await p.evaluate(async ([teile, a]) => {
  const { MOTION } = await import((await (await fetch('/src/render/player/poses.js')).text()).match(/from "([^"]*motion\.js[^"]*)"/)[1]); for (const k of teile.split(',')) if (k) MOTION[k] = true;
  const PM = await import('/src/render/PlayerModel.js'), mod = await (await fetch('/src/render/player/model.js')).text(), THREE = await import(mod.match(/from "([^"]*three[^"]*)"/)[1]);
  const W = 140, H = 200, n = 10, rows = [[1, 0], [5, 0], [2, 0.7]];
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * n, H * rows.length, false); r.setClearColor(0x9fb08a); r.setScissorTest(true);
  const scene = new THREE.Scene(); scene.add(new THREE.AmbientLight(0xffffff, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(3, 5, 2); scene.add(sun);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x6f8a52 })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const cam = new THREE.PerspectiveCamera(22, W / H, 0.1, 50); cam.position.set(Math.sin(a) * 6.2, 1.35, Math.cos(a) * 6.2); cam.lookAt(0, 0.93, 0);
  rows.forEach(([sec, alert], q) => { for (let k = 0; k < n; k++) {
    const m = PM.createPlayerModel({ skin: 0xe0b090 - k * 0x080808, hair: 0x3a2a1a + k * 0x050301, height: 0.97 + 0.01 * k }, { shirt: 0xc0392b, shorts: 0xffffff, socks: 0x1f4e9c, pattern: 'uni' }, { number: k + 2 });
    scene.add(m.group); for (let i = 0; i < sec * 60; i++) PM.animatePlayer(m, { dt: 1 / 60, speed: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', alert });
    r.setViewport(k * W, (rows.length - 1 - q) * H, W, H); r.setScissor(k * W, (rows.length - 1 - q) * H, W, H); r.render(scene, cam); scene.remove(m.group);
  } });
  return r.domElement.toDataURL('image/png');
}, [teile, +view]);
(await import('node:fs')).writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log('fertig');
