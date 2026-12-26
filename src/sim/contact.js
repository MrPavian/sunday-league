// Körperkontakt (Audit P1 Punkt 8). Schalter CONTACT, an (Nutzerentscheid 2026-12-26), aus = wie vorher
// (bitgleich). Messungen: docs/TAKTIK-KERN-19-KOERPERKONTAKT.md.
//   room  – Wer ohne Ball läuft, hält Abstand: höchstens so schnell auf andere zu, dass er in tau s bis auf gap m heran ist, und weicht
//           zur Seite aus (turn = Anteil des weggebremsten Tempos). Nicht näher als duel m am Ball und nicht vor dem ruhenden Ball.
//   jockey – Am Ball stellt er den Ballführenden (tauBall, gapBall), statt in ihn hineinzulaufen. Freie Bälle weiter mit vollem Tempo.
//   bump  – Zusammenstoß: Das Tempo aufeinander zu geht verloren (Impulserhaltung, unelastisch), der Stärkere weniger (mass). Ab from m/s
//           kommt man aus dem Tritt: je m/s Tempoverlust stag s lang (höchstens stagMax) nur slow des Antritts und grip der Ballführung.
import { strengthOf } from './strength.js';

export const CONTACT = {
  on: true,
  room: true, gap: 0.6, tau: 0.4, turn: 0.5, duel: 2.5,
  jockey: true, gapBall: 0.4, tauBall: 0.35,
  bump: true, mass: 1, from: 1.5, stag: 0.12, stagMax: 0.6, slow: 0.4, grip: 0.5,
};

const V = { x: 0, z: 0 };
// Wunschtempo (vx, vz) von p mit Rücksicht auf die anderen: höchstens so schnell auf jemanden zu, dass er in tau s bis auf gap m heran ist,
// und seitlich vorbei, wenn der andere genau im Weg steht. Ergebnis in V.
export function steer(m, p, vx, vz) {
  V.x = vx; V.z = vz;
  if (!CONTACT.on || !CONTACT.room || p.role === 'gk' || (m.setPiece && !m.setPiece.taken) || (!vx && !vz)) return V;
  const b = m.ball.pos, D2 = CONTACT.duel ** 2;
  if ((p.pos.x - b.x) ** 2 + (p.pos.z - b.z) ** 2 < D2) return CONTACT.jockey ? jockey(m, p) : V; // im Kampf um den Ball
  for (const o of m.players) {
    const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z;
    if (o === p || dx > 4 || dx < -4 || dz > 4 || dz < -4 || o.state === 'down') continue;
    const d = Math.hypot(dx, dz) || 0.01, nx = dx / d, nz = dz / d;
    const c = (V.x - o.vel.x) * nx + (V.z - o.vel.z) * nz, over = c - Math.max(0, d - CONTACT.gap) / CONTACT.tau;
    if (over <= 0 || V.x * nx + V.z * nz <= 0) continue; // nur wer selbst hinläuft, gibt nach
    const cut = Math.min(over, V.x * nx + V.z * nz);
    V.x -= nx * cut; V.z -= nz * cut;
    const side = (V.x * nz - V.z * nx) >= -0.05 ? 1 : -1; // schon etwas seitlich: dort vorbei, sonst rechts
    V.x += nz * side * cut * CONTACT.turn; V.z -= nx * side * cut * CONTACT.turn;
  }
  const l = Math.hypot(V.x, V.z), l0 = Math.hypot(vx, vz);
  if (l > l0) { V.x *= l0 / l; V.z *= l0 / l; }
  return V;
}

// Am Ball: Er stellt den Ballführenden, statt in ihn hineinzulaufen (freie Bälle weiter mit vollem Tempo).
function jockey(m, p) {
  const o = m.players.find((q) => q.id === m.ball.lastTouch);
  if (!o || o === p || m.ball.lastAction !== 'dribble' || (o.pos.x - m.ball.pos.x) ** 2 + (o.pos.z - m.ball.pos.z) ** 2 > 2) return V;
  const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz) || 0.01, nx = dx / d, nz = dz / d;
  const own = V.x * nx + V.z * nz, over = (V.x - o.vel.x) * nx + (V.z - o.vel.z) * nz - Math.max(0, d - CONTACT.gapBall) / CONTACT.tauBall;
  const cut = Math.max(0, Math.min(over, own));
  V.x -= nx * cut; V.z -= nz * cut;
  return V;
}

const massOf = (p) => 1 + CONTACT.mass * (strengthOf(p) - 0.5);
// Zwei Spieler berühren sich (separatePlayers); (nx, nz) = Richtung von a nach b, Länge 1.
export function bump(m, a, b, nx, nz) {
  if (!CONTACT.on || !CONTACT.bump || a.state !== 'normal' || b.state !== 'normal' || a.role === 'gk' || b.role === 'gk') return;
  const c = (a.vel.x - b.vel.x) * nx + (a.vel.z - b.vel.z) * nz;
  if (c <= 0) return;
  const ma = massOf(a), mb = massOf(b), da = (c * mb) / (ma + mb), db = c - da;
  a.vel.x -= nx * da; a.vel.z -= nz * da;
  b.vel.x += nx * db; b.vel.z += nz * db;
  if (c < CONTACT.from) return;
  stagger(m, a, -nx, -nz, da); stagger(m, b, nx, nz, db);
}
// dv = Tempo, das der Stoß p in Richtung (nx, nz) gegeben hat. Das Ereignis braucht nur die Darstellung (render/reactions.js bumpPlan).
function stagger(m, p, nx, nz, dv) {
  p.stagUntil = Math.max(p.stagUntil ?? 0, m.time + Math.min(CONTACT.stagMax, CONTACT.stag * dv));
  m.events.push({ type: 'bump', playerId: p.id, nx, nz, force: dv });
}
export const staggers = (m, p) => p.stagUntil > m.time;
