// Parade mit Ziel (motion.js save): Die Simulation hält den Ball, sobald er in Reichweite kommt – auf dem Großfeld bis 2,5 m vor dem
// Torwart. Die Ansicht rechnet die Flugbahn voraus: Der Torwart springt rechtzeitig ab, der sichtbare Ball fliegt bis zu den Händen weiter
// und wird erst dort gefangen oder abgelenkt. Nur Darstellung.
// Vorher begann der Hechtsprung erst bei der Berührung: Die Hand war im Median 0,6–2,4 m vom Ball entfernt (Rasenplatz, Großfeld).
import { Quaternion, Vector3 } from 'three';
import { armTo, clamp01, leg, lerp, mixPose, smooth, snapPose } from './poses.js';
import { fold } from './stride.js';
import { HOLD_ARM, lieDown } from './keeper.js';

const G = 9.81, BALL = 0.11;
// Spielwerte: so früh sieht er den Ball kommen (s) und so schnell muss er sein (m/s), Berührung so weit vor dem Körper (m), Flugzeit (s, dazu
// je m Weg der Hüfte, höchstens), höchster Sprung (m), liegen bleiben (s), Ausklingen im Stehen (s), so weit greift er daneben (m), der
// abgewehrte Ball findet in back s auf die Bahn der Simulation zurück.
const SAVE = { see: 0.55, slow: 5, ahead: 0.3, fly: 0.2, per: 0.17, flyMax: 0.42, jump: 0.55, rest: 0.22, out: 0.4, miss: 0.3, back: 0.35 };
const LATE = 0.15, LONG = 1.02, ARM = 0.54, HAND = 0.27, REACH = 0.5, WIDE = 0.14, FRONT = 0.2, LOW = 0.38; // Hüfte → Hände bei gestreckten Armen, davon Arm, Ellbogen → Handfläche, Schulter → Ball bei fast gestreckten Armen, Hand neben der Ballmitte (m, model.js); Hüfte im Liegen (× Stand, keeper.js)
const cap = (x, a, b) => Math.max(a, Math.min(b, x));

// on = Parade läuft, t = Zeit bis (−) bzw. seit der sichtbaren Berührung, up = abgesprungen bzw. Hände unterwegs, F = Dauer davon; hit = was die
// Simulation daraus gemacht hat (null = noch nichts), s = Zeit seitdem; own = diese Parade ersetzt diveAnim/jumpAnim der Simulation.
export const newSave = () => ({ on: false, t: 0, up: false, F: 0, hit: null, s: 0, own: false, done: false, b: null, age: 0, X: 0, Y: 1, Z: 0, x: 0, y: 1, z: 0.3, side: 1, fly: false, dive: false, q: 0, roll: 0, hx: 0, hy: 0, hz: 0, y0: 0, vy: 0, land: 0, far: 0, sx: 0, sz: 0, dip: 0, lean: 0, high: 0, arms: new Float32Array(6), last: { dive: 0, jump: 0, held: false }, ball: { on: false, hold: false, x: 0, y: 0, z: 0 }, off: { x: 0, y: 0, z: 0 } });

const P = { x: 0, y: 0, z: 0 };
const along = (b, t, o) => ((o.x = b.x + b.vx * t), (o.y = Math.max(BALL, b.y + b.vy * t - (G * t * t) / 2)), (o.z = b.z + b.vz * t), o);

// Zeit (s), bis der Ball bei ihm ist (P = Stelle); -1 = kommt nicht. can(P) – hält die Simulation ihn dort mit den Händen? Auf kleinen Plätzen
// erst kurz vor der Linie, dann etwas später als auf Höhe des Körpers (LATE s).
function meet(pos, ball, reach, can) {
  const { x: vx, z: vz } = ball.vel, v2 = vx * vx + vz * vz;
  if (ball.holder || ball.lastAction === 'dribble' || v2 < SAVE.slow ** 2) return -1;
  const rx = ball.pos.x - pos.x, rz = ball.pos.z - pos.z, near = -(rx * vx + rz * vz), v = Math.sqrt(v2), T = Math.max(0, (near - SAVE.ahead * v) / v2);
  if (near <= 0 || T > SAVE.see || Math.abs(rx * vz - rz * vx) / v > reach) return -1;
  const b = { x: ball.pos.x, y: ball.pos.y, z: ball.pos.z, vx, vy: ball.vel.y, vz };
  for (let t = T; t < T + LATE; t += 1 / 60) if (can(along(b, t, P)) && Math.hypot(P.x - pos.x, P.z - pos.z) < reach) return t;
  return -1;
}

// Haltung bei der Berührung: Neigung, Hüfte und ob er abspringt (aus der Lage des Balls in Figur-Koordinaten).
function shape(K, hipY) {
  const ax = Math.max(0, -K.side * K.x), low = 1 - clamp01((K.y - 0.35) / 0.6), py = K.y - hipY, far = Math.hypot(ax, py) || 1;
  K.high = 1 - low;
  K.q = smooth(lerp(0.42, 0.3, low), lerp(1, 0.8, low), ax); // 0 = im Stehen, 1 = Hechtsprung
  // Hüfte auf der Linie Hüfte im Stand – Ball, so weit weg, wie die Arme reichen.
  const top = hipY + SAVE.jump, y = cap(hipY + py * Math.max(0, 1 - LONG / far), 0.26, top), r = Math.min(1.75, Math.acos(cap((K.y - y) / LONG, -1, 1)));
  (K.hy = lerp(hipY - 0.06 - cap(0.75 - K.y, 0, 1) * 0.5, y, K.q)), (K.hx = Math.max(0, ax - LONG * Math.sin(r)) * K.q);
  // Dann genau so weit nachrücken, bis die Arme von den Schultern aus reichen; der Hechtsprung geht schräg nach vorn, der Ball liegt vor den Armen.
  K.lean = 1.5 * cap(0.8 - K.y, 0, 1) * (1 - K.q); // flach auf den Mann: Er beugt sich über den Ball
  const S = LONG - ARM, ex = ax - K.hx - S * Math.sin(r * K.q), ey = K.y - K.hy - S * Math.cos(r * K.q) * Math.cos(K.lean), z0 = cap(K.z - FRONT, -0.2, 0.6) * K.q, ez = K.z - z0 - S * Math.sin(K.lean);
  const m = Math.max(0, 1 - REACH / Math.hypot(ex, ey, ez));
  (K.hx = Math.max(0, K.hx + ex * m)), (K.hy = cap(K.hy + ey * m, lerp(0.42, 0.26, K.q), top)), (K.hz = cap(z0 + ez * m, -0.2, 0.6));
  K.roll = K.side * lerp(r * K.q, Math.min(1.9, Math.atan2(ax - K.hx, K.y - K.hy)), K.q); // der Körper zeigt genau zum Ball
  if (!K.up) (K.dive = K.q > 0.25 || K.hx > 0.3), (K.fly = K.dive || K.hy > hipY + 0.02);
  return K.fly ? Math.min(SAVE.flyMax, Math.max(SAVE.fly + SAVE.per * Math.hypot(K.hx, K.hz), Math.sqrt((2 * Math.max(0, K.hy - hipY)) / G))) : 0.22;
}

// Je Bild: K fortschreiben. pos/yaw/scale = Figur, hipY/hip = Hüfthöhe im Stand/gerade (Figur-Maß), reach = Reichweite der Simulation.
export function planSave(K, p, ball, { pos, yaw, scale, hipY, hip, reach, can, dt }) {
  const L = K.last, held = ball.holder === p.id, start = p.diveAnim > L.dive || p.jumpAnim > L.jump || (held && !L.held);
  (L.dive = p.diveAnim), (L.jump = p.jumpAnim), (L.held = held);
  K.ball.on = K.done = false;
  if (p.diveAnim <= 0 && p.jumpAnim <= 0 && !K.on) K.own = false;
  if (p.state !== 'normal') return (K.on = K.up = false), K;
  if (K.on) (K.t += dt), (K.s += dt), (K.age += dt);
  if (!K.hit) {
    const T = start ? -1 : meet(pos, ball, reach, can);
    if (T >= 0) {
      if (!K.on) (K.on = true), (K.up = false);
      (K.t = -T), (K.X = P.x), (K.Y = P.y), (K.Z = P.z);
      K.b = { x: ball.pos.x, y: ball.pos.y, z: ball.pos.z, vx: ball.vel.x, vy: ball.vel.y, vz: ball.vel.z };
      K.age = 0;
    } else if (!K.on) return K;
    else if (start) (K.hit = held ? 'gefangen' : ball.lastTouch === p.id && ball.lastAction === 'save' ? 'abgewehrt' : 'vorbei'), (K.s = dt), (K.own = true);
    else if (!K.up) return (K.on = false), K; // abgefälscht, geblockt: gar nicht erst springen
    else if (K.t >= 0.05) (K.hit = 'vorbei'), (K.s = 0);
  }
  if (K.t < 0 || !K.up) {
    const c = Math.cos(yaw), n = Math.sin(yaw), dx = (K.X - pos.x) / scale, dz = (K.Z - pos.z) / scale;
    (K.x = dx * c - dz * n), (K.z = dx * n + dz * c), (K.y = K.Y / scale);
    if (K.hit === 'vorbei') (K.x -= Math.sign(K.x) * SAVE.miss * Math.min(1, K.s / 0.08)), (K.y -= 0.1 * Math.min(1, K.s / 0.08));
    if (!K.up) K.side = K.x < 0 ? 1 : -1;
    const F = shape(K, hipY);
    if (!K.up && (K.t > -F || K.hit)) (K.up = true), (K.F = Math.max(0.08, -K.t)), (K.y0 = hip), K.t > -0.08 && (K.t = -0.08);
    // Wurfparabel vom Absprung durch die Höhe bei der Berührung bis zum Boden; seitlich rutscht er noch etwas weiter.
    K.vy = (K.hy - K.y0 - (G * K.F * K.F) / 2) / (K.F || 1);
    K.land = K.fly ? (K.vy + Math.sqrt(Math.max(0, K.vy * K.vy + 2 * G * Math.max(0, K.hy - (K.dive ? hipY * LOW : hipY))))) / G : 0;
    K.far = K.hx * (1 + (0.5 * Math.max(0.06, K.land)) / Math.max(0.2, K.F));
  }
  // Im Stehen gefangen: Hüfte tiefer und zum Ball, die Füße bleiben am Boden (poses.js locomotion).
  const g = K.up && !K.fly ? smooth(-K.F, 0, K.t) * (1 - smooth(0.1, SAVE.out, K.t)) : 0;
  (K.dip = g * (hipY - K.hy)), (K.sx = -K.side * g * Math.min(0.3, K.hx)), (K.sz = g * cap(K.hz, -0.1, 0.25));
  if (K.t > (K.dive ? K.land + SAVE.rest : SAVE.out)) return (K.done = K.dive), (K.on = K.up = false), (K.hit = null), K;
  // Sichtbarer Ball: weiter auf der alten Bahn bis zu den Händen; abgewehrt von dort zurück auf die Bahn der Simulation.
  const B = K.ball, O = K.off;
  if (K.hit && K.hit !== 'vorbei' && (K.t < 0 || K.s <= dt)) (B.on = true), (B.hold = K.hit === 'gefangen'), along(K.b, K.age, B), (O.x = B.x - ball.pos.x), (O.y = B.y - ball.pos.y), (O.z = B.z - ball.pos.z);
  else if (K.hit === 'abgewehrt' && K.t < SAVE.back) {
    const w = 1 - K.t / SAVE.back;
    (B.on = true), (B.hold = false), (B.x = ball.pos.x + O.x * w), (B.y = Math.max(BALL, ball.pos.y + O.y * w)), (B.z = ball.pos.z + O.z * w);
  }
  return K;
}

const Q = new Quaternion(), D = new Vector3(), E = new Vector3();
// Beide Hände an den Ball (x, y, z in Figur-Koordinaten): Winkel nach K.arms [vor, seitlich, Ellbogen je Arm].
function reachArms(bn, K) {
  toSpine(bn, K.x, K.y, K.z);
  for (const [i, s] of [[0, 'L'], [3, 'R']]) {
    E.copy(D).sub(bn[`upperArm${s}`].position);
    (E.x += s === 'R' ? WIDE : -WIDE), (E.z -= 0.03);
    const f = handAt(bn, s);
    (K.arms[i] = -f.t), (K.arms[i + 1] = f.s), (K.arms[i + 2] = -f.k);
  }
}
// Punkt aus der Figur in die Achsen des Oberkörpers (nach D).
const toSpine = (bn, x, y, z) => D.set(x, y, z).sub(bn.hips.position).applyQuaternion(Q.copy(bn.hips.quaternion).invert()).sub(bn.spine.position).applyQuaternion(Q.copy(bn.spine.quaternion).invert());
// Arm lösen: Schulter → Hand bei E (höchstens gestreckt).
function handAt(bn, s) {
  const a = -bn[`lowerArm${s}`].position.y, d = Math.min((a + HAND) * 0.999, E.length());
  E.setLength(d);
  return fold(E.x, E.y, -E.z, d, a, HAND); // wie das Bein, nach vorn gespiegelt: Der Ellbogen beugt andersherum als das Knie
}

// Gegendruck im Zweikampf (MOTION.press): Die Hand liegt auf der zugewandten Seite des Gegners. at: Mitte seines Oberkörpers (Welt, null = kein
// Zweikampf), body sein halber Umfang; reicht der Arm um mehr als far m nicht hin, bleibt er am Körper. Der Arm geht in time s hin und zurück,
// folgt dem Gegner weich (follow je s) und lässt erst los, bevor der andere übernimmt. Spielwerte.
const PRESS = { body: 0.2, far: 0.2, time: 0.16, follow: 14 };
export function pressArm(model, s, at, want, dt) {
  const P = (model.press ??= { s, w: 0, t: 0, o: 0, k: 0 }), bn = model.bones;
  if (P.w === 0) P.s = s;
  let f = null;
  if (at && want > 0 && P.s === s) {
    const g = model.group, c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y), k = g.scale.x || 1, x = at.x - g.position.x, z = at.z - g.position.z;
    toSpine(bn, (x * c - z * n) / k, (at.y - g.position.y) / k, (x * n + z * c) / k);
    E.copy(D).sub(bn[`upperArm${s}`].position);
    const d = Math.max(0.12, E.length() - PRESS.body / k);
    want *= 1 - smooth(0, PRESS.far, d + bn[`lowerArm${s}`].position.y - HAND);
    E.setLength(d);
    if (want > 0) f = handAt(bn, s);
  }
  if (f) {
    const q = P.w === 0 ? 1 : Math.min(1, dt * PRESS.follow);
    (P.t += (-f.t - P.t) * q), (P.o += (f.s - P.o) * q), (P.k += (-f.k - P.k) * q);
  }
  const step = dt / PRESS.time;
  P.w += Math.max(-step, Math.min(step, (f ? want : 0) - P.w));
  if (P.w < 1e-3) return void (P.w = 0);
  armTo(bn, P.s, P.t, (P.s === 'L' ? -1 : 1) * P.o, P.k, P.w);
}

export function savePose(model, K, hipY) {
  if (!K.up) return;
  const bn = model.bones, { hips, spine, head } = bn, { t, F, side, fly, dive } = K, low = side > 0 ? 'L' : 'R', top = low === 'L' ? 'R' : 'L';
  const u = clamp01((t + F) / F), k = smooth(0, 1, u), caught = K.hit === 'gefangen', down = dive ? smooth(K.land - 0.08, K.land + 0.14, t) : 0;
  if (fly) {
    const from = snapPose(model), a = Math.min(Math.max(t, -F), dive ? K.land : 9), fall = dive ? smooth(0, Math.max(0.08, K.land), t) : 0;
    hips.position.set(-side * (t < 0 ? K.hx * u : lerp(K.hx, K.far, fall)), Math.max(dive ? hipY * LOW : 0, K.hy + K.vy * a - (G * a * a) / 2), K.hz * Math.min(1, u));
    if (!dive && t > 0) hips.position.y = Math.max(hips.position.y, hipY - 0.12 * Math.sin(Math.PI * clamp01((t - K.land) / 0.25)));
    hips.rotation.set(0, 0, lerp(K.roll * k, side * 1.6, fall));
    spine.rotation.set(lerp(0.25, K.lean, k), 0, 0);
    head.rotation.set(-0.25 * k * (1 - K.q), 0, 0);
    // Beine: Abdruck gestreckt; beim Hechtsprung das untere angezogen, beim Sprung nach oben ein Knie hoch.
    const j = 1 - K.q, land = dive ? 0 : smooth(K.land - 0.05, K.land + 0.1, t);
    leg(bn, low, lerp(-0.2, -1, j) * k * (1 - land), lerp(0.7, 1.4, j) * k * (1 - land), 0.3 * k * (1 - land));
    leg(bn, top, lerp(0.1, 0.1, j) * k * (1 - land), lerp(0.15, 0.4, j) * k * (1 - land), 0.3 * k * (1 - land));
    if (down) lieBlend(model, K, hipY, down);
    const { x, y, z } = hips.position;
    mixPose(model, from, smooth(-F, -F + 0.09, t) * (dive ? 1 : 1 - smooth(K.land + 0.02, SAVE.out, t)));
    if (t < 0) hips.position.set(x, y, z); // Die Flugbahn beginnt an der Hüfte: Nur die Haltung wird überblendet.
  } else {
    const g = k * (1 - smooth(0.1, SAVE.out, t));
    spine.rotation.x = lerp(spine.rotation.x, K.lean, g);
    head.rotation.x = lerp(head.rotation.x, 0.1, g);
  }
  // Arme zum Ball; danach gefangen an die Brust, sonst ausklingen (im Liegen: lieBlend).
  if (t <= 0) reachArms(bn, K);
  const w = smooth(-Math.min(F, 0.26), -0.02, t) * (dive ? 1 - (caught ? 0 : down) : caught ? 1 : 1 - smooth(0.08, SAVE.out, t)), pull = caught ? smooth(0.06, 0.34, t) : 0;
  for (const [i, s] of [[0, 'L'], [3, 'R']]) armTo(bn, s, lerp(K.arms[i], HOLD_ARM[0], pull), (s === 'L' ? -1 : 1) * lerp(K.arms[i + 1], (s === 'L' ? -1 : 1) * HOLD_ARM[1], pull), lerp(K.arms[i + 2], HOLD_ARM[2], pull), w);
}

// In die Seitenlage, aus der keeper.js diveRise aufsteht.
function lieBlend(model, K, hipY, w) {
  const a = lieBlend.a ??= new Float32Array(64), b = snapPose(model);
  a.set(b);
  lieDown(model.bones, { side: K.side, high: K.high, caught: K.hit === 'gefangen', far: K.far, fz: K.hz }, hipY);
  mixPose(model, a, w);
}
