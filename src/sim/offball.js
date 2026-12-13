// Laufwege ohne Ball (FIS 2.0 Folgeauftrag 4, Nutzerentscheid 2026-12-12 „alle 3 Punkte“). Schalter OFFBALL, aus = wie vorher
// (bitgleich). Ist-Messung (40 Spiele je Format, ausgewogen gegen ausgewogen, im eigenen Ballbesitz alle 0,5 s):
//   Raum    – in der gegnerischen Hälfte nur 1,2 (5er) bis 2,4 (Großfeld) von 5 Längsstreifen besetzt; frei anspielbar vor dem Ball
//             nur 0,14–0,56 Mitspieler.
//   Hinterlaufen – nie (0 je Spiel); der Außenverteidiger kommt nur bei 7 % der Flügel-Ballbesitze überhaupt auf Höhe.
//   Tiefe   – 0,3–0,85 Spieler auf oder hinter der gegnerischen Kette; Tiefenläufe (runs.js depthRun) nur mit Abseits (Großfeld).
// Drei Teile, je einzeln messbar (alle Werte Spielwerte):
//   lanes   – Freilaufen erkennt besetzte Räume (ai/support.js supportSpot): ein Platz im Längsstreifen eines Mitspielers (± near m in
//             Längsrichtung) kostet laneK je Mitspieler, ein leerer Streifen in der gegnerischen Hälfte bringt laneK · empty; dazu
//             Kandidaten in der Mitte jedes Streifens, der höchstens reach m seitlich entfernt ist (laneSpots).
//   timing  – Freilaufen im richtigen Moment (Nutzerentscheid 2026-12-13 nach Ursachensuche: 81–88 % der Mitspieler laufen schon nach
//             supportSpot, 28–37 % wechseln den Streifen, aber die Gegner schieben mit): Steht der eigene Ballführende kurz vor seiner
//             Entscheidung (Bedenkzeit ≤ tWin s), wählen Mitspieler ≤ tDist m vom Ball sofort neu (mit den lanes-Werten) und sprinten
//             ab (höchstens alle tCool s, Ziel tHold s fest) – der Gegner hat keine Zeit mehr nachzuschieben.
//             Gemessen (40 Spiele je Format): frei anspielbar im Entscheidungsmoment ±0,04 (5er/7er/9er), Großfeld 1,78 → 1,90 –
//             in 0,4 s schafft ein Spieler nur ~2 m.
//   read    – (mit timing) Zeitpunkt nach Spielverständnis: Fenster rMin…rMax s vor der Entscheidung, linear nach Antizipation
//             (Schicht MIND an: mindOf; sonst wie mind.js abgeleitet 0,5 · Zweikampf + 0,5 · Technik, zwischen rLo und rHi).
//             Gute Spielleser lösen sich früher. Spielwerte.
//   shadow  – Passweg freilaufen (Nutzerentscheid 2026-12-13): Gegner (ohne TW) näher als shW m an der Linie Ball → Platz kosten
//             shK · (shW − Abstand) je Gegner (bisher nur −1,5 unter 1,2 m); der Platz wird auch dann neu gewählt, wenn ein Gegner
//             später näher als shW m in diese Linie rückt. Spielwerte.
//             Mit korrigierter Zählung (Gegner dicht am Passgeber nur in Passrichtung, laneBlocker) gemessen: frei anspielbar im
//             Entscheidungsmoment +0,03 … +0,11, vorn +0,02 … +0,06, xG 5er/9er −0,35 – bleibt aus.
//   front   – Mehr Spieler vor den Ball (Nutzerentscheid 2026-12-13): Gemessen (10 Spiele 7er/Großfeld) stehen vor dem Ballführenden
//             4,1 / 6,8 Gegner gegen 1,8 / 2,8 eigene. Das Mittelfeld bietet sich bei Ballbesitz mindestens fMid m (statt 2) vor dem
//             Ball an (ai/support.js anchor; wer absichert – commitment –, bleibt wie bisher dahinter). Spielwert.
//             Gemessen (40 Spiele je Format): eigene vor dem Ball +0,06 … +0,31, frei vorn +0,03 … +0,11, Dritter Mann +0,35 … +1,6,
//             xG 5er/7er/9er +0,18/+0,40/+0,17, Großfeld −0,14; Mannschaftswerte (qa-fis) 7er Schüsse 11,4 → 14,2, xG 1,39 → 1,75,
//             Tore 1,10 → 1,70 (≥ 2 SE, gewollte Richtung), Großfeld Passquote unter Druck des Gegners bei Pressing 47 → 52 %.
//             Eingeschaltet (Nutzerentscheid 2026-12-13).
// Erste Fassung (laneK 0,6, empty 0,5, nur ±5 m; Hinterlaufen erst am Ball, 3 s; Kette chance 0,35, run 4, dTime 2, dNear 6) gemessen
// fast ohne Wirkung (Streifen +0,02…0,14, Hinterlaufen 0,1 je Spiel, hinter der Kette 0,29 → 0,30) – nachgeschärft (Nutzerentscheid).
//   overlap – Hinterlaufen: führt ein eigener Feldspieler (kein Verteidiger) den Ball außen (|z| > wide · halbe Breite) in der
//             gegnerischen Hälfte, sprintet der Verteidiger dieser Seite außen an ihm vorbei (ahead m vor ihm, outside m weiter außen),
//             höchstens time s lang; abgebrochen, wenn der Ball nicht mehr beim Flügelspieler ist.
//   depth   – Lauf auf die Kette auch ohne Abseits (Kleinfeld): Stürmer nahe der letzten Linie läuft mit Chance chance (alle every s)
//             run m hinter den letzten Feldverteidiger des Gegners, höchstens time s, solange ein Mitspieler den Ball führt.
import { dist2d } from '../core/math.js';
import { attackDir, clampToPitch, getPlayer } from './players.js';
import { MIND, mindOf } from './mind.js';

// Gemessen und entschieden (Nutzerentscheid 2026-12-13): overlap an (0 → 0,4–0,6 Hinterlaufen je Team/Spiel, xG neutral); lanes,
// depth, timing, read bleiben aus (frei anspielbar im Entscheidungsmoment ±0,1; Ursache: die Gegner stehen beim Ablösen schon 6–8 m
// weg, Engpass ist der Passweg; aus dem Stand schafft ein Spieler in 1,2 s nur ~4 m). Mannschaftswerte mit overlap + ACCEL (qa-fis):
// 9er Klasse-Test 13,8 → 4,8 Punkte (> 2 SE), sonst im Rahmen – als Streuung gewertet.
export const OFFBALL = {
  on: true,
  lanes: false, laneK: 1, empty: 1.5, near: 12, reach: 10,
  timing: false, tWin: 0.4, tDist: 25, tCool: 1, tHold: 0.6, read: false, rMin: 0.3, rMax: 1, rLo: 0.2, rHi: 0.7,
  shadow: false, shW: 2.5, shK: 1.5,
  front: true, fMid: 6,
  overlap: true, wide: 0.35, ahead: 6, outside: 3, ovTime: 5,
  depth: false, dNear: 10, chance: 0.7, every: 2, run: 6, dTime: 3,
};

const laneIdx = (m, z) => Math.min(4, Math.max(0, Math.floor(((z / m.pitch.halfWidth) + 1) / 2 * 5)));

// Wert eines Platzes c für p nach Besetzung der Längsstreifen (0 ohne Schalter).
export function laneValue(m, p, c, force = false) {
  if (!OFFBALL.on || !(OFFBALL.lanes || force)) return 0;
  const lane = laneIdx(m, c.z), s = attackDir(m, p.team);
  let same = 0;
  for (const q of m.players) {
    if (q.team !== p.team || q === p || q.role === 'gk' || q.state !== 'normal') continue;
    if (laneIdx(m, q.pos.z) === lane && Math.abs(q.pos.x - c.x) < OFFBALL.near) same++;
  }
  return -OFFBALL.laneK * same + (same === 0 && c.x * s > 0 ? OFFBALL.laneK * OFFBALL.empty : 0);
}

// Hinterlaufen: Laufziel für den Verteidiger p oder null.
export function overlapRun(m, p) {
  if (!OFFBALL.on || !OFFBALL.overlap || p.role !== 'def') return null;
  const { ball, pitch } = m, s = attackDir(m, p.team);
  const c = ball.lastTouch != null ? getPlayer(m, ball.lastTouch) : null;
  const carrying = c && c.team === p.team && c.role !== 'def' && c.role !== 'gk' && !ball.holder && dist2d(c.pos, ball.pos) < 1.5;
  // Nachgeschärft: Start schon beim Anspiel auf den Flügelspieler (Pass unterwegs), nicht erst, wenn er den Ball führt.
  const ps = m.pass, coming = ps && ps.team === p.team && m.time - ps.time < 1.5 && m.lastTouchTeam === p.team ? getPlayer(m, ps.targetId) : null;
  const w = carrying ? c : coming && coming.role !== 'def' && coming.role !== 'gk' ? coming : null;
  if (p.ovl && (!w || w.id !== p.ovl.carrier || m.time > p.ovl.until)) p.ovl = null;
  if (!p.ovl) {
    if (!w || w.pos.x * s <= 0 || Math.abs(w.pos.z) <= pitch.halfWidth * OFFBALL.wide) return null;
    const c = w;
    const side = Math.sign(c.pos.z);
    if (Math.sign(p.home.z) !== side) return null;
    // nur der Verteidiger dieser Seite, der am weitesten außen steht
    const mine = m.players.filter((q) => q.team === p.team && q.role === 'def' && q.state === 'normal' && Math.sign(q.home.z) === side);
    if (mine.some((q) => Math.abs(q.home.z) > Math.abs(p.home.z))) return null;
    p.ovl = { carrier: c.id, until: m.time + OFFBALL.ovTime };
  }
  const tx = Math.min(w.pos.x * s + OFFBALL.ahead, pitch.halfLength - 3);
  const tz = Math.sign(w.pos.z) * Math.min(pitch.halfWidth - 1.5, Math.abs(w.pos.z) + OFFBALL.outside);
  return { ...clampToPitch(pitch, tx * s, tz, 1), box: true, ovl: true };
}

// Lauf auf die Kette ohne Abseits: Laufziel für den Stürmer p oder null.
export function depthNoOffside(m, p) {
  if (!OFFBALL.on || !OFFBALL.depth || m.pitch.offside || p.role !== 'fwd') return null;
  const { ball, pitch } = m, s = attackDir(m, p.team);
  const c = ball.lastTouch != null ? getPlayer(m, ball.lastTouch) : null;
  const carrying = c && c !== p && c.team === p.team && !ball.holder && dist2d(c.pos, ball.pos) < 1.5;
  if (p.dep && (!carrying || m.time > p.dep.until)) p.dep = null;
  if (!p.dep) {
    if (!carrying || m.time < (p.depNext ?? -9)) return null;
    const defs = m.players.filter((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal');
    if (!defs.length) return null;
    const line = Math.max(...defs.map((o) => o.pos.x * s));
    if (line - p.pos.x * s > OFFBALL.dNear || p.pos.x * s > line + 1) return null;
    p.depNext = m.time + OFFBALL.every;
    if (!m.rng.chance(OFFBALL.chance)) return null;
    p.dep = { until: m.time + OFFBALL.dTime, x: Math.min(line + OFFBALL.run, pitch.halfLength - 3) };
  }
  return { ...clampToPitch(pitch, p.dep.x * s, p.pos.z, 1), box: true };
}

// Zusätzliche Kandidaten (seitlicher Versatz zur Basis) in der Mitte der Längsstreifen, höchstens reach m entfernt.
export function laneSpots(m, baseZ, force = false) {
  if (!OFFBALL.on || !(OFFBALL.lanes || force)) return [];
  const hw = m.pitch.halfWidth, out = [];
  for (let k = 0; k < 5; k++) {
    const zc = ((k + 0.5) / 5) * 2 * hw - hw;
    if (Math.abs(zc - baseZ) > 1 && Math.abs(zc - baseZ) <= OFFBALL.reach) out.push([0, zc - baseZ]);
  }
  return out;
}

// Kurz vor der Entscheidung des eigenen Ballführenden: jetzt ablösen? (setzt p.burst für supportSpot)
export function burstNow(m, p) {
  if (!OFFBALL.on || !OFFBALL.timing || p.role === 'gk') return false;
  const c = m.ball.lastTouch != null ? getPlayer(m, m.ball.lastTouch) : null;
  if (!c || c === p || c.team !== p.team || m.ball.holder || dist2d(c.pos, m.ball.pos) > 1.3 || c.pending) return false;
  if (c.decideTimer > readWin(p) || dist2d(p.pos, m.ball.pos) > OFFBALL.tDist || m.time - (p.burstAt ?? -9) < OFFBALL.tCool) return false;
  p.burstAt = m.time;
  return true;
}

// Ablöse-Fenster (s vor der Entscheidung des Ballführenden): fest tWin, mit read nach Antizipation.
function readWin(p) {
  if (!OFFBALL.read) return OFFBALL.tWin;
  const a = MIND.on ? mindOf(p, 'anticipation') : 0.5 * (p.attrs.tackling ?? 0.4) + 0.5 * (p.attrs.technique ?? 0.4);
  const q = Math.min(1, Math.max(0, (a - OFFBALL.rLo) / (OFFBALL.rHi - OFFBALL.rLo)));
  return OFFBALL.rMin + (OFFBALL.rMax - OFFBALL.rMin) * q;
}

// Steht der Gegner o im Passweg from → to? Ein Gegner dicht am Passgeber (< near m) liegt rechnerisch auf jeder Linie – er zählt
// nur, wenn er in Passrichtung steht (Winkel < 35°). Gemessen (10 Spiele 7er/Großfeld): 60–63 % der „Blocker“ waren der Jäger am Ball.
export function laneBlocker(o, from, to, w, distToSegment, near = 2) {
  if (distToSegment(o.pos, from, to) >= w) return Infinity;
  const ox = o.pos.x - from.x, oz = o.pos.z - from.z, od = Math.hypot(ox, oz);
  if (od < near) {
    const tx = to.x - from.x, tz = to.z - from.z, td = Math.hypot(tx, tz) || 1;
    if (od > 0 && (ox * tx + oz * tz) / (od * td) < Math.cos(Math.PI * 35 / 180)) return Infinity;
  }
  return distToSegment(o.pos, from, to);
}

// Kosten des Deckungsschattens für den Platz c (0 ohne Schalter).
export function shadowCost(m, p, c, distToSegment) {
  if (!OFFBALL.on || !OFFBALL.shadow) return 0;
  let k = 0;
  for (const o of m.players) {
    if (o.team === p.team || o.role === 'gk' || o.state !== 'normal') continue;
    const d = laneBlocker(o, m.ball.pos, c, OFFBALL.shW, distToSegment);
    if (d < OFFBALL.shW) k += OFFBALL.shK * (OFFBALL.shW - d);
  }
  return k;
}
