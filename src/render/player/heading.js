// Blick zum Ball im langsamen Lauf (Rückwärtslauf und Seitschritt, Roadmap 74b, Nutzerwunsch 2026-12-26, an). Nur Darstellung: Die Simulation
// dreht den Körper fast immer in die Laufrichtung (rückwärts 0,5 %); hier zeigt die Figur zum Ball, solange sie langsam läuft, und dreht
// sich erst zum schnellen Laufen um. Die Simulation merkt davon nichts.
// Maßstab: Premier League, Anteil an der Zeit mit gezielter Bewegung (Bloomfield, Polman & O'Donoghue 2007, PMC3778701, Tabelle 4): rückwärts
// Verteidiger 10,1 %, Mittelfeld 5,2 %, Stürmer 5,6 %; seitwärts 11,5 / 6,6 / 7,2 %.
//   foe/own – bis zu diesem Tempo (m/s) dreht er sich zum Ball: Gegner hat den Ball / eigene Mannschaft hat ihn; gap – so viel schneller,
//   bis er sich wieder umdreht (gegen Hin und Her); hold – so lange (s) bleibt er mindestens dabei; turn/quick – Drehtempo (rad/s) sonst / vor
//   einer Ballaktion; tau – Glättung des Tempos (s); near – so nah (m) am selbst berührten Ball gilt die Drehung der Simulation. Spielwerte.
// Gemessen (Großfeld, 3 Spiele), seitwärts + schräg rückwärts + rückwärts: Verteidiger 3,6 → 24,2 %, Mittelfeld 5,0 → 15,4 %, Stürmer
// 5,9 → 15,1 %; echt (ohne schräg rückwärts, das mit Bögen zusammen 5,7 % ausmacht) 21,6 / 11,8 / 12,8 %.
export const BACKSTEP = { on: true, foe: 2.6, own: 1.6, gap: 2, hold: 0.8, turn: 7, quick: 18, tau: 0.25, near: 2 };

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Gezeigte Körperdrehung aus der der Simulation (angle). m merkt sich den Zustand: bodyYaw gezeigt (null = wie Simulation), bodyBall zum
// Ball, bodyV geglättetes Tempo, bodyT Zeit seit dem Wechsel. busy – 1 Ballaktion steht an (schnell zurückdrehen), 2 läuft (sofort).
export function bodyYaw(m, p, match, angle, dt, busy) {
  const v = Math.hypot(p.vel.x, p.vel.z), b = match.ball, dx = b.pos.x - p.pos.x, dz = b.pos.z - p.pos.z;
  m.bodyV = (m.bodyV ?? v) + (v - (m.bodyV ?? v)) * Math.min(1, dt / BACKSTEP.tau);
  m.bodyT = (m.bodyT ?? 9) + dt;
  const own = b.lastTouch === p.id && dx * dx + dz * dz < BACKSTEP.near ** 2;
  if (busy || own) m.bodyBall = false;
  else {
    const want = m.bodyV < (match.lastTouchTeam === p.team ? BACKSTEP.own : BACKSTEP.foe) + (m.bodyBall ? BACKSTEP.gap : 0);
    if (want !== !!m.bodyBall && m.bodyT > BACKSTEP.hold) (m.bodyBall = want), (m.bodyT = 0);
  }
  if (busy > 1 || (!m.bodyBall && m.bodyYaw == null)) return (m.bodyYaw = null), angle;
  const from = m.bodyYaw ?? angle, d = wrap((m.bodyBall ? Math.atan2(dx, dz) : angle) - from), s = (busy || own ? BACKSTEP.quick : BACKSTEP.turn) * dt;
  if (!m.bodyBall && Math.abs(d) <= s) return (m.bodyYaw = null), angle; // wieder in Laufrichtung
  return (m.bodyYaw = wrap(from + Math.max(-s, Math.min(s, d))));
}

// Haltung beim Rückwärts- und Seitwärtslaufen aus der gezeigten Bewegung (stride.js: fp.vx/vz in Figur-Koordinaten): low 0…1.
export const backness = (fp) => (BACKSTEP.on && fp ? Math.min(1, Math.max(0, (0.5 - fp.vz) / 0.5)) : 0);

// Schiri und Trainer drehen sich mit BACKSTEP.turn statt in einem Bild (vorher bis 6800 °/s, wenn ein Zeichen begann oder endete).
export function turnTo(m, yaw, dt) {
  const from = m.turnYaw ?? yaw, s = BACKSTEP.turn * dt;
  return (m.turnYaw = wrap(from + Math.max(-s, Math.min(s, wrap(yaw - from)))));
}

// Gezeigtes Tempo: In der Halbzeit, beim Torjubel (Schiri), bei offener Taktiktafel und nach dem Abpfiff lässt die Simulation das letzte Tempo
// stehen, obwohl niemand mehr vorankommt – die Figuren liefen auf der Stelle (Halbzeit: 90–95 % der Spieler). Wer CHECK s lang weniger als
// ein Drittel seines Tempos geschafft hat, läuft in STOP s aus. Spielwerte.
const CHECK = 0.08, STOP = 0.25;
export function shownSpeed(m, p, dt) {
  const v = Math.hypot(p.vel.x, p.vel.z), h = (m.halt ??= { x: p.pos.x, z: p.pos.z, t: 0, on: false, k: 1 });
  if ((h.t += dt) >= CHECK) {
    h.on = v > 0.3 && Math.hypot(p.pos.x - h.x, p.pos.z - h.z) < (v * h.t) / 3;
    (h.x = p.pos.x), (h.z = p.pos.z), (h.t = 0);
  }
  h.k = h.on ? Math.max(0, h.k - dt / STOP) : 1;
  return v * h.k;
}
