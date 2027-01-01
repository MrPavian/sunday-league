// KI ohne Ball: Ankerpunkt, Freilaufen, Läufe in den Strafraum, wo der Ball erreicht wird.
// Aus sim/ai.js verschoben (FIS 2.0 Schritt 3, docs/FIS-2.0-01-ARCHITEKTUR.md 2.1), Code unverändert.
import { laneZ, NEW_STYLES } from '../newstyles.js';
import { clamp, dist2d, hypot, len } from '../../core/math.js';
import { BALL_AIR, BALL_RADIUS, BOARD_BOUNCE, flightPath, rollDistance } from '../ball.js';
import { attackDir, clampToPitch, distToSegment, getPlayer } from '../players.js';
import { INERTIA } from '../actions.js';
import { commitment, styleOf } from '../plan.js';
import { LUNG, hasProfile } from '../profiles.js';
import { BOX_RUN_FROM, LURK_GAP, OFFSIDE_MARGIN, STRETCH, WIDE_LANE } from './common.js';
import { COVER_SHIFT } from './team.js';
import { sideShift } from '../sidefocus.js';
import { WIDE_OUT, wideOn } from '../wideout.js';
import { timedRun } from './decide.js';
import { baseSpeed } from '../context.js';
import { SPACE, arrival, control } from '../space.js';
import { RUNS, depthRun, lineErr, offsideLineX, offsideSelf, rollLineErr } from '../runs.js';
import { TRANSITION, transitionOf } from '../transition.js';
import { WING_PLAY, WING_REBUILD, wingFor, wingFullbackUp, wingOn, wingRebuild, wingStyle } from '../wing.js';
import { ATTACK_SET } from '../attack.js';
import { BOX_PLAY, boxOn, boxSpot } from '../boxplay.js';
import { ROLE_PLAY, roleOf } from '../roleplay.js';
import { dropOf, fillsGap } from '../falsenine.js';
import { MID_RUN, midRunOn } from '../midrun.js';
import { tiredSpread } from '../tiredshape.js';
import { PHIL, philOffer } from '../philosophy.js';
import { DEEP, deepBlock } from '../deepblock.js';
import { restSpot } from '../restdef.js';
import { LINE_LEVEL, lineShift } from '../linelevel.js';
import { blockCapU, coreOn } from '../tacticcore.js';
import { OFFBALL, burstNow, depthNoOffside, laneSpots, laneBlocker, laneValue, overlapRun, shadowCost } from '../offball.js';

// Läuft gerade ein Pass zu einem Mitspieler dieses Teams? Dann gilt er, bis jemand
// anderes den Ball berührt oder nach drei Sekunden.
export function incomingPass(m, team) {
  const ps = m.pass;
  if (!ps || ps.team !== team) return null;
  if (m.ball.lastTouch !== ps.kicker || m.time - ps.time > 3 || m.ball.holder) {
    m.pass = null;
    return null;
  }
  const r = getPlayer(m, ps.targetId);
  return r && r.state === 'normal' ? r : null;
}

// Wo erreicht der Adressat den rollenden Ball am frühesten? Der Ball wird mit
// dem Bodenmodell aus ball.js (Rollwiderstand + Luftwiderstand ∝ v²) vorausberechnet; der Spieler läuft zum ersten erreichbaren Punkt.
// Abpraller (Punkt 21): Spielwerte. react – Reaktionszeit (s), bis der Spieler losläuft (hergeleitet: einfache
// Reaktionszeit auf visuelle Reize ~0,2 s); pool – so viele der Nächsten werden geprüft; minSpeed – darunter rollt der Ball aus.
// pass – auch beim Pass des Gegners (FIS 2.0 Folgeauftrag 5, Nutzerentscheid 2026-12-14): Wer den Ball vor dem Adressaten erreicht,
//        läuft auf diesen Abfangpunkt statt auf den Ball. Diagnose (press:hoch, 60 Spiele): echte Blocker im Passweg kamen dem Ball
//        im Schnitt nur auf 1,3 m (7er) bzw. 4,7 m (Großfeld) nahe; kam er in Reichweite, gewannen sie ihn in 75–92 %. Aus = wie vorher.
//        Nur bei hohem Pressing (Nutzerentscheid 2026-12-14): für alle Mannschaften verkürzte es jeden Ballbesitz um 10–13 %
//        (qa-fis, Pässe je Ballbesitz 9er/Großfeld). An seit 2026-12-14 zusammen mit hipress.js HIPRESS (Messung dort).
export const ANTICIPATE = { on: true, react: 0.2, pool: 4, minSpeed: 2.5, pass: true };
export const LOOSE_ACTIONS = new Set(['block', 'save', 'tackle', 'header']);
// Wo und wann erreicht p den freien Ball frühestens? Flug ballistisch (fast ungebremst), am Boden Rollmodell aus ball.js.
// Ohne Bande und Abpraller am Pfosten; erreichbar heißt: am Boden oder im Fallen unter Kopfhöhe.
export function reachSpot(m, p, react) {
  const { ball, pitch } = m;
  const speed = baseSpeed(p);
  const top = 1.75 * p.look.height + 0.35;
  const at = (spot, t) => ({ spot: clampToPitch(pitch, spot.x, spot.z, 0.3), t });
  // Mit der Ballphysik aus Punkt 23 (Luftwiderstand, Effet, Aufsetzen): Bahn aus ball.js flightPath, Flug und Rollen in einem.
  if (BALL_AIR.on) {
    let last = null;
    const path = flightPath(m);
    for (let i = 0, q; (q = path.at(i)); i++) {
      last = q;
      if ((q.y <= 0.3 || (q.y < top && q.vy < 0)) && dist2d(p.pos, q) <= speed * Math.max(0, q.t - react) + 0.4) return at(q, q.t);
    }
    return at(last, last.t + dist2d(p.pos, last) / speed);
  }
  let x = ball.pos.x, z = ball.pos.z, t0 = 0;
  let vx = ball.vel.x, vz = ball.vel.z;
  if (ball.pos.y > 0.3 || ball.vel.y > 1) {
    for (let t = 0.05; t <= 2.5; t += 0.05) {
      const y = ball.pos.y + ball.vel.y * t - 4.905 * t * t;
      const s = { x: ball.pos.x + ball.vel.x * t, z: ball.pos.z + ball.vel.z * t };
      if (y < top && ball.vel.y - 9.81 * t < 0 && dist2d(p.pos, s) <= speed * Math.max(0, t - react) + 0.4) return at(s, t);
      if (y <= 0.3) { x = s.x; z = s.z; t0 = t; vx *= 0.88; vz *= 0.88; break; }
    }
  }
  const v0 = hypot(vx, vz);
  let s = { x, z };
  for (let t = 0; t <= 2.5; t += 0.1) {
    const f = v0 > 1e-6 ? rollDistance(v0, t, pitch.surface) / v0 : 0;
    s = { x: x + vx * f, z: z + vz * f };
    if (dist2d(p.pos, s) <= speed * Math.max(0, t0 + t - react) + 0.4) return at(s, t0 + t);
  }
  return at(s, t0 + 2.5 + dist2d(p.pos, s) / speed);
}

// Anteil des Lauftempos, mit dem p auf d Meter noch ankommt, ohne zu überlaufen: v = √(2 · a · d), a mit etwas Reserve
// (ARRIVE_BRAKE der Bremskraft), geteilt durch das Trabtempo – unter 1 wird nicht mehr gesprintet.
const ARRIVE_BRAKE = 0.75;
export function arriveScale(p, d) {
  const jog = baseSpeed(p) * (0.72 + 0.28 * p.stamina);
  const v = Math.sqrt(2 * INERTIA.brake * ARRIVE_BRAKE * Math.max(0, d - 0.3));
  return v >= jog * 1.28 ? 1 : Math.max(0.15, v / jog);
}

export function receiveSpot(m, p) {
  const { ball, pitch } = m;
  const speed = baseSpeed(p);
  let spot = { x: ball.pos.x, z: ball.pos.z };
  // Hoher Ball: fliegt fast ungebremst (ball.js: 4 %/s in der Luft) – hin, wo er landet, bei einer Flanke
  // schon dorthin, wo er in Kopfhöhe ankommt. Mit der Rollreibung lief der Abnehmer zu kurz, dem Passgeber
  // entgegen. Lange Bälle köpft er nicht: Das kostete den Ball und fast ein halbes Tor je Spiel.
  if (ball.pos.y > 0.5 || ball.vel.y > 1) {
    const cross = !!m.pass?.cross;
    const top = 1.75 * p.look.height + 0.35;
    // Mit BALL_AIR aus der vorausberechneten Bahn (Luftwiderstand, Effet), sonst Wurfparabel.
    const path = BALL_AIR.on ? flightPath(m) : null;
    for (let i = 0, t = 0.05; path ? i < path.n : t <= 2.5; i++, t += 0.05) {
      const q = path?.at(i);
      const tt = q ? q.t : t;
      const y = q ? q.y : ball.pos.y + ball.vel.y * t - 4.905 * t * t;
      spot = q ? { x: q.x, z: q.z } : { x: ball.pos.x + ball.vel.x * t, z: ball.pos.z + ball.vel.z * t };
      const head = cross && y > 1.35 && y < top && (q ? q.vy : ball.vel.y - 9.81 * t) < 0; // im Fallen in Kopfhöhe
      if ((head || y <= 0.3) && dist2d(p.pos, spot) <= speed * tt + 0.4) break;
      if (y <= 0.3) break;
    }
    return clampToPitch(pitch, spot.x, spot.z, 0.3);
  }
  // Bandenpass (m.pass.board): Solange der Ball noch zur Bande läuft, ist der Weg hinter der Bande nur halb so schnell in z.
  const board = m.pass?.board && Math.sign(ball.vel.z) === m.pass.board ? m.pass.board * (pitch.halfWidth - BALL_RADIUS) : null;
  const v0 = hypot(ball.vel.x, ball.vel.z);
  for (let t = 0.1; t <= 2.5; t += 0.1) {
    const f = v0 > 1e-6 ? rollDistance(v0, t, pitch.surface) / v0 : 0; // Anteil der Anfangsgeschwindigkeit als Weg
    spot = { x: ball.pos.x + ball.vel.x * f, z: ball.pos.z + ball.vel.z * f };
    if (board !== null && (spot.z - board) * m.pass.board > 0) spot.z = board - (spot.z - board) * BOARD_BOUNCE;
    if (dist2d(p.pos, spot) <= speed * t + 0.4) break;
  }
  return clampToPitch(pitch, spot.x, spot.z, 0.3);
}

// Wo gehört ein Spieler gerade hin? Grundposition aus dem System, verschoben mit
// dem Ball (der Block wandert mit) und je nach Spielstil höher, tiefer, breiter.
export function anchor(m, p, possession) {
  const { pitch, ball } = m;
  const st = styleOf(m, p.team);
  const s = attackDir(m, p.team);
  const e = p.formationEntry ?? { x: -0.4, z: 0 };
  const adv = clamp((ball.pos.x * s) / pitch.halfLength, -1, 1);
  const mood = m.manager && p.team === m.coachTeam ? (m.mentality === 'offensive' ? 0.08 : m.mentality === 'defensive' ? -0.1 : 0) : 0;
  let u;
  if (possession) {
    u = e.x * 0.95 + st.push * 1.3 + adv * (p.role === 'def' ? 0.6 : 0.45) + st.line * 0.5 + mood + (p.role === 'fwd' ? 0.06 : p.role === 'mid' ? 0.03 : 0);
    if (st.fwdDrop && p.role === 'fwd') u -= 0.14 * st.fwdDrop; // Stürmer kommt entgegen
  }
  else if (deepBlock(st)) {
    // Tiefer Block kompakt (deepblock.js DEEP): enger zusammen, Stürmer arbeiten mit nach hinten (kein Halten vorn, kein Lauern).
    // Zusammenschieben auf die Abwehrhöhe (ref = Systemplatz der Abwehr), nicht auf die Feldmitte – sonst rückt die Kette mit vor.
    const k = st.compact * tiredSpread(m, p.team);
    u = (DEEP.ref + (e.x - DEEP.ref) * DEEP.squeeze) * k + adv * 0.22 + st.line + mood - 0.04;
    if (p.role === 'fwd' && DEEP.keepFwd) u += st.fwdHold; // eine Spitze bleibt für den Konter (ohne Lauern)
  }
  else {
    u = e.x * st.compact * tiredSpread(m, p.team) + adv * 0.22 + st.line + mood - 0.04; // müde: weniger kompakt (tiredshape.js)
    if (p.role === 'fwd') u += st.fwdHold;
    // Stürmer lauert: Steht die gegnerische Abwehr hoch (viel Platz dahinter), bleibt er
    // auf Höhe ihrer letzten Linie, statt mit nach hinten zu arbeiten – für den Konter.
    const lurk = lurking(m, p);
    if (lurk > 0) u = Math.max(u, u + ((m.defLine[1 - p.team] * s - 1.5) / pitch.halfLength - u) * lurk);
    // Hohes Pressing: Hat der Gegner den Ball in seiner Hälfte, schiebt der ganze Block nach.
    if (st.pressZone === 'high' && adv > 0) u += adv * (p.role === 'def' ? 0.11 : 0.3); // die Abwehr nur halb – einer muss den langen Ball ablaufen
    // Taktik-Kern A1 (tacticcore.js TACTIC_CORE.block): im geordneten Block höchstens gap m vor dem eigenen Mittelfeld.
    if (p.role === 'fwd' && coreOn(m)) {
      let mx = 0, mn = 0;
      for (const q of m.players) if (q.team === p.team && q.role === 'mid') (mx += (q.formationEntry ?? { x: -0.4 }).x), mn++;
      const midU = mn ? (mx / mn) * st.compact * tiredSpread(m, p.team) + adv * 0.22 + st.line + mood - 0.04 + (st.pressZone === 'high' && adv > 0 ? adv * 0.3 : 0) : null;
      const cap = blockCapU(m, p, midU);
      if (cap != null) u = Math.min(u, cap);
    }
  }
  // Kettenhöhe je Pressingbefehl (linelevel.js LINE_LEVEL): ganzer Block so verschoben, dass die Abwehr auf der Zielhöhe steht.
  if (!possession && LINE_LEVEL.on) {
    let dx = Infinity;
    for (const q of m.players) if (q.team === p.team && q.role === 'def') dx = Math.min(dx, (q.formationEntry ?? { x: -0.4 }).x);
    if (Number.isFinite(dx)) {
      const k = st.compact * tiredSpread(m, p.team);
      const defU = deepBlock(st) ? (DEEP.ref + (dx - DEEP.ref) * DEEP.squeeze) * k + adv * 0.22 + st.line + mood - 0.04
        : dx * k + adv * 0.22 + st.line + mood - 0.04 + (st.pressZone === 'high' && adv > 0 ? adv * 0.11 : 0);
      u += lineShift(m, p.team, defU);
    }
  }
  // Nicht auf die eigene Torlinie zurückfallen: Die Abwehr steht höchstens an der
  // Strafraumkante, das Mittelfeld davor.
  u = clamp(u, p.role === 'def' ? -0.74 : p.role === 'mid' ? -0.52 : -0.35, 0.82);
  let x = u * pitch.halfLength * s;
  // Rollenverhalten (roleplay.js ROLE_PLAY.six): Der 6er steht tiefer als die übrigen zentralen Mittelfeldspieler.
  const six = ROLE_PLAY.on && ROLE_PLAY.six && p.role === 'mid' && roleOf(m, p) === '6' ? ROLE_PLAY.sixBack : 0;
  if (six) x = (x * s - six) * s;
  // Spielaufbau (ROLE_PLAY.build): Torwart hält den Ball – IV breit an die Strafraumgrenze, als Anspielstation.
  if (ROLE_PLAY.on && ROLE_PLAY.build && possession && p.role === 'def' && ball.holder != null && roleOf(m, p) === 'IV') {
    const h = m.players.find((q) => q.id === ball.holder);
    if (h && h.team === p.team && h.role === 'gk') return { x: (-pitch.halfLength + ROLE_PLAY.bDepth) * s, z: (Math.sign(p.home.z) || 1) * pitch.halfWidth * ROLE_PLAY.bWide };
  }
  let boxRun = null; // z-Ziel für den Lauf in den Strafraum (s. u.)
  // Bei eigenem Ballbesitz: Die Abwehr bleibt hinter dem Ball, Mittelfeld und
  // Sturm bieten sich davor an – sonst gibt es keinen Pass nach vorne.
  if (possession) {
    const bx = ball.pos.x * s;
    const top = pitch.halfLength - 3;
    if (p.role === 'def') {
      // Abstand der Abwehr zum Ball und Höhe der Linie folgen dem Engagement: wer vorne
      // mitmacht, steht dicht am Ball (Raum im Rücken), wer absichert, bleibt weiter weg.
      const c = commitment(m, p.team);
      const up = PUSH_UP.on ? PUSH_UP.def * Math.max(0, c) : 0; // Aufrücken wirksam (PUSH_UP.def)
      x = Math.min(x * s, bx - 4 + 2.5 * c + up, pitch.halfLength * (0.3 + st.line + 0.2 * c) + up) * s;
      // Restverteidigung / abgesicherte Seite: bleibt hinter der Mittellinie.
      if (staysBack(m, p, st)) x = Math.min(x * s, -pitch.halfLength * 0.1) * s;
      // Offensiv: Der ballnahe Außenverteidiger schiebt mit nach vorn (hinten wird es dünn).
      else {
        const j = overlap(m, p);
        if (j > 0) x = (x * s + (Math.min(bx + 2, top) - x * s) * j) * s;
        // Flügelteam (wing.js WING_REBUILD.av): ballseitiger Außenverteidiger bis avGap m an den Ball.
        if (wingFullbackUp(m, p)) x = Math.max(x * s, Math.min(bx - WING_REBUILD.avGap, top)) * s;
      }
    } else if (p.role === 'mid') {
      // Defensiv: Das Mittelfeld bleibt hinter dem Ball statt sich davor anzubieten.
      const cm = commitment(m, p.team);
      const hold = clamp((-cm - 0.15) / 0.6, 0, 1);
      const up = PUSH_UP.on ? PUSH_UP.mid * Math.max(0, cm) : 0; // Aufrücken wirksam (PUSH_UP.mid)
      x = Math.min(Math.max(x * s, bx + (OFFBALL.on && OFFBALL.front ? OFFBALL.fMid : 2) - 5 * hold - six + up), top) * s; // front: offball.js
      // Aufbau über außen (wideout.js WIDE_OUT.high): Die Außen bieten sich push m vor dem Ball an.
      if (WIDE_OUT.high && wideOn(m) && Math.abs(p.home.z) > pitch.halfWidth * 0.3 && st.channel !== 'centre') x = Math.min(Math.max(x * s, bx + WIDE_OUT.push), top) * s;
      // Flügelspiel (WING_PLAY.high, wing.js): Ball vor at · halbe Länge – die Außen rücken vor den Ball.
      if (WING_PLAY.high && wingFor(m, st) && bx > pitch.halfLength * WING_PLAY.at && Math.abs(p.home.z) > pitch.halfWidth * 0.3 && st.channel !== 'centre') x = Math.min(Math.max(x * s, bx + WING_PLAY.push), top) * s;
    }
    else if (p.role === 'fwd') {
      // „Stürmer lässt sich fallen" (dropK): kurz vor den Ball, nicht lauern – sonst
      // schob das Lauern die Spitze fast immer an die letzte Linie zurück (gemessen: kein Unterschied).
      const d = dropOf(m, p, st);
      const drops = d >= 0.5;
      const normal = Math.max(x * s, bx + 6 - 4 * st.fwdDrop);
      x = normal + (bx + 3 - normal) * d;
      // In die Tiefe: auf Höhe der letzten Linie lauern, bereit zum Start.
      // Auch ohne Befehl, wenn hinter der gegnerischen Abwehr Platz ist (siehe lurking).
      if ((st.through > 0.3 || (!drops && lurking(m, p) > 0)) && m.defLine) x = Math.max(x, m.defLine[1 - p.team] * s - 1);
      // Angriff gegen den geordneten Gegner (attack.js ATTACK_SET.ahead): Ball in der gegnerischen Hälfte – an die letzte Linie.
      if (ATTACK_SET.on && ATTACK_SET.ahead && bx > 0 && m.defLine) x = Math.max(x, m.defLine[1 - p.team] * s - OFFSIDE_MARGIN);
      x = Math.min(x, top) * s;
    }
    // Ball außen im letzten Drittel: Stürmer zwischen die Pfosten, der Mittelfeldmann von der anderen
    // Seite an den langen Pfosten – sonst kommt jede Flanke ins Leere.
    const wideBall = Math.abs(ball.pos.z) > pitch.halfWidth * WIDE_LANE && bx > pitch.halfLength * BOX_RUN_FROM;
    const farMid = p.role === 'mid' && Math.sign(p.home.z) === -Math.sign(ball.pos.z) && Math.abs(p.home.z) > pitch.halfWidth * 0.3;
    // Steht die Spitze nah am Ball, bleibt sie Anspielstation (Doppelpass, Ablage) – dann läuft nur der ballferne Außen.
    // Angriff gegen den geordneten Gegner (attack.js ATTACK_SET.box): Ball im Angriffsdrittel, auch in der Mitte – Stürmer in den Strafraum.
    const setBox = ATTACK_SET.on && ATTACK_SET.box && p.role === 'fwd' && bx > pitch.halfLength * ATTACK_SET.from;
    // Spiel in den Strafraum (boxplay.js BOX_PLAY.fill): feste Plätze im Strafraum, sobald der Ball in Tornähe ist.
    const fill = boxOn(m) && BOX_PLAY.fill ? boxSpot(m, p, s) : null;
    if (fill) {
      x = Math.max(x * s, fill.x * s) * s;
      boxRun = fill.z;
    } else if ((wideBall || setBox) && ((p.role === 'fwd' && dist2d(p.pos, ball.pos) > 9) || (wideBall && farMid))) {
      const gap = boxAttackOn(m) ? boxGap(m, p.team, p) : null;
      if (gap) {
        // BOX_ATTACK: in die Lücke statt an einen festen Punkt (vor der Flanke onside, siehe Abseitsgrenze unten).
        x = Math.max(x * s, Math.min(Math.abs(gap.x), top)) * s;
        boxRun = gap.z;
      } else {
        const gx = pitch.halfLength - (p.role === 'fwd' ? 4.5 : 6.5);
        x = Math.max(x * s, Math.min(gx, top)) * s;
        boxRun = -Math.sign(ball.pos.z) * (p.role === 'fwd' ? 0.4 : 1.6) * pitch.goalHalfWidth;
      }
    }
    // Falsche Neun (falsenine.js): Einer stößt in die Lücke an der letzten Linie.
    if (boxRun == null && m.defLine && fillsGap(m, p, st)) x = Math.max(x * s, Math.min(m.defLine[1 - p.team] * s - OFFSIDE_MARGIN, top)) * s;
    // Der 8er rückt nach (midrun.js MID_RUN): Ball im letzten Drittel – der dem Strafraum nächste 8er sprintet hinein.
    if (boxRun == null && p.role === 'mid' && (midRunOn(m) || (wingRebuild(m) && WING_REBUILD.run && wingStyle(m, p.team))) && bx > pitch.halfLength * MID_RUN.from && roleOf(m, p) === '8' && leadEight(m, p, s)) {
      x = Math.max(x * s, Math.min(pitch.halfLength - MID_RUN.depth, top)) * s;
      boxRun = -(Math.sign(ball.pos.z) || 1) * MID_RUN.z * pitch.goalHalfWidth;
    }
    // Laufwunder (profiles.js LUNG.fwd): geht bei Ball im letzten Drittel mit in den Strafraum, in jedem Format.
    if (boxRun == null && p.role === 'mid' && LUNG.on && LUNG.fwd && bx > pitch.halfLength * MID_RUN.from && m.ball.lastTouch !== p.id && p.stamina > LUNG.minSt && hasProfile(p, 'laufwunder')) {
      x = Math.max(x * s, Math.min(pitch.halfLength - MID_RUN.depth, top)) * s;
      boxRun = -(Math.sign(ball.pos.z) || 1) * MID_RUN.z * pitch.goalHalfWidth;
    }
    // Großfeld mit Abseits: Vorne bleibt man knapp vor der letzten Linie, solange der Ball dahinter ist.
    if (pitch.offside && m.defLine && p.role !== 'def' && !(boxRun != null && timedRun(m, p))) x = Math.min(x * s, Math.max(m.defLine[1 - p.team] * s - OFFSIDE_MARGIN + lineErr(p), bx)) * s;
  }
  const width = possession ? st.width : st.defWidth;
  let z = p.home.z * width + ball.pos.z * (possession ? 0.2 : 0.32);
  // Breite im Ballbesitz: Die Außen (Mittelfeld, Sturm) gehen an die Seitenlinie, auch der ballferne –
  // vorher rückten sie zur Mitte (gemessen: im Schnitt 0,44 der halben Breite statt 0,55 laut System).
  if (possession && p.role !== 'def' && Math.abs(p.home.z) > pitch.halfWidth * 0.3 && st.channel !== 'centre') z = Math.sign(p.home.z) * Math.max(Math.abs(z), Math.min(pitch.halfWidth * STRETCH * Math.min(1.15, width), pitch.boundary === 'walls' ? pitch.halfWidth - 2.5 : Infinity)); // an der Mauer prallt sonst jeder Pass ab
  // Angriffsseite: Mittelfeld und Sturm schieben rüber und bieten sich dort an.
  if (possession && st.focus) z += st.focus * s * pitch.halfWidth * (p.role === 'def' ? 0.12 : sideShift(m, ball.pos.x * s) ? 0.4 : 0);
  // Seite absichern: Der Block verschiebt gegen den Ball dorthin.
  if (!possession && st.cover) z += st.cover * s * pitch.halfWidth * COVER_SHIFT;
  if (possession && NEW_STYLES.on) z = laneZ(m, p) ?? z; // Positionsspiel: fünf Bahnen (newstyles.js)
  if (boxRun != null) z = boxRun;
  z = clamp(z, -pitch.halfWidth * 0.9, pitch.halfWidth * 0.9);
  return boxRun != null ? { x, z, box: true } : { x, z };
}

// Ist p der 8er seines Teams, der dem Strafraum am nächsten ist (nicht am Ball)? (midrun.js MID_RUN)
function leadEight(m, p, s) {
  if (m.ball.lastTouch === p.id) return false;
  const gx = (m.pitch.halfLength - MID_RUN.depth) * s;
  const d = (q) => Math.hypot(q.pos.x - gx, q.pos.z);
  return !m.players.some((q) => q.team === p.team && q !== p && q.state === 'normal' && q.role === 'mid' && m.ball.lastTouch !== q.id && roleOf(m, q) === '8' && (d(q) < d(p) || (d(q) === d(p) && q.id < p.id)));
}

// Lauert dieser Stürmer gegen den Ball vorne? Je mehr Platz hinter der gegnerischen
// Abwehr, desto eher (0 … 1). Sichtbar für jeden auf dem Platz, keine versteckte Info.
export function lurking(m, p) {
  if (p.role !== 'fwd' || !m.defLine) return 0;
  const lineX = m.defLine[1 - p.team] * attackDir(m, p.team);
  return clamp((m.pitch.halfLength - lineX - LURK_GAP) / 6, 0, 1);
}

// Schiebt dieser Abwehrspieler bei Ballbesitz mit nach vorn? Nur der ballnahe von
// mindestens zwei, nie einer aus der Restverteidigung. 0 … 1, je nach Engagement.
export function overlap(m, p) {
  let j = clamp((commitment(m, p.team) - 0.15) / 0.6, 0, 1);
  // Rollenverhalten (roleplay.js ROLE_PLAY.fb): Außenverteidiger rückt bei Ball in der gegnerischen Hälfte auch ohne offensiven Stil mit auf.
  if (ROLE_PLAY.on && ROLE_PLAY.fb && m.ball.pos.x * attackDir(m, p.team) > 0 && roleOf(m, p) === 'AV') j = Math.max(j, ROLE_PLAY.fbJ);
  if (j <= 0 || !m.ball.pos.z) return 0;
  const defs = m.players.filter((d) => d.team === p.team && d.role === 'def' && d.state === 'normal');
  if (defs.length < 2 || staysBack(m, p, styleOf(m, p.team))) return 0;
  return Math.sign(p.home.z) === Math.sign(m.ball.pos.z) ? j : 0;
}

// Bleibt dieser Abwehrspieler bei Ballbesitz hinten? (Konter absichern, Seite absichern)
function staysBack(m, p, st) {
  if (st.cover && Math.sign(p.home.z * attackDir(m, p.team)) === Math.sign(st.cover)) return true;
  if (!st.rest) return false;
  const defs = m.players.filter((d) => d.team === p.team && d.role === 'def').sort((a, b) => Math.abs(a.home.z) - Math.abs(b.home.z));
  return defs.indexOf(p) < st.rest;
}

// Gameplay 2.0 (Punkt 20, Freilaufen): Gemessen stand im Schnitt nur 0,1–0,3 Mitspieler frei anspielbar vor dem Ballführenden
// (scripts/play-audit.mjs, openAhead). Neu: auch 5 m weiter weg nach freiem Raum suchen (ring), zugestellte Plätze nach `recheck` s
// neu wählen, Abstand `near` m zum Ball halten und zügig hinlaufen (Sprint ab `sprint` m Rückstand). Spielwerte.
export const SUPPORT_FREE = { on: true, ring: 5, recheck: 0.3, near: 4, sprint: 5 };
// Aufrücken wirksam (Nutzer 2026-12-17, Befehle wirksam machen): Diagnose Großfeld, Befehl „Aufrücken“ das ganze Spiel: Schwerpunkt
// im Ballbesitz nur +2,9 m, im Angriffsdrittel +0,23 Spieler, vor dem Ball +0,09 – die Ballregeln unten (Mittelfeld ≥ 2 m vor dem Ball,
// Abwehr ≤ 4 m hinter dem Ball) überdecken die vorgeschobene Grundposition. Mit Schalter wirkt das Engagement (plan.js commitment,
// > 0 bei Aufrücken, Risiko, offensivem Stil) auch dort: Mittelfeld mid · c m weiter vor den Ball, Abwehr def · c m dichter heran.
// Teile einzeln messen (mid oder def 0 = aus). Spielwerte.
export const PUSH_UP = { on: false, mid: 6, def: 4 };
const SUPPORT_RING = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]].map(([x, z]) => [x * SUPPORT_FREE.ring, z * SUPPORT_FREE.ring]);

export function supportSpot(m, p, dt) {
  const { ball, pitch, rng } = m;
  p.supportTimer = (p.supportTimer ?? 0) - dt;
  const boxNow = (p.role === 'fwd' || p.role === 'mid') && Math.abs(ball.pos.z) > pitch.halfWidth * WIDE_LANE && ball.pos.x * attackDir(m, p.team) > pitch.halfLength * BOX_RUN_FROM;
  if (boxNow !== !!p.boxState) {
    p.boxState = boxNow;
    p.supportTimer = 0; // Ball kommt nach außen (oder wieder weg): sofort neu entscheiden
  }
  // Freilaufen (Gameplay 2.0, Punkt 20): Ist der gewählte Platz inzwischen zugestellt (Gegner in der Passlinie oder dicht dran),
  // wird gleich neu gesucht statt bis zu 1,4 s weiter dorthin zu laufen.
  if (p.supportSpot && p.supportTimer > 0 && SUPPORT_FREE.on && !p.supportSpot.box && m.time - (p.supportCheck ?? -9) >= SUPPORT_FREE.recheck) {
    p.supportCheck = m.time;
    const sp = p.supportSpot;
    const laneTol = OFFBALL.on && OFFBALL.shadow ? OFFBALL.shW : 1.2; // Passweg freilaufen (offball.js OFFBALL.shadow)
    const inLane = (o) => (OFFBALL.on && OFFBALL.shadow ? laneBlocker(o, ball.pos, sp, laneTol, distToSegment) < laneTol : distToSegment(o.pos, ball.pos, sp) < laneTol);
    if (m.players.some((o) => o.team !== p.team && o.state === 'normal' && (dist2d(o.pos, sp) < 2 || inLane(o)))) p.supportTimer = 0;
  }
  // RUNS.hold: Wer im Abseits steht, sucht sofort einen neuen Platz (vor der Linie).
  // RUN_TIMING.depth: Lauf in die Tiefe hat Vorrang (runs.js).
  const dr = depthRun(m, p);
  if (dr) return dr;
  // Laufwege ohne Ball (offball.js OFFBALL): Hinterlaufen des Außenverteidigers, Lauf auf die Kette ohne Abseits.
  const ob = overlapRun(m, p) ?? depthNoOffside(m, p);
  if (ob) return ob;
  const rs = restSpot(m, p); // Restverteidigung (restdef.js REST): Konter-Abnehmer zustellen
  if (rs) return rs;
  // Umschalten nach Ballgewinn (TRANSITION.runs, transition.js): Gegner ungeordnet – sofort in die Tiefe, im Sprint.
  if (TRANSITION.on && TRANSITION.runs && p.role !== 'def' && p.role !== 'gk' && transitionOf(m, p.team) === 'open') {
    const s = attackDir(m, p.team);
    let x = Math.min(p.pos.x * s + TRANSITION.push, pitch.halfLength - 4);
    if (pitch.offside) x = Math.min(x, Math.max(offsideLineX(m, p.team) - OFFSIDE_MARGIN + lineErr(p), ball.pos.x * s));
    if (x > p.pos.x * s + 1) return { ...clampToPitch(pitch, x * s, p.pos.z, 1), box: true };
  }
  if (RUNS.on && RUNS.hold && p.supportSpot && p.supportTimer > 0 && !p.supportSpot.box && p.role !== 'def' && offsideSelf(m, p)) p.supportTimer = 0;
  const burst = burstNow(m, p); // Freilaufen im richtigen Moment (offball.js OFFBALL.timing): sofort neu wählen
  if (p.supportSpot && p.supportTimer > 0 && !burst) return { ...p.supportSpot };
  rollLineErr(m, p); // RUN_TIMING.misjudge: neue Einschätzung der Linie

  const s = attackDir(m, p.team);
  // Mit Auslinien nicht direkt an der Linie anbieten.
  const margin = pitch.boundary === 'lines' ? 2.5 : 1.2;
  // Bei Ballbesitz rücken alle auf: Stürmer laufen in die Tiefe, das Mittelfeld
  // bietet sich davor an. Die Abwehr bleibt als Absicherung hinter dem Ball.
  // Ausgangspunkt ist die eigene Position im System; von dort sucht man sich
  // eine freie Anspielstation in der Nähe – der Raum darf genutzt werden, die
  // Position bleibt erkennbar.
  const a = anchor(m, p, true);
  // Lauf in den Strafraum (Ball außen im letzten Drittel): direkt hin, nicht den Gegnern ausweichen – sonst
  // mied der Stürmer genau den Raum, in den die Flanke kommt (gemessen: 13,5 m statt 3 m vor der Torlinie).
  const st = styleOf(m, p.team);
  const demands = hasProfile(p, 'spielmacher') || hasProfile(p, 'ballmagnet');
  let base = clampToPitch(pitch, a.x, a.z, margin);
  // Spielphilosophie (philosophy.js PHIL.offer): nächste Anspielstationen bleiben in Passdistanz und meiden Gegner und Passweg stärker.
  const offer = !a.box && p.role !== 'def' && philOffer(m, p);
  if (offer) {
    const db = dist2d(base, ball.pos);
    if (db > PHIL.offerDist) base = clampToPitch(pitch, ball.pos.x + (base.x - ball.pos.x) * PHIL.offerDist / db, ball.pos.z + (base.z - ball.pos.z) * PHIL.offerDist / db, margin);
  }
  const lane = NEW_STYLES.on ? laneZ(m, p) : null; // Positionsspiel: entgegenkommen ja, aber in der eigenen Bahn (newstyles.js)
  if (lane != null && !a.box) base = clampToPitch(pitch, base.x, lane, margin);
  const offK = offer ? PHIL.offerK : 1;
  const drops = p.role === 'fwd' && dropOf(m, p, st) >= 0.5;
  const deep = p.role === 'fwd' ? (drops ? [[-2.5, 0], [-2.5, 2.5], [-2.5, -2.5]] : [[4, 0], [4, 2.5], [4, -2.5]]) : [];
  const back = p.role === 'def';
  const offsets = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2.5, 2.5], [2.5, -2.5], [-2.5, 2.5], [-2.5, -2.5], ...deep, ...(SUPPORT_FREE.on ? SUPPORT_RING : []), ...(back ? [] : laneSpots(m, base.z, burst))];
  let best = base;
  let bestScore = -Infinity;
  // RUNS.hold: Grenze für die Kandidaten – knapp vor der Abseitslinie (nicht beim getimten Lauf in den Strafraum).
  const holdX = RUNS.on && RUNS.hold && pitch.offside && !back && !a.box ? offsideLineX(m, p.team) - OFFSIDE_MARGIN + lineErr(p) : Infinity;
  for (const [ox, oz] of offsets) {
    const c = clampToPitch(pitch, base.x + ox * s, base.z + oz, margin);
    if (c.x * s > holdX) c.x = holdX * s;
    let score = (back || drops ? 0 : s * c.x * 0.05) - len(c.x - base.x, c.z - base.z) * 0.16;
    if (!back && (st.focus || st.channel)) score += laneScore(m, p, st, c, WIDE_ROUTE.on && WIDE_ROUTE.fwdBox && p.role === 'fwd') * 0.9;
    // Nicht auf den Ballführenden drauflaufen: Anspielstation heißt Abstand (Spielwert), sonst Gewühle am Ball.
    if (SUPPORT_FREE.on && !back) score -= Math.max(0, SUPPORT_FREE.near - dist2d(c, ball.pos)) * 0.5;
    if (lane != null && !a.box) score -= Math.abs(c.z - lane) * NEW_STYLES.lanes.keep;
    if (demands) for (const o of m.players) if (o.team !== p.team && dist2d(o.pos, c) < 3) score -= 0.4; // Spielmacher sucht sich freie Räume
    const nearK = ATTACK_SET.on && ATTACK_SET.ahead && p.role === 'fwd' && ball.pos.x * s > 0 ? ATTACK_SET.nearK : 1;
    for (const o of m.players) {
      if (o.team === p.team) continue;
      const d = dist2d(o.pos, c);
      if (d < 4) score -= (4 - d) * nearK * offK;
      if (distToSegment(o.pos, ball.pos, c) < 1.2) score -= 1.5 * offK;
    }
    for (const t of m.players) {
      if (t.team === p.team && t !== p && dist2d(t.pos, c) < 3) score -= 1;
    }
    // Raumkontrolle (space.js, Schalter SPACE.support): Kommt er dort vor dem Gegner an? Aus = wie vorher.
    if (SPACE.on && SPACE.support && !back) score += SPACE.support * (control(m, p.team, c, { own: arrival(p, c) }) - 0.5);
    if (OFFBALL.on && (OFFBALL.lanes || burst) && !back) score += laneValue(m, p, c, true);
    if (OFFBALL.on && OFFBALL.shadow && !back) score -= shadowCost(m, p, c, distToSegment); // Passweg frei (offball.js) // besetzte Längsstreifen meiden (offball.js)
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  if (a.box) {
    p.supportSpot = { ...best, box: true };
    p.supportTimer = 0.25;
    return { ...p.supportSpot };
  }
  if (burst) {
    p.supportSpot = { ...best, burst: true };
    p.supportTimer = OFFBALL.tHold;
    return { ...p.supportSpot };
  }
  p.supportSpot = { ...best };
  p.supportTimer = 1.0 + rng.next() * 0.4; // seltener umentscheiden = ruhigeres Bild
  return best;
}

// Befehl „Über außen“ (WIDE_ROUTE, Spielwert-Schalter): Wirkungstabelle Großfeld (200 Paare) – Flanken +2,9, Schüsse nach Flanke
// unverändert (0,68 → 0,67), übrige Schüsse −3,0, Tore −0,63. Der Kanal „außen“ zog alle Anspielstationen nach außen, auch die
// Stürmer – bei der Flanke fehlte der Abnehmer (im Strafraum 2,0 → 1,2 Mitspieler). fwdBox: Stürmer bleiben bei „außen“ zentral
// (allein: Tore −0,63 → −0,34, Strafraum unverändert 1,2). wait: bei Flankenwert > 0,7 (ai/decide.js) wird nur mit Abnehmer im
// Strafraum geflankt – vorher zu 75–80 % sofort, auch ohne; nur mit dem Befehl „Über außen“ (Nutzerentscheid „Nur beim Befehl“:
// überall gab es beim Stil „Flügel“ weniger hohe Flanken, wing.test). Aus = wie vorher (bitgleich).
export const WIDE_ROUTE = { on: true, fwdBox: true, wait: true };

// Wie gut passt eine Stelle zu Angriffsseite und -kanal? -1 … +1, gewichtet mit der
// Umsetzung des Spielers. centre: bei Kanal „außen“ trotzdem zentral (WIDE_ROUTE.fwdBox).
export function laneScore(m, p, st, pos, centre = false) {
  const side = (pos.z * attackDir(m, p.team)) / m.pitch.halfWidth; // -1 links … +1 rechts
  let v = st.focus ? st.focus * side : 0;
  if (st.channel === 'wide' && centre) v += 0.4 - Math.abs(side);
  else if (st.channel === 'wide') v += Math.abs(side) - 0.4;
  else if (st.channel === 'centre') v += 0.4 - Math.abs(side);
  return v; // Wie stark, regelt schon die Umsetzung (st.focus ist mit ihr gewichtet).
}

// Balancing-QA I7/I14 (docs/BALANCING-QA-25-I7-KOPFBALL.md, Nutzerentscheid 2026-12-03: nur Großfeld): Kopfballtore 3,5 % aller Tore
// (Premier League 13–19 %, Opta über premierleague.com), Kopfbälle aufs Tor 1,0 je Spiel, Verwertung 8,9 % (wie echt ≈ 10 %).
// Es fehlen Flanken (7,6 je Spiel). Mit dem Schalter wird auf dem Großfeld mul-mal so gern geflankt. mul ist ein Spielwert
// (per Messung eingestellt, Ziel 10–15 % Kopfballtore). Schalter aus = wie vorher.
export const BIG_CROSS = { on: false, mul: 1.5 };
// Gemessen: weder mehr Flanken (BIG_CROSS bis ×2,5) noch größere Kopfballreichweite (actions.js HEAD_REACH) bringen Kopfballtore –
// bei vielen Flanken steht keiner zentral im Strafraum. Nutzerentscheid 2026-12-03 „Strafraum-Läufe bauen“: Mit BOX_ATTACK greifen
// bei einer eigenen Flanke bis zu n Mitspieler (Mittelfeld, Sturm) die Zonen erster Pfosten, zweiter Pfosten, Elfmeterpunkt an.
// n ist ein Spielwert (per Messung eingestellt). Schalter aus = wie vorher.
// depth: Abstände vor dem Tor (m), width: seitlich in Torbreiten (½ Tor = 1). Kette der Kopfbälle (Bericht 25 Abschnitt 6): aus 6–9 m
// 18 % Tore je Kopfball aufs Tor, aus 9–12 m 3 % – darum zentral und nah (StatsBomb: 95 % der Kopfbälle aus der Breite des Fünfers).
// lead: Ausholzeit vor der Flanke (s), jitter: Streuung der Reaktion der Läufer (s), trap: Chance, dass die Abwehr herausrückt.
// Spielwerte (lead per Messung; jitter und trap gewählt).
export const BOX_ATTACK = { on: false, n: 2, depth: [4, 6, 8, 10, 12], width: [-1.6, -0.8, 0, 0.8, 1.6], lead: 0, jitter: 0.25, trap: 0.2 };
// Wie weit ein Mitspieler höchstens von der Zone weg sein darf, damit die Flanke dorthin geht: Flugzeit ≈ 1,5 s × Sprint ≈ 7 m/s
// (hergeleitet aus der Messung oben).
export const BOX_REACH = 10;
export const boxAttackOn = (m) => BOX_ATTACK.on && BOX_ATTACK.n > 0 && (m.pitch.base ?? m.pitch.id) === 'grossfeld';
// Freie Stelle im Strafraum (Nutzerhinweis 2026-12-03: Spieler suchen Räume, sprinten in Schnittstellen): Raster 4–12 m vor dem Tor,
// bis 1,6 Torbreiten zur Seite. Wertung: Abstand zum nächsten Gegner (Lücke) minus Laufweg (erreichbar), dazu leicht zur Mitte.
// avoid: schon vergebene Stellen (≥ 3 m Abstand). Gewichte gewählt (Spielwerte), Wirkung per Messung.
export function boxGap(m, team, p, avoid = []) {
  const { pitch } = m;
  const s = attackDir(m, team);
  const gw = pitch.goalHalfWidth;
  let best = null;
  for (const dx of BOX_ATTACK.depth) {
    for (const k of BOX_ATTACK.width) {
      const spot = { x: s * (pitch.halfLength - dx), z: k * gw };
      if (avoid.some((a) => dist2d(a, spot) < 3)) continue;
      let free = 9;
      for (const o of m.players) if (o.team !== team && o.state === 'normal') free = Math.min(free, dist2d(o.pos, spot) * (o.role === 'gk' ? 0.7 : 1));
      const score = free - 0.15 * dist2d(p.pos, spot) - 0.08 * Math.abs(spot.z) - 0.05 * dx;
      if (!best || score > best.score) best = { ...spot, score, free };
    }
  }
  return best;
}
export const crossK = (m) => (BIG_CROSS.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld' ? BIG_CROSS.mul : 1);
