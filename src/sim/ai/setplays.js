// KI bei Standards: Einwurf, weiter Einwurf, Ecke, Freistoß.
// Aus sim/ai.js verschoben (FIS 2.0 Schritt 3, docs/FIS-2.0-01-ARCHITEKTUR.md 2.1), Code unverändert.
import { CORNER_SET, cornerOn, cornerPoints } from '../cornerset.js';
import { clamp, dist2d, hypot } from '../../core/math.js';
import { attackDir, clampToPitch, getPlayer } from '../players.js';

// Einwurf (2026-11-12): Gemessen (40 Spiele je Platz) warf der Werfer nach 0,8 s, und in 55 / 77 / 88 % der Einwürfe (7er / 9er /
// Großfeld) stand kein freier Mitspieler im Umkreis von 12 m – auf dem Großfeld war danach in 58 % der Fälle zuerst der Gegner am
// Ball. Jetzt kommen die zwei nächsten Feldspieler zum Werfer: einer kurz ins Feld (leicht nach hinten versetzt, die sichere
// Anspielstation), einer die Linie entlang nach vorn. Der Werfer wartet, bis einer von ihnen frei in Wurfweite steht, höchstens
// aber THROWIN.wait Sekunden (Spielwerte).
// Weiter Einwurf in den Strafraum (ROADMAP 11.18 Punkt 6): nur auf 9er-Feld und Großfeld, nur nah an der gegnerischen
// Grundlinie (zone, m; auf dem Großfeld anderthalbmal so weit) und nur, wenn der Werfer kräftig genug ist. Reichweite
// reach + reachK · Körper (m): 28 m bei mittlerem, 30 m bei kräftigem Körper – so weit werfen Spezialisten. Echt (Premier League 2025/26, The Analyst): rund 3 weite Einwürfe (ab 20 m) je
// Spiel, aus 49 davon fällt ein Tor; bester Abwurfwinkel rund 30°, die Weite hängt an der Abwurfgeschwindigkeit (Linthorne &
// Everett 2006). Schwellen, Chance und Reichweite sind Spielwerte.
export const LONG_THROW = { minFormat: 9, zone: 22, strength: 0.5, chance: 0.6, reach: 18, reachK: 20, vmax: 19, mate: 7, scatter: 2 };
export function longThrowTarget(m, p) {
  const { pitch } = m;
  if ((pitch.format ?? 7) < LONG_THROW.minFormat || pitch.flatPlay) return null;
  const s = attackDir(m, p.team);
  const gx = s * pitch.halfLength;
  const k = Math.max(1, pitch.halfLength / 35);
  if (Math.abs(gx - m.ball.pos.x) > LONG_THROW.zone * k || (p.attrs.strength ?? 0) < LONG_THROW.strength) return null; // Großfeld: 33 m
  const side = Math.sign(m.ball.pos.z) || 1;
  // Ziel: seitliche Kante des Fünfmeterraums (5,5 m neben dem Pfosten, IFAB Regel 1), ein Stück vor dem Tor – dort, wo weite
  // Einwürfe auch im echten Spiel landen; auf schmalen Plätzen höchstens 40 % der halben Breite von der Mitte.
  const spot = { x: gx - s * 4.5 * k, z: side * Math.min(pitch.goalHalfWidth + 5.5, pitch.halfWidth * 0.4) };
  const reach = LONG_THROW.reach + LONG_THROW.reachK * (p.attrs.strength ?? 0);
  return dist2d(m.ball.pos, spot) <= reach ? spot : null;
}
// Beim Ansetzen einmal entschieden (m.setPiece.longPlan): weiter Einwurf oder kurz? Dann laufen Angreifer in den Strafraum
// (longThrowSpots) und der Werfer wartet, bis einer am Zielpunkt ist.
export function longThrowPlan(m, sp) {
  if (sp.longPlan !== undefined) return sp.longPlan;
  const taker = getPlayer(m, sp.takerId);
  const spot = taker ? longThrowTarget(m, taker) : null;
  sp.longPlan = spot && m.rng.chance(LONG_THROW.chance) ? spot : null;
  return sp.longPlan;
}
// Laufziele beim weiten Einwurf: Zielpunkt, langer Pfosten, Elfmeterpunkt (wie bei der Ecke).
export function longThrowSpots(m, team, spot) {
  const { pitch } = m;
  const s = attackDir(m, team);
  const gx = s * pitch.halfLength;
  const pd = pitch.penaltyDistance ?? Math.min(6, pitch.halfLength * 0.3);
  return [spot, { x: gx - s * 3, z: -spot.z * 0.4 }, { x: gx - s * pd, z: spot.z * 0.2 }];
}
export const longThrowReady = (m, p, spot) => m.players.some((q) => q.team === p.team && q.id !== p.id && q.role !== 'gk' && q.state === 'normal' && dist2d(q.pos, spot) <= LONG_THROW.mate);
// Freistoß-Varianten der KI in Tornähe, wenn eine Mauer steht (vom Nutzer gewünscht, 2026-11-14): direkt über die Mauer,
// kurz ablegen oder Flanke in den Strafraum. Zentral und nah wird eher geschossen, seitlich eher geflankt. Alle Anteile
// Spielwerte (keine belastbare Quelle zu Amateur-Freistößen gefunden). shotMax: Schussdistanz auf dem Großfeld, auf
// kleineren Feldern mit der Platzlänge kürzer; central: höchster Sinus des Winkels zur Tormitte, der noch als zentral gilt.
// wallH: Höhe über der Mauer (hergeleitet: Kopfhöhe um 1,8 m plus Sprung; gemessen blockte die Mauer bei 2,1 m die Hälfte der
// Schüsse, weil sie beim Schuss vorrückt); goalH: Höhe auf der Torlinie als Anteil der Torhöhe.
export const FREE_KICK = { shotMax: 27, central: 0.45, direct: 0.65, wideShot: 0.15, short: 0.2, shortMax: 12, wallH: 2.5, goalH: [0.6, 0.95] };
const FK_HALF = 1.5;
export function freeKickChoice(m, p, oppGoal) {
  const { ball, pitch, rng } = m;
  // Ansage von der Bank (Liveticker, touchline.js Punkt 36): gilt für diesen Freistoß.
  const plan = m.fkPlan?.[p.team];
  if (plan) {
    m.fkPlan[p.team] = null;
    const gw = pitch.goalHalfWidth;
    if (plan === 'direkt' && ball.pos.x * Math.sign(oppGoal.x) > FK_HALF) return { type: 'shoot', overWall: true, target: { x: oppGoal.x, z: (rng.chance(0.5) ? 1 : -1) * rng.range(gw * 0.4, gw * 0.85) }, power: 0.7, ttl: 0.5 };
    if (plan === 'kurz') {
      const mate = m.players.filter((t) => t.team === p.team && t !== p && t.role !== 'gk' && t.state === 'normal').sort((a, b) => dist2d(a.pos, ball.pos) - dist2d(b.pos, ball.pos))[0];
      if (mate) return { type: 'pass', targetId: mate.id, cone: -1, minDist: 0.5, ttl: 0.4, fkShort: true };
    }
    return { type: 'pass', lofted: 'cross', cone: -0.8, ttl: 0.4 };
  }
  const d = hypot(oppGoal.x - ball.pos.x, ball.pos.z);
  // Aus der eigenen Hälfte zählt ein Tor nicht (Hausregel, match.js onGoal: Stelle des Schützen, tests/halfway.test.js) – dann kein
  // direkter Freistoß. Auf kleinen Plätzen reicht die Mindestreichweite von 17 m sonst bis hinter die Mittellinie. Der Schütze steht
  // beim Schuss hinter dem Ball, daher FK_HALF Meter Abstand des Balls zur Mittellinie (Spielwert).
  const oppHalf = ball.pos.x * Math.sign(oppGoal.x) > FK_HALF;
  const central = Math.abs(ball.pos.z) / Math.max(d, 1) <= FREE_KICK.central;
  const inRange = oppHalf && d <= Math.max(17, FREE_KICK.shotMax * (pitch.halfLength / 52.5));
  const shotP = inRange ? (central ? FREE_KICK.direct : FREE_KICK.wideShot) : 0;
  const r = rng.next();
  if (r < shotP) {
    const gw = pitch.goalHalfWidth;
    const z = (rng.chance(0.5) ? 1 : -1) * rng.range(gw * 0.4, gw * 0.85);
    return { type: 'shoot', overWall: true, target: { x: oppGoal.x, z }, power: 0.7, ttl: 0.5 };
  }
  if (r < shotP + FREE_KICK.short) {
    const mate = m.players
      .filter((t) => t.team === p.team && t !== p && t.role !== 'gk' && t.state === 'normal' && dist2d(t.pos, ball.pos) <= FREE_KICK.shortMax)
      .sort((a, b) => dist2d(a.pos, ball.pos) - dist2d(b.pos, ball.pos))[0];
    if (mate) return { type: 'pass', targetId: mate.id, cone: -1, minDist: 0.5, ttl: 0.4, fkShort: true };
  }
  return { type: 'pass', lofted: 'cross', cone: -0.8, ttl: 0.4 };
}

export const THROWIN = { wait: 2.6, near: 9, free: 1.5, shortBack: 1.5, shortIn: 5, lineAhead: 8, lineIn: 2.5 };
export function throwInOffers(m, team, players) {
  const { pitch, ball } = m;
  const s = attackDir(m, team);
  const inward = -Math.sign(ball.pos.z) || 1;
  const k = clamp(pitch.halfLength / 35, 0.7, 1.3);
  const spots = [
    clampToPitch(pitch, ball.pos.x - s * THROWIN.shortBack * k, ball.pos.z + inward * THROWIN.shortIn * k, 0.5),
    clampToPitch(pitch, ball.pos.x + s * THROWIN.lineAhead * k, ball.pos.z + inward * THROWIN.lineIn * k, 0.5),
  ];
  const out = new Map();
  const free = players.filter((p) => p.role !== 'gk' && p.state === 'normal' && p.id !== m.setPiece?.takerId);
  for (const spot of spots) {
    const p = free.filter((q) => !out.has(q.id)).sort((a, b) => dist2d(a.pos, spot) - dist2d(b.pos, spot))[0];
    if (p) out.set(p.id, spot);
  }
  return out;
}
// Steht ein Mitspieler frei in Wurfweite?
export function throwInTarget(m, p) {
  return m.players.some((q) => q.team === p.team && q.id !== p.id && q.role !== 'gk' && q.state === 'normal' && dist2d(q.pos, p.pos) <= THROWIN.near && !m.players.some((o) => o.team !== p.team && dist2d(o.pos, q.pos) < THROWIN.free));
}

// Einlaufen bei Ecken: Startpunkt CORNER_RUN.back Meter vor dem Zielplatz (Richtung Spielfeldmitte), auf dem Großfeld mehr
// (Spielwerte; in echten Ecken laufen die Angreifer aus dem Rückraum in die Zonen, statt dort zu warten).
export const CORNER_RUN = { back: 3, window: 2.5 };
export function cornerStart(m, team, spot) {
  const k = Math.max(1, m.pitch.halfLength / 35);
  return { x: spot.x - attackDir(m, team) * CORNER_RUN.back * k, z: spot.z * 0.85 };
}
export function cornerSpots(m, team) {
  const { pitch, ball } = m;
  const s = attackDir(m, team);
  const gx = s * pitch.halfLength;
  const side = Math.sign(ball.pos.z) || 1;
  const gw = pitch.goalHalfWidth;
  if (cornerOn(m, 'place')) return cornerPoints(m, team, side, CORNER_SET.runs); // Ecken wie echt (cornerset.js)
  // Auf dem Großfeld (Strafraum 16,5 m tief, Elfmeterpunkt 11 m) liegen die Laufziele weiter draußen als auf dem Kleinfeld.
  const k = Math.max(1, pitch.halfLength / 35);
  const pd = pitch.penaltyDistance ?? Math.min(6, pitch.halfLength * 0.3);
  return [
    { x: gx - s * 2 * k, z: side * gw * 1.1 }, // erster Pfosten
    { x: gx - s * 3.5 * k, z: -side * gw * 1.3 }, // langer Pfosten
    { x: gx - s * pd, z: 0 }, // Elfmeterpunkt
    { x: gx - s * (pd + 3), z: -side * 1.5 }, // Strafraumkante
  ];
}
