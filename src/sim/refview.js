// Schiedsrichter: Stellungsspiel und Sicht (Audit P2-12, docs/TAKTIK-KERN-26-SCHIRI.md). Schalter REF_VIEW, aus = wie vorher (bitgleich).
// Alle Plätze mit Schiri. Vorher lief er dem Ball mit Höchsttempo 5 m schräg hinterher (Großfeld 63 % der Zeit über 5 m/s), auch durch
// Spieler und Ball hindurch, und sah Fouls durch andere Spieler hindurch.
// place: Alle think s sucht er unter zwölf Stellen rund um den Ball (und der eigenen) die beste: Abstand dist · halbe Breite (min … max m;
//   echt 11–15 m am sichersten, Mallo u. a. 2012, zitiert in PMC7820113), quer zum Zweikampf (side; empfohlen etwa 90°, ebenda), freie
//   Sicht (hidden), wenig Weg (run), auf der Diagonale (diag), eher hinter dem Angriff (ahead), nicht am Ball (close) und nicht in seiner
//   Bahn (path m). lead – so viele Sekunden schaut er voraus. Tempo nach Weg (tiers: bis m → m/s, sonst top; Gehen 1,6, Traben 3,
//   Laufen 4,7), acc m/s². Ball (dodge m) und Spielern (room m) weicht er aus.
// sight: Steht ein Spieler in der Sichtlinie (body m), sieht er das Foul nur mit block-facher Chance, schaut er längs auf beide, mit
//   along-facher. lift gleicht aus, damit im Schnitt gleich viele Fouls gesehen werden wie vorher. Spielwerte, wo keine Quelle steht.
import { clamp, dist2d, len } from '../core/math.js';
import { attackDir, distToSegment } from './players.js';

export const REF_VIEW = {
  on: false, place: true, sight: true,
  dist: 0.32, min: 7.5, max: 12, think: 0.3, lead: 1, run: 0.12, diag: 0.04, ahead: 0.12, path: 3, hidden: 1.5, side: 1, close: 0.5,
  tiers: [[0.6, 0], [2.5, 1.6], [5, 3], [9, 4.7]], top: 6.5, acc: 4, dodge: 3.5, room: 1.6,
  body: 0.45, block: 0.35, along: 0.7, lift: 1.28,
};

// Steht ein Spieler (außer skip) auf der Sichtlinie vom Auge zum Punkt?
export function sightBlocked(m, eye, at, skip = []) {
  const d = dist2d(eye, at);
  if (d < 1) return false;
  const ux = (at.x - eye.x) / d, uz = (at.z - eye.z) / d;
  return m.players.some((p) => {
    if (skip.includes(p)) return false;
    const dx = p.pos.x - eye.x, dz = p.pos.z - eye.z, t = dx * ux + dz * uz;
    return t > 0.5 && t < d - 0.5 && Math.abs(dx * uz - dz * ux) < REF_VIEW.body;
  });
}

// Blick auf zwei Spieler: 1 quer (Lücke zwischen beiden zu sehen), 0 längs (einer verdeckt den anderen). Ab 45° voll.
export function sideView(eye, a, b) {
  const cx = (a.x + b.x) / 2 - eye.x, cz = (a.z + b.z) / 2 - eye.z, l = (len(cx, cz) || 1) * (dist2d(a, b) || 1);
  return Math.min(1, Math.abs((a.x - b.x) * cz - (a.z - b.z) * cx) / l / 0.7);
}

// Faktor auf die Sichtchance des Schiris bei einem Foul von off an vic.
export function viewFactor(m, off, vic) {
  const R = REF_VIEW, eye = m.referee.pos, at = { x: (off.pos.x + vic.pos.x) / 2, z: (off.pos.z + vic.pos.z) / 2 };
  return R.lift * (sightBlocked(m, eye, at, [off, vic]) ? R.block : 1) * (R.along + (1 - R.along) * sideView(eye, off.pos, vic.pos));
}

const nearest = (m, team, at) => m.players.reduce((b, p) => (p.team === team && (!b || dist2d(p.pos, at) < dist2d(b.pos, at)) ? p : b), null);

// Beste Stelle für den Schiri.
function bestSpot(m, r) {
  const R = REF_VIEW, { ball, pitch } = m, hl = pitch.halfLength, hw = pitch.halfWidth, dist = clamp(hw * R.dist, R.min, R.max);
  const at = { x: clamp(ball.pos.x + ball.vel.x * R.lead, -hl, hl), z: clamp(ball.pos.z + ball.vel.z * R.lead, -hw, hw) };
  if (m.phase === 'setpiece' && m.setPiece?.type === 'corner') Object.assign(at, { x: Math.sign(ball.pos.x) * (hl - Math.min(9, hl * 0.17)), z: 0 }); // Ecke: Blick auf das Gedränge
  const s = attackDir(m, m.lastTouchTeam ?? 0), next = { x: ball.pos.x + ball.vel.x, z: ball.pos.z + ball.vel.z }, rolling = len(ball.vel.x, ball.vel.z) > 3;
  const pair = [nearest(m, 0, at), nearest(m, 1, at)], duel = pair[0] && pair[1] && dist2d(pair[0].pos, pair[1].pos) < 4;
  let best = null, bestScore = -Infinity;
  for (let i = -1; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const q = i < 0 ? { ...r.pos } : { x: clamp(at.x + Math.cos(a) * dist, -hl + 1, hl - 1), z: clamp(at.z + Math.sin(a) * dist, -hw + 1, hw - 1) }, d = dist2d(q, at);
    let score = -Math.max(0, Math.abs(d - dist) - 2) * 0.3 - Math.max(0, dist * 0.75 - d) * R.close - dist2d(q, r.pos) * R.run;
    score -= Math.abs(q.z - (q.x / hl) * hw * 0.6) * R.diag + Math.max(0, (q.x - at.x) * s) * R.ahead;
    if (rolling && distToSegment(q, ball.pos, next) < R.path) score -= 3;
    for (const p of m.players) if (dist2d(p.pos, q) < 2) score -= 1;
    if (sightBlocked(m, q, at, pair)) score -= R.hidden;
    if (duel) score += R.side * sideView(q, pair[0].pos, pair[1].pos);
    if (score > bestScore) (bestScore = score), (best = q);
  }
  return best;
}

// Ein Schritt: Stelle wählen, hinlaufen, ausweichen, schauen (im Lauf nach vorn, sonst zum Ball).
export function placeReferee(m, r, dt) {
  const R = REF_VIEW, { ball } = m;
  r.think = (r.think ?? 0) - dt;
  if (!r.spot || r.think <= 0) (r.spot = bestSpot(m, r)), (r.think = R.think);
  let dx = r.spot.x - r.pos.x, dz = r.spot.z - r.pos.z, push = 0;
  const d = len(dx, dz) || 1e-6, want = R.tiers.find(([to]) => d < to)?.[1] ?? R.top;
  dx /= d;
  dz /= d;
  for (const p of m.players) {
    const ex = r.pos.x - p.pos.x, ez = r.pos.z - p.pos.z, e = len(ex, ez);
    if (e >= R.room || e < 0.01) continue;
    const k = ((R.room - e) / R.room) * 2.5;
    dx += (ex / e) * k;
    dz += (ez / e) * k;
    if (e < 1) push = 2.5;
  }
  // Dem Ball quer zu seiner Bahn aus dem Weg (die nächsten 0,8 s)
  const bx = r.pos.x - ball.pos.x, bz = r.pos.z - ball.pos.z, bv = len(ball.vel.x, ball.vel.z);
  const t = bv > 1 ? clamp((bx * ball.vel.x + bz * ball.vel.z) / (bv * bv), 0, 0.8) : 0, cx = bx - ball.vel.x * t, cz = bz - ball.vel.z * t, c = len(cx, cz);
  if (c < R.dodge) {
    const k = ((R.dodge - c) / R.dodge) * 4;
    dx += (c > 0.05 ? cx / c : -ball.vel.z / (bv || 1)) * k;
    dz += (c > 0.05 ? cz / c : ball.vel.x / (bv || 1)) * k;
    push = 4.7;
  }
  const n = len(dx, dz) || 1, v = Math.max(want, push), ax = (dx / n) * v - r.vel.x, az = (dz / n) * v - r.vel.z, step = Math.min(1, (R.acc * dt) / (len(ax, az) || 1));
  r.vel.x += ax * step;
  r.vel.z += az * step;
  r.pos.x += r.vel.x * dt;
  r.pos.z += r.vel.z * dt;
  const sp = len(r.vel.x, r.vel.z), from = Math.atan2(r.facing.x, r.facing.z);
  const turn = (sp > 3.2 ? Math.atan2(r.vel.x, r.vel.z) : Math.atan2(-bx, -bz)) - from, yaw = from + clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -7 * dt, 7 * dt);
  r.facing = { x: Math.sin(yaw), z: Math.cos(yaw) };
}
