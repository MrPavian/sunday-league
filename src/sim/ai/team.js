// KI der Mannschaft (heute updateTactics): Jäger, Absicherer, zweiter Presser, Zonendeckung, Abwehrlinie, Lenken.
// Aus sim/ai.js verschoben (FIS 2.0 Schritt 3, docs/FIS-2.0-01-ARCHITEKTUR.md 2.1), Code unverändert.
import { hunt, NEW_STYLES, secondBall, targetMan } from '../newstyles.js';
import { BOX_PLAY, boxOn, dropX, laneSpot } from '../boxplay.js';
import { BONUS_SIM, hasBonus } from '../bonus.js';
import { clamp, dist2d, norm } from '../../core/math.js';
import { ballSpeed } from '../ball.js';
import { attackDir, clampToPitch, getPlayer } from '../players.js';
import { heeds } from '../coach.js';
import { keeperBox } from '../actions.js';
import { commitment, styleOf } from '../plan.js';
import { comboRun, considerCombo } from '../combos.js';
import { ROLE_PLAY } from '../roleplay.js';
import { MIND, MIND_FX, mindOf, mindWeak } from '../mind.js';
import { CAUGHT_TIME, keeperZone } from './common.js';
import { ANTICIPATE, BOX_ATTACK, LOOSE_ACTIONS, anchor, boxGap, incomingPass, lurking, overlap, reachSpot, receiveSpot, supportSpot } from './support.js';
import { CORNER_SET, cornerOn } from '../cornerset.js';
import { CORNER_RUN, cornerSpots, cornerStart, longThrowPlan, longThrowSpots, throwInOffers } from './setplays.js';
import { CROSS_MARK_GAP } from './keeper.js';
import { INTENT, applyIntentDefence, updateIntent } from '../intent.js';
import { PERCEPTION, recordPositions } from '../perception.js';
import { cap1, vs } from '../skill.js';
import { INTERCEPT, LUNG, PRESSER, hasProfile } from '../profiles.js';
import { HIPRESS, highPress } from '../hipress.js';
import { mfatPull } from '../mentalfatigue.js';
import { TACTIC_CORE, aerialOn, squeezeLine, stayOn, stepOn } from '../tacticcore.js';
import { WING_REBUILD, wingFullbackUp } from '../wing.js';
import { MAN_MARK, manMark } from '../manmark.js';
import { READ_OPP, readOpp } from '../readopp.js';
import { watchStar } from '../tasks.js';

// Mannschaftsteile (Gameplay 2.0, Punkt 25). LINES: Die Abwehrkette hält eine gemeinsame Linie (nur mit Abseits, pitch.offside) –
// Höhe = Mittel ihrer Zonen, aber hinter dem Ball: gapPressed Meter, wenn der Ballführende unter Druck ist (ein eigener Spieler
// näher als pressDist), sonst gapFree (ungestört mit Blick nach vorn: Linie fällt). Nach einem Rückpass des Gegners rückt sie
// step Meter auf (für stepTime s). Im eigenen Drittel (deep, Anteil der halben Länge) wird normal gedeckt.
// Pressing-Auslöser (Rückpass, verspringende Annahme, Seitenlinie: zweiter und dritter Mann drauf) wurden gebaut und gemessen
// (2026-11-20, 60 Spiele je Platz): Ballgewinne in der gegnerischen Hälfte unverändert (Rasenplatz 15,5 / 15,5) – wieder entfernt.
// Vorausschauendes Nachrücken (#19 Punkt 1, 2026-12-16): Das Mittelfeld richtet sein Laufziel im Ballbesitz nicht nach dem Ball von jetzt,
// sondern nach dem Ball in t Sekunden – beim eigenen Pass nach dem Adressaten, beim Führen nach dem Tempo des Ballführenden (nur nach vorn,
// höchstens max Meter). Gemessen standen Mittelfeldspieler beim Eintritt ins Angriffsdrittel 12 m (Großfeld) hinter dem Ball, obwohl ihr
// Ziel davor lag. Spielwerte. Aus = wie vorher.
export const PUSH_AHEAD = { on: true, t: 1.5, max: 10 };
// Block rückt auf (#19 Punkt 2, 2026-12-17): Im geordneten Ballbesitz (seit after s) steht die Abwehr up Meter weiter vorn als sonst
// (Laufziel und Absicherung hinter dem Ball, unten). Gemessen stand der letzte Verteidiger bei Ball in der gegnerischen Hälfte 31 m (Großfeld) hinter
// dem Ball, Mannschaftslänge 42 m. Spielwerte. Aus = wie vorher.
export const BLOCK_UP = { on: false, after: 4, up: 6 };
export const LINES = { on: true, gapPressed: 2, gapFree: 7, pressDist: 3.5, step: 3, stepTime: 1.5, deep: 0.45 };

// Grunddruck nach Stil und Zone (FIS 2.0 Schritt 8e, docs/FIS-2.0-13-GRUNDDRUCK.md). Schalter PRESS_BASE, aus = wie vorher (bitgleich).
// Diagnose: Der Jäger läuft heute in jedem Stil und überall bis auf 0,35 m an den Ballführenden; 68–78 % der gezielten Pässe fallen
// mit einem Gegner unter 2 m (Serie A, StatsBomb-Daten: etwa 10,5 % unter Druck). So ist jeder bedrängt, und Pressing kann keinen
// Unterschied mehr machen. Mit Schalter: Führt ein Gegner den Ball außerhalb der eigenen Pressingzone, stellt der Jäger nur –
// er bleibt hold Meter torseitig vor dem Ball und geht erst drauf, wenn der Ballführende auf ihn zukommt (Zweikampf ab 2,2 m wie
// bisher). Pressingzone (Anteil der halben Länge, Ballposition aus Sicht des Verteidigers, + = gegnerische Hälfte):
//   hohes Pressing (pressZone 'high' oder Stil mit press ohne Zone): überall
//   mittleres Pressing (pressZone 'mid'): Ball unter mid
//   sonst (kein Pressing): Ball unter block
// flight: auch schon beim Pass des Gegners auf Abstand zum Adressaten gehen, wenn der ihn vor dem Jäger erreicht.
// hold, mid, block sind Spielwerte (mid = 1/3 wie pressHere unten).
export const PRESS_BASE = { on: false, hold: 3, mid: 1 / 3, block: 0, flight: false };
// Pressingspezialist (profiles.js PRESSER): geht er jetzt von sich aus drauf? Ball vor zone, er nah genug und noch bei Kraft.
const presserGo = (m, p, ball, s, pitch) => hasProfile(p, 'presser') && (ball.pos.x * s) / pitch.halfLength > PRESSER.zone && p.stamina > PRESSER.minSt && dist2d(p.pos, ball.pos) < PRESSER.solo;

export function pressEngage(m, team) {
  const st = styleOf(m, team);
  if (st.pressZone === 'high' || (st.press && !st.pressZone)) return true;
  const adv = (m.ball.pos.x * attackDir(m, team)) / m.pitch.halfLength;
  return adv < (st.pressZone === 'mid' ? PRESS_BASE.mid : PRESS_BASE.block);
}

// Abseitsfalle (FIS 2.0 Schritt 10, docs/FIS-2.0-15-ABSEITSFALLE.md). Schalter LINE_TRAP, aus = wie vorher (bitgleich).
// Diagnose: Die Kette rückt nur nach einem Rückpass auf (LINES.step) – daraus entsteht praktisch nie ein Abseits; auf dem Großfeld
// bleiben etwa 1,9 Abseits je Spiel (Ziel aus I23: 4–5). Mit Schalter: Steht ein Angreifer höchstens near Meter vor der Kette und
// spielt der Ballführende gleich ab (Pass angesetzt oder Bedenkzeit unter read s), rückt die Kette mit Chance chance auf
// (LINES.step Meter für LINES.stepTime s; höchstens einmal je every s). Die Falle darf scheitern: Jeder Verteidiger reagiert mit
// Verzögerung lag · (1,2 − Zweikampf) · Zufall 0,5…1,5 s; wer zu spät kommt, hebt das Abseits auf. Alle Werte sind Spielwerte.
// Eingeschaltet (Nutzerentscheid 2026-12-05, zusammen mit RUN_TIMING).
// Antizipation (Unterschalter antic, FIS 2.0 Schritt 12, docs/FIS-2.0-17-ANTIZIPATION.md; aus = wie vorher, bitgleich): Diagnose
// Schritt 10/11 – die Falle löst erst kurz vor dem Pass aus (im Mittel 0,55 s davor); aus dem Stand kommt die Kette in der Zeit
// kaum 1 m heraus, und der langsamste Verteidiger hält alle onside (3 % der Fallen gelingen). Mit antic liest die Kette die Lage
// früher: Sie rückt schon heraus, wenn der Gegner den Ball kontrolliert (ohne read-Bedingung) oder ein Pass zu ihm unterwegs ist,
// und jeder Verteidiger reagiert schneller, je besser er ist: Verzögerung · (1 − antQ · Qualität). Qualität: Zweikampf, mit
// MIND-Schicht Antizipation (0…1). antQ ist ein Spielwert.
export const LINE_TRAP = { on: true, chance: 0.5, near: 2, read: 0.35, every: 3, lag: 0.5, flat: 3, antic: false, antQ: 0.6 };
// Reaktion der Angreifer auf die Linie (FIS 2.0 Folgeauftrag 5, Nutzerentscheid 2026-12-14 „Angreifer-Reaktion verzögern“). Schalter
// LINE_SEEN, aus = wie vorher. Diagnose (Großfeld, 120 Spiele, press:hoch): mit/ohne Falle gleiche Pässe in die Tiefe (19,3/18,4),
// Durchbrüche (7,6/7,6), Abseits (4,3/4,3), Gegner-xG (1,05/1,10); auch früher auslösen (read 0,8), weniger Verzögerung (lag 0,15),
// größerer Schritt (5 m) ohne Wirkung. Die Angreifer richten sich nach m.defLine, der Linie in genau diesem Schritt – sie gehen mit
// dem Herausrücken sofort zurück. Mit Schalter sehen sie die tiefste Linie der letzten react Sekunden (Reaktionszeit, Spielwert;
// einfache visuelle Reaktionszeit etwa 0,2 s, dazu Umdrehen/Schulterblick). Das Abseits selbst wird weiter nach den echten
// Positionen gepfiffen (offside.js).
// Gemessen (Großfeld, 120 Spiele): Abseits des Gegners ohne Befehl 2,5 → 2,9, press:hoch 4,3 → 5,1; Pässe in die Tiefe,
// Durchbrüche und Gegner-xG im Rauschen; die Falle bleibt auch damit ohne eigene Wirkung (mit/ohne Falle gleich). An seit
// 2026-12-14 (Nutzerentscheid). Nur Plätze mit Abseits.
export const LINE_SEEN = { on: true, react: 0.5 };
const defQ = (m, p) => (MIND.on ? mindOf(p, 'anticipation') : cap1(vs(m, p, 'tackling')));
function lineTrap(m, team, s) {
  if (!LINE_TRAP.on || !LINES.on || !m.pitch.offside) return;
  const tr = (m.lineTrap ??= [{ at: -9, next: -9, lag: {} }, { at: -9, next: -9, lag: {} }])[team];
  if (m.time < tr.next || m.lineStep?.[team] > m.time) return;
  const { ball } = m;
  if (ball.pos.x * s < -m.pitch.halfLength * LINES.deep) return; // vor dem eigenen Tor wird gedeckt (holdLine)
  let c = getPlayer(m, m.chasers[1 - team]);
  if (LINE_TRAP.antic) {
    // Antizipation: Pass des Gegners unterwegs – der Adressat ist der nächste Ballführende.
    const fl = m.pass?.team === 1 - team && !ball.holder ? getPlayer(m, m.pass.targetId) : null;
    if (fl && dist2d(fl.pos, ball.pos) > 1.3) c = fl;
    else if (!c || ball.holder || dist2d(c.pos, ball.pos) > 1.3) return;
  } else if (!c || ball.holder || dist2d(c.pos, ball.pos) > 1.3 || !(c.pending?.type === 'pass' || c.decideTimer < LINE_TRAP.read)) return;
  const defs = m.players.filter((p) => p.team === team && p.role === 'def' && p.state === 'normal');
  if (defs.length < 2) return;
  const L = Math.min(...defs.map((p) => p.pos.x * s));
  // Nur aus einer stehenden Kette: auf einer Linie (höchstens flat m tief gestaffelt), nicht gerade auf dem Rückweg.
  if (Math.max(...defs.map((p) => p.pos.x * s)) - L > LINE_TRAP.flat || defs.some((p) => p.vel.x * s < -2)) return;
  if (!m.players.some((o) => o.team !== team && o.role !== 'gk' && o !== c && o.pos.x * s >= L - 0.3 && o.pos.x * s - L < LINE_TRAP.near)) return;
  tr.next = m.time + LINE_TRAP.every;
  if (!m.rng.chance(LINE_TRAP.chance)) return;
  tr.at = m.time;
  tr.lag = {};
  for (const p of defs) tr.lag[p.id] = LINE_TRAP.lag * (1.2 - cap1(vs(m, p, 'tackling'))) * (0.5 + m.rng.next()) * (LINE_TRAP.antic ? 1 - LINE_TRAP.antQ * defQ(m, p) : 1);
  (m.lineStep ??= [-9, -9])[team] = m.time + LINES.stepTime;
}

// Lockere Deckung ballfern (FIS 2.0 Phase 4, docs/FIS-2.0-19-INTEGRATION.md). Schalter MARK_LOOSE, aus = wie vorher (bitgleich).
// Diagnose (Phase 4, Gesamtintegration): 57–66 % der gezielten Pässe fallen mit einem Gegner unter 2 m (Serie A etwa 10,5 % unter
// Druck, StatsBomb ab etwa 5 m). Die Zonendeckung stellt jeden Gegner in der eigenen Zone mit 1,5 m Abstand (hohes Pressing 1 m) zu,
// egal wie weit der Ball weg ist; bekommt er den Ball, ist sein Bewacher sofort der Jäger. Mit Schalter: ballnah (Gegner höchstens
// near m vom Ball) eng wie bisher, ballfern wächst der Abstand um k je Meter, höchstens auf max m. Alle Werte Spielwerte.
export const MARK_LOOSE = { on: false, near: 8, k: 0.25, max: 5 };

// Rückpass des Gegners (für LINES): einmal je Pass merken, wann und für wen.
function noteBackPass(m) {
  const pass = m.pass;
  if (!pass || pass.seenBack || m.time - pass.time > 0.1) return;
  pass.seenBack = true;
  const s = attackDir(m, pass.team);
  if (m.ball.vel.x * s < -2) (m.backPass ??= [-9, -9])[pass.team] = m.time;
}

// Reaktionszeit der Deckung (Analyse 2026-12-21, docs/FIS-2.0-46-URSACHEN.md, ROADMAP 55): Die Manndeckung zielte in jedem Schritt
// auf die aktuelle Stelle des Gegners – jeder Lauf (Doppelpass, Hinterlaufen) war im selben Moment erkannt; nach dem Doppelpass hatte
// der Läufer beim Schuss im Mittel nur 1,7 m Platz (alle Schüsse 2,9 m). Mit Schalter DEF_REACT zielt die Deckung auf die Stelle von
// vor react s (Spielwert; Gedächtnis in Schritten von every s). Aus = wie vorher (bitgleich).
export const DEF_REACT = { on: false, react: 0.4, every: 0.1 };
function reactPos(m, q) {
  if (!DEF_REACT.on) return q.pos;
  const h = (m.reactHist ??= []);
  if (!h.length || m.time - h[h.length - 1].t >= DEF_REACT.every - 1e-9) {
    h.push({ t: m.time, pos: new Map(m.players.map((o) => [o.id, { x: o.pos.x, z: o.pos.z }])) });
    while (h.length > 2 && m.time - h[1].t > DEF_REACT.react) h.shift();
  }
  const old = h.find((e) => m.time - e.t <= DEF_REACT.react + 1e-9) ?? h[0];
  return old.pos.get(q.id) ?? q.pos;
}

// Gemeinsame Abwehrlinie (LINES): setzt die x-Werte der Verteidiger-Aufträge (zone/mark) auf eine Linie.
function holdLine(m, team, s, skip) {
  const { pitch, ball } = m;
  if (!LINES.on || !pitch.offside) return;
  const bx = ball.pos.x * s;
  if (bx < -pitch.halfLength * LINES.deep) return; // vor dem eigenen Tor: normal decken
  const defs = m.players.filter((p) => p.team === team && p.role === 'def' && !skip.has(p.id) && (m.tactics[p.id]?.type === 'zone' || m.tactics[p.id]?.type === 'mark'));
  if (defs.length < 2) return;
  // Taktik-Kern C2 (tacticcore.js TACTIC_CORE.step): der Verteidiger, dessen Mann sich vor die Kette fallen lässt, rückt mit heraus.
  if (stepOn(m) && defs.length >= 3) {
    let st = null, ahead = -Infinity;
    for (const p of defs) if (m.tactics[p.id].type === 'mark' && m.tactics[p.id].x * s > ahead) (ahead = m.tactics[p.id].x * s), (st = p);
    if (st) {
      const rest = defs.filter((p) => p !== st);
      const L1 = rest.reduce((a, p) => a + m.tactics[p.id].x * s, 0) / rest.length;
      if (ahead - L1 >= TACTIC_CORE.step.min && ahead - L1 <= TACTIC_CORE.step.max) defs.splice(defs.indexOf(st), 1);
    }
  }
  let L = defs.reduce((a, p) => a + m.tactics[p.id].x * s, 0) / defs.length;
  const L0 = L;
  if (m.time < (m.lineStep?.[team] ?? -9)) L += LINES.step;
  const pressured = m.players.some((p) => p.team === team && dist2d(p.pos, ball.pos) < LINES.pressDist);
  const gap = pressured ? LINES.gapPressed : LINES.gapFree;
  // Taktik-Kern C3 (tacticcore.js TACTIC_CORE.squeeze): höchstens gap m hinter dem eigenen Mittelfeld.
  const sq = squeezeLine(m, team, s);
  if (sq != null) L = Math.max(L, sq);
  L = Math.min(L, bx - gap);
  L = Math.max(L, -pitch.halfLength * 0.74);
  // Abseitsfalle (LINE_TRAP): Wer noch nicht reagiert hat, bleibt auf der alten Linie.
  const tr = LINE_TRAP.on ? m.lineTrap?.[team] : null;
  const late = tr && m.time < (m.lineStep?.[team] ?? -9) ? Math.max(-pitch.halfLength * 0.74, Math.min(L0, bx - gap)) : null;
  for (const p of defs) {
    const slow = late != null && m.time - tr.at < (tr.lag[p.id] ?? 0);
    m.tactics[p.id].x = (slow ? late : L) * s;
    if (late != null && !slow) m.tactics[p.id].trap = true; // herausrücken: zügig, nicht traben (ai/decide.js)
  }
}
// Einmal pro Schritt: Rollen für beide Teams verteilen.
//   chaser – geht auf den Ball
//   cover  – sichert zwischen Ball und eigenem Tor ab
//   mark   – deckt einen Gegenspieler (torseitig)
//   support – läuft sich frei (bei eigenem Ballbesitz)
export function updateTactics(m, dt) {
  const { ball, pitch } = m;
  const target = { x: ball.pos.x + ball.vel.x * 0.3, z: ball.pos.z + ball.vel.z * 0.3 };
  const human = getPlayer(m, m.controlledId);
  const holder = ball.holder && getPlayer(m, ball.holder);
  const possession = holder ? holder.team : m.lastTouchTeam;
  // Ballverlust merken: Wer in dem Moment vor dem Ball stand, ist kurz aus dem Spiel
  // (umdrehen, zurücklaufen) – er presst nicht sofort mit (siehe caught unten).
  if (possession != null && m.lastPossession != null && possession !== m.lastPossession) (m.lostAt ??= [-9, -9])[m.lastPossession] = m.time;
  m.lastPossession = possession;
  // Spielphase je Mannschaft (FIS 2.0 Schritt 5, intent.js). Aus = wie vorher.
  if (INTENT.on) updateIntent(m, possession);
  // Positionen für Schulterblicke (FIS 2.0 Schritt 6, perception.js). Aus = wie vorher.
  if (PERCEPTION.on) recordPositions(m);
  m.tactics = Object.create(null);
  m.looseSpot = [null, null];
  // Wie lange führt der aktuelle Ballführende den Ball schon? (CARRY_PASS)
  if (!m.carry || m.carry.id !== ball.lastTouch) m.carry = { id: ball.lastTouch, t0: m.time };
  considerCombo(m, keeperBox(pitch).depth);
  // Letzte Linie je Team (x des hintersten Feldspielers) – für Läufe in die Tiefe.
  m.defLine = [0, 1].map((t) => {
    const ts = attackDir(m, t);
    let min = Infinity;
    for (const p of m.players) if (p.team === t && p.role !== 'gk' && p.pos.x * ts < min) min = p.pos.x * ts;
    if (!Number.isFinite(min)) return 0;
    // Angreifer sehen das Herausrücken verzögert (LINE_SEEN): die tiefste Linie der letzten react Sekunden.
    if (LINE_SEEN.on && pitch.offside) {
      // Ältere Einträge vorn abschneiden statt die Liste je Schritt neu zu bauen (Zeit läuft nur vorwärts: gleiches Ergebnis).
      const h = (m.lineHist ??= [[], []])[t];
      let k = 0;
      while (k < h.length && !(m.time - h[k].t < LINE_SEEN.react)) k++;
      if (k) h.splice(0, k);
      h.push({ t: m.time, v: min });
      for (const e of h) if (e.v < min) min = e.v;
    }
    return min * ts;
  });

  noteBackPass(m);
  for (let team = 0; team < 2; team++) {
    const s = attackDir(m, team);
    const ownGoal = { x: -s * pitch.halfLength, z: 0 };
    // Umschaltmoment: Kurz nach dem Ballverlust sind die, die vor dem Ball standen, noch
    // auf dem Rückweg. Wer sich nach vorn reingeworfen hat, hat davon mehr.
    const lost = m.lostAt?.[team] ?? -9;
    // Stellungsspiel (mind.js, Fehler-Modell): wer schwach steht, braucht länger zurück in die Position.
    // Laufwunder (profiles.js LUNG): ist schneller wieder hinten.
    const caughtUp = (p) => m.time - lost < (MIND.on ? CAUGHT_TIME * (1 + MIND_FX.caught * mindWeak(p, 'positioning')) : CAUGHT_TIME) * (LUNG.on && hasProfile(p, 'laufwunder') ? LUNG.caught : 1) && (p.pos.x - ball.pos.x) * s > 1.5;
    // Je Spieler einmal prüfen und den Abstand zum Ball einmal rechnen (gleiches Ergebnis wie vorher, nur schneller).
    const pool = [], caught = [], dT = new Map();
    for (const p of m.players) if (p.team === team && p.role !== 'gk' && p.id !== m.controlledId) {
      if (caughtUp(p)) caught.push(p);
      else (pool.push(p), dT.set(p, dist2d(p.pos, target)));
    }
    // Taktik-Kern C4 (tacticcore.js TACTIC_CORE.stay): kurz nach dem Ballverlust geht das Mittelfeld zuerst zum Ball, die Kette bleibt zusammen.
    const stay = possession != null && possession !== team && stayOn(m, team) && ball.pos.x * s >= -pitch.halfLength * LINES.deep ? TACTIC_CORE.stay.k : 0;
    if (stay) for (const p of pool) if (p.role === 'def') dT.set(p, dT.get(p) + stay);
    pool.sort((a, b) => dT.get(a) - dT.get(b));
    // Sie sprinten zurück in ihre Position gegen den Ball – pressen nicht mit, aber es kostet Kraft.
    for (const p of caught) {
      const a = anchor(m, p, false);
      m.tactics[p.id] = { type: 'zone', ...clampToPitch(pitch, a.x, a.z) };
    }

    // Hält der gegnerische Torwart den Ball, zieht sich das Team aus seinem Raum zurück.
    // Kurz nach dem Abwurf gilt die Zone noch – sonst wird der kurze Wurf sofort abgefangen.
    const rel = m.keeperRelease;
    const fresh = rel && rel.team !== team && m.time - rel.time < 0.8 ? getPlayer(m, rel.id) : null;
    const oppKeeper = holder && holder.team !== team && holder.role === 'gk' ? holder : fresh;
    let chaser = oppKeeper ? null : pool[0] ?? null;
    // Offener Pass ans eigene Team: Der Adressat holt sich den Ball, kein anderer rennt dazwischen.
    const receiver = incomingPass(m, team);
    if (receiver) chaser = null;
    // Wer den Ball am Fuß hat, bleibt dran – auch wenn ein Mitspieler näher an der Stelle
    // steht, wo der Ball gleich ist. Sonst entscheidet keiner, und der Ball ist weg.
    const owner = !receiver && !oppKeeper ? getPlayer(m, ball.lastTouch) : null;
    if (owner && owner !== chaser && owner.team === team && owner.state === 'normal' && pool.includes(owner) && dist2d(owner.pos, ball.pos) < 1.3 && ballSpeed(ball) < 9) chaser = owner;
    // Pass in die Tiefe des Gegners: Die Abwehr braucht einen Moment, bis sie umschaltet.
    if (m.pass?.through && m.pass.team !== team && m.time - m.pass.time < m.pass.react) chaser = null;
    // Im eigenen Team läuft die KI nur an, wenn der gesteuerte Spieler weit weg ist.
    // Abpraller antizipieren (Gameplay 2.0, Punkt 21): Nach Block, Abwehr, Grätsche oder Kopfball geht hin, wer den
    // freien Ball zuerst erreicht – und zwar dorthin, wo er ihn erreicht, statt dem Ball hinterherzulaufen.
    if (ANTICIPATE.on && chaser && chaser !== owner && !receiver && !ball.holder && LOOSE_ACTIONS.has(ball.lastAction)
      && (ballSpeed(ball) > ANTICIPATE.minSpeed || ball.pos.y > 0.5)) {
      let best = null;
      for (const q of pool.slice(0, ANTICIPATE.pool)) {
        const r = reachSpot(m, q, ANTICIPATE.react + (MIND.on ? MIND_FX.react * mindWeak(q, 'anticipation') : 0)); // Antizipation: wer schwach liest, startet später (mind.js)
        if (!best || r.t < best.t) best = { q, ...r };
      }
      if (best) { chaser = best.q; m.looseSpot[team] = best.spot; }
    }
    // Pass des Gegners abfangen (support.js ANTICIPATE.pass): nur bei hohem Pressing, nur wer vor dem Adressaten am Ball ist.
    if (ANTICIPATE.on && ANTICIPATE.pass && styleOf(m, team).pressZone === 'high' && chaser && !receiver && !ball.holder && ball.lastAction === 'pass' && m.pass && m.pass.team !== team && ballSpeed(ball) > ANTICIPATE.minSpeed) {
      const rcv = getPlayer(m, m.pass.targetId);
      const tR = rcv && rcv.state === 'normal' ? reachSpot(m, rcv, 0).t : Infinity;
      let best = null;
      for (const q of pool.slice(0, ANTICIPATE.pool)) {
        const r = reachSpot(m, q, ANTICIPATE.react + (MIND.on ? MIND_FX.react * mindWeak(q, 'anticipation') : 0));
        if (r.t < tR && (!best || r.t < best.t)) best = { q, ...r };
      }
      if (best) { chaser = best.q; m.looseSpot[team] = best.spot; }
    }
    if (human && team === m.humanTeam && chaser && !(dist2d(chaser.pos, target) < dist2d(human.pos, target) - 2.5)) chaser = null;
    if (holder && holder.team === team) chaser = null;
    m.chasers[team] = chaser?.id ?? null;
    const rest = pool.filter((p) => p !== chaser);

    if (possession !== null && possession !== team) {
      // Absichern: Wer am schnellsten zwischen Ball und Tor kommt, macht das –
      // nicht einfach der Nächste am Ball.
      const dirG = norm(ownGoal.x - ball.pos.x, ownGoal.z - ball.pos.z);
      const dG = Math.min(3.5, dist2d(ball.pos, ownGoal) * 0.5);
      const coverPt = { x: ball.pos.x + dirG.x * dG, z: ball.pos.z + dirG.z * dG };
      const lane = boxOn(m) && BOX_PLAY.lane && dist2d(ball.pos, ownGoal) < BOX_PLAY.laneFrom; // Schussbahn zustellen (boxplay.js)
      const dC = new Map(rest.map((q) => [q, dist2d(q.pos, lane ? laneSpot(m, ownGoal, q.pos) : coverPt) + (q.role === 'def' ? stay : 0)]));
      rest.sort((a, b) => dC.get(a) - dC.get(b));
      const cover = rest.shift();
      if (cover) {
        const dir = norm(ownGoal.x - ball.pos.x, ownGoal.z - ball.pos.z);
        const d = Math.min(3.5, dist2d(ball.pos, ownGoal) * 0.5);
        // Lenken: Der Absichernde stellt den Weg nach innen zu (nach außen lenken) bzw. bleibt in der Mitte (Zentrum zumachen).
        const fun = styleOf(m, team).funnel;
        const fade = funnelFade(pitch, ball.pos, ownGoal);
        const inside = fun === 'wide' && Math.abs(ball.pos.z) > 1.5 ? -Math.sign(ball.pos.z) * FUNNEL.inside * pitch.halfWidth * fade : 0;
        const cz = ball.pos.z + dir.z * d + inside;
        m.tactics[cover.id] = { type: 'cover', ...clampToPitch(pitch, ball.pos.x + dir.x * d, fun === 'centre' ? cz * (1 - (1 - funnelCentre(pitch)) * fade) : cz) };
        if (lane) Object.assign(m.tactics[cover.id], laneSpot(m, ownGoal, cover.pos)), (m.tactics[cover.id].trap = dist2d(cover.pos, m.tactics[cover.id]) > BOX_PLAY.sprint);
      }
      // Zonendeckung: Jeder bleibt in seinem Raum (Ankerpunkt aus dem System) und
      // übernimmt den Gegner, der dort auftaucht – statt quer über den Platz
      // seinem Mann hinterherzulaufen.
      const carrier = ball.lastTouch;
      const opponents = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.id !== carrier);
      const taken = new Set();
      const st = styleOf(m, team);
      // Hohes Pressing: Gegenspieler früher und enger aufnehmen – kurze Anspielstationen zustellen.
      const zone = clamp(pitch.halfLength * 0.22, 4, 6.5) * (st.pressZone === 'high' ? 1.4 : 1);
      // Pressing: Der Nächste zum Ball geht zusätzlich drauf. Mittleres Pressing erst,
      // wenn der Gegner aus seinem Drittel heraus ist; hohes Pressing überall und
      // aus größerer Entfernung.
      const ballAdv = (ball.pos.x * s) / pitch.halfLength;
      const pressHere = !st.pressZone || st.pressZone === 'high' || ballAdv < 1 / 3;
      // Einer bleibt immer hinten: im 4 gegen 4 geht der Absichernde nicht mit.
      const pressers = new Set();
      // Rückpass des Gegners: Die Abwehrlinie rückt auf (LINES).
      if (LINES.on && m.time - (m.backPass?.[1 - team] ?? -9) < 0.1 && !(m.lineStep?.[team] > m.time)) (m.lineStep ??= [-9, -9])[team] = m.time + LINES.stepTime;
      if (st.press && pressHere && rest.length > (st.pressZone === 'high' && pool.length >= 4 ? 1 : 2)) {
        const pd = (q) => dist2d(q.pos, ball.pos) - (PRESSER.on && hasProfile(q, 'presser') ? PRESSER.pull : 0); // Pressingspezialist bevorzugt (profiles.js)
        const second = rest.reduce((a, b) => (pd(b) < pd(a) ? b : a));
        if (dist2d(second.pos, ball.pos) < (st.pressZone === 'high' ? 14 : st.pressZone === 'mid' ? 11 : 9)) {
          // Nach außen lenken: auch der zweite Mann stellt den Weg nach innen zu.
          const sIn = st.funnel === 'wide' && Math.abs(ball.pos.z) > 1.5 ? -Math.sign(ball.pos.z) * FUNNEL.inside * pitch.halfWidth * funnelFade(pitch, ball.pos, ownGoal) : 0;
          m.tactics[second.id] = { type: 'mark', ...clampToPitch(pitch, ball.pos.x, ball.pos.z + sIn) };
          pressers.add(second.id);
          rest.splice(rest.indexOf(second), 1);
        }
      }
      // Pressingspezialist (profiles.js PRESSER): ohne Pressing-Stil geht er von sich aus als zweiter Mann drauf.
      if (PRESSER.on && !st.press && rest.length > 2) {
        let q = null;
        for (const r of rest) if (presserGo(m, r, ball, s, pitch) && (!q || dist2d(r.pos, ball.pos) < dist2d(q.pos, ball.pos))) q = r;
        if (q) {
          m.tactics[q.id] = { type: 'mark', ...clampToPitch(pitch, ball.pos.x, ball.pos.z) };
          pressers.add(q.id);
          rest.splice(rest.indexOf(q), 1);
        }
      }
      const order = [...rest].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);
      for (const p of order) {
        const a = anchor(m, p, false);
        // Der lauernde Stürmer übernimmt keinen Gegenspieler – er bleibt vorne im Raum.
        if (lurking(m, p) > 0.5) {
          m.tactics[p.id] = { type: 'zone', ...clampToPitch(pitch, a.x, a.z) };
          continue;
        }
        let best = null;
        let bestD = zone;
        for (const o of opponents) {
          if (taken.has(o.id)) continue;
          const d = dist2d(o.pos, a);
          if (d < bestD) {
            bestD = d;
            best = o;
          }
        }
        if (!best) {
          m.tactics[p.id] = { type: 'zone', ...clampToPitch(pitch, a.x, a.z) };
          continue;
        }
        taken.add(best.id);
        const bp = reactPos(m, best); // Reaktionszeit der Deckung (DEF_REACT): wo der Gegner vor react s stand
        const dir = norm(ownGoal.x - bp.x, ownGoal.z - bp.z);
        let gap = (st.pressZone === 'high' ? 1 : 1.5) * (hasBonus(best, 'star') ? BONUS_SIM.starMark : 1); // Star der Liga: enger decken (bonus.js)
        if (MARK_LOOSE.on) { const db = dist2d(best.pos, ball.pos); if (db > MARK_LOOSE.near) gap = Math.max(gap, Math.min(MARK_LOOSE.max, gap + MARK_LOOSE.k * (db - MARK_LOOSE.near))); }
        // Nach außen lenken: Die Mitte wird eng gedeckt, auf den Außen bleibt Abstand – dorthin gehen die Anspiele.
        if (st.funnel === 'wide') gap *= Math.abs(best.pos.z) > pitch.halfWidth * FUNNEL.wing ? FUNNEL.loose : FUNNEL.tight;
        let mz = bp.z + dir.z * gap;
        // Zentrum zumachen: Deckungen rücken zur Mitte, außen bleibt Platz.
        if (st.funnel === 'centre') mz *= 1 - (1 - funnelCentre(pitch)) * funnelFade(pitch, best.pos, ownGoal);
        m.tactics[p.id] = { type: 'mark', ...clampToPitch(pitch, bp.x + dir.x * gap, mz) };
      }
      // Hohes Pressing: In der gegnerischen Hälfte geht auch der Absichernde mit drauf.
      if (st.pressZone === 'high' && ballAdv > 0.2 && cover && pool.length >= 5 && m.tactics[cover.id]?.type === 'cover') m.tactics[cover.id] = { type: 'mark', ...clampToPitch(pitch, ball.pos.x, ball.pos.z) };
      // Abwehrkette auf eine Linie (nicht der Ballnächste, nicht der Absichernde, nicht der zweite Presser).
      lineTrap(m, team, s);
      holdLine(m, team, s, new Set([chaser?.id, cover?.id, ...pressers]));
      // Spiel in den Strafraum (boxplay.js BOX_PLAY.drop): Ball nah am eigenen Tor – die Kette fällt mit zurück.
      if (boxOn(m) && BOX_PLAY.drop) for (const p of order) {
        const t = m.tactics[p.id], cap = (t?.type === 'zone' || t?.type === 'mark') && p !== chaser && p !== cover && !pressers.has(p.id) ? dropX(m, p, s) : null;
        if (cap != null && t.x * s > cap) (t.x = cap * s), (t.trap = p.pos.x * s - cap > (p.role === 'def' ? BOX_PLAY.sprint : BOX_PLAY.midSprint));
      }
      if (st.watch) watchStar(m, team, ownGoal, new Set([chaser?.id, ...pressers]), reactPos); // Sonderbewacher (tasks.js)
      if (MAN_MARK.on || st.man) manMark(m, team, ownGoal, cover ? [...order, cover] : order, reactPos); // Gegenspieler aufnehmen (manmark.js): im eigenen Strafraum, vorn je Spielweise
      if (READ_OPP.on) readOpp(m, team, ownGoal, cover ? order.filter((q) => q !== chaser && !pressers.has(q.id)) : order, reactPos); // Gegner lesen (readopp.js): den wichtigsten Mann zustellen
      // Schussbahn zustellen (BOX_PLAY.lane): der Nächste neben dem Absicherer geht auch in die Bahn.
      if (lane && BOX_PLAY.laneTwo) {
        let q = null, qd = BOX_PLAY.laneTwo;
        for (const p of order) { const d = p === chaser || p === cover || pressers.has(p.id) ? 99 : dist2d(p.pos, laneSpot(m, ownGoal, p.pos)); if (d < qd) (qd = d), (q = p); }
        if (q) m.tactics[q.id] = { type: 'mark', ...laneSpot(m, ownGoal, q.pos), trap: qd > BOX_PLAY.sprint };
      }
      // Abfangjäger (profiles.js INTERCEPT): Wer einen Gegenspieler deckt, rückt in den Passweg zum Ball.
      if (INTERCEPT.on) for (const p of order) {
        const t = m.tactics[p.id];
        if (t?.type !== 'mark' || p === chaser || p === cover || pressers.has(p.id) || !hasProfile(p, 'abfang')) continue;
        const d = dist2d(t, ball.pos);
        if (d <= INTERCEPT.keep) continue;
        const k = Math.min(INTERCEPT.lane, d - INTERCEPT.keep) / d;
        Object.assign(t, clampToPitch(pitch, t.x + (ball.pos.x - t.x) * k, t.z + (ball.pos.z - t.z) * k));
      }
      // Stellungsspiel (mind.js, Fehler-Modell): Wer schwach steht, schaut zum Ball und wird von ihm angezogen – er verlässt seinen
      // Raum bzw. seinen Mann um den Anteil pull · Schwäche des Wegs zum Ball. Wer gut steht, bleibt auf dem Punkt von oben.
      if (ZONE_SHIFT.on && ZONE_SHIFT.pull) for (const p of order) {
        const t = m.tactics[p.id];
        if (t?.type !== 'zone' && t?.type !== 'mark') continue;
        Object.assign(t, clampToPitch(pitch, t.x + (ball.pos.x - t.x) * ZONE_SHIFT.pull, t.z + (ball.pos.z - t.z) * ZONE_SHIFT.pull));
      }
      if (MIND.on) for (const p of order) {
        const t = m.tactics[p.id];
        const w = mindWeak(p, 'positioning');
        if (!w || (t?.type !== 'zone' && t?.type !== 'mark')) continue;
        Object.assign(t, clampToPitch(pitch, t.x + (ball.pos.x - t.x) * MIND_FX.pull * w, t.z + (ball.pos.z - t.z) * MIND_FX.pull * w));
      }
      // Mentale Ermüdung (mentalfatigue.js MFAT.pull): spät im Spiel schauen alle mehr zum Ball und verlassen ihren Raum/Mann.
      const mp = mfatPull(m);
      if (mp) for (const p of order) {
        const t = m.tactics[p.id];
        if (t?.type !== 'zone' && t?.type !== 'mark') continue;
        Object.assign(t, clampToPitch(pitch, t.x + (ball.pos.x - t.x) * mp, t.z + (ball.pos.z - t.z) * mp));
      }
      // Mannschaftsabsicht gegen den Ball (FIS 2.0 Schritt 5, intent.js): Gegenpressing, Passweg zustellen. Aus = wie vorher.
      if (INTENT.on) applyIntentDefence(m, team, { used: [chaser?.id, cover?.id, ...pressers], pool });
      if (NEW_STYLES.on) hunt(m, team, new Set([chaser?.id, cover?.id, ...pressers])); // Gegenpressing (newstyles.js)
      // Laufwunder (profiles.js LUNG.press): bis pressT Sekunden nach Ballverlust geht er auf den Ball, wenn er im Umkreis
      // press · 0,25 · halbe Länge steht (Umkreis wie das Gegenpressing in intent.js) und noch Kraft hat; er darf den Zweikampf annehmen.
      if (LUNG.on && LUNG.press > 0 && m.time - lost < LUNG.pressT) for (const p of m.players) {
        if (p.team !== team || p.role === 'gk' || p.id === m.controlledId || p === chaser || p === cover || p.state !== 'normal') continue;
        if (!hasProfile(p, 'laufwunder') || p.stamina <= LUNG.minSt || dist2d(p.pos, ball.pos) >= LUNG.press * 0.25 * pitch.halfLength) continue;
        m.tactics[p.id] = { type: 'mark', ...clampToPitch(pitch, ball.pos.x - s * 1, ball.pos.z), cp: true };
      }
      // Hohes Pressing wirksam (hipress.js HIPRESS): kurze Anspielstationen im Aufbau des Gegners zustellen.
      if (HIPRESS.on) highPress(m, team, st, new Set([chaser?.id, cover?.id, ...pressers].filter(Boolean)), oppKeeper);
      // Weiter Einwurf des Gegners (longThrowPlan): Wie bei der Ecke stellen sich die Nächsten torseitig in die Zonen, in die seine
      // Angreifer laufen. Ohne Deckung fiel nach 14,7 % der weiten Einwürfe ein Tor (Sportplatz, 200 Spiele) – mehr als nach Ecken.
      const osp = m.setPiece;
      if (osp?.type === 'throwin' && osp.team !== team && !osp.taken && osp.longPlan) {
        const used = new Set();
        for (const z of longThrowSpots(m, osp.team, osp.longPlan)) {
          const d = pool.filter((q) => q.role !== 'gk' && !used.has(q.id)).sort((a, b) => dist2d(a.pos, z) - dist2d(b.pos, z))[0];
          if (!d) break;
          used.add(d.id);
          m.tactics[d.id] = { type: 'mark', ...clampToPitch(pitch, z.x + Math.sign(ownGoal.x - z.x) * 1.0, z.z) }; // einen Meter torseitig
        }
      }
    } else {
      // Ecke fürs eigene Team: rein in den Strafraum – erster Pfosten, langer Pfosten,
      // Elfmeterpunkt, Strafraumkante.
      const sp = m.setPiece;
      // Einlaufen (ROADMAP 11.18 Punkt 6): Bis zur Ausführung warten die Angreifer ein Stück vor ihrem Platz (cornerStart), mit
      // dem Schuss sprinten sie hinein – bis zum ersten Kontakt (höchstens CORNER_RUN.window Sekunden), danach spielt jeder wie
      // vorher weiter. Ein fester Einlauf von 1,4 s hielt die Angreifer zu lange im Strafraum: Tore nach Ecken (Großfeld, 120 Spiele)
      // 7,4 → 12,4 %, fast alle aus Abprallern 2–6 s nach der Ecke.
      const cornerWait = sp && sp.type === 'corner' && sp.team === team && !sp.taken && m.time - sp.time < 6;
      const cornerGo = sp && sp.type === 'corner' && sp.team === team && sp.taken && ball.lastTouch === sp.takerId && m.time - (sp.takenAt ?? -99) < CORNER_RUN.window;
      const boxSpots = cornerWait ? cornerSpots(m, team).map((q) => cornerStart(m, team, q)) : cornerGo ? cornerSpots(m, team) : null;
      // Eigener Einwurf: Zwei Mitspieler bieten sich an – einer kurz, einer die Linie entlang (throwInOffers).
      const ownThrow = sp && sp.type === 'throwin' && sp.team === team && !sp.taken;
      const longPlan = ownThrow ? longThrowPlan(m, sp) : null;
      const offers = ownThrow && !longPlan ? throwInOffers(m, team, rest) : null;
      // Weiter Einwurf geplant: die vordersten Nicht-Verteidiger laufen in den Strafraum (longThrowSpots).
      const longRunners = new Set();
      if (longPlan) {
        const spots = longThrowSpots(m, team, longPlan);
        const runners = rest.filter((p) => p.role !== 'def' && p.id !== sp.takerId).sort((a, b) => dist2d(a.pos, longPlan) - dist2d(b.pos, longPlan)).slice(0, spots.length);
        runners.forEach((p, i) => (longRunners.add(p.id), (m.tactics[p.id] = { type: 'run', ...clampToPitch(pitch, spots[i].x, spots[i].z, 0.5) })));
      }
      const lead = PUSH_AHEAD.on ? aheadLead(m, team, s) : 0;
      for (const p of rest) {
        if (longRunners.has(p.id)) continue;
        if (offers?.has(p.id)) {
          m.tactics[p.id] = { type: 'run', ...offers.get(p.id) };
          continue;
        }
        // Der Schütze selbst steht an der Fahne – er bekommt keinen Platz im Strafraum.
        const own = boxSpots && sp.runs ? sp.runs.indexOf(p.id) : -1; // Ecke wie echt (cornerset.js): jeder läuft auf den Platz, für den er steht
        if (own >= 0 || (!sp?.runs && boxSpots?.length && p.role !== 'def' && p.id !== sp.takerId)) {
          const spot = own >= 0 ? boxSpots[own] : boxSpots.shift();
          m.tactics[p.id] = { type: cornerGo ? 'run' : 'support', ...clampToPitch(pitch, spot.x, spot.z, 0.5) };
          continue;
        }
        const spot = supportSpot(m, p, dt);
        if (lead > 0 && p.role === 'mid' && !spot.box && !spot.burst) spot.x += s * lead; // vorausschauend (PUSH_AHEAD)
        // Absicherung: Abwehrspieler bleiben immer ein Stück hinter dem Ball – auch
        // wenn der Ball schneller wandert, als sie ihren Laufweg neu planen.
        const gkBuild = ROLE_PLAY.on && ROLE_PLAY.build && holder && holder.team === team && holder.role === 'gk';
        if (p.role === 'def' && !gkBuild && !spot.ovl) { // Hinterlaufen (offball.js) ist von der Absicherung ausgenommen
          const c = commitment(m, team);
          const up = BLOCK_UP.on && m.time - (m.lostAt?.[1 - team] ?? -99) >= BLOCK_UP.after ? BLOCK_UP.up : 0;
          let cap = Math.min(ball.pos.x * s - 5 + 2.5 * c, pitch.halfLength * (0.35 + 0.2 * c)) + up;
          if (wingFullbackUp(m, p)) (cap = Math.max(cap, ball.pos.x * s - WING_REBUILD.avGap)), (spot.burst = WING_REBUILD.sprint || spot.burst); // Flügelteam: Außenverteidiger rückt auf, im Sprint (wing.js)
          const j = overlap(m, p);
          spot.x = Math.min(spot.x * s + up, cap + (Math.min(ball.pos.x * s + 2, pitch.halfLength - 3) - cap) * j) * s;
        }
        // Lauf in den Strafraum wird gesprintet (wie ein Lauf beim Doppelpass) – im Trab kam der Stürmer
        // erst nach der Flanke an.
        m.tactics[p.id] = { type: spot.box || spot.burst ? 'run' : 'support', ...clampToPitch(pitch, spot.x, spot.z, 0.5) }; // burst: Ablösen (offball.js) im Sprint
      }
      // Kombination: Der Passgeber sprintet in den Raum für den Rückpass.
      const run = comboRun(m, team);
      if (run && rest.some((p) => p.id === run.runner)) m.tactics[run.runner] = { type: 'run', x: run.spot.x, z: run.spot.z };
      // Behauptet einer vorne den Ball mit dem Rücken zum Tor, rückt der nächste Mitspieler
      // zum Ablegen nach – schräg dahinter, mit Blick aufs Tor.
      const carrier = getPlayer(m, ball.lastTouch);
      if (carrier && carrier.team === team && m.time - (carrier.holdUp ?? -9) < 0.5) {
        const helper = rest.filter((p) => p.id !== run?.runner && p.role !== 'def').sort((a, b) => dist2d(a.pos, carrier.pos) - dist2d(b.pos, carrier.pos))[0];
        if (helper) {
          const side = helper.pos.z >= carrier.pos.z ? 1 : -1;
          m.tactics[helper.id] = { type: 'support', ...clampToPitch(pitch, carrier.pos.x - s * 4, carrier.pos.z + side * 2.5, 0.8) };
        }
      }
      // Eigene Flanke in der Luft (BOX_ATTACK, nur Großfeld): Abseits zählt nur beim Abspiel – jetzt greifen bis zu n Mitspieler
      // die Zonen im Strafraum an (erster Pfosten, Elfmeterpunkt, zweiter Pfosten), jeweils der Nächste.
      if (BOX_ATTACK.on && BOX_ATTACK.n > 0 && (pitch.base ?? pitch.id) === 'grossfeld' && m.pass?.cross && m.pass.team === team && !ball.holder && (ball.pos.y > 0.3 || ball.vel.y > 0.5)) {
        // Die n Mitspieler, die dem Strafraum am nächsten sind, sprinten jeder in eine eigene Lücke (boxGap).
        const goalPt = { x: s * pitch.halfLength, z: 0 };
        const runners = rest.filter((p) => p.role !== 'def' && p.state === 'normal' && p.id !== m.pass.targetId && dist2d(p.pos, goalPt) < 28).sort((a, b) => dist2d(a.pos, goalPt) - dist2d(b.pos, goalPt)).slice(0, BOX_ATTACK.n);
        const taken = [];
        const target = m.pass.targetId != null ? getPlayer(m, m.pass.targetId) : null;
        if (target) taken.push(target.pos);
        for (const p of runners) {
          const gap = boxGap(m, team, p, taken);
          if (!gap) continue;
          taken.push(gap);
          m.tactics[p.id] = { type: 'run', ...clampToPitch(pitch, gap.x, gap.z, 0.5) };
        }
      }
    }
    if (m.manager && team === m.coachTeam) shoutTactics(m, team, rest);
    if (receiver && receiver.id !== m.controlledId) m.tactics[receiver.id] = { type: 'receive', ...receiveSpot(m, receiver) };
    // Langer Ball auf den Zielspieler in der Luft: um den Treffpunkt herum auf den zweiten Ball lauern (newstyles.js).
    if (NEW_STYLES.on && receiver && m.pass?.team === team && !m.pass.cross && m.pass.targetId === receiver.id && !ball.holder && ball.pos.y > 0.5 && receiver === targetMan(m, team)) secondBall(m, team, pool, receiveSpot(m, receiver));
    // Flanke oder Ecke des Gegners in der Luft: Der Verteidiger, der den Treffpunkt in Kopfhöhe am ehesten erreicht, geht ins
    // Kopfballduell. Vorher blieben alle in ihrer Zone, nur der Angreifer lief hin – gemessen ging so fast die Hälfte der Ecken
    // unberührt ins Aus (scripts/corner-check.mjs). In der Profiliga hat fast jede Ecke einen ersten Kontakt (Copa América 2021:
    // 52,6 % davon ein Angreifer, Pergamos/UoA); dort wird um jeden hohen Ball gekämpft.
    // Taktik-Kern C1 (tacticcore.js TACTIC_CORE.aerial): beim langen hohen Ball des Gegners geht der Schnellste zum Treffpunkt.
    if (aerialOn(m, team) && !ball.holder && (ball.pos.y > 0.5 || ball.vel.y > 1)) {
      let best = null;
      for (const p of pool) {
        const spot = receiveSpot(m, p);
        const d = dist2d(p.pos, spot);
        if (!best || d < best.d) best = { p, spot, d };
      }
      if (best) m.tactics[best.p.id] = { type: 'receive', ...best.spot };
    }
    if (m.pass?.cross && m.pass.team !== team && !ball.holder && (ball.pos.y > 0.5 || ball.vel.y > 1)) {
      let best = null;
      const guard = m.setPiece?.zones && cornerOn(m, 'guard') && ball.lastTouch === m.setPiece.takerId; // Ecke wie echt (cornerset.js)
      for (const p of guard ? pool : pool.slice(0, 4)) {
        const spot = receiveSpot(m, p);
        const d = dist2d(p.pos, spot);
        if (!best || d < best.d) best = { p, spot, d };
      }
      if (best) m.tactics[best.p.id] = { type: 'receive', ...best.spot };
      // Enge Deckung: Wer einen Angreifer im eigenen Strafraum hat, geht mit ihm zum Ball, einen Schritt torseitig – beim
      // Adressaten der Flanke bis an den Kopfballpunkt. Vorher blieb die Deckung stehen, wo sie bei der Ausführung stand.
      const ownX = -attackDir(m, team) * pitch.halfLength;
      const used = new Set(best ? [best.p.id] : []);
      if (guard) for (const z of m.setPiece.zones) {
        const q = used.has(z.id) ? null : pool.find((d) => d.id === z.id);
        if (!q) continue;
        used.add(z.id);
        const at = receiveSpot(m, q); // kommt der Ball in seinem Raum herunter, greift er ihn an
        m.tactics[z.id] = dist2d(at, z) < CORNER_SET.go ? { type: 'receive', ...at } : { type: 'mark', x: z.x, z: z.z };
      }
      const box = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.state === 'normal' && Math.abs(o.pos.x - ownX) < 18 && Math.abs(o.pos.z) < 20).sort((a, b) => (a.id === m.pass.targetId ? -1 : b.id === m.pass.targetId ? 1 : 0));
      for (const a of box) {
        const d = pool.filter((q) => !used.has(q.id)).sort((x, y) => dist2d(x.pos, a.pos) - dist2d(y.pos, a.pos))[0];
        if (!d || dist2d(d.pos, a.pos) > 6) continue;
        used.add(d.id);
        const aim = a.id === m.pass.targetId ? receiveSpot(m, a) : a.pos;
        m.tactics[d.id] = { type: 'receive', ...clampToPitch(pitch, aim.x + Math.sign(ownX - aim.x) * CROSS_MARK_GAP, aim.z, 0.3) };
      }
    }
    if (oppKeeper) {
      const r = keeperZone(pitch);
      for (const p of pool) {
        const t = m.tactics[p.id] ?? { type: 'mark', x: p.pos.x, z: p.pos.z };
        const d = dist2d(t, oppKeeper.pos);
        if (d >= r) continue;
        // Nach vorne aus der Zone heraus (Richtung Mittellinie), seitlich bleibt er, wo er ist.
        const ks = attackDir(m, oppKeeper.team);
        const dz = clamp(t.z - oppKeeper.pos.z, -r * 0.9, r * 0.9);
        const x = oppKeeper.pos.x + ks * (Math.sqrt(r * r - dz * dz) + 0.5);
        m.tactics[p.id] = { type: 'mark', ...clampToPitch(pitch, x, oppKeeper.pos.z + dz) };
      }
    }
  }
}

// Taktische Zurufe des Trainers auf die Laufwege legen.
function shoutTactics(m, team, players) {
  const { pitch } = m;
  const s = attackDir(m, team);
  for (const p of players) {
    const t = m.tactics[p.id];
    if (!t) continue;
    let { x, z } = t;
    if (heeds(m, p, 'back')) x -= s * (p.role === 'fwd' ? 3 : 5);
    if (heeds(m, p, 'forward')) x += s * (p.role === 'def' ? 3 : 5);
    m.tactics[p.id] = { ...t, ...clampToPitch(pitch, x, z, 0.8) };
  }
}

// Lenken (Befehle „Nach außen lenken“ / „Zentrum zumachen“), Spielwerte, gemessen mit gepaarten Spielen mit und ohne Befehl.
// Nach außen lenken (nur 11 gegen 11, plan.js orderFits): inside – Versatz des Absichernden/zweiten Manns nach innen (Anteil der
// halben Breite); Außen (ab wing der halben Breite) werden mit dem loose-fachen, die Mitte mit dem tight-fachen Abstand gedeckt.
const FUNNEL = { inside: 0.22, wing: 0.4, loose: 5, tight: 0.6 };
// Zentrum zumachen: Anteil der Breite, den Deckungen und Absichernder behalten. Auf kleineren Plätzen sanfter: Mit 0,3–0,5 steht
// der Absichernde neben der Linie Ball – Tor und gibt den Weg frei (−0,48 ± 0,14 Tore je Spiel; mit 0,8: −0,10 ± 0,09).
const funnelCentre = (pitch) => (pitch.format >= 11 ? 0.3 : 0.8);
// Seite absichern: um diesen Anteil der halben Breite verschiebt der Block gegen den Ball (Spielwert, gemessen mit blockZ).
export const COVER_SHIFT = 0.2;
// Vor dem eigenen Tor wird nicht gelenkt, sondern normal gedeckt: 0 im Strafraumbereich … 1 ab der Mitte des Verteidigungsdrittels.
const funnelFade = (pitch, pos, goal) => clamp((dist2d(pos, goal) - pitch.halfLength * 0.25) / (pitch.halfLength * 0.3), 0, 1);

// Freilaufen: Kandidaten rund um die Grundposition bewerten – Abstand zu
// Gegnern, freie Passlinie vom Ball, Richtung Tor. Alle ~0.7 s neu überlegt.
const ROLE_ORDER = { def: 0, mid: 1, fwd: 2, gk: 3 };

// Ballorientiertes Verteidigen (Balancing-QA V1, Befund I15 in docs/BALANCING-QA-03-ISSUES.md): Ohne Ball rückt jeder Zielpunkt
// (Raum und Gegenspieler) um den Anteil pull des Wegs zum Ball – die Mannschaft verschiebt zum Ball statt auf ihren Punkten zu
// warten. Schalter aus = Verhalten wie vorher. pull ist ein Spielwert, gemessen in docs/BALANCING-QA-11-V1-ZONE.md.
export const ZONE_SHIFT = { on: false, pull: 0.3 };

// Wie weit kommt der eigene Ball in PUSH_AHEAD.t Sekunden nach vorn? Pass: bis zum Adressaten; Führen: Tempo × t. Nie nach hinten.
function aheadLead(m, team, s) {
  const { ball } = m;
  const r = incomingPass(m, team);
  let d = 0;
  if (r) d = (r.pos.x - ball.pos.x) * s;
  else {
    const c = getPlayer(m, ball.lastTouch);
    if (c && c.team === team && ball.lastAction === 'dribble' && dist2d(c.pos, ball.pos) < 1.5) d = c.vel.x * s * PUSH_AHEAD.t;
  }
  return clamp(d, 0, PUSH_AHEAD.max);
}
