// Bildstreifen einer Bewegung: node bewegungsbild.mjs <Dev-Server> <Ausgabe.png> <Szene,…> [Bilder] [Ansicht: seite|vorn|schraeg]
// Szene lauf:<m/s> | bzw. ein Name aus SZENEN unten. Jede Szene eine Zeile, oben beginnend; Figur wie im Spiel, ohne Pixelraster.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('/opt/node22/lib/node_modules/playwright');
const [base, out, list, n = '10', view = 'seite', teile = ''] = process.argv.slice(2); // teile: Schalter aus motion.js
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
p.on('pageerror', (e) => console.log('Fehler', e.message));
await p.goto(`${base}/src/ds.css`);
const url = await p.evaluate(async ([list, n, view, teile]) => {
  const { MOTION } = await import((await (await fetch('/src/render/player/poses.js')).text()).match(/from "([^"]*motion\.js[^"]*)"/)[1]);
  for (const k of teile.split(',')) if (k) MOTION[k] = true;
  const PM = await import('/src/render/PlayerModel.js');
  const src = await (await fetch('/src/render/PlayerModel.js')).text();
  const mod = await (await fetch('/src/render/player/model.js')).text();
  const THREE = await import(mod.match(/from "([^"]*three[^"]*)"/)[1]);
  const W = 140, H = 190, S = list.split(',');
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W * n, H * S.length, false);
  r.setClearColor(0x9fb08a);
  r.setScissorTest(true);
  const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0x1f4e9c, pattern: 'uni' }, look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.0 };
  const O = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
  // Szene: { v, warm (Bilder Vorlauf), len (Bilder), at: (i 0…1, Sek.) => Eingaben }
  const kickAt = (kind, prep, sec, surf) => (u, t) => (t < prep ? { kick: kind, kickFoot: 1, kickSurf: surf, kickPrep: t / prep } : t < prep + 0.3 ? { kick: kind, kickFoot: 1, kickSurf: surf, kickAnim: 0.53 * (0.3 - (t - prep)) } : { kick: kind, kickFoot: 1, kickSurf: surf, kickTail: Math.max(0, 1 - (t - prep - 0.3) / 0.18) });
  const A = { x: 0, z: 0 }, zug = (x, z) => { A.x += (x - A.x) * 8 / 60; A.z += (z - A.z) * 8 / 60; return { ax: A.x, az: A.z, lean: 0.5 * Math.atan(A.z), roll: -0.5 * Math.atan(A.x) }; }; // Beschleunigung als Anteil von g, geglättet wie im Spiel
  const SZ = {
    schuss: { v: 4, sec: 0.62, at: kickAt('shot', 0.14, 0.7, 'spann') }, pass: { v: 2.5, sec: 0.62, at: kickAt('pass', 0.14, 0.7, 'innen') }, schuss_stand: { v: 0, sec: 0.62, at: kickAt('shot', 0.14, 0.7, 'spann') },
    kopfball: { v: 1.5, sec: 0.8, at: (u, t) => (t < 0.45 ? { headPrep: t / 0.45 } : { headAnim: Math.max(0.001, 0.3 - (t - 0.45)) }) },
    brust: { v: 1, sec: 0.6, at: (u) => ({ ctrl: { kind: 'brust', t: u, side: 1 } }) }, schenkel: { v: 1, sec: 0.6, at: (u) => ({ ctrl: { kind: 'schenkel', t: u, side: 1 } }) }, annahme: { v: 1.5, sec: 0.5, at: (u) => ({ ctrl: { kind: 'fuss', t: u, side: 1 } }) },
    zweikampf: { v: 3, sec: 0.8, at: (u) => ({ duel: Math.sin(Math.PI * u), duelDir: 1.57, duelPush: Math.max(0, Math.sin(Math.PI * u * 2)) }) }, abschirmen: { v: 1, sec: 0.8, at: () => ({ duel: 1, duelDir: 3.1, duelShield: 1 }) },
    fuehren: { v: 4, sec: 0.7, at: () => ({ carry: 1 }) }, antritt: { v: 0, sec: 0.95, acc: 6.3, at: () => zug(0, 0.44) }, bremsen: { v: 6, sec: 0.75, acc: -8.5, at: () => zug(0, -0.66) }, kurve: { v: 5.5, sec: 0.9, dreh: 1.27, at: () => zug(0.51, 0) }, wende: { v: 5.5, sec: 0.6, dreh: -1.27, at: () => zug(-0.51, 0) }, stand: { v: 0, sec: 4, at: () => ({}) }, muede: { v: 0, sec: 3, at: () => ({ tired: true }) },
  };
  // Jubel: jubel_<Name> (im Stand), jubellauf_<Name> (aus dem Lauf, bremst ab)
  for (const k of ['faust', 'tanz', 'umarmen', 'schrei', 'rutscher', 'trikot', 'ohr', 'ruecken', 'brust', 'flugzeug', 'hinterher']) (SZ[`jubel_${k}`] = { v: 0, sec: 1.2, at: () => ({ celebrate: k }) }), (SZ[`jubellauf_${k}`] = { v: 5.5, acc: -4, sec: 1.9, at: () => ({ celebrate: k }) });
  // Geste: geste_<Name> (0,8 s Geste, dann 0,5 s zurück)
  for (const e of S) if (e.startsWith('geste_')) SZ[e] = { v: 0, sec: 1.3, at: (u, t) => ({ gesture: t < 0.8 ? e.slice(6) : null }) };
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(3, 5, 2);
  scene.add(sun);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: 0x6f8a52 }));
  fl.rotation.x = -Math.PI / 2;
  scene.add(fl);
  const cam = new THREE.PerspectiveCamera(22, W / H, 0.1, 50);
  for (let q = 0; q < S.length; q++) {
    const [name, sp] = S[q].split(':'), z = name === 'lauf' || name.startsWith('stil_') ? { v: +sp, sec: 0, at: () => ({}) } : SZ[name];
    const TY = { gleich: [], sprinter: [{ pace: 0.95, technique: 0.6 }, 0.05, 12], dorfkicker: [{ pace: 0.35, technique: 0.15 }, 0.35, 3], techniker: [{ pace: 0.6, technique: 0.95 }, 0.05, 10], schwer: [{ pace: 0.25, technique: 0.4 }, 0.85, 5], muede: [{ pace: 0.5, technique: 0.5 }, 0.2, 8], humpelt: [{ pace: 0.5, technique: 0.5 }, 0.2, 8] }[name.slice(5)];
    const m = PM.createPlayerModel(TY?.length ? { ...look, belly: TY[1] } : look, kit, {});
    if (TY?.length) { const ST = await import('/src/render/player/style.js'); m.style = ST.runStyle(Math.imul(TY[2], 0x9e3779b1) >>> 0, TY[0], TY[1]); if (name.endsWith('muede')) m.worn = 1; if (name.endsWith('humpelt')) m.sore = 'L'; }
    scene.add(m.group);
    let v = z.v;
    let dreh = 0; A.x = A.z = 0; const step = (o) => { const g = m.group; g.rotation.y += dreh * O.dt; g.position.x += Math.sin(g.rotation.y) * v * O.dt; g.position.z += Math.cos(g.rotation.y) * v * O.dt; PM.animatePlayer(m, { ...O, speed: v, ...o }); };
    for (let i = 0; i < 90; i++) step({});
    let sec = z.sec; dreh = z.dreh ?? 0;
    if (!sec) { const p0 = m.phase; let k = 0; while (m.phase - p0 < Math.PI * 2 && k < 400) { step({}); k++; } sec = k / 60; }
    const N = Math.round(sec * 60);
    for (let k = 0, i = 0; k < n; k++) {
      const to = Math.round((k * (N - 1)) / (n - 1));
      for (; i <= to; i++) { if (z.acc) v = Math.max(0, Math.min(7.5, v + z.acc / 60)); step(z.at(i / N, i / 60)); }
      const g = m.group.position, d = 6.2, a = view === 'vorn' ? 0 : view === 'schraeg' ? 0.8 : Math.PI / 2;
      const cz = z.fest ? z0 + z.v * sec * 0.5 : g.z;
      const yw = z.dreh ? m.group.rotation.y : 0; cam.position.set(g.x + Math.sin(a + yw) * d, 1.35, cz + Math.cos(a + yw) * d);
      cam.lookAt(g.x, 0.95, cz);
      r.setViewport(k * W, (S.length - 1 - q) * H, W, H);
      r.setScissor(k * W, (S.length - 1 - q) * H, W, H);
      r.render(scene, cam);
    }
    scene.remove(m.group);
  }
  return r.domElement.toDataURL('image/png');
}, [list, +n, view, teile]);
(await import('node:fs')).writeFileSync(out, Buffer.from(url.split(',')[1], 'base64'));
await b.close();
console.log('geschrieben', out);
