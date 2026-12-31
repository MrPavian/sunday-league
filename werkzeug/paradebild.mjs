// Bildfolge Parade mit Ziel: node paradebild.mjs <Dev-Server> <Ausgabe.png> [Ansicht rad] [Zeilen]; Zeilen: flach außen gefangen, hoch außen abgewehrt, Brust, hoch Mitte, flach auf den Mann, halbhoch Seite, geschlagen, sehr weit
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, view = '0.35', nur = ''] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message)); await p.goto(`${base}/src/ds.css`);
const [url, log] = await p.evaluate(async ([a, nur]) => {
  const { MOTION } = await import((await (await fetch('/src/render/player/poses.js')).text()).match(/from "([^"]*motion\.js[^"]*)"/)[1]); MOTION.save = true;
  const PM = await import('/src/render/PlayerModel.js'), SV = await import('/src/render/player/save.js'), mod = await (await fetch('/src/render/player/model.js')).text(), THREE = await import(mod.match(/from "([^"]*three[^"]*)"/)[1]);
  const W = 200, H = 170, at = [-16, -10, -6, -3, 0, 3, 7, 12, 18, 26, 34, 46, 60, 76];
  let rows = [[-1.5, 0.25, 'gefangen'], [1.7, 1.75, 'abgewehrt'], [0.1, 1.15, 'gefangen'], [0.15, 2.05, 'abgewehrt'], [0.1, 0.2, 'gefangen'], [0.8, 0.9, 'gefangen'], [-1.6, 0.9, 'vorbei'], [2.1, 1.2, 'abgewehrt']]; if (nur) rows = nur.split(',').map((i) => rows[+i]);
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W * at.length, H * rows.length, false); r.setClearColor(0x9fb08a); r.setScissorTest(true);
  const scene = new THREE.Scene(); scene.add(new THREE.AmbientLight(0xffffff, 1.5)); const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(3, 5, 4); scene.add(sun);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: 0x6f8a52 })); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const bm = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff })); scene.add(bm);
  const log = []; const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 80), L = new THREE.Vector3(), R = new THREE.Vector3();
  rows.forEach(([x, y, art], q) => {
    const m = PM.createPlayerModel({ skin: 0xe0b090, hair: 0x3a2a1a, height: 1 }, { shirt: 0xe0b020, shorts: 0x222222, socks: 0x222222, pattern: 'uni' }, { number: 1 }); scene.add(m.group);
    const K = SV.newSave(), dt = 1 / 60, v = 19, T0 = 0.8, P = { id: 'a', role: 'gk', state: 'normal', diveAnim: 0, jumpAnim: 0 };
    const ball = { pos: { x: x * 0.4, y: 0, z: 0.3 + v * T0 }, vel: { x: (x * 0.6) / T0, y: 0, z: -v }, holder: null, lastAction: 'shoot', lastTouch: 'b' }; ball.vel.y = (y - 0.3 + 4.905 * T0 * T0) / T0; ball.pos.y = 0.3; let rec = null, done = false;
    for (let i = Math.round(-T0 * 60) - 40; i <= at.at(-1); i++) {
      if (i > -T0 * 60) {
        if (!ball.holder) { ball.vel.y -= 9.81 * dt; for (const k of ['x', 'y', 'z']) ball.pos[k] += ball.vel[k] * dt; if (ball.pos.y < 0.11) (ball.pos.y = 0.11), (ball.vel.y = Math.abs(ball.vel.y) * 0.5); }
        if (!done && Math.hypot(ball.pos.x, ball.pos.z) < 2.5) { done = true; P.diveAnim = 0.5; if (art === 'gefangen') ball.holder = 'a'; else if (art === 'abgewehrt') (ball.lastAction = 'save'), (ball.lastTouch = 'a'), (ball.vel = { x: Math.sign(x) * 8, y: 2, z: 3 }); }
      }
      SV.planSave(K, P, ball, { pos: m.group.position, yaw: 0, scale: 1, hipY: m.rest.hips[1], hip: m.bones.hips.position.y, reach: 2.5, can: () => i > -T0 * 60, dt });
      if (K.done) rec = { t: 0, side: K.side, far: K.far, fz: K.hz, high: K.high }; const len = rec ? 0.8 + 0.3 * Math.max(0, rec.far - 0.55) : 1; if (rec && (rec.t += dt) > len) rec = null;
      const near = i > -20 && i < 0 ? 1 : 0;
      PM.animatePlayer(m, { dt, speed: 0, headAnim: 0, holding: ball.holder === 'a' && !K.up && !rec ? 'chest' : null, state: 'normal', ready: K.up || rec ? 0 : near, save: K, dive: rec ? { t: 0, side: rec.side, high: rec.high, caught: ball.holder === 'a', rec: rec.t / len, far: rec.far, fz: rec.fz } : null });
      P.diveAnim = Math.max(0, P.diveAnim - dt); m.group.updateMatrixWorld(true);
      if (i > -20) { const hb = (m.hb ??= [0.135, 0.27]); for (const s of ['L', 'R']) for (const [bn, n] of [['lowerArm', 0.3], ['upperArm', 0.27]]) for (let h = 0.05; h <= n; h += 0.03) { const c = m.bones.head.worldToLocal(m.bones[bn + s].localToWorld(L.set(0, -h, 0))), e = Math.min(hb[0] - Math.abs(c.x), c.y + 0.0, hb[1] - c.y, hb[0] - Math.abs(c.z)); if (e > (m.cl ?? 0)) (m.cl = e), (m.ca = `${i} ${bn}${s} ${h.toFixed(2)}`); } }
      const k = at.indexOf(i); if (k < 0) continue;
      if (K.ball.on) bm.position.set(K.ball.x, K.ball.y, K.ball.z); else if (ball.holder) (m.bones.lowerArmL.localToWorld(L.set(0, -0.27, 0)), m.bones.lowerArmR.localToWorld(R.set(0, -0.27, 0)), bm.position.copy(L).add(R).multiplyScalar(0.5)); else bm.position.set(ball.pos.x, ball.pos.y, ball.pos.z);
      const cx = x * 0.5; cam.position.set(cx + Math.sin(a) * 9, 1.7, Math.cos(a) * 9); cam.lookAt(cx, 1, 0);
      r.setViewport(k * W, (rows.length - 1 - q) * H, W, H); r.setScissor(k * W, (rows.length - 1 - q) * H, W, H); r.render(scene, cam);
    } log.push(`Zeile ${q} ${art}: Arm im Kopf ${(100 * (m.cl ?? 0)).toFixed(1)} cm (${m.ca ?? '-'})`); scene.remove(m.group);
  }); return [r.domElement.toDataURL('image/png'), log.join('\n')];
}, [+view, nur]); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log(log);
