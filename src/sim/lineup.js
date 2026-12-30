// Aufstellen bei Standards (vom Nutzer gemeldet 2026-12-30: „Freistöße sollten nicht direkt geschossen werden, sondern die Teams stellen sich
// dafür bereit“). Schalter LINEUP, aus = wie vorher (bitgleich).
// Vorher standen Schütze, Einwerfer und Mauer mit dem Pfiff im selben Schritt an ihrem Platz (gemessen: Einwerfer im Mittel 8–10 m, Mauer 12 m
// versetzt), alle anderen blieben mitten im Lauf stehen, und 1–1,3 s später ging es weiter.
//   walk – jeder läuft an seinen Platz, der Ball rollt zum Punkt; erst wenn alle stehen, beginnt die Pause vor der Ausführung. Die Spieluhr
//          steht dabei (match.js: Phase „setpiece“), das Spiel verliert also keine Zeit.
//   goal – dasselbe beim Anstoß nach einem Tor: Alle traben zurück, statt schlagartig an der Mittellinie zu stehen. Anstoß zu Beginn der
//          Halbzeiten wie vorher.
//   box  – Freistoß mit Mauer: Angreifer stellen sich auf der Höhe der letzten Linie auf, jedem steht ein Verteidiger gegenüber.
// Alle Zahlen Spielwerte: pace m/s so schnell geht er mindestens, time s so lange soll es dauern, top m/s Höchsttempo für weite Wege, back wie time, aber nach einem Tor, acc m/s²,
// roll s Auslaufen beim Pfiff, ball m/s so schnell rollt der Ball zurück, max s längste Dauer (der Torwart braucht bei der letzten Ecke 15 s bis nach vorn). men: Angreifer je Spielform, backs: so viele
// davon sind die kopfballstärksten Verteidiger (Großfeld, wie bei der Ecke), pick s hebt der Einwerfer den Ball auf, der ahead m vor ihm liegt, room m Abstand unterwegs, z: m seitlich zur Mitte (+ = Seite, auf der der Ball nicht liegt).
import { clamp, dist2d } from '../core/math.js';
import { attackDir } from './players.js';

export const LINEUP = { on: true, walk: true, box: true, goal: false, pace: 3.2, time: 2.4, top: 7, back: 7, acc: 7, roll: 0.35, ball: 9, max: 16,
  men: { 5: 1, 7: 2, 9: 3, 11: 5 }, backs: 2, z: [5, 9, -5, 12, -9], deep: 16.5, near: 6, pick: 0.7, ahead: 0.42, room: 0.8 };

// So lange dauert es mindestens, wenn der Schütze Anlauf nimmt (s): Zeit, vom Ball zurückzugehen (render/player/runup.js).
export const LEAST = 1.6;

const inside = (pitch, p) => {
  p.pos.x = clamp(p.pos.x, -pitch.halfLength + 0.3, pitch.halfLength - 0.3);
  p.pos.z = clamp(p.pos.z, -pitch.halfWidth + 0.3, pitch.halfWidth - 0.3);
};

// Vor dem Umstellen: merken, wo jeder und der Ball gerade ist; wer läuft, läuft noch aus.
export function beforeLineup(m, type) {
  if (!LINEUP.on || !LINEUP.walk || (type === 'kickoff' && !(LINEUP.goal && m.phase === 'goal'))) return null;
  const was = { ball: { ...m.ball.pos }, men: m.players.map((p) => ({ id: p.id, x: p.pos.x, z: p.pos.z, vx: p.vel.x, vz: p.vel.z })) };
  for (const p of m.players) {
    if (p.state !== 'normal') continue;
    (p.pos.x += p.vel.x * LINEUP.roll), (p.pos.z += p.vel.z * LINEUP.roll);
    inside(m.pitch, p);
  }
  return was;
}

// Nach dem Umstellen: alle zurück an die alte Stelle, der neue Platz ist das Ziel.
export function startLineup(m, was) {
  if (!was) return;
  const { ball } = m, men = [], time = m.setPiece.type === 'kickoff' ? LINEUP.back : LINEUP.time;
  for (const w of was.men) {
    const p = m.players.find((q) => q.id === w.id);
    if (!p) continue;
    const d = Math.hypot(p.pos.x - w.x, p.pos.z - w.z);
    if (d < 0.1) continue;
    men.push({ id: p.id, x: p.pos.x, z: p.pos.z, fx: p.facing.x, fz: p.facing.z, d, v: Math.min(LINEUP.top, Math.max(LINEUP.pace, d / time)) });
    (p.pos.x = w.x), (p.pos.z = w.z), (p.vel.x = w.vx), (p.vel.z = w.vz);
  }
  // Der Schütze geht gleich an den Anfang seines Anlaufs (Ansicht), der Einwerfer hebt den Ball auf (up 0 → 1): Der liegt so lange vor ihm.
  const taker = m.players.find((p) => p.id === m.setPiece.takerId), way = men.find((w) => w.id === taker?.id), hand = ball.holder != null, k = hand && taker ? LINEUP.ahead : 0;
  m.setPiece.lineup = { t: 0, men, holder: ball.holder, spot: { x: ball.pos.x, z: ball.pos.z }, ball: { x: ball.pos.x + (taker?.facing.x ?? 0) * k, z: ball.pos.z + (taker?.facing.z ?? 0) * k }, vy: 0, up: hand ? 0 : 1, least: hand ? 0 : Math.max(LEAST, way ? way.d / way.v + 0.6 : 0) };
  Object.assign(ball.pos, was.ball);
  ball.holder = null;
}

// Anderer Schütze gewählt (touchline.js setPenaltyTaker): Die beiden tauschen ihre Ziele und gehen hin, das Aufstellen läuft neu an.
export function swapLineup(m, old, p) {
  const L = m.setPiece.lineup;
  const goal = (q) => L.men.find((w) => w.id === q.id) ?? { x: q.pos.x, z: q.pos.z, fx: q.facing.x, fz: q.facing.z };
  const go = (q, { x, z, fx, fz }) => {
    const d = Math.hypot(x - q.pos.x, z - q.pos.z);
    return { id: q.id, x, z, fx, fz, d, v: Math.min(LINEUP.top, Math.max(LINEUP.pace, d / LINEUP.time)) };
  };
  const a = go(p, goal(old)), b = go(old, goal(p));
  L.men = L.men.filter((w) => w.id !== p.id && w.id !== old.id).concat(a, b);
  (L.t = 0), (L.least = Math.max(LEAST, a.d / a.v + 0.6)), (L.done = false);
}

// Ein Schritt: true, solange noch einer unterwegs ist (dann läuft auch die Pause vor der Ausführung noch nicht).
export function stepLineup(m, dt) {
  const L = m.setPiece?.lineup;
  if (!L || L.done) return false;
  const { ball } = m, late = (L.t += dt) > LINEUP.max;
  let busy = L.t < L.least;
  for (const w of L.men) {
    if (w.there) continue;
    const p = m.players.find((q) => q.id === w.id);
    if (!p) continue;
    if (p.state !== 'normal' && !late) {
      (p.vel.x = p.vel.z = 0), (busy = true); // liegt noch
      continue;
    }
    const dx = w.x - p.pos.x, dz = w.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.07 || late) {
      (p.pos.x = w.x), (p.pos.z = w.z), (p.vel.x = p.vel.z = 0), (p.facing = { x: w.fx, z: w.fz }), (w.there = true);
      continue;
    }
    busy = true;
    // Zum Ziel hin beschleunigen und rechtzeitig bremsen.
    const v = Math.min(w.v, Math.sqrt(LINEUP.acc * d)), ax = (dx / d) * v - p.vel.x, az = (dz / d) * v - p.vel.z, a = Math.hypot(ax, az), k = a > 0 ? Math.min(1, (LINEUP.acc * 1.5 * dt) / a) : 0;
    (p.vel.x += ax * k), (p.vel.z += az * k);
    (p.pos.x += p.vel.x * dt), (p.pos.z += p.vel.z * dt);
    // Unterwegs geht niemand durch einen anderen hindurch; kurz vor dem Ziel darf es eng werden (Mauer).
    if (d > 1.2) for (const q of m.players) {
      const qx = p.pos.x - q.pos.x, qz = p.pos.z - q.pos.z, g = Math.hypot(qx, qz);
      if (q === p || g > LINEUP.room || g < 1e-3) continue;
      const side = qx * dz - qz * dx >= 0 ? 1 : -1, push = (LINEUP.room - g) * Math.min(1, 6 * dt); // weg von ihm und seitlich vorbei
      (p.pos.x += (qx / g + (side * dz) / d) * push), (p.pos.z += (qz / g - (side * dx) / d) * push);
    }
    const s = Math.hypot(p.vel.x, p.vel.z);
    if (s > 0.5) p.facing = { x: p.vel.x / s, z: p.vel.z / s };
  }
  // Der Ball fällt herunter und rollt zum Punkt.
  const bx = L.ball.x - ball.pos.x, bz = L.ball.z - ball.pos.z, bd = Math.hypot(bx, bz), step = Math.min(bd, Math.max(1.5, Math.min(LINEUP.ball, bd * 2.5)) * dt);
  if (bd > 0.01) (ball.pos.x += (bx / bd) * step), (ball.pos.z += (bz / bd) * step);
  L.vy -= 9.81 * dt;
  ball.pos.y += L.vy * dt;
  if (ball.pos.y <= 0.11) (ball.pos.y = 0.11), (L.vy = L.vy < -1 ? -0.45 * L.vy : 0);
  const hand = L.men.find((w) => w.id === m.setPiece.takerId);
  if (L.up < 1 && bd < 0.05 && (!hand || hand.there)) L.up = Math.min(1, L.up + dt / LINEUP.pick);
  if (!late && (busy || bd > 0.05 || L.up < 1)) return true;
  (ball.pos.x = L.spot.x), (ball.pos.z = L.spot.z), (L.up = 1), (ball.pos.y = 0.11), (ball.holder = L.holder), (L.done = true);
  return false;
}

// Freistoß mit Mauer: Angreifer und Gegenspieler vor dem Tor.
export function lineUpFree(m, team, taker, spot) {
  const { pitch } = m;
  if (!LINEUP.on || !LINEUP.box || !m.wallIds) return;
  const s = attackDir(m, team), k = Math.min(1, pitch.halfWidth / 34), wall = m.players.filter((p) => m.wallIds.includes(p.id));
  const free = (p) => p.state === 'normal' && p.role !== 'gk' && p.id !== taker.id && !m.wallIds.includes(p.id);
  // Letzte Linie: auf Höhe der Mauer, aber nie näher als near und nie weiter weg als der Strafraum.
  const deep = clamp(Math.min(...wall.map((p) => pitch.halfLength - s * p.pos.x)), LINEUP.near * k, LINEUP.deep * Math.min(1, pitch.halfLength / 52.5));
  const far = -Math.sign(spot.z) || 1, n = LINEUP.men[pitch.format] ?? 0;
  const spots = LINEUP.z.map((z) => ({ x: s * (pitch.halfLength - deep - 0.7), z: far * z * k })).filter((q) => Math.abs(q.z) < pitch.halfWidth - 1 && wall.every((p) => dist2d(p.pos, q) > 1.8)).slice(0, n);
  const backs = pitch.format >= 11 ? m.players.filter((p) => p.team === team && free(p) && p.role === 'def').sort((a, b) => b.attrs.heading - a.attrs.heading).slice(0, LINEUP.backs) : [];
  const men = backs.concat(m.players.filter((p) => p.team === team && free(p) && p.role !== 'def').sort((a, b) => b.pos.x * s - a.pos.x * s)).slice(0, spots.length);
  const taken = new Set();
  const nearest = (list, q) => list.filter((p) => !taken.has(p.id)).sort((a, b) => dist2d(a.pos, q) - dist2d(b.pos, q))[0];
  for (const q of spots) {
    const p = nearest(men, q), d = nearest(m.players.filter((o) => o.team !== team && free(o)), q);
    if (!p) break;
    taken.add(p.id);
    Object.assign(p.pos, q);
    p.facing = { x: s, z: 0 };
    if (!d) continue;
    taken.add(d.id);
    (d.pos.x = q.x + s * 0.9), (d.pos.z = q.z - far * 0.3);
    d.facing = { x: -s, z: 0 };
  }
}
