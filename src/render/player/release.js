import { arm, armTo, clamp01, lerp, mix3, smooth } from './poses.js';
import { HOLD_ARM } from './keeper.js';

// Abschlag und Abwurf des Torwarts (Roadmap 74 f, MOTION.hands), nur Darstellung. Die Simulation gibt den Ball ohne Vorlauf frei; wann das ist,
// steht aber fast immer vorher fest (sim/ai/keeper.js releasePlan, sonst wie bisher). Also beginnt er so früh, dass Fuß oder Hand den Ball genau dann freigibt, wenn er
// losfliegt: Der Ball wird vorgestreckt, fällt so lange, wie er wirklich fällt, und wird aus der Luft (volley), seitlich (seite) oder kurz nach dem
// Aufspringen (drop) getroffen. Jeder Torwart hat seine Art. Zu nahen Mitspielern wirft er seitlich, sonst über Kopf (keeper.js).
//   out – s zum Vorstrecken; swing – s vom ausgeholten Bein bis zum Treffer; back – s zum Ausholen; free – s, bis der Fuß wieder frei ist;
//   near – bis zu so viel m wirft er seitlich; ahead – so früh (s) beginnt der Wurf. Spielwerte.
export const RELEASE = { out: 0.22, swing: 0.08, back: 0.2, free: 0.12, near: 11, ahead: 0.21 };
// Hier trifft ihn der Fuß: f m vor und s m neben der Hüfte (Seite des Schussbeins), y m hoch; hop – s nach dem Aufspringen; lean – Rumpf zur Seite, bow – nach
// vorn (rad); hand – Arm, der den Ball hält (gegenüber dem Schussbein, bei seite derselbe). Winkel per Gitter-Suche (Ballmitte auf 2 cm). Spielwerte.
export const KICKS = {
  volley: { f: 0.55, s: 0.12, y: 0.5, hop: 0, lean: 0, bow: -0.08, hand: [-0.75, -0.35, -0.6], same: false },
  seite: { f: 0.45, s: 0.45, y: 0.42, hop: 0, lean: 0.38, bow: 0.05, hand: [0, 0.6, -1.4], same: true },
  drop: { f: 0.5, s: 0.12, y: 0.22, hop: 0.06, lean: 0, bow: 0.16, hand: [-0.75, -0.35, -0.6], same: false },
};
const KINDS = Object.keys(KICKS), GROUND = 0.11, G = 9.81;
const SIDE_BACK = [1.3, 0.1, 0], SIDE_REL = [-0.6, 0.2, -1.2], SIDE_FOLLOW = [-1.3, -0.3, -0.5];
const FRAME = 1 / 60; // das letzte Bild vor der Freigabe zeigt den Treffer
const HAND_Y = 1.09; // m: Ballmitte in der vorgestreckten Hand
const fall = (y) => Math.sqrt((2 * (HAND_Y - y)) / G);
export const kickKind = (hash) => KINDS[(hash >>> 3) % KINDS.length];
export const dropTime = (K) => (K.hop ? fall(GROUND) + K.hop : fall(K.y)); // s vom Loslassen bis zum Treffer

// Was macht er gerade? plan = releasePlan (nur solange er den Ball hält), since = s seit der Freigabe, lofted = Abschlag. foot ±1 wie kickFoot. R: m.release.
// t zählt auf den Moment der Freigabe zu (< 0 vorher). Kommt es anders als gedacht (Mitspieler plötzlich frei, Gegner kommt näher), bricht er ab.
export function planRelease(R, { plan, since, lofted, gap, hash, foot }) {
  if (since < 0.5) {
    if (!R || (R.throws === lofted && !R.ball)) return null; // fällt der Ball schon, spielt er ihn auch kurz mit dem Fuß
    return (R.t = since + FRAME), R;
  }
  if (!plan) return null;
  const t = FRAME - plan.left, throws = !!plan.mate;
  if (R && t < 0.05 && (R.throws === throws || R.ball) && Math.abs(t - R.t) < 0.1) return (R.t = Math.min(0, t)), R;
  const kind = throws ? (gap < RELEASE.near ? 'seitwurf' : 'wurf') : kickKind(hash), lead = throws ? RELEASE.ahead : RELEASE.out + dropTime(KICKS[kind]);
  return t >= -lead && t < 0.1 - lead ? { throws, kind, t, lead, foot, ball: null, reach: 0, bx: 0, by: 0, bz: 0, to: 0 } : null;
}

// Fortschritt für die Schussbewegung (animate.js kickLayer): Ausholen 0…1, danach kickAnim (0,3 … 0) mit dem Treffer bei der Hälfte.
export const kickPrepAt = (R) => (R.t < -RELEASE.swing ? smooth(-RELEASE.swing - RELEASE.back, -RELEASE.swing, R.t) : 1);
export const kickAnimAt = (R) => (R.t < -RELEASE.swing ? 0 : R.t < 0 ? 0.3 * (1 - lerp(0.5, 0.35, -R.t / RELEASE.swing)) : Math.max(0, 0.15 - R.t));

// Der gezeigte Ball: noch in der Hand (null) oder im Fallen, hand = Ballmitte in der Hand, x/z und yaw = wo er steht und wohin er schaut.
export function dropBall(R, hand, x, z, yaw) {
  const K = KICKS[R.kind], T = dropTime(K), u = R.t + T;
  R.reach = R.t < 0 ? clamp01(1 + R.t / RELEASE.swing) : clamp01(1 - R.t / RELEASE.free);
  if (u < 0 || R.t > 0) return null;
  R.ball ??= { x: hand.x, y: hand.y, z: hand.z };
  const sin = Math.sin(yaw), cos = Math.cos(yaw), s = K.s * R.foot, down = T - K.hop, e = u / T;
  (R.to = yaw), (R.bx = lerp(R.ball.x, x + K.f * sin + s * cos, e)), (R.bz = lerp(R.ball.z, z + K.f * cos - s * sin, e));
  R.by = !K.hop || u < down ? lerp(R.ball.y, K.hop ? GROUND : K.y, (u / down) ** 2) : lerp(GROUND, K.y, (u - down) / K.hop);
  return R;
}

// Rumpf und Hüfte neigen sich zum Treffer hin; steht vor dem Bein fest (animate.js kickLayer), damit der Fuß den Ball trotzdem trifft.
export function releaseLean(bn, R) {
  const K = KICKS[R.kind], w = smooth(-0.3, -0.02, R.t) * (1 - smooth(0.1, 0.35, R.t));
  bn.spine.rotation.z += K.lean * R.foot * w;
  bn.hips.rotation.z += 0.5 * K.lean * R.foot * w;
  bn.spine.rotation.x += K.bow * w;
}

export function releaseLayer(st) {
  const { bn, model, dive, state } = st, R = model.release;
  if (!R || dive || state !== 'normal') return;
  if (R.throws) return void (R.kind === 'seitwurf' && sideThrow(st));
  const K = KICKS[R.kind], T = dropTime(K), kick = R.foot > 0 ? 'R' : 'L', off = R.foot > 0 ? 'L' : 'R', side = K.same ? kick : off, free = K.same ? off : kick;
  const e = smooth(-T - RELEASE.out, -T, R.t), away = smooth(-T, -T + 0.15, R.t), end = 1 - smooth(0.1, 0.35, R.t);
  const a = mix3(HOLD_ARM, K.hand, e), b = mix3(HOLD_ARM, [-0.4, 0.9, -0.3], e), g = [bn[`upperArm${side}`], bn[`lowerArm${side}`]].map((q) => q.rotation.clone());
  if (end > 0) {
    // Der leere Arm gleicht aus; der andere streckt den Ball vor, lässt los und schwingt zur Seite.
    const h = mix3(a, [-0.5, 1.15, -0.35], away);
    arm(bn, side, h[0], h[1], h[2]);
    if (end < 1) [`upperArm${side}`, `lowerArm${side}`].forEach((q, i) => ['x', 'y', 'z'].forEach((k) => (bn[q].rotation[k] = lerp(g[i][k], bn[q].rotation[k], end))));
    armTo(bn, free, b[0], b[1], b[2], 1 - smooth(-0.08, 0.12, R.t));
  }
  bn.head.rotation.x += 0.3 * smooth(-T - RELEASE.out, -T, R.t) * (1 - smooth(0, 0.12, R.t)); // Blick auf den Ball
  st.face = 'effort';
}

// Seitlicher Abwurf (kurz): Arm schwingt auf Schulterhöhe um den Körper. st.throwT wie in keeper.js, Loslassen bei 0,44.
function sideThrow(st) {
  const { bn, throwT: t } = st;
  if (!(t > 0)) return;
  const e = smooth(0, 0.2, t), g = smooth(0.2, 0.44, t), f = smooth(0.44, 1, t);
  const a = t < 0.2 ? mix3(HOLD_ARM, SIDE_BACK, e) : t < 0.44 ? mix3(SIDE_BACK, SIDE_REL, ((t - 0.2) / 0.24) ** 1.5) : mix3(SIDE_REL, SIDE_FOLLOW, f);
  arm(bn, 'R', a[0], a[1], a[2]);
  bn.spine.rotation.x = 0.05 + 0.1 * g + 0.1 * f;
  bn.spine.rotation.y = -0.55 * e + 0.65 * g + 0.35 * f;
}
