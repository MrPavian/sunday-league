// Grätsche, Stochern und Sturz (motion.js tackle): Der Fuß auf der Ballseite geht in EXT s zum Ball, die Hüfte schiebt nach; bei der Grätsche
// geht der Körper in die Rutschlage, nach der Berührung streckt sich das Bein durch; beim Stochern bleibt der andere Fuß stehen. Wer umgeworfen
// wird, stürzt sichtbar (poses.js fallPose), statt im nächsten Bild zu liegen. Nur Darstellung.
// Vorher: feste Bewegung, bei der Grätsche immer das linke Bein, Fuß bei der Berührung im Median 14–52 cm neben dem Ball (drei Plätze,
// 36 Ballgewinne), Sturz mit 28–38 m/s in einem Bild.
import { Quaternion, Vector3 } from 'three';
import { arm, armTo, fallPose, leg, lerp, mixPose, smooth, snapPose } from './poses.js';
import { fold, footAt } from './stride.js';
import { FALL } from '../reactions.js';

const BALL = 0.11, TIME = { tackle: 0.45, poke: 0.28 }; // Ballradius; Dauer in der Simulation (tackles.js startTackle, startPoke)
// Spielwerte: Zeit zum Strecken (s), Verschieben der Hüfte höchstens (m), Absenken beim Stochern (m), Ausklingen (s); Ball zählt bis SEE m
// und TURN rad neben der Blickrichtung; Hüfte beim Rutschen (m, rad), Körper und Beine drehen in TURN_IN s, die Hüfte ist nach DOWN s unten (etwa
// freier Fall; die Simulation grätscht ohne Vorlauf, meist schon 0,02–0,1 s vor der Berührung); Vorlauf des Sturzes (s).
const EXT = 0.07, SHIFT = { tackle: 0.35, poke: 0.24 }, DIP = 0.14, OUT = 0.2, SEE = 1.4, TURN = 1.1, LOW = 0.2, LEAN = -1.1, TURN_IN = 0.15, DOWN = 0.3, TRIP = 0.2;
// Untergeschlagenes Bein (rad): Oberschenkel zeigt nach vorn außen, Unterschenkel flach unter das gestreckte Bein (rechts; links gespiegelt).
const UNDER = [-1.94, 0.99, 1.57, 1.81];
const TOE = 0.21, SOLE = 0.08; // Schuh ab Knöchel (m, model.js)
const cap = (x, a, b) => Math.max(a, Math.min(b, x));

export const newTackle = () => ({ kind: null, seen: null, t: 0, side: 'L', x: 0, y: BALL, z: 1, w: 0, sx: 0, sz: 0, dip: 0, gone: 0 });

// Je Bild: T fortschreiben. at/yaw = Stelle und Drehung der Figur, scale = Größe, hip = Höhe der Hüfte im Bild davor (1 = steht). Der Ball
// zählt, bis ihn einer erwischt hat.
export function planTackle(T, p, ball, { at, yaw, scale, dt, hip = 1 }) {
  const kind = p.state === 'tackle' || p.state === 'poke' || p.state === 'down' ? p.state : null, begin = kind && p.state !== T.seen;
  if (kind) T.kind = kind;
  if (kind === 'down') {
    // Neu im Bild: liegt schon. Wer noch in der Grätsche oder beim Aufstehen ist, fällt aus dieser Höhe weiter (poses.js fallPose).
    T.t = !begin ? T.t + dt : !T.seen ? 9 : hip > 0.7 ? 0 : FALL.yank + FALL.down * Math.sqrt(Math.min(1, (1 - hip) / 0.76)) - TRIP;
    T.w = 0;
  } else if (kind) {
    T.t = TIME[kind] - p.stateTimer;
    if (!p.tackleWon || begin) {
      const c = Math.cos(yaw), n = Math.sin(yaw), dx = (ball.pos.x - at.x) / scale, dz = (ball.pos.z - at.z) / scale, x = dx * c - dz * n, z = dx * n + dz * c;
      const ahead = Math.abs(Math.atan2(x, z)) < TURN && ball.pos.y < 0.6, seen = ahead && Math.hypot(x, z) < SEE;
      if (begin) (T.side = ahead && x > 0 ? 'R' : 'L'), (T.w = 0);
      if (seen) (T.x = x), (T.y = ball.pos.y / scale), (T.z = z);
      else if (begin) (T.x = 0), (T.y = BALL), (T.z = 1);
    }
    T.gone = begin || !p.tackleWon ? 0 : T.gone + dt; // seit der Berührung
    T.w = Math.min(1, T.w + dt / EXT);
  } else if (!(T.w = T.kind === 'poke' ? Math.max(0, T.w - dt / OUT) : 0)) T.kind = null;
  T.seen = p.state;
  // Hüfte zum Ball, beim Stochern auch tiefer; gegen Ende der Grätsche wieder über die Stelle der Simulation.
  const l = Math.hypot(T.x, T.z) || 1, far = T.w && cap(l - TOE - BALL - 0.35, 0, SHIFT[T.kind]) * T.w * (T.kind === 'tackle' ? 1 - smooth(0.25, 0.45, T.t) : 1);
  (T.sx = (T.x / l) * far), (T.sz = (T.z / l) * far), (T.dip = T.kind === 'poke' ? DIP * T.w : 0);
  return T;
}

const Q = new Quaternion(), D = new Vector3(), A = {};
// Knöchel, mit dem der Schuh den Ball berührt: back m vom Rand des Balls zurück, von der Hüfte aus gesehen.
function ankle(model, T, back) {
  const h = model.bones.hips.position, x = T.x - h.x - model.rest[`upperLeg${T.side}`][0], z = T.z - h.z, l = Math.hypot(x, z) || 1, r = Math.max(0.1, l - BALL - back) / l;
  (A.x = T.x - x + x * r), (A.z = T.z - z + z * r), (A.yaw = Math.atan2(x, z));
}

// Stochern: Ausfallschritt, Fußspitze an den Ball, Oberkörper darüber (der andere Fuß steht: stride.js plantKick).
export function pokePose(model, T) {
  const bn = model.bones, { w, side } = T, o = side === 'L' ? 'R' : 'L';
  ankle(model, T, TOE);
  footAt(model, side, A.x, A.z, cap(A.yaw, -0.9, 0.9), 0.02 + Math.max(0, T.y - BALL) * 0.8, w);
  bn.spine.rotation.x = lerp(bn.spine.rotation.x, 0.38, w);
  bn.head.rotation.x = lerp(bn.head.rotation.x, 0.1, w);
  armTo(bn, o, -0.7, 0.55, -0.6, w);
  armTo(bn, side, 0.45, 0.6, -0.5, w);
}

// Rutschlage: auf Gesäß und Oberschenkel, ein Bein gestreckt voran, das andere untergeschlagen, die Hand auf dessen Seite stützt.
export function lie(model, side) {
  const bn = model.bones, { hips } = bn, o = side === 'L' ? 'R' : 'L', f = o === 'R' ? 1 : -1;
  hips.position.set(0, LOW, 0);
  hips.rotation.set(LEAN, 0, 0);
  bn.spine.rotation.set(0.45, 0, 0);
  bn.head.rotation.set(0.35, 0, 0);
  leg(bn, side, -0.33, 0.02, 0.2);
  bn[`upperLeg${side}`].rotation.y = bn[`upperLeg${side}`].rotation.z = 0;
  leg(bn, o, UNDER[0], UNDER[3], 0.5);
  (bn[`upperLeg${o}`].rotation.y = f * UNDER[1]), (bn[`upperLeg${o}`].rotation.z = f * UNDER[2]);
  arm(bn, o, 0.7, 0.35, -0.2);
  arm(bn, side, -0.4, 1.1, -0.5);
}

// Grätsche: in die Rutschlage, der Fuß auf der Ballseite geht zum Ball.
export function slidePose(model, T) {
  const bn = model.bones, { hips } = bn, { t, side } = T, from = snapPose(model), { x, y, z } = hips.position, q = smooth(0, TURN_IN, t);
  lie(model, side);
  mixPose(model, from, q);
  hips.position.set(x, lerp(y, LOW, Math.min(1, t / DOWN) ** 1.5), z);
  const w = T.w * (1 - Math.max(smooth(0.32, 0.45, t), smooth(0.03, 0.16, T.gone))), up = bn[`upperLeg${side}`], lo = bn[`lowerLeg${side}`], ft = bn[`foot${side}`];
  if (!w) return;
  // Erst die Spitze am Ball (Körper noch aufrecht), im Liegen die Sohle.
  ankle(model, T, lerp(TOE, SOLE, q));
  const a = -lo.position.y, b = -ft.position.y;
  D.set(A.x, 0.1 + Math.max(0, T.y - BALL) * 0.8, A.z).sub(hips.position).applyQuaternion(Q.copy(hips.quaternion).invert()).sub(up.position);
  const d = Math.min((a + b) * 0.9998, D.length());
  D.setLength(d);
  const f = fold(D.x, D.y, D.z, d, a, b), pitch = lerp(-0.15, -1.25, q) - hips.rotation.x - f.t - f.k;
  up.rotation.set(lerp(up.rotation.x, f.t, w), up.rotation.y * (1 - w), lerp(up.rotation.z, f.s, w));
  lo.rotation.x = lerp(lo.rotation.x, f.k, w);
  ft.rotation.set(lerp(ft.rotation.x, cap(pitch, -0.6, 0.6), w), ft.rotation.y * (1 - w), ft.rotation.z * (1 - w));
}

// Umgeworfen: straucheln, vornüber auf Hände und Bauch, liegen bleiben (Haltung wie bisher).
export function downPose(model, T) {
  const from = snapPose(model);
  fallPose(model.bones, 'fwd', Math.min(T.t + TRIP, FALL.yank + FALL.down + FALL.lie - 1e-4), 1, 1, 0.5 + ((model.hash >>> 0) % 50) / 100, model.rest.hips[1]);
  mixPose(model, from, smooth(0, 0.1, T.t));
}
