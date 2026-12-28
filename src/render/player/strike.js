import { BALL_RADIUS } from '../../sim/ball.js';
import { KICK_SURF } from './poses.js';

// Abspiel aus dem Spiel heraus (Roadmap 74 d), nur Darstellung. Die Simulation spielt den Ball meist sofort, die Figur hätte keine Zeit auszuholen.
// Deshalb holt sie sichtbar aus und schwingt durch; so lange bleibt der gezeigte Ball bei ihr und rollt an die Stelle, an der der Fuß ihn trifft.
// Danach holt er seine echte Bahn ein (BallView.js). Bein und Fuß wie nach dem Anlauf (animate.js runupKick, toBall).
//   back, swing – s zum Ausholen (entfällt, soweit er schon ausgeholt hat) und bis der Fuß am Ball ist; catch – s, bis der Ball aufgeholt hat;
//   far, side – hier trifft er ihn: so weit vor der Hüfte und zur Seite des Schussbeins (m); high – höhere Bälle nimmt er wie bisher;
//   open – so weit (rad) steht er bei der Innenseite schräg zum Ziel (den Rest dreht das Bein) und so weit muss er sich bei großen Drehungen nicht
//   ganz herumdrehen; turn – höchstens so weit dreht er sich bis zum Treffer, den Rest danach; aim – so schräg zum Körper kann das Bein treffen;
//   knee – Knie beim Ausholen (rad); follow – so schnell folgt der Fuß dem Ball nach dem Treffer noch (m/s);
//   sound – so viel später klingt der Schuss (s, zwischen swing und back + swing). Alles Spielwerte.
export const STRIKE = { back: 0.05, swing: 0.066, catch: 0.25, far: [0.44, 0.58], side: [0.02, 0.2], high: 0.7, open: 0.5, turn: 1.6, aim: 0.7, knee: 1.25, follow: 3, sound: 0.09 };
const cap = (x, [a, b]) => Math.max(a, Math.min(b, x));
const ease = (u) => u * u * (3 - 2 * u);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// p hat gerade gespielt; ball = wo der Ball zuletzt zu sehen war, prep 0…1 = so weit hat er schon ausgeholt, foot ±1 wie kickFoot, x/z und yaw = wo
// die Figur steht und wohin sie schaut (die Simulation dreht den Blick beim Abspiel sofort zum Ziel).
export function startStrike(p, ball, prep, foot, x, z, yaw) {
  if (ball.y > STRIKE.high || Math.hypot(ball.x - x, ball.z - z) > 1.4) return null;
  // Blick beim Treffer: schräg zum Ziel, so weit es die Fläche des Fußes verlangt; das Bein dreht den Rest (leg, gegenüber KICK_SURF).
  const kick = Math.atan2(p.facing.x, p.facing.z), out = KICK_SURF[p.kickSurf]?.turn ?? 0, d = wrap(kick + foot * cap(out / 2, [-STRIKE.open, STRIKE.open]) - yaw);
  const turn = cap(Math.sign(d) * Math.max(0, Math.abs(d) - (Math.abs(d) > 1 ? STRIKE.open : 0)), [-STRIKE.turn, STRIKE.turn]), to = wrap(kick - yaw - turn);
  const leg = out ? cap((to * foot + out) / out, [0.2, 1.1]) : 1, sin = Math.sin(yaw), cos = Math.cos(yaw), dx = ball.x - x, dz = ball.z - z;
  const f0 = dx * sin + dz * cos, s0 = dx * cos - dz * sin, from = Math.min(1, prep) * STRIKE.back;
  return {
    t: from, from, prep, hit: false, out: false, since: 0, reach: 0,
    way: kick, leg, yaw0: yaw, turn, yaw, end: yaw + turn, to: yaw + turn + cap(to, [-STRIKE.aim, STRIKE.aim]), vx: p.vel.x, vz: p.vel.z, // Blick und Lauf
    f0, s0, f1: cap(f0, STRIKE.far), s1: foot * cap(foot * s0, STRIKE.side), y0: ball.y, y1: Math.max(BALL_RADIUS, ball.y - 0.05), // Ball vor (f) und neben (s) der Figur
    bx: ball.x, by: ball.y, bz: ball.z, bvx: 0, bvz: 0,
  };
}

export const toHit = (S) => (S && !S.hit ? STRIKE.back + STRIKE.swing - S.t : 0); // s bis zum Treffer

// Ein Bild weiter: S.prep 0…1 holt aus, 1…2 schwingt zum Ball; S.yaw = Blick, S.bx/by/bz = gezeigter Ball. hit: Der Fuß ist am Ball. out: Der Ball
// ist weg, S.after = s seit dem Treffer. gone: Ein anderer hat ihn schon oder er ist im Tor – sofort freigeben.
export function stepStrike(S, x, z, dt, gone = false) {
  const all = STRIKE.back + STRIKE.swing;
  S.t += dt;
  if (gone && !S.out) (S.t = all), (S.out = S.hit = true);
  if (S.hit && dt > 0) S.out = true;
  if (S.out) {
    (S.prep = 0), (S.after = S.t - all);
    (S.bx += (S.vx + STRIKE.follow * Math.sin(S.way)) * dt), (S.bz += (S.vz + STRIKE.follow * Math.cos(S.way)) * dt);
    return S;
  }
  if (S.t >= all) (S.t = all), (S.hit = true); // dieses Bild zeigt den Treffer
  const e = ease((S.t - S.from) / (all - S.from)), f = S.f0 + (S.f1 - S.f0) * e, s = S.s0 + (S.s1 - S.s0) * e;
  S.prep = S.t < STRIKE.back ? S.t / STRIKE.back : 1 + (S.t - STRIKE.back) / STRIKE.swing;
  S.yaw = S.yaw0 + S.turn * e;
  const sin = Math.sin(S.yaw), cos = Math.cos(S.yaw), bx = x + f * sin + s * cos, bz = z + f * cos - s * sin; // der Ball dreht sich mit
  if (dt > 0) (S.bvx = (bx - S.bx) / dt), (S.bvz = (bz - S.bz) / dt);
  (S.bx = bx), (S.by = S.y0 + (S.y1 - S.y0) * e), (S.bz = bz);
  return S;
}
