// Kopfball mit Ziel (motion.js head): Die Ansicht berechnet aus der Flugbahn, wann und wo der Ball in Reichweite kommt; der Spieler geht in
// die Knie, springt so hoch wie nötig (Steigen und Fallen mit der Erdbeschleunigung, Berührung am höchsten Punkt), holt mit dem Oberkörper
// aus und bringt die Stirn an den Ball. Bälle unter Stirnhöhe nimmt er ohne Sprung. Nur Darstellung.
// Vorher spielte eine feste Bewegung ab: Die Stirn war bei der Berührung im Median 52 cm vom Ball entfernt (25 Kopfbälle, Rasenplatz).
import { Vector3 } from 'three';
import { armTo, clamp01, legTo, lerp, smooth } from './poses.js';

const G = 9.81, BALL = 0.11, REACH = 0.7, NEAR = 0.95, LOW = 1.35; // Ballradius; Reichweite und Mindesthöhe der Simulation (actions.js headerTouch); NEAR:
// so knapp vorbei gilt noch als kommend, der Spieler läuft ja noch zum Ball (Spielwert)
const BROW = [0, 0.17, 0.12], TRUNK = 0.75; // Stirn vom Kopfgelenk aus, Gelenk des Oberkörpers → Stirn (m, model.js)
// Spielwerte: so früh sieht er den Ball kommen (s), Knie beugen vor dem Absprung und nach der Landung (s, m), höchster Sprung (m, passt zur
// Reichweite der Simulation), Neigung des Oberkörpers vor/zurück/seitlich (rad), Verlagern der Hüfte (m).
const HEAD = { see: 0.45, dip: 0.16, land: 0.28, deep: 0.1, max: 0.5, fwd: 0.75, back: 0.45, side: 0.5, shift: 0.2 };
const cap = (x, a, b) => Math.max(a, Math.min(b, x));

export const newHeader = () => ({ on: false, done: false, t: 0, h: 0, up: 0, low: 0, far: 0, fix: 0, w: 0, x: 0, y: 0, z: 0, sx: 0, sz: 0, foot: null });
// Höhe über dem Boden t s nach der Berührung (davor negativ).
const rise = (H, t) => (Math.abs(t) < H.up ? H.h - (G * t * t) / 2 : 0);

// Zeit (s), bis der Ball in Kopfballreichweite von p ist; -1 = kommt nicht.
function meet(p, b, top) {
  if (b.holder || b.pos.y < 1 || p.kickCooldown > 0) return -1;
  const x = b.pos.x - p.pos.x, z = b.pos.z - p.pos.z, vx = b.vel.x - p.vel.x, vz = b.vel.z - p.vel.z, a = vx * vx + vz * vz, h = x * vx + z * vz, d2 = x * x + z * z;
  if (d2 > REACH * REACH && a < 1) return -1;
  const miss = a < 1 ? 0 : Math.sqrt(Math.max(0, d2 - (h * h) / a)), R = Math.max(REACH, miss + 0.02);
  if (R > NEAR) return -1;
  const near = d2 - R * R, root = Math.max(0, h * h - a * near);
  const from = near <= 0 ? 0 : (-h - Math.sqrt(root)) / a, to = a < 1 ? HEAD.see : (-h + Math.sqrt(root)) / a;
  // Noch zu hoch: warten, bis er auf Sprunghöhe gefallen ist.
  const over = b.pos.y - top, fall = over > 0 || b.vel.y > 0 ? (b.vel.y + Math.sqrt(Math.max(0, b.vel.y * b.vel.y + 2 * G * over))) / G : 0;
  const high = b.pos.y + b.vel.y * from - (G * from * from) / 2 > top, t = high ? fall : from;
  return t < 0 || t > HEAD.see || t > to || b.pos.y + b.vel.y * t - (G * t * t) / 2 < LOW ? -1 : t;
}

// Je Bild: H fortschreiben. hit = die Simulation meldet gerade den Kopfball; busy = andere Aktion mit dem Ball; stand = Stirnhöhe im Stand (m).
export function planHeader(H, p, ball, { angle, hit, busy, stand, dt }) {
  if (H.on) H.t += dt;
  const air = H.on && H.up > 0 && H.t > -H.up, late = H.on && !H.done && H.t >= 0 && H.t < 0.15, T = hit ? 0 : busy || (H.on && H.t >= 0 && !late) ? -1 : meet(p, ball, 1.75 * (p.look?.height ?? 1) + 0.35);
  if (p.state !== 'normal') H.on = false;
  else if (H.on) {
    if (hit) (H.fix += rise(H, H.t) - rise(H, 0)), (H.t = 0), (H.done = true);
    else if (H.t < 0 && !air) T < 0 ? (H.on = false) : (H.t = -T);
    if (H.t > H.up + HEAD.land) H.on = false;
  } else if (T >= 0) (H.on = true), (H.t = -T), (H.h = H.up = 0), (H.foot = null), (H.done = hit);
  if (H.on && T >= 0) {
    const x = ball.pos.x - p.pos.x + (ball.vel.x - p.vel.x) * T, z = ball.pos.z - p.pos.z + (ball.vel.z - p.vel.z) * T, c = Math.cos(angle), s = Math.sin(angle);
    if (!hit || H.w < 0.5) (H.x = x * c - z * s), (H.z = x * s + z * c), (H.y = ball.pos.y + ball.vel.y * T - (G * T * T) / 2);
    const far = Math.max(0, Math.hypot(H.x, H.z) - BALL - BROW[2]);
    H.far += (cap(far - TRUNK * 0.4, 0, HEAD.shift) - H.far) * (H.w < 0.05 ? 1 : 0.3);
    if (H.t < 0 && !air) {
      // Weit weg: Der Körper verlagert und neigt sich, dabei sinkt die Stirn – entsprechend höher springen.
      const lean = Math.asin(cap((far - HEAD.shift) / TRUNK, 0, 0.7));
      const need = H.y - stand + TRUNK * (1 - Math.cos(lean)) + BROW[2] * Math.sin(lean);
      H.h = need > 0.04 ? Math.min(HEAD.max, need) : 0;
      H.up = Math.min(-H.t, Math.sqrt((2 * H.h) / G)); // spät gesehen: so hoch, wie die Zeit reicht
      H.h = (G * H.up * H.up) / 2;
      H.low = cap(-need * 0.6, 0, 0.22);
    }
  }
  const want = !H.on ? 0 : H.t < 0 ? smooth(-0.3, -0.03, H.t) : 1 - smooth(0.1, 0.36, H.t);
  H.w += cap(want - H.w, -dt / 0.2, dt / 0.06);
  H.fix *= Math.exp(-dt * 15);
  const l = Math.hypot(H.x, H.z) || 1;
  (H.sx = (H.x / l) * H.far * H.w), (H.sz = (H.z / l) * H.far * H.w); // Hüfte zum Ball
  if (!H.on && H.w < 0.001) H.w = H.fix = H.sx = H.sz = 0;
  return H;
}

// Hüfte vor dem Aufsetzen der Füße (poses.js locomotion): in die Knie vor dem Absprung, nach der Landung und bei tiefen Bällen.
export function headerDip(H) {
  const a = H.on ? cap(H.h / 0.3, 0, 1) : 0, before = clamp01((H.t + H.up + HEAD.dip) / HEAD.dip), after = clamp01((H.t - H.up) / HEAD.land);
  return a * HEAD.deep * (Math.sin(Math.PI * before) + Math.sin(Math.PI * after ** 0.7)) + H.low * H.w;
}
// Drehung zum Ball (rad): Hüfte, Oberkörper, Kopf.
const turnTo = (H) => cap(Math.atan2(H.x, H.z), -1.5, 1.5) * smooth(0.08, 0.3, Math.hypot(H.x, H.z));
export const headerTurn = (H) => cap(turnTo(H), -1, 1) * 0.5 * H.w;

// Stirnhöhe im Stand (m).
export const browHeight = (m) => (m.rest.hips[1] + m.bones.spine.position.y + m.bones.head.position.y + BROW[1]) * (m.group.scale.x || 1);

const F = new Vector3(), C = new Vector3();
// Stirn (F) und Kopfmitte (C) in Figur-Koordinaten.
function brow(bn) {
  F.set(...BROW).applyQuaternion(bn.head.quaternion).add(bn.head.position).applyQuaternion(bn.spine.quaternion).add(bn.spine.position).applyQuaternion(bn.hips.quaternion).add(bn.hips.position);
  C.set(0, BROW[1], 0).applyQuaternion(bn.head.quaternion).add(bn.head.position).applyQuaternion(bn.spine.quaternion).add(bn.spine.position).applyQuaternion(bn.hips.quaternion).add(bn.hips.position);
}

export function headerAim(model, H) {
  const bn = model.bones, { w, t } = H, sc = model.group.scale.x || 1, up = H.on ? rise(H, t) : 0, fly = up > 0 ? clamp01(Math.min(H.up + t, H.up - t) / 0.07) : 0;
  bn.hips.position.y += (up + H.fix) / sc;
  // Beine in der Luft: aus dem Lauf Absprung mit einem Bein, das andere Knie zieht hoch; aus dem Stand mit beiden. Mit dem Ausholen gehen sie
  // zurück, mit dem Kopfstoß nach vorn. Kurz vor der Landung übernimmt wieder die Laufbewegung.
  if (up > 0 && !H.foot) H.foot = model.fp.idle ? 'LR' : model.fp.L.on ? 'L' : 'R';
  const arch = Math.sin(Math.PI * clamp01((t + 0.26) / 0.24)), snap = smooth(-0.08, 0.06, t), a = fly * cap(H.h / 0.25, 0.3, 1);
  for (const s of ['L', 'R']) {
    if (!a) break;
    if (H.foot === 'LR') legTo(bn, s, lerp(0.3 * arch, s === 'L' ? -0.4 : -0.2, snap), lerp(0.35 + 0.6 * arch, 0.45, snap), 0.35, a);
    else if (H.foot === s) legTo(bn, s, lerp(0.35, -0.05, snap), lerp(0.55, 0.6, snap), 0.4, a);
    else legTo(bn, s, lerp(-1.0, -0.55, snap), lerp(1.35, 0.95, snap), 0.25, a);
  }
  if (!w) return;
  const turn = turnTo(H), sp = bn.spine.rotation, hd = bn.head.rotation, x0 = sp.x, z0 = sp.z, k = 1 - w;
  sp.y = sp.y * k + (cap(turn, -1.5, 1.5) - headerTurn(H) / w) * 0.7 * w;
  hd.y = hd.y * k + cap(turn - sp.y - headerTurn(H), -0.5, 0.5) * w;
  hd.x = hd.x * k + (-0.12 * arch) * w;
  hd.z *= k;
  // Neigung, mit der die Stirn an den Ball kommt: schrittweise annähern (Stirn liegt rund 0,75 m über dem Gelenk des Oberkörpers).
  const high = (up + H.fix - (H.on ? H.h : 0)) / sc; // Stand der Hüfte gegenüber der Berührung
  for (let i = 0; i < 4; i++) {
    brow(bn);
    const bx = H.x / sc - C.x, by = H.y / sc + high - C.y, bz = H.z / sc - C.z, l = Math.hypot(bx, by, bz) || 1, r = BALL / sc / l;
    const ex = H.x / sc - bx * r - F.x, ez = H.z / sc - bz * r - F.z, c = Math.cos(bn.hips.rotation.y), s = Math.sin(bn.hips.rotation.y);
    sp.x = cap(sp.x + (ex * s + ez * c) / 0.75, -HEAD.back, HEAD.fwd);
    sp.z = cap(sp.z - (ex * c - ez * s) / 0.75, -HEAD.side, HEAD.side);
  }
  const follow = Math.sin(Math.PI * clamp01(t / 0.3));
  sp.x = lerp(x0, sp.x - 0.4 * arch * (t < 0 ? 1 : 0) + 0.15 * follow, w);
  sp.z = lerp(z0, sp.z, w);
  // Arme: Schwung nach oben beim Absprung, beim Ausholen auseinander, danach zurück.
  const lift = clamp01((t + H.up + 0.1) / 0.15) * (1 - smooth(0, 0.25, t));
  for (const s of ['L', 'R']) armTo(bn, s, lerp(-0.5, -1.35, lift), lerp(0.55, 0.95, arch), -0.7 + 0.3 * lift, w);
}
