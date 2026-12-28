// Bildaufbau der Plakate: Kamera, Figuren, Ball, Himmel. Aufruf über poster.mjs.
import { stage, shoot } from './stage.js';
import { posterCamera } from './pipeline.js';
import { figure, createBallModel, extras, turf, clods, makeDog, box } from './cast.js';
import { paintSky, rng } from './sky.js';

const RED = 0xc8202a, CREAM = 0xf4f1e8, BLUE = 0x2456a8;
const HOME = { shirt: RED, shorts: CREAM, socks: RED, pattern: 'ringel', second: CREAM };
const AWAY = { shirt: BLUE, shorts: 0xf4f1e8, socks: BLUE, pattern: 'uni', second: CREAM };
const SHOTS = {
  wide: { cam: { pos: [23.2, 0.6, -12.4], look: [4, 4.5, -16.2], fov: 54 }, hero: [0.98, 3.2], hy: 0.36, ball: [-0.03, 2.6, 1.42], coach: [19.05, -17.2], house: { at: [7.2, 0, -25.2], yaw: 1.05 }, booth: { at: [-3, 0, -20.4], yaw: 1.1 } },
  square: { cam: { pos: [23.2, 0.6, -12.4], look: [4, 6.5, -18.9], fov: 62 }, hero: [0.55, 3.35], hy: -0.05, ball: [-0.44, 2.75, 1.03], coach: [18.6, -17.3], house: { at: [7.2, 0, -25.2], yaw: 1.05 }, booth: { at: [-3, 0, -20.4], yaw: 1.1 },
    glowX: 0.3, church: { x: 232, h: 46 }, arena: { x: 92, w: 92 }, houses: [{ x: 205, w: 24, h: 14 }, { x: 262, w: 26, h: 13 }], clouds: [{ x: 470, y: 40, size: 24, seed: 3 }, { x: 40, y: 262, size: 13, seed: 8, stretch: 2.4 }, { x: 500, y: 250, size: 15, seed: 12 }] },
};
// Eine Einstellung zeichnen; gibt das Bild in der inneren Auflösung als Data-URL zurück. a: { shot, …Überschreibungen }
export default async (a) => {
  const st = stage();
  const { pixel: px, THREE } = st;
  const S = { ...SHOTS[a.shot ?? 'wide'], ...a };
  const cam = S.cam, W = px.width, h = px.height, C = posterCamera(cam, W / h);
  const fwd = new THREE.Vector3(cam.look[0] - cam.pos[0], 0, cam.look[2] - cam.pos[2]).normalize(), right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const rel = (r, f) => [cam.pos[0] + right.x * r + fwd.x * f, cam.pos[2] + right.z * r + fwd.z * f];
  const face = Math.atan2(-fwd.x, -fwd.z);
  const proj = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(C); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * h]; };
  const yawTo = (r, f) => Math.atan2(right.x * r + fwd.x * f, right.z * r + fwd.z * f);
  const rnd = rng(11);
  const add = (f) => { const m = figure(f); if (f.flip) m.group.scale.x *= -1; st.root.add(m.group); return m; };
  const run = (phase, speed = 6.5) => ({ phase, steps: [{ n: 14, o: { speed } }] });
  // Held: Seitfallzieher (gibt es im Spiel, poses.js acroPose)
  add({ look: { skin: 0xe6b894, hair: 0x4a2f1c, beard: true, belly: 0.05, height: 1, style: 'mullet', boots: 'retro' }, kit: HOME, number: 9, edge: 'home', at: rel(...S.hero), y: S.hy ?? 0.05, yaw: face - (S.yaw ?? 0.5), flip: true, steps: [{ n: 2, o: { state: 'acro', acro: 'seitfall', acroT: S.t ?? 0.42 } }], bones: S.heroBones ?? { upperArmR: [-0.6, 0, 0.9], lowerArmR: [-0.5, 0, 0], upperArmL: [-1.3, 0, -0.2], lowerArmL: [-0.5, 0, 0] }, face: 'effort' });
  // Ball
  const ball = createBallModel(); const [bx, bz] = rel(S.ball[0], S.ball[1]);
  ball.castShadow = false; ball.position.set(bx, S.ball[2], bz); ball.rotation.set(0.5, 0.4, 0.2); st.root.add(ball);
  // Gegenspieler und Mitspieler
  const man = (skin, hair, style, o = {}) => ({ skin, hair, style, beard: false, belly: 0.15, height: 1, ...o });
  add({ look: man(0x8d5a3b, 0x1a1a1a, 'buzz'), kit: AWAY, number: 4, edge: 'away', at: rel(-0.9, 5.4), yaw: yawTo(1, -0.35), steps: [{ n: 30, o: { state: 'tackle', slideT: S.slide ?? 0.9 } }] });
  add({ look: man(0xf1d0b5, 0xb5743a, 'curly', { belly: 0.5 }), kit: AWAY, number: 5, edge: 'away', at: rel(0.62, 9.4), yaw: face - 0.3, ...run(2.4), face: 'effort' });
  add({ look: man(0xd29f7a, 0x2a1d14, 'ponytail'), kit: HOME, number: 7, edge: 'home', at: rel(-7.3, 9.6), yaw: face - 0.3, steps: [{ n: 30, o: { gesture: 'call' } }] });
  add({ look: man(0xf1d0b5, 0x7a5230, 'short', { bald: true, beard: true, belly: 0.7 }), kit: HOME, number: 10, edge: 'home', at: rel(-4.5, 14.2), yaw: face - 0.2, ...run(0.8) });
  add({ look: man(0xe6b894, 0x2a1d14, 'short'), kit: AWAY, number: 8, edge: 'away', at: rel(-1.9, 12.5), yaw: face + 0.2, ...run(4) });
  add({ look: man(0xe6b894, 0x8a8a8a, 'halb', { halbglatze: true, belly: 0.6 }), kit: { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0x1c1c1c }, referee: true, edge: 'neutral', at: rel(-4.6, 18), yaw: face - 0.4, ...run(1.6, 4) });
  // Trainer in seiner Zone vor der Bank, daneben der Edelfan mit Dose
  add({ look: man(0xe6b894, 0x4a3222, 'sidepart', { belly: 0.35, beard: true }), kit: { shirt: RED, shorts: 0x232a33, socks: 0x1c1c1c, trousers: true }, edge: 'neutral', at: S.coach, yaw: yawTo(...(S.cyaw ?? [-1, -0.25])), flip: S.cflip ?? true, steps: [{ n: S.cn ?? 30, o: { gesture: S.cg ?? 'zeigen' } }], face: 'angry' });
  // Edelfan mit Dose und sein Hund (tiger.js)
  add({ look: { skin: 0xe6b894, hair: 0x44270f, halbglatze: true, beard: true, beardStyle: 'full', belly: 0.15, paunch: 1, height: 1.01, can: true }, kit: { shirt: RED, shorts: 0x34425a, socks: 0x222222, trousers: true }, edge: 'neutral', at: [15.6, -18.3], yaw: yawTo(-0.4, -1), steps: [{ n: 40, o: { gesture: 'dosejubel' } }], face: 'happy' });
  // Das Kind daneben: dieselbe Figur, kleiner, Kopf etwas größer
  const kid = add({ look: { skin: 0xf1d0b5, hair: 0xb5743a, style: 'curly', beard: false, belly: 0, height: 0.6 }, kit: HOME, edge: 'neutral', at: [16.55, -18.2], yaw: yawTo(-0.5, -1), steps: [{ n: 24, o: { gesture: 'faust', celebrate: 'faust' } }], face: 'happy' });
  kid.bones.head.scale.setScalar(1.28);
  st.root.add(makeDog(14.6, -18.0, 0x8a6a3a, 0.2));
  extras(st, S);
  turf(st, rel, rnd);
  const [tx, tz] = rel(-0.2, 5.1); clods(st, [tx, 0.05, tz], [right.x, right.z], rnd);
  for (let i = 0; i < 16; i++) { const [mx, mz] = rel(-1.75 + i * 0.13, 5.35 + (rnd() - 0.5) * 0.35); st.root.add(box(0.1 + rnd() * 0.16, 0.012, 0.05 + rnd() * 0.08, [0x6b5238, 0x574330, 0x3d6e30][i % 3], mx, 0.006, mz)); }
  // Aufprall-Pixel am Ball (Effects.js IMPACT)
  { const [ex, ez] = rel(S.ball[0] + 0.12, S.ball[1] + 0.12); clods(st, [ex, S.ball[2] - 0.1, ez], [right.x * 0.9, right.z * 0.9], rnd, { n: 22, colors: [0xffffff, 0xf2f2e8, 0xffe9b0], spread: 0.26, up: 0.22, size: 0.018 }); }
  st.scene.traverse((o) => { if (o.isLight && o.userData.role === 'rim') { o.userData.base ??= o.intensity; o.position.set(-12, 11, -34); o.intensity = o.userData.base * (S.rim ?? 1.8); } });
  const hz = Math.round(proj(cam.pos[0] + fwd.x * 300, 0, cam.pos[2] + fwd.z * 300)[1]);
  const heads = (px.heads ?? []).map((q) => proj(q.x, q.y, q.z)).filter(([x, y]) => x > -60 && x < W + 60 && y > -60);
  const sky = paintSky(W, h, { horizon: hz, k: 1.6, glowX: W * (S.glowX ?? 0.27), halos: heads.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y), r: 62, s: 0.9 })),
    clouds: S.clouds ?? [{ x: 700, y: 60, size: 30, seed: 3 }, { x: 420, y: 252, size: 13, seed: 8, stretch: 2.4 }, { x: 900, y: 175, size: 20, seed: 12 }, { x: 60, y: 235, size: 16, seed: 21, stretch: 2 }],
    church: S.church ?? { x: 431, h: 48 }, houses: S.houses ?? [{ x: 340, w: 26, h: 15 }, { x: 368, w: 20, h: 12 }, { x: 402, w: 28, h: 13 }, { x: 30, w: 24, h: 12 }, { x: 62, w: 20, h: 15 }], arena: S.arena ?? { x: 205 } });
  const u = px.postMaterial.uniforms; let n = 0;
  for (const q of px.heads ?? []) { const [x, y] = proj(q.x, q.y, q.z); if (x < -80 || x > W + 80) continue; u.beams.value[n].set(x / W, 1 - y / h, 0.75, S.beam ?? 0.3); const d = new THREE.Vector2(-0.35, -1).normalize(); u.beamDir.value[n++].set(d.x, d.y, 0.02, 0.3); if (n > 3) break; }
  u.beamCount.value = n;
  const [cx, cy] = proj(bx, S.ball[2], bz), [, ry] = proj(bx, S.ball[2] + 0.2, bz);
  globalThis.__marks = { ball: [cx, cy, cy - ry], horizon: hz, W, h };
  return shoot(st, cam, { sky, post: { brightness: 1.32, contrast: 1.02, saturation: 1.02, vignette: 0.45, ...S.post } }).toDataURL('image/png');
};
