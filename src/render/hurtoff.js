// Verletzte, die nicht weiterspielen können (ROADMAP 80 Rest, nur Darstellung, ohne three.js und DOM, tests/hurtoff.test.js): Leichteres
// humpelt zur Seitenlinie. Mit Schwerem (MATCH_INJURIES leave 1: Muskelfaser, Meniskus, Kreuzband, Achillessehne) tragen ihn zwei Sanitäter auf der
// Trage vom Platz, wo welche am Rand sitzen (rim.js: große Plätze ab Oberliga). Zeiten und Tempi sind Spielwerte.
import { MATCH_INJURIES } from '../sim/knocks.js';
import { WALK_STAND, walkOffStart } from './reactions.js';

export const CARRY = { on: false, speed: 3, load: 1.6, wait: 24, lift: 0.52, grip: 1.12 }; // m/s, s, s, m (Höhe der Trage), m (Träger vor und hinter der Mitte)
export const LIMP_SPEED = 1.2; // m/s

// Humpeln: wie der Weg der Ausgeschlossenen (walkOffStep), langsamer und ohne Zeitgrenze; getUp: 1 liegt noch … 0 steht.
export const limpStart = (pitch, at) => ({ ...walkOffStart(pitch, at), speed: LIMP_SPEED });
export const limpUp = (w) => Math.max(0, 1 - w.t / WALK_STAND);

const crewOf = (spots, side) => spots.filter((s) => s.rim === 'sani' && Math.sign(s.x) === side);
// Wer holt ihn mit der Trage? Die Seite (1/-1), auf der zwei Sanitäter sitzen, zuerst seine; 0: keine Trage.
export function carrySide(p, at, spots = []) {
  if (!CARRY.on || !p.knock?.out || !(MATCH_INJURIES[p.knock.kind]?.leave >= 1)) return 0;
  const own = Math.sign(at.x) || 1;
  return [own, -own].find((s) => crewOf(spots, s).length >= 2) ?? 0;
}
export function carryStart(p, at, spots) {
  const side = carrySide(p, at, spots);
  if (!side) return null;
  const bench = crewOf(spots, side)[0], dx = bench.x - at.x, dz = bench.z - at.z, d = Math.hypot(dx, dz) || 1;
  return { id: p.id, x: at.x, z: at.z, side, dx: dx / d, dz: dz / d, t: 0, load: 0, done: false };
}
// Ein Bild weiter: warten, bis beide da sind, aufladen (load 0 → 1), dann geradewegs zur Sanitäterbank.
export function carryStep(c, spots, pitch, dt) {
  c.t += dt;
  const ready = crewOf(spots, c.side).slice(0, 2).every((s) => s.st?.there > 0);
  if (c.load >= 1 && ready) (c.x += c.dx * CARRY.speed * dt), (c.z += c.dz * CARRY.speed * dt);
  else if (c.load > 0 || ready) c.load = Math.min(1, c.load + dt / CARRY.load);
  c.done = c.z < -pitch.halfWidth - 1.2 || (!c.load && c.t > CARRY.wait);
  return c;
}
// Ziel des Sanitäters i (rim.js stepRim): kniet neben ihm, dann geht einer vorn, einer hinten.
export function carryGoal(c, spots, i) {
  const k = crewOf(spots, c.side).indexOf(spots[i]);
  if (k < 0 || k > 1) return null;
  if (c.load < 1) return { x: c.x + (k ? 0.75 : -0.75), z: c.z, act: 'hilft', look: c };
  const g = k ? -CARRY.grip : CARRY.grip;
  return { x: c.x + c.dx * g, z: c.z + c.dz * g, act: 'traegt', look: { x: c.x + c.dx * 9, z: c.z + c.dz * 9 } };
}
