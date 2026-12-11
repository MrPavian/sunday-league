// Läufe und Abseitslinie (FIS 2.0 Schritt 8b, docs/FIS-2.0-10-LAEUFE.md). Schalter RUNS (an; aus = wie vor Schritt 8b).
// Diagnose (Großfeld, 240 Spiele): 78 % der Abseitsstellungen sind Pässe direkt auf den Abseitsstehenden (die Abseitserkennung
// OFFSIDE_SENSE gab es nur beim Steilpass), 36 % standen schon ≥ 2 s hinter der Linie (Freilaufen wählte Punkte bis 5 m vor dem
// Ankerpunkt, über die Linie hinaus). Teilschalter:
//   hold  – Freilaufen (ai/support.js supportSpot): Kandidatenpunkte nicht hinter die Abseitslinie; wer drüber steht, sucht sofort neu.
//   back  – Wer im Ballbesitz im Abseits steht, läuft zügig (Sprint) zurück, statt zu traben.
//   sense – Passwahl (options.js): Der Passgeber erkennt eine klare Abseitsstellung mit Chance see und spielt dort nicht hin
//           (wie OFFSIDE_SENSE beim Steilpass, gleicher Spielwert).
import { LEVEL_TOL } from './offside.js';
import { attackDir, clampToPitch, getPlayer } from './players.js';
import { dist2d } from '../core/math.js';
import { cap1, vs } from './skill.js';
import { MIND, mindOf } from './mind.js';
import { SPRINT, hasProfile } from './profiles.js';

// Eingeschaltet (Nutzerentscheid 2026-12-04: alle drei; Abseitszahl unter dem Zielband steht auf der ROADMAP).
export const RUNS = { on: true, hold: true, back: true, sense: true, see: 0.85 };

// Abseitslinie für team (in Angriffsrichtung, x · s): vorletzter Gegner, Ball, Mittellinie – wie offside.js. list – wahrgenommene
// Spieler oder alle.
export function offsideLineX(m, team, list = m.players) {
  const s = attackDir(m, team);
  let a = -Infinity, b = -Infinity; // größter, zweitgrößter
  for (const o of list) {
    if (o.team === team) continue;
    const x = o.pos.x * s;
    if (x > a) (b = a), (a = x);
    else if (x > b) b = x;
  }
  return Math.max(b === -Infinity ? m.pitch.halfLength : b, m.ball.pos.x * s, 0);
}

// Steht q jetzt im Abseits (aus Sicht seines Teams)?
export function offsideNow(m, q, list = m.players) {
  return !!m.pitch.offside && q.pos.x * attackDir(m, q.team) > offsideLineX(m, q.team, list) + LEVEL_TOL;
}

// Timing und Fehler an der Abseitslinie (FIS 2.0 Schritt 11, docs/FIS-2.0-16-TIMING.md). Schalter RUN_TIMING, aus = wie vorher
// (bitgleich). Diagnose (Schritt 10): Der Stürmer steht fehlerfrei vor der Linie (hold), der Passgeber erkennt Abseits mit festen 85 %
// (sense, OFFSIDE_SENSE) – so bleiben etwa 2 Abseits je Spiel auf dem Großfeld (Ziel aus I23: 4–5). Teilschalter (je einzeln messen):
//   misjudge – Der Stürmer schätzt die Linie falsch: Bei jeder neuen Platzwahl ein Fehler gauss · mis · (1,2 − Qualität) Meter
//              (+ = zu weit vorn); danach richten sich Freilaufen (hold) und der Ankerpunkt.
//   see      – Der Passgeber erkennt Abseits je nach Qualität: Chance see − seeK · (1 − Qualität) statt fest see.
//   depth    – Lauf in die Tiefe: Steht ein Stürmer höchstens near Meter vor der Linie und hat ein Mitspieler den Ball (mindestens
//              gap Meter hinter der Linie), startet er mit Chance chance einen Lauf hinter die Kette – geplant lead s vor dem Abspiel,
//              gestreut um jitter · (1,2 − Qualität) s. Wer zu früh startet, steht beim Pass im Abseits; höchstens einmal je every s.
// Qualität: Stürmer Technik (mit MIND-Schicht Antizipation), Passgeber Passen (mit MIND Übersicht), je 0…1. Alle Werte Spielwerte.
// Eingeschaltet (Nutzerentscheid 2026-12-05: alle drei Teile, „1 ja 2 ja 3 ja“).
// depth.chance 0,5 → 0,35 (Nutzerentscheid 2026-12-06): Abseits Großfeld 5,7 → 5,0 je Spiel (Zielband 4–5), Tore gleich (60 Spiele).
export const RUN_TIMING = { on: true, misjudge: true, mis: 1.5, see: true, seeK: 0.4, depth: true, near: 3, gap: 8, chance: 0.35, lead: 0.15, jitter: 0.5, every: 3, run: 8, time: 1.5 };
const runQ = (m, p) => (MIND.on ? mindOf(p, 'anticipation') : cap1(vs(m, p, 'technique')));
const passQ = (m, p) => (MIND.on ? mindOf(p, 'vision') : cap1(vs(m, p, 'passing')));
// Neue Einschätzung der Linie (bei jeder neuen Platzwahl).
export function rollLineErr(m, p) {
  if (RUN_TIMING.on && RUN_TIMING.misjudge && m.pitch.offside) p.lineErr = m.rng.gauss() * RUN_TIMING.mis * (1.2 - runQ(m, p));
}
export const lineErr = (p) => (RUN_TIMING.on && RUN_TIMING.misjudge ? p.lineErr ?? 0 : 0);
// Steht q nach eigener Einschätzung im Abseits? (Schalter aus: offsideNow)
export const offsideSelf = (m, q) => (RUN_TIMING.on && RUN_TIMING.misjudge ? !!m.pitch.offside && q.pos.x * attackDir(m, q.team) > offsideLineX(m, q.team) + LEVEL_TOL + lineErr(q) : offsideNow(m, q));
// Chance, dass Passgeber p eine Abseitsstellung erkennt (base = RUNS.see oder OFFSIDE_SENSE.see).
export const seeChance = (m, p, base) => (RUN_TIMING.on && RUN_TIMING.see ? Math.max(0, base - RUN_TIMING.seeK * (1 - passQ(m, p))) : base);
// Lauf in die Tiefe: Zielpunkt (box: als Lauf gesprintet) oder null.
export function depthRun(m, p) {
  if (!RUN_TIMING.on || !RUN_TIMING.depth || !m.pitch.offside || p.role !== 'fwd') return null;
  const s = attackDir(m, p.team), line = offsideLineX(m, p.team);
  const c = getPlayer(m, m.chasers[p.team]);
  const onBall = c && c !== p && !m.ball.holder && dist2d(c.pos, m.ball.pos) < 1.3;
  if (p.depth && (m.time > p.depth.until || m.lastTouchTeam !== p.team)) p.depth = null;
  if (!p.depth) {
    if (!onBall || c.pending || m.time < (p.depthNext ?? -9)) return null;
    const px = p.pos.x * s;
    if (px > line + LEVEL_TOL || line - px > RUN_TIMING.near || line - c.pos.x * s < RUN_TIMING.gap) return null;
    p.depthNext = m.time + RUN_TIMING.every;
    if (!m.rng.chance(Math.min(1, RUN_TIMING.chance * (SPRINT.on && hasProfile(p, 'sprinter') ? SPRINT.run : 1)))) return null; // Sprinter öfter (profiles.js SPRINT)
    const at = m.time + Math.max(0, c.decideTimer) - RUN_TIMING.lead + m.rng.gauss() * RUN_TIMING.jitter * (1.2 - runQ(m, p));
    p.depth = { at, until: Math.max(at, m.time) + RUN_TIMING.time, x: line + RUN_TIMING.run };
  }
  if (m.time < p.depth.at) return null;
  return { ...clampToPitch(m.pitch, Math.min(p.depth.x, m.pitch.halfLength - 4) * s, p.pos.z, 1), box: true };
}
