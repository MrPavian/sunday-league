// Taktik-Kern (ROADMAP 63, Schritt 4, docs/TAKTIK-KERN-05-KERN.md): Verhalten je Spielphase (sim/phases.js). Schalter TACTIC_CORE,
// aus = Spiel wie ohne Kern. Großfeld zuerst (minFormat). Jeder Teil hat einen eigenen Schalter und wird einzeln gemessen
// (Nutzerentscheid 2026-12-21 „Beides als Teile nacheinander messen“). An seit 2026-12-24 mit block, aerial, stay (Nutzerentscheid,
// Messung Abschnitte 9–12).
//
// Teil A1 block – kompakter Block gegen den Ball. Diagnose (TAKTIK-KERN-05 Abschnitt 1): Ohne Stürmer ist der Block 17,6–19,2 m
//   lang, mit ihnen 41–44 m – die Stürmer lauern 27–38 m vor dem eigenen Mittelfeld an der gegnerischen Kette. In den geordneten
//   Phasen hoch/mittel/tief stehen die Stürmer höchstens gap m vor der Höhe des eigenen Mittelfelds (gap hergeleitet: Bezug
//   Mittelfeldblock WM 2022 ~28 m Länge minus ~18 m Block ohne Stürmer). keep: so viele Stürmer bleiben je Grundspielweise vorn
//   (Spielwerte; derzeit keine: mit einer Spitze bei Konter gewann Konter gegen alle Spielweisen, +0,51 Tore je Spiel, ohne +0,18).
//   retreat – Messung A1: Die Stürmer laufen mit 5 m/s zurück, sind aber zu Beginn des geordneten Blocks (6 s nach dem Ballverlust)
//   noch 18–24 m vor ihrem Platz. Mit retreat gilt die Grenze schon im Umschalten gegen den Ball für Stürmer, die weiter als near m
//   vom Ball weg sind (wer näher ist, presst nach). Spielwert near = 8 m wie phases-Messung Gegenpressing.
//   front – Spielweisen, deren Stürmer vorn bleiben, solange der Gegner hinten aufbaut (Phase hoch, Umschalten): Offensiv und Pressing
//   stören dort; im Mittelfeld- und tiefen Block arbeiten auch sie mit (Abschnitt 9).
//
// Teil A2 press – Pressing nach Spielweise und Auslöser. Diagnose (TAKTIK-KERN-05 Abschnitt 3): 47 % der Pässe fallen mit Gegner
//   < 2,2 m, weil der Jäger (ai/team.js) jeden Ballführenden anläuft. Mit press stellt der Jäger in den geordneten Phasen hoch/mittel/tief
//   nur (gap m torseitig, block.js BLOCK.gap), solange der Ball vor der Pressinglinie line der Spielweise liegt (Anteil der halben
//   Länge aus Sicht des Verteidigers: 1 = überall, 0 = eigene Hälfte, −1/3 = eigenes Drittel; Spielwerte nach Zielbild: Pressing
//   überall, Offensiv hoher Block, Mittelfeldblock, Konter/Mauern tiefer Block) – außer bei Auslösern (Seitenlinie side, Rücken zum
//   Tor turned, verunglückte Annahme touch binnen touchT s; Recherche TAKTIK-KERN-02 Abschnitt 3).
//   counter – nach einem Ballverlust setzt der Jäger nur so viele Sekunden nach, dann gilt dieselbe Regel (vorher: das ganze
//   Umschalten, 6 s, in jeder Spielweise). Spielwerte, docs/TAKTIK-KERN-20-PRESSING.md.
//
// Teil C1 aerial – Kopfballduell beim langen Ball. Diagnose (TAKTIK-KERN-05 Abschnitt 2d): 56 % der langen Bälle aus der eigenen Hälfte
//   nimmt der Angreifer sauber an, meist ein Stürmer 11,6 m vor der letzten Linie, nächster Verteidiger 7,2 m entfernt; das Kopfball-
//   duell gab es bisher nur bei Flanken (ai/team.js). Mit aerial geht bei jedem hohen Pass des Gegners (keine Flanke) der eigene
//   Feldspieler zum Treffpunkt, der ihm am nächsten ist (alle Feldspieler, nicht nur die ballnahen – beim Abspiel stehen die beim
//   Passgeber). Überall auf dem Feld.
// Teil C2 step – Herausrücken. ai/team.js holdLine setzt alle Verteidiger mit Zone/Deckung auf eine gemeinsame Linie – auch den, der
//   einen Stürmer deckt, der sich 11,6 m vor die Kette fallen lässt (Abschnitt 2d). Mit step bleibt der eine Verteidiger, dessen
//   Deckungsziel min…max m vor der Linie der übrigen liegt, bei seinem Mann (höchstens einer, mindestens zwei bleiben in der Kette).
//   Spielwerte.
// Teil C3 squeeze – Kette rückt zum Mittelfeld auf. Im hohen Block steht die Abwehr 37,6 m vor dem eigenen Tor, das Mittelfeld 58,1 m
//   (Abstand 20,5 m; mittel/tief ~10 m) – dort nimmt der Stürmer den langen Ball an. Mit squeeze steht die Kette in den Phasen
//   hoch/mittel/tief höchstens gap m hinter dem Mittel der eigenen Mittelfeldspieler (hergeleitet: Mittelfeldblock ~28 m über drei
//   Reihen), nie vor dem Ball (holdLine wie bisher).
// Teil C4 stay – Kette bleibt nach Ballverlust zusammen. Diagnose (TAKTIK-KERN-05 Abschnitt 10): Die Laufziele der Kette liegen auf
//   einer Linie, aber oft geht ein Verteidiger zum Ball oder sichert ihn ab, während die übrigen ~20 m dahinter stehen (18 m Lücke).
//   Mit stay geht in den ersten Sekunden nach dem Ballverlust (Phase umschaltenGegen, Ball nicht vor dem eigenen Tor) das Mittelfeld
//   zuerst: Ein Verteidiger wird nur Jäger oder Absicherer, wenn er k m näher ist als jeder andere. Spielwert.
//   In allen Phasen angewandt fielen nur noch 2,2–2,3 statt 2,7 Tore je Spiel – daher nur nach Ballverlust.
//
// Teil B1 secure – Ballsicherung im Aufbau. Diagnose (TAKTIK-KERN-05 Abschnitt 3): 1,88 Pässe und 6,2 s je Ballbesitz (Opta: 2,84–5,12
//   Pässe, ~9,6 s); 409 von 659 Verlusten ohne Abspiel – der Ballführende hält 1,4 s, der Gegner kommt von 4,6 auf 2,9 m heran, 3,1
//   Mitspieler sind frei. Mit secure in den Phasen phases (eigener Ballbesitz): Kommt ein Gegner heran (ai/decide.js pressComing),
//   entscheidet der Ballführende sofort (Bedenkzeit quick s); bedrängt spielt er mit Chance k (je Grundspielweise, Spielwerte) den
//   sicheren freien Mitspieler an (possess.js safeOption). Das letzte Drittel bleibt frei (Dribbling, Abschluss). Frühere Versuche
//   über das ganze Feld (BLOCK.release, PRESS_RESIST) kosteten Tore nach Ballgewinn – daher nur im Aufbau.
//   Eingeschaltet am 2026-12-25 mit actions.js PASS_FLAT (TAKTIK-KERN-13); ohne die Phase umschalten, dort kostete sie Schüsse.
//   strict (B2): Abgefangene „sichere“ Pässe hatten den nächsten Gegner 3,6 m am Empfänger und 1,6 m am Passweg (angekommene 7,7 / 3,2 m)
//   – possess.js safeOption verlangt nur 2,5 / 1,3 m. Mit strict zählt als sicher, wer min…reach m entfernt ist, keinen Gegner binnen
//   free m hat und dessen Passweg das Abfangmodell (actions.js passRisk: Reaktion, Laufweg, Balltempo) mit höchstens risk bewertet;
//   in der eigenen Hälfte auch der Torwart. Gewählt wird der am weitesten vorn stehende. Spielwerte.
import { clamp, dist2d } from '../core/math.js';
import { passRisk } from './actions.js';
import { attackDir as dirOf } from './players.js';
import { phaseOf } from './phases.js';

export const TACTIC_CORE = { on: true, minFormat: 11, block: { on: true, gap: 10, keep: {}, retreat: true, near: 8, front: { offensiv: true, pressing: true, positionsspiel: true } },
  press: { on: true, line: { pressing: 1, offensiv: 1 / 3, ausgewogen: 0, kurzpass: 0, fluegel: 0, konter: -1 / 3, mauern: -1 / 3, gegenpressing: 0, zielspieler: 0, positionsspiel: 1 / 3 }, side: 0.8, turned: true, touch: true, touchT: 0.6,
    counter: { pressing: 6, offensiv: 4, kurzpass: 4, ausgewogen: 3, fluegel: 3, konter: 1, mauern: 0, gegenpressing: 6, zielspieler: 3, positionsspiel: 5 } },
  aerial: { on: true },
  stay: { on: true, k: 8 },
  step: { on: false, min: 4, max: 18 },
  squeeze: { on: false, gap: 12 },
  secure: { on: true, phases: ['aufbau', 'vorwaerts'], quick: 0.15, strict: false, risk: 0.25, free: 4, min: 4, reach: 25, k: { kurzpass: 1, ausgewogen: 0.7, fluegel: 0.7, offensiv: 0.7, pressing: 0.7, konter: 0.4, mauern: 0.4, gegenpressing: 0.7, zielspieler: 0.4, positionsspiel: 1 } } };

const BLOCK_PHASES = new Set(['hoch', 'mittel', 'tief']);
export const coreOn = (m) => TACTIC_CORE.on && (m.pitch.format ?? 5) >= TACTIC_CORE.minFormat;

// Darf dieser Stürmer vorn bleiben? Die keep Stürmer mit der höchsten Systemposition (bei Gleichstand der erste in der Liste).
function keptUp(m, p) {
  const n = TACTIC_CORE.block.keep[m.plan?.[p.team]?.style] ?? 0;
  if (n <= 0) return false;
  const fw = m.players.filter((q) => q.team === p.team && q.role === 'fwd');
  fw.sort((a, b) => (b.formationEntry?.x ?? 0) - (a.formationEntry?.x ?? 0));
  return fw.indexOf(p) < n;
}

// Obergrenze für u (Anteil der halben Länge in Spielrichtung) eines Stürmers gegen den Ball, oder null.
// midU: Ankerhöhe des eigenen Mittelfelds (gleiche Formel wie der Spieler, aus support.js anchor).
export function blockCapU(m, p, midU) {
  if (!coreOn(m) || !TACTIC_CORE.block.on || p.role !== 'fwd' || midU == null) return null;
  const ph = phaseOf(m, p.team);
  const front = TACTIC_CORE.block.front[m.plan?.[p.team]?.style];
  if (front && ph === 'hoch') return null;
  const on = BLOCK_PHASES.has(ph) || (!front && TACTIC_CORE.block.retreat && ph === 'umschaltenGegen' && dist2d(p.pos, m.ball.pos) > TACTIC_CORE.block.near);
  if (!on || keptUp(m, p)) return null;
  return midU + TACTIC_CORE.block.gap / m.pitch.halfLength;
}

// Ballsicherung (B1): Chance, mit der der Ballführende bedrängt sicher abspielt, oder 0.
export function secureK(m, p) {
  if (!coreOn(m) || !TACTIC_CORE.secure.on) return 0;
  if (!TACTIC_CORE.secure.phases.includes(phaseOf(m, p.team))) return 0;
  return TACTIC_CORE.secure.k[m.plan?.[p.team]?.style] ?? 0.7;
}

// Pressing (A2): Stellt der Jäger von team nur (true), statt den Ballführenden c anzugehen?
export function coreHold(m, team, c) {
  if (!coreOn(m) || !TACTIC_CORE.press.on) return false;
  const P = TACTIC_CORE.press, { pitch, ball } = m, style = m.plan?.[team]?.style, ph = phaseOf(m, team);
  // Nach dem Ballverlust erst nachsetzen (counter s je Spielweise), dann zurückfallen und stellen.
  if (!BLOCK_PHASES.has(ph) && !(ph === 'umschaltenGegen' && m.time - m.log.cur.start >= (P.counter[style] ?? 3))) return false;
  const line = P.line[style] ?? 0;
  const adv = (ball.pos.x * dirOf(m, team)) / pitch.halfLength;
  if (adv < line) return false;
  if (P.side && Math.abs(c.pos.z) > pitch.halfWidth * P.side) return false;
  if (P.turned && c.facing && c.facing.x * dirOf(m, c.team) < -0.3) return false;
  if (P.touch && c.badTouchAt != null && m.time - c.badTouchAt < P.touchT) return false;
  return true;
}

// Kopfballduell beim langen Ball (C1): gilt für team gerade?
export const aerialOn = (m, team) => coreOn(m) && TACTIC_CORE.aerial.on && !!m.pass && !m.pass.cross && m.pass.team !== team;

// Mittelfeld zuerst zum Ball nach Ballverlust (C4): gilt für team gerade?
export const stayOn = (m, team) => coreOn(m) && TACTIC_CORE.stay.on && phaseOf(m, team) === 'umschaltenGegen';

// Herausrücken (C2): gilt gerade?
export const stepOn = (m) => coreOn(m) && TACTIC_CORE.step.on;

// Aufrücken der Kette (C3): Mindesthöhe der Linie in Spielrichtung (m, x · s) oder null.
export function squeezeLine(m, team, s) {
  if (!coreOn(m) || !TACTIC_CORE.squeeze.on || !BLOCK_PHASES.has(phaseOf(m, team))) return null;
  let x = 0, n = 0;
  for (const q of m.players) if (q.team === team && q.role === 'mid') (x += q.pos.x * s), n++;
  return n ? x / n - TACTIC_CORE.squeeze.gap : null;
}

// Sichere Anspielstation für die Ballsicherung (B2 strict), oder null.
export function coreSafeOption(m, p) {
  const S = TACTIC_CORE.secure, s = dirOf(m, p.team), own = p.pos.x * s < 0;
  let best = null, bx = -Infinity;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.state !== 'normal' || (t.role === 'gk' && !own)) continue;
    const d = dist2d(t.pos, p.pos);
    if (d < S.min || d > S.reach) continue;
    if (m.players.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, t.pos) < S.free)) continue;
    if (passRisk(m, p, t.pos, clamp(3.5 + d * 0.75, 5.5, 16)) > S.risk) continue;
    const ahead = (t.pos.x - p.pos.x) * s - (t.role === 'gk' ? 30 : 0); // der Torwart nur, wenn sonst keiner frei ist
    if (ahead > bx) (bx = ahead), (best = t);
  }
  return best;
}
