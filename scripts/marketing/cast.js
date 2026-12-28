// Darsteller: echte Spielfiguren, echte Bewegungen, echte Zuschauer – nur aufgestellt.
import * as THREE from 'three';
import { createPlayerModel, animatePlayer, setFace } from '/src/render/PlayerModel.js';
import { createBallModel } from '/src/render/BallModel.js';
import { buildCrowd, crowdRow } from '/src/render/crowd.js';
import { box, makeDog, makeBike } from '/src/render/props.js';
import { emissiveToon } from '/src/render/materials.js';

export function figure(f) {
  const m = createPlayerModel(f.look, f.kit, { number: f.number ?? null, keeper: !!f.keeper, edge: f.edge ?? null, referee: !!f.referee, captain: !!f.captain });
  m.group.position.set(f.at[0], f.y ?? 0, f.at[1]);
  m.group.rotation.y = f.yaw ?? 0;
  if (f.phase != null) m.phase = f.phase;
  for (const s of f.steps ?? [{}]) for (let i = 0; i < (s.n ?? 1); i++) animatePlayer(m, { speed: 0, dt: 1 / 60, kickAnim: 0, headAnim: 0, state: 'normal', ...s.o });
  for (const [b, r] of Object.entries(f.bones ?? {})) m.bones[b].rotation.set(...r);
  if (f.face) setFace(m, f.face);
  m.group.scale.setScalar(f.look.height ?? 1);
  return m;
}
// Zuschauer an der Bande und auf der Tribüne; kids: Anteil Kinder
export function crowdAt(st, rows, { mood = 1 } = {}) {
  const g = new THREE.Group();
  st.root.add(g);
  rows.forEach((r, i) => { for (const o of crowdRow(r.seed ?? 700 + i, r)) { if (r.kid) o.userData.crowdSlot.look = { ...o.userData.crowdSlot.look, height: 0.62 + ((o.userData.crowdSlot.x * 7.3) % 1 + 1) % 1 * 0.12 }; g.add(o); } });
  const crowd = buildCrowd(g, 'plakat' + (st.crowdNo = (st.crowdNo ?? 0) + 1));
  crowd.paint({ home: 0xc8202a, away: 0x2456a8, weather: null });
  const all = () => true;
  crowd.react(all, 9, 0.35 * mood, 9); crowd.react(all, 2, 0.4 * mood, 9); crowd.react(all, 5, 0.14, 9); crowd.react(all, 1, 0.15, 9); crowd.react(all, 3, 0.12, 9);
  crowd.hz = 60;
  for (let i = 0; i < 90; i++) crowd.update(1 / 30);
  return crowd;
}
export function glow(w, h, x, y, z, ry = 0, color = 0xffd98a) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), emissiveToon(color, color, 0.9));
  m.position.set(x, y, z); m.rotation.y = ry;
  return m;
}
export function extras(st, S) {
  const bandZ = -19.2;
  st.house.position.set(...S.house.at); st.house.rotation.y = S.house.yaw;
  st.booth.position.set(...S.booth.at); st.booth.rotation.y = S.booth.yaw;
  // Licht im Vereinsheim (Fenster wie in der Kulisse)
  const g = new THREE.Group();
  for (const x of [-4, 0, 4]) g.add(glow(1.3, 1.0, x, 2, 0.08));
  g.position.copy(st.house.position); g.rotation.copy(st.house.rotation); st.root.add(g);
  crowdAt(st, S.crowd ?? [
    { x0: 9.6, x1: 25, z: bandZ - 0.75, n: 16, jitter: 0.3, dz: 0.12 },
    { x0: 10, x1: 24, z: bandZ - 1.7, n: 11, jitter: 0.4, dz: 0.25 },
    { x0: 12.4, x1: 22, z: bandZ - 0.55, n: 5, jitter: 0.5, dz: 0.05, kid: true },
    { x0: -26, x1: 9, z: bandZ - 0.8, n: 22, jitter: 0.5, dz: 0.3 },
  ]);
}
// Grasbüschel im Vordergrund und fliegende Fetzen (Farben wie Effects.js, grass)
const GRASS = [0x4f8a3c, 0x62a04a, 0x3d6e30];
export function turf(st, rel, rnd, { n = 260, f0 = 0.9, f1 = 9 } = {}) {
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const m = new THREE.InstancedMesh(geo, box(1, 1, 1, 0xffffff, 0, 0, 0).material, n * 3), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const f = f0 + (f1 - f0) * rnd() ** 1.5, [x, z] = rel((rnd() * 2 - 1) * f * 1.05, f);
    for (let k = 0; k < 3; k++) {
      const h = 0.02 + rnd() * 0.035;
      M.compose(new THREE.Vector3(x + (rnd() - 0.5) * 0.05, 0, z + (rnd() - 0.5) * 0.05), q.setFromEuler(e.set((rnd() - 0.5) * 0.8, rnd() * 3, (rnd() - 0.5) * 0.8)), new THREE.Vector3(0.012, h, 0.012));
      m.setMatrixAt(i * 3 + k, M); m.setColorAt(i * 3 + k, col.setHex(GRASS[Math.floor(rnd() * 3)]));
    }
  }
  st.root.add(m);
}
export function clods(st, at, dir, rnd, { n = 26, colors = [0x4f8a3c, 0x62a04a, 0x3d6e30, 0x6b5238], spread = 0.7, up = 0.8, size = 0.035 } = {}) {
  for (let i = 0; i < n; i++) {
    const u = rnd(), s = size * (0.5 + rnd());
    const b = box(s, s, s, colors[Math.floor(rnd() * colors.length)], at[0] + dir[0] * u * spread * 1.6 + (rnd() - 0.5) * spread * u, Math.max(s / 2, at[1] + Math.sin(u * 2.4) * up * rnd()), at[2] + dir[1] * u * spread * 1.6 + (rnd() - 0.5) * spread * u);
    b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); st.root.add(b);
  }
}
export { THREE, createBallModel, makeDog, makeBike, box };
