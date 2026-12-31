// KI am Ball: Entscheidung (Schuss, Pass, Flanke, Dribbling), Steilpass, Zweikampf.
// Aus sim/ai.js verschoben (FIS 2.0 Schritt 3, docs/FIS-2.0-01-ARCHITEKTUR.md 2.1), Code unverändert.
import { NEW_STYLES, targetMan } from '../newstyles.js';
import { cap1, errScale, soft, sure, vs } from '../skill.js';
import { aimZ, SHOT_PICK, shootRel } from '../shotaim.js';
import { DRIBBLE_PICK, dribbleK, PASS_PICK, passK, passRisk } from '../actpick.js';
import { clamp, dist2d, len, norm } from '../../core/math.js';
import { hasTrait } from '../../data/traits.js';
import { attackDir, clampToPitch, distToSegment, getPlayer, wallPush } from '../players.js';
import { INERTIA, keeperBox, shortGame } from '../actions.js';
import { HABITS, cutsInside } from '../habits.js';
import { adherence, commitment, styleOf } from '../plan.js';
import { TASKS } from '../tasks.js';
import { fooled } from '../tricks.js';
import { hasProfile } from '../profiles.js';
import { backToGoal, comboDrive, comboK, comboReturn, cutbackMate, layoffMate, shotOn } from '../combos.js';
import { MIND, MIND_FX, mindOf, mindWeak } from '../mind.js';
import { LEVEL_TOL } from '../offside.js';
import { RUNS, offsideNow, seeChance } from '../runs.js';
import { TRANSITION, transitionSecure } from '../transition.js';
import { SETTLE, nearestOpp, settleMate, settling } from '../settle.js';
import { TAKE, takeTime } from '../takeball.js';
import { WING_PLAY, WING_REBUILD, wingOn, wingRebuild, wingStyle } from '../wing.js';
import { BLOCK, blockEngage, blockedAhead } from '../block.js';
import { ROLE_PLAY, roleOf } from '../roleplay.js';
import { POSSESS, safeOption, spaceAhead } from '../possess.js';
import { cornerChoice, cornerOn } from '../cornerset.js';
import { calm, needOn } from '../need.js';
import { TACTIC_CORE, coreHold, coreSafeOption, secureK } from '../tacticcore.js';
import { PHIL, philKeep, safeOrder } from '../philosophy.js';
import { DEEP_PASS, deepOn } from '../deeppass.js';
import { holdCross } from '../crosswait.js';
import { shotXg } from '../chances.js';
import { BOX_PLAY, boxOn, boxOption, carryValue, inArea } from '../boxplay.js';
import { LINE_DROP } from '../linedrop.js';
import { leadHold } from '../leadplay.js';
import { ACUTE_SHOT, ACUTE_Z, WIDE_LANE, aiSkill } from './common.js';
import { LINES, PRESS_BASE, pressEngage } from './team.js';
import { BOX_ATTACK, BOX_REACH, SUPPORT_FREE, arriveScale, boxAttackOn, boxGap, crossK, overlap, supportSpot, WIDE_ROUTE } from './support.js';
import { THROWIN, freeKickChoice, longThrowReady, throwInTarget } from './setplays.js';
import { opponentNear, topSpeed } from '../context.js';
import { PERCEPTION, perceiveAll } from '../perception.js';
import { SPRINT, VOLL, WALL, pressureOn } from '../profiles.js';
import { sideOn } from '../sidefocus.js';
import { WIDE_OUT, wideMan, wideOn } from '../wideout.js';

const BIG_PITCH_HL = 30; // halbe Länge (m), ab der die Schussreichweite gedeckelt wird (Sportplatz, Großfeld, Stadion)
const BIG_RANGE_CAP = 30; // m: größte Schussreichweite auf großen Plätzen (gemessen, 40 Spiele Großfeld: Median ~24 m, p90 ~28 m)
// Balancing-QA V4 (Torarmut I2): Schussreichweite auf großen Plätzen als schaltbare Schicht. Aus = BIG_RANGE_CAP wie vorher.
// cap ist ein Spielwert, gemessen in docs/BALANCING-QA-12-V4-ATTACK.md.
export const SHOT_RANGE = { on: false, cap: 30 };
// Schusswahl nach Chancenwert (ROADMAP 62, docs/FIS-2.0-46-URSACHEN.md): Auf dem Großfeld lag die Schussreichweite für jeden Spieler
// an der Kappe (30 m) – geschossen wurde, sobald die Lage es zuließ, egal wie gut der Schütze ist und welcher Stil gilt; 57 % der
// Schüsse aus 22–30 m. Mit Schalter SHOT_VALUE schießt die KI nur, wenn die Chance (chances.js shotXg: Entfernung, Winkel, Gegner in
// der Schussbahn, Torwart) mindestens min wert ist. Die Schwelle sinkt mit dem Stil-Schusswillen (style je Punkt), für gute Schützen
// (rel je Punkt, shotaim.js shootRel) und unter Druck (Gegner näher als near m: Faktor press – der Ball ist sonst ohnehin weg).
// Nur Großfeld. Spielwerte. An mit min 0,1 (Nutzerentscheid 2026-12-21): Tore 3,00 → 2,91, Schüsse aus 22–30 m 13,7 → 8,3 je Spiel.
// min 0,12 mit dem Abwehr-Paket (Nutzerentscheid 2026-12-24, docs/TAKTIK-KERN-05-KERN.md Abschnitte 9–12): gleicht einen Teil der Tore aus, die der
// kompakte Block kostet.
export const SHOT_VALUE = { on: true, min: 0.12, style: 0.15, rel: 0.3, near: 1.6, press: 0.6 };
function shotWorth(m, p, st, rel) {
  if (!SHOT_VALUE.on || (m.pitch.base ?? m.pitch.id) !== 'grossfeld') return true;
  const pressed = opponentNear(m, p, SHOT_VALUE.near, { field: true });
  const min = boxOn(m) && BOX_PLAY.shots ? (inArea(m, p.pos, attackDir(m, p.team)) ? BOX_PLAY.minIn : BOX_PLAY.minOut) : SHOT_VALUE.min; // boxplay.js
  const need = min * Math.max(0.3, 1 - SHOT_VALUE.style * (st.shoot ?? 0)) * Math.max(0.3, 1 - SHOT_VALUE.rel * rel) * (pressed ? SHOT_VALUE.press : 1);
  return shotXg(m, p) >= need;
}
const BIG_LONG_EXTRA = 0; // m: Distanzschuss-Band über der Reichweite – dort 0 (die Reichweite selbst ist schon der Fernschuss)

export function outfieldIntent(m, p, dt) {
  const { ball, pitch } = m;
  const s = attackDir(m, p.team);
  const oppGoal = { x: s * pitch.halfLength, z: 0 };

  if (ball.holder === p.id) {
    // Einwurf: kurz orientieren, dann werfen.
    p.holdTimer += dt;
    // Einwurf: warten, bis sich einer anbietet (throwInOffers) – aber nicht ewig.
    const sp = m.setPiece;
    const ownSp = sp?.type === 'throwin' && sp.takerId === p.id && !sp.taken;
    const wait = ownSp && p.holdTimer < THROWIN.wait && (sp.longPlan ? !longThrowReady(m, p, sp.longPlan) : !throwInTarget(m, p));
    if (p.holdTimer > 0.8 + leadHold(m, p.team) && !wait && !p.pending) { // bei Führung: Zeit lassen (leadplay.js LEAD.manage)
      // Nah an der gegnerischen Grundlinie: mal weit in den Strafraum (LONG_THROW), sonst kurz zu einer Anspielstation.
      const far = sp?.type === 'throwin' && sp.takerId === p.id && !sp.taken ? sp.longPlan ?? null : null;
      p.pending = far ? { type: 'pass', lofted: 'cross', longThrow: far, ttl: 0.5 } : { type: 'pass', ttl: 0.5, cone: -0.6 };
    }
    return { move: { x: 0, z: 0 }, sprint: false };
  }
  p.holdTimer = 0;

  if (m.chasers[p.team] === p.id) {
    const toGoal = norm(oppGoal.x - ball.pos.x, oppGoal.z - ball.pos.z);
    const rx = p.pos.x - ball.pos.x;
    const rz = p.pos.z - ball.pos.z;
    let ax = ball.pos.x - toGoal.x * 0.35;
    let az = ball.pos.z - toGoal.z * 0.35;
    // Steht der Spieler vor dem Ball, läuft er außen herum.
    if (rx * toGoal.x + rz * toGoal.z > 0.2) {
      const side = rx * -toGoal.z + rz * toGoal.x >= 0 ? 1 : -1;
      ax = ball.pos.x - toGoal.x * 0.9 - toGoal.z * side * 0.9;
      az = ball.pos.z - toGoal.z * 0.9 + toGoal.x * side * 0.9;
    }
    const fst = styleOf(m, p.team);
    // Ball an der Wand: nicht dahinter klemmen, sondern von der Feldseite kommen.
    const wall = wallPush(pitch, ball.pos);
    if (wall.near) {
      ax = ball.pos.x + wall.x * 0.45;
      az = ball.pos.z + wall.z * 0.45;
    }
    const dBall = dist2d(p.pos, ball.pos);
    if (p.setPieceAction === 'penalty' && dBall < 1.3) {
      // Elfmeter der KI: platziert in eine Ecke, selten halbhoch in die Mitte.
      p.setPieceAction = null;
      const gw = pitch.goalHalfWidth;
      const r = m.rng.next();
      const z = r < 0.12 ? m.rng.range(-0.3, 0.3) : (m.rng.chance(0.5) ? 1 : -1) * m.rng.range(gw * 0.45, gw * 0.95);
      p.pending = { type: 'shoot', power: m.rng.range(0.6, 0.85), target: { x: oppGoal.x, z }, ttl: 0.5, placed: true };
    }
    if (p.setPieceAction === 'cross' && dBall < 1.3) {
      p.setPieceAction = null;
      // Ecke der KI: meist hoch an den langen Pfosten, mal scharf an den ersten, mal kurz.
      const r0 = m.rng.next(), told = styleOf(m, p.team).corner, drilled = told && r0 < TASKS.share, r = told ? (r0 - TASKS.share) / (1 - TASKS.share) : r0; // einstudierte Ecke (tasks.js), der Rest wie sonst
      const zone = drilled ? told : cornerOn(m, 'aim') ? cornerChoice(r) : null; // cornerset.js
      p.pending = zone && m.setPiece?.type === 'corner' && m.setPiece.takerId === p.id ? { type: 'pass', ...(zone === 'short' ? null : { lofted: 'cross', driven: zone === 'near' }), zone, ttl: 0.4 } : m.setPiece?.type === 'corner' && m.setPiece.takerId === p.id
        ? r < 0.5 ? { type: 'pass', lofted: 'cross', zone: 'far', ttl: 0.4 } : r < 0.8 ? { type: 'pass', lofted: 'cross', driven: true, zone: 'near', ttl: 0.4 } : { type: 'pass', zone: 'short', ttl: 0.4 }
        : { type: 'pass', lofted: 'cross', cone: -0.8, ttl: 0.4 };
    }
    if (p.setPieceAction === 'freekick' && dBall < 1.3) {
      p.setPieceAction = null;
      p.pending = freeKickChoice(m, p, oppGoal);
    }
    const tackle = fooled(m, p) ? null : chooseTackle(m, p, dBall);
    if (tackle) return { tackle };
    p.dribbleDir = norm(oppGoal.x - p.pos.x, p.aimZ - p.pos.z);
    // In der Ecke nicht lange fackeln: abspielen oder raus Richtung Mitte.
    if (wall.corner && dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > 0.15) p.decideTimer = 0.15;
    // Pressingresistenz (PRESS_RESIST): Kommt ein Gegner heran, entscheidet er jetzt – bevor der ihn erreicht.
    if (PRESS_RESIST.on && dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > PRESS_RESIST.quick && pressComing(m, p)) p.decideTimer = PRESS_RESIST.quick;
    // Abspiel vor dem Kontakt (block.js BLOCK.release): Gegner im Weg nach vorn – jetzt entscheiden, nicht hineindribbeln.
    if (BLOCK.on && BLOCK.release && dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > BLOCK.quick && !shotOn(m, p, oppGoal) && blockedAhead(m, p)) p.decideTimer = BLOCK.quick;
    // Umschalten nach Ballgewinn (TRANSITION.secure, transition.js): frisch gewonnen und bedrängt – gleich abspielen, Ball sichern.
    if (TRANSITION.on && TRANSITION.secure && dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > TRANSITION.quick && transitionSecure(m, p)) p.decideTimer = TRANSITION.quick;
    // Taktik-Kern B1 (tacticcore.js TACTIC_CORE.secure): im Aufbau entscheidet er, sobald ein Gegner herankommt.
    if (dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > TACTIC_CORE.secure.quick && secureK(m, p) > 0 && pressComing(m, p)) p.decideTimer = TACTIC_CORE.secure.quick;
    // Abschlussinstinkt: In guter Lage vor dem Tor wird nicht lange gefackelt – sonst ist
    // der Ball weg, bevor er sich entschieden hat. Die Wand beim Doppelpass spielt direkt.
    if (dBall < 1.3 && !p.pending && !ball.holder && p.decideTimer > 0.1) {
      if (m.combo?.wall === p.id && !m.combo.returned) p.decideTimer = 0.1;
      else if (shotOn(m, p, oppGoal)) p.decideTimer = Math.min(p.decideTimer, (0.06 + 0.12 * (1 - cap1(vs(m, p, 'technique')))) * errScale(vs(m, p, 'technique')));
    }
    // Ball annehmen statt sofort weiterleiten (takeball.js TAKE); nicht in Schusslage und nicht als Wand beim Doppelpass.
    if (TAKE.on && dBall < 1.3 && !p.pending && !ball.holder && !(m.combo?.wall === p.id && !m.combo.returned) && !shotOn(m, p, oppGoal)) p.decideTimer = takeTime(m, p) || p.decideTimer;
    if (dBall < 1.3 && p.decideTimer <= 0 && !p.pending && !ball.holder) {
      // Amateure brauchen einen Moment, bis sie sich entscheiden.
      p.decideTimer = ((0.4 + (1 - cap1(vs(m, p, 'technique'))) * 0.4) * errScale(vs(m, p, 'technique')) + m.rng.next() * 0.25) / (aiSkill(m, p) * fst.tempo);
      // Druck lässt weniger Zeit zum Überlegen (perception.js, Unterschalter rush; Kompendium 1.2). Aus = wie vorher.
      if (PERCEPTION.on && PERCEPTION.rush) p.decideTimer *= 1 - PERCEPTION.rush * pressureOn(m, p);
      if (QUICK_PLAY.on && QUICK_PLAY.tempo) p.decideTimer *= 1 - QUICK_PLAY.tempo * playQ(m, p);
      aiDecide(m, p, oppGoal);
    }
    // Ball am Fuß: mit dem Ball nach vorne, nicht um ihn herumlaufen. Wer vor dem
    // Ball steht, zog ihn früher mit zurück Richtung eigenes Tor.
    const carrying = ball.lastTouch === p.id && ball.lastAction === 'dribble' && dBall < 1.1 && !ball.holder;
    if (carrying) return carryIntent(m, p, oppGoal, wall);
    // Anlaufen: Auf „locker" trabt der Gegner eher hin, auf „hart" sprintet er früh.
    const k = aiSkill(m, p);
    const intensity = k < 1 ? 0.8 : 1;
    const ls = m.looseSpot?.[p.team];
    if (ls && dBall > 1.2) {
      const dl = dist2d(p.pos, ls), k = INERTIA.on ? arriveScale(p, dl) : 1, n = norm(ls.x - p.pos.x, ls.z - p.pos.z);
      return { move: { x: n.x * k, z: n.z * k }, sprint: k >= 1 && dl > 1 && p.stamina > 0.25 };
    }
    // Mittelfeldblock (block.js BLOCK.hold): außerhalb der Pressingzone und ohne Auslöser nur stellen, gap m torseitig vor dem Ball.
    // Taktik-Kern A2 (tacticcore.js TACTIC_CORE.press): gleiche Stellbewegung, Pressinglinie je Spielweise.
    if (((BLOCK.on && BLOCK.hold) || (TACTIC_CORE.on && TACTIC_CORE.press.on)) && !ball.holder) {
      const opp = getPlayer(m, ball.lastTouch);
      const ps = m.pass, rcv = BLOCK.flight && ps && ps.team !== p.team && m.time - ps.time < 2 ? getPlayer(m, ps.targetId) : null;
      const c = opp && opp.team !== p.team && opp.role !== 'gk' && dist2d(opp.pos, ball.pos) < 1.5 ? opp
        : rcv && rcv.team !== p.team && rcv.role !== 'gk' && rcv.state === 'normal' && dist2d(rcv.pos, ball.pos) < dBall ? rcv : null;
      if (c && (BLOCK.on && BLOCK.hold ? !blockEngage(m, p.team, c) : coreHold(m, p.team, c))) {
        const at = c === opp ? ball.pos : c.pos;
        const og = norm(-s * pitch.halfLength - at.x, -at.z);
        const tx = at.x + og.x * BLOCK.gap, tz = at.z + og.z * BLOCK.gap;
        const dh = len(tx - p.pos.x, tz - p.pos.z);
        if (dh < 0.4) return { move: { x: 0, z: 0 }, sprint: false };
        let n = norm(tx - p.pos.x, tz - p.pos.z);
        // Auf dem Weg zum Stellplatz nicht an den Ballführenden heran: Anteil auf ihn zu streichen (außen herum laufen).
        if (dist2d(p.pos, at) < BLOCK.gap + 1) {
          const u = norm(at.x - p.pos.x, at.z - p.pos.z), k = n.x * u.x + n.z * u.z;
          if (k > 0) n = norm(n.x - k * u.x, n.z - k * u.z);
        }
        return { move: { x: n.x * intensity, z: n.z * intensity }, sprint: dh > 4 && p.stamina > 0.3 };
      }
    }
    // Grunddruck nach Stil und Zone (team.js PRESS_BASE): außerhalb der Pressingzone den Ballführenden nur stellen.
    if (PRESS_BASE.on && !ball.holder) {
      const opp = getPlayer(m, ball.lastTouch);
      // flight: Auch beim Pass des Gegners, den der Adressat vor dem Jäger erreicht – dann auf Abstand zum Adressaten.
      const ps = m.pass, rcv = PRESS_BASE.flight && ps && ps.team !== p.team && m.time - ps.time < 2 ? getPlayer(m, ps.targetId) : null;
      const at = opp && opp.team !== p.team && opp.role !== 'gk' && dist2d(opp.pos, ball.pos) < 1.5 ? ball.pos
        : rcv && rcv.team !== p.team && rcv.role !== 'gk' && dist2d(rcv.pos, ball.pos) < dBall ? rcv.pos : null;
      if (at && !pressEngage(m, p.team)) {
        const og = norm(-s * pitch.halfLength - at.x, -at.z);
        const tx = at.x + og.x * PRESS_BASE.hold, tz = at.z + og.z * PRESS_BASE.hold;
        const dh = len(tx - p.pos.x, tz - p.pos.z);
        if (dh < 0.4) return { move: { x: 0, z: 0 }, sprint: false };
        const n = norm(tx - p.pos.x, tz - p.pos.z);
        return { move: { x: n.x * intensity, z: n.z * intensity }, sprint: dh > 4 && p.stamina > 0.3 };
      }
    }
    const mv = norm(ax - p.pos.x, az - p.pos.z);
    const press = fst.pressZone === 'high';
    return { move: { x: mv.x * intensity, z: mv.z * intensity }, sprint: dBall > (press ? 1.2 : k > 1 ? 2 : k < 1 ? 5 : 3) && p.stamina > (press ? 0.32 : 0.3) };
  }

  p.dribbleDir = null;
  const t = m.tactics[p.id] ?? clampToPitch(pitch, p.home.x * 0.5 + ball.pos.x * 0.7, p.home.z + ball.pos.z * 0.3, 1.2);
  // Gegenpresser (FIS 2.0 Schritt 5, intent.js counterpress.duel): darf den Zweikampf annehmen wie der Jäger. Ohne Schalter fehlt cp.
  if (t.cp) {
    const tk = fooled(m, p) ? null : chooseTackle(m, p, dist2d(p.pos, ball.pos));
    if (tk) return { tackle: tk };
  }
  const dx = t.x - p.pos.x;
  const dz = t.z - p.pos.z;
  const d = len(dx, dz);
  if (d < 0.4) return { move: { x: 0, z: 0 }, sprint: false };
  const n = norm(dx, dz);
  // Weit weg von der eigenen Zone (nach Ballverlust): zurück in die Position, aber zügig.
  const urgent = t.type === 'cover' || t.type === 'mark' || t.type === 'receive' || t.type === 'run' || (t.type === 'zone' && d > 4);
  // Lauf für den Doppelpass: volles Tempo in den Raum.
  if (t.type === 'run') return { move: d < 0.3 ? { x: 0, z: 0 } : n, sprint: d > 1.5 && p.stamina > 0.25 };
  if (t.type === 'receive') {
    // Dem Ball entgegen: volle Kraft bis zum Treffpunkt, dann abbremsen und annehmen.
    p.dribbleDir = norm(oppGoal.x - p.pos.x, -p.pos.z * 0.3);
    // Wand beim Doppelpass: direkt zurück in den Lauf, ohne den Ball erst anzunehmen.
    if (!p.pending && m.combo?.wall === p.id && dist2d(p.pos, ball.pos) < 1.8 && ball.pos.y < 1.1) {
      const back = comboReturn(m, p, true);
      if (back && back !== 'wait') p.pending = back;
    }
    // Direktabnahme: Kommt der Pass in guter Lage an, wird gleich abgezogen – wer die
    // Technik hat, öfter. Nicht aus der eigenen Hälfte, nicht mit dem Rücken zum Tor.
    if (!p.pending && dist2d(p.pos, ball.pos) < 1.8 && ball.pos.y < 1.1 && p.firstTry !== m.pass && shotOn(m, p, oppGoal)) {
      p.firstTry = m.pass;
      if (m.rng.chance(sure(0.35 + 0.45 * cap1(vs(m, p, 'technique')), vs(m, p, 'technique')))) {
        const gw = pitch.goalHalfWidth;
        p.pending = { type: 'shoot', power: clamp(0.35 + dist2d(p.pos, oppGoal) / 20, 0.4, 0.9), target: { x: oppGoal.x, z: aimZ(m, p, gw, 0.4, 1.0) }, ttl: 0.35, first: true };
      }
    }
    if (d < 0.3) return { move: { x: 0, z: 0 }, sprint: false };
    // Trägheit: rechtzeitig abbremsen, sonst läuft er über den Treffpunkt hinaus (Bremsweg v² / 2a).
    const arrive = INERTIA.on ? arriveScale(p, d) : 1;
    const n2 = norm(dx, dz);
    return { move: { x: n2.x * arrive, z: n2.z * arrive }, sprint: arrive >= 1 && d > 3 && p.stamina > 0.25 };
  }
  // Engagiert nach vorn: Läufe nach vorn (Anbieten vor dem Ball) werden gesprintet – mehr
  // Leute vor dem Ball, dafür fehlen sie beim Ballverlust hinten, und es kostet Kraft.
  const run = t.type === 'support' && dx * attackDir(m, p.team) > 1.5 && (commitment(m, p.team) > 0.3 || (ROLE_PLAY.on && ROLE_PLAY.fb && p.role === 'def' && roleOf(m, p) === 'AV' && overlap(m, p) > 0));
  // Freilaufen (Punkt 20): Wer sich anbietet, läuft zügig in den freien Raum – vorher Trab (75 %) und Sprint erst ab 9 m Rückstand;
  // gemessen lagen die Anbietenden im Schnitt 7 m hinter ihrem Laufziel und kamen nie an (Rasenplatz, 20 Spiele).
  const offer = SUPPORT_FREE.on && t.type === 'support' && p.role !== 'def';
  // RUNS.back: Im Ballbesitz im Abseits und das Ziel liegt dahinter – zügig zurück (FIS 2.0 Schritt 8b).
  const backOn = RUNS.on && RUNS.back && t.type === 'support' && p.role !== 'def' && dx * attackDir(m, p.team) < -0.5 && offsideNow(m, p);
  // Abseitsfalle (LINE_TRAP, ai/team.js): Die Kette rückt im Sprint heraus.
  if (t.trap) return { move: { x: n.x * Math.min(1, d), z: n.z * Math.min(1, d) }, sprint: d > 1 && p.stamina > 0.25 };
  // Kette fällt zügig zurück (linedrop.js LINE_DROP): Linienziel hinter dem Verteidiger – im Sprint zurück.
  if (LINE_DROP.on && p.role === 'def' && pitch.offside && (t.type === 'zone' || t.type === 'mark') && -dx * attackDir(m, p.team) > LINE_DROP.from) return { move: n, sprint: p.stamina > 0.25 };
  const k = urgent || run || backOn ? Math.min(1, d / 2) : offer ? Math.min(1, d / 2) : Math.min(1, d / 3) * 0.75;
  // Nachrücken (CATCH_UP, #19): Mittelfeldspieler weit hinter seinem Platz vor dem Ball sprintet nach.
  const out = CATCH_UP.on && offer && p.role === 'mid' && dx * attackDir(m, p.team) > CATCH_UP.lag && p.stamina > CATCH_UP.minSt ? { move: n, sprint: true }
    : { move: { x: n.x * k, z: n.z * k }, sprint: (backOn ? d > 1 : d > (urgent ? 5 : run ? 3 : offer ? SUPPORT_FREE.sprint : 9)) && p.stamina > (backOn ? 0.25 : 0.35) };
  return !backOn && needOn(m) ? calm(m, p, t, d, n, out) : out; // nicht ohne Not rennen (need.js)
}

// Dribbeln: Richtung Tor (leicht versetzt auf die Zielseite), Gegnern vor sich
// seitlich ausweichen, von Wand und Seitenlinie weg. Freie Bahn → antreten.
function carryIntent(m, p, oppGoal, wall) {
  const { pitch } = m;
  const st = styleOf(m, p.team);
  // Flügelspiel: Wer außen ist, bleibt außen und geht bis zur Grundlinie.
  const onWing = Math.abs(p.pos.z) > pitch.halfWidth * 0.4 && (st.cross > 0.7 || st.channel === 'wide' || (WING_PLAY.carry && wingOn(m) && st.channel !== 'centre' && p.pos.x * attackDir(m, p.team) > pitch.halfLength * WING_PLAY.from));
  // Auch ohne Befehl: Wer außen den Ball hat, bleibt bis zum letzten Drittel außen und zieht erst
  // dann nach innen – vorher liefen alle sofort zur Mitte (gemessen: 74–86 % der Angriffe zentral).
  const keepWide = !onWing && st.channel !== 'centre' && Math.abs(p.pos.z) > pitch.halfWidth * WIDE_LANE && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.4;
  // Im letzten Drittel außen und der Flügel vor ihm ist frei: weiter bis zur Grundlinie (dort Flanke
  // oder Rückpass, aiDecide), statt nach innen in die Abwehr zu laufen.
  const s1 = attackDir(m, p.team);
  const flankFree = Math.abs(p.pos.z) > pitch.halfWidth * WIDE_LANE && !m.players.some((o) => o.team !== p.team && o.role !== 'gk' && (o.pos.x - p.pos.x) * s1 > -0.5 && (o.pos.x - p.pos.x) * s1 < 5 && Math.abs(o.pos.z - p.pos.z) < 3);
  const byline = !onWing && !keepWide && st.channel !== 'centre' && flankFree && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.12;
  // Zieht nach innen (habits.js, Punkt 29): Außen auf der Seite seines schwachen Fußes geht er im letzten Drittel zur Mitte –
  // außer der Trainer hat ausdrücklich Flügelspiel angesagt (onWing).
  const inside = !onWing && cutsInside(m, p, s1, oppGoal.x, WIDE_LANE);
  let aimZ = inside ? p.pos.z * HABITS.insideAim : onWing || keepWide || byline ? p.pos.z * 0.95 : clamp(p.aimZ ?? 0, -pitch.halfWidth * 0.5, pitch.halfWidth * 0.5);
  if (!onWing && st.channel === 'centre') aimZ *= 0.4;
  // Mitte zu: Stehen vorn im Korridor zwei Gegner, geht es schräg auf die freiere Seite.
  if (!inside && !onWing && !keepWide && !byline && st.channel !== 'centre' && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.4) {
    const s0 = attackDir(m, p.team);
    const inLane = (side) => m.players.filter((o) => o.team !== p.team && o.role !== 'gk' && (o.pos.x - p.pos.x) * s0 > 0 && (o.pos.x - p.pos.x) * s0 < 12 && (side === 0 ? Math.abs(o.pos.z - p.pos.z) < 3 : Math.sign(o.pos.z - p.pos.z) === side && Math.abs(o.pos.z - p.pos.z) < 9)).length;
    if (inLane(0) >= 2) {
      const side = inLane(1) <= inLane(-1) ? 1 : -1;
      aimZ = clamp(p.pos.z + side * pitch.halfWidth * 0.5, -pitch.halfWidth * 0.8, pitch.halfWidth * 0.8);
    }
  }
  // Angriffsseite: Wer den Ball führt, trägt ihn auf die gewählte Seite – erst kurz
  // vor dem Strafraum zieht er nach innen.
  if (st.focus && !sideOn(m) && Math.abs(p.pos.x - oppGoal.x) > pitch.halfLength * 0.35) aimZ = aimZ * 0.3 + st.focus * attackDir(m, p.team) * pitch.halfWidth * 0.7;
  let dir = norm(oppGoal.x - p.pos.x, aimZ - p.pos.z);
  let dx = dir.x;
  let dz = dir.z;
  let blocked = false;
  let space = true;
  for (const o of m.players) {
    if (o.team === p.team || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x;
    const rz = o.pos.z - p.pos.z;
    const d = len(rx, rz);
    const ahead = rx * dir.x + rz * dir.z;
    if (d < 5 && ahead > 0 && o.role !== 'gk') space = false;
    if (d > 3.2 || ahead < -0.3) continue;
    if (d < 2.2 && ahead > 0) blocked = true;
    // Seitlich weg vom Gegner: auf die Seite, auf der er nicht steht.
    const side = rx * -dir.z + rz * dir.x >= 0 ? -1 : 1;
    const w = ((3.2 - d) / 3.2) * 0.9;
    dx += -dir.z * side * w;
    dz += dir.x * side * w;
  }
  if (wall.near) {
    dx += wall.x * 0.9;
    dz += wall.z * 0.9;
  }
  // Nie nach hinten dribbeln – höchstens quer.
  const s = attackDir(m, p.team);
  // Ball behaupten: Körper zwischen Gegner und Ball, kaum Bewegung, auf den Nachrücker warten.
  if (m.time - (p.holdUp ?? -9) < 0.35) {
    p.shielding = true;
    return { move: { x: -s * 0.15, z: 0 }, sprint: false };
  }
  const turnAway = CARRY_SAFE.on && CARRY_SAFE.turn && blocked;
  if (turnAway) {
    // Weg vom nächsten Gegner (Körper zwischen Gegner und Ball), auch quer oder zurück.
    let near = null, nd = Infinity;
    for (const o of m.players) if (o.team !== p.team && o.state === 'normal' && o.role !== 'gk') { const d = dist2d(o.pos, p.pos); if (d < nd) { nd = d; near = o; } }
    if (near) { const a = norm(p.pos.x - near.pos.x, p.pos.z - near.pos.z); dx = a.x + (wall.near ? wall.x * 0.9 : 0); dz = a.z + (wall.near ? wall.z * 0.9 : 0); }
  } else if (dx * s < 0.15) dx = s * 0.15;
  dir = norm(dx, dz);
  p.dribbleDir = dir;
  // Zugestellt: abbremsen, Ball behaupten und bald abspielen statt durchzulaufen.
  if (blocked) {
    // Sicher spielen: Körper rein, Ball abschirmen, auf den freien Mann warten.
    if (st.risk < -0.3 || (CARRY_SAFE.on && CARRY_SAFE.shield) || (WALL.on && hasProfile(p, 'wand'))) p.shielding = true; // Wandspieler (profiles.js WALL)
    else if (p.decideTimer > (hasProfile(p, 'solist') ? 0.45 : 0.25)) p.decideTimer = hasProfile(p, 'solist') ? 0.45 : 0.25;
    return { move: { x: dir.x * 0.45, z: dir.z * 0.45 }, sprint: false };
  }
  let pace = space ? 1 : 0.7;
  const free = BREAKAWAY.on && BREAKAWAY.run && clearRun(m, p, s); // frei durch: antreten
  // Auf Nachrücker warten (CARRY_WAIT, #19): im geordneten Ballbesitz und mit zu wenigen Mitspielern vor sich nicht davonsprinten.
  if (CARRY_WAIT.on && !free && m.time - (m.lostAt?.[1 - p.team] ?? -99) >= CARRY_WAIT.after) {
    let ahead = 0;
    for (const q of m.players) if (q.team === p.team && q !== p && q.role !== 'gk' && q.state === 'normal' && (q.pos.x - p.pos.x) * s > 1) ahead++;
    if (ahead < CARRY_WAIT.n) return { move: { x: dir.x * Math.min(pace, CARRY_WAIT.pace), z: dir.z * Math.min(pace, CARRY_WAIT.pace) }, sprint: false };
  }
  return { move: { x: dir.x * pace, z: dir.z * pace }, sprint: ((space && p.stamina > 0.5) || (free && p.stamina > BREAKAWAY.minSt)) && Math.abs(p.pos.x - oppGoal.x) > 8 };
}

// Flanke in den Lauf: Wer läuft gerade in den Strafraum (Laufziel aus supportSpot)? Ziel ist sein Laufpunkt,
// nicht seine jetzige Stelle – vorher landeten Flanken im Schnitt 9–16 m neben der Tormitte.
// Art der Hereingabe nach Lage: flach, wenn der Weg am Boden frei ist; halbhoch aus dem Halbfeld; sonst hoch.
// Auf dem 7er-Feld (kleines Tor, wenig Platz im Strafraum) kommen Flanken eher flach oder halbhoch, hohe
// Flanken sind dort die Ausnahme – auf den größeren Feldern die Regel.
function crossInto(m, p, oppGoal) {
  const res = crossIntoRaw(m, p, oppGoal);
  return boxAttackOn(m) && res?.lofted === 'cross' && BOX_ATTACK.lead > 0 ? timedCross(m, p, res) : res;
}
// Timing der Läufe (Nutzerentscheid 2026-12-03 „Timing der Läufe“; Hinweis: „es kommt vor, dass der Stürmer zu früh startet, aber
// auch, dass die Abwehr die Spieler ins Abseits stellt“): Der Flankende holt lead Sekunden aus; mit dem Ansetzen starten die Läufer
// (Reaktion je Spieler gestreut um jitter s) in ihre Lücke, ohne an der Abseitslinie zu warten – wer beim Abspiel drüber ist, steht
// abseits (offside.js). Die Abwehr rückt mit Chance trap heraus (LINES-Schritt wie nach einem Rückpass).
function timedCross(m, p, res) {
  const at = m.time;
  m.crossCall = { team: p.team, at, until: at + BOX_ATTACK.lead + 1.6 };
  for (const q of m.players) if (q.team === p.team && q !== p) q.runStart = at + Math.max(0, m.rng.gauss() * BOX_ATTACK.jitter);
  if (m.rng.chance(BOX_ATTACK.trap)) (m.lineStep ??= [-9, -9])[1 - p.team] = at + LINES.stepTime;
  return { ...res, windupUntil: at + BOX_ATTACK.lead, ttl: (res.ttl ?? 0.3) + BOX_ATTACK.lead };
}
// Läuft dieser Spieler gerade im Timing in den Strafraum (Abseitsgrenze gilt erst wieder nach der Flanke)?
export const timedRun = (m, p) => !!m.crossCall && m.crossCall.team === p.team && m.time < m.crossCall.until && p.runStart != null && m.time >= p.runStart;
function crossIntoRaw(m, p, oppGoal) {
  const { pitch } = m;
  const runners = m.players.filter((t) => t.team === p.team && t !== p && t.state === 'normal' && t.supportSpot?.box && m.tactics[t.id]?.type === 'run');
  const small = (pitch.format ?? 7) <= 7;
  const halfSpace = Math.abs(p.pos.z) < pitch.halfWidth * 0.62;
  // BOX_ATTACK (Großfeld): Ohne Läufer zielt die Flanke auf die Zone (erster/zweiter Pfosten, Elfmeterpunkt), die ein Mitspieler in der
  // Flugzeit erreicht (gemessen: Flug ≈ 1,5 s, Landepunkt im Median 8,5 m vor der Grundlinie, nächster Angreifer noch 5 m weg).
  if (!runners.length && boxAttackOn(m)) {
    let pick = null;
    for (const t of m.players) {
      if (t.team !== p.team || t === p || t.state !== 'normal' || t.role === 'gk' || t.role === 'def') continue;
      const gap = boxGap(m, p.team, t);
      if (gap && dist2d(t.pos, gap) < BOX_REACH && (!pick || gap.score > pick.gap.score)) pick = { t, gap };
    }
    if (pick) return { type: 'pass', lofted: 'cross', cone: -1, ttl: 0.3, targetId: pick.t.id, through: { x: pick.gap.x, z: pick.gap.z } };
  }
  if (!runners.length) return small ? { type: 'pass', lofted: 'cross', driven: true, cone: -0.4, ttl: 0.3 } : { type: 'pass', lofted: 'cross', cone: -0.4, ttl: 0.3 };
  // BOX_ATTACK: auf den Läufer, dessen Lücke am freiesten ist; sonst wie bisher auf den, der dem Tor am nächsten läuft.
  const freeAt = (q) => Math.min(...m.players.filter((o) => o.team !== p.team && o.state === 'normal').map((o) => dist2d(o.pos, q.supportSpot)));
  const r = boxAttackOn(m)
    ? runners.reduce((a, b) => (freeAt(a) >= freeAt(b) ? a : b))
    : runners.reduce((a, b) => (dist2d(a.supportSpot, oppGoal) < dist2d(b.supportSpot, oppGoal) ? a : b));
  // BOX_ATTACK: in die Lücke selbst – der Laufpunkt (supportSpot) ist bis zur Flanke auf die Abseitslinie gekürzt (gemessen: Flanken
  // kamen dort bei 11–12 m auf Kopfhöhe), Abseits zählt aber nur beim Abspiel.
  const gap = boxAttackOn(m) ? boxGap(m, p.team, r) : null;
  const spot = gap ? { x: gap.x, z: gap.z } : { x: r.supportSpot.x, z: r.supportSpot.z };
  const base = { type: 'pass', cone: -1, ttl: 0.3, targetId: r.id, through: spot };
  const lane = !m.players.some((o) => o.team !== p.team && o.state === 'normal' && distToSegment(o.pos, p.pos, spot) < 1.3 && dist2d(o.pos, p.pos) > 1);
  const byline = Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.2;
  if (lane && (small || byline)) return { ...base, low: true };
  // Mit besetztem Strafraum (boxplay.js) gibt es fast immer einen Läufer: aus dem Halbfeld nur mit driven Anteil halbhoch, sonst hoch.
  if (small || (halfSpace && (!boxOn(m) || m.rng.chance(BOX_PLAY.driven)))) return { ...base, lofted: 'cross', driven: true };
  return { ...base, lofted: 'cross' };
}

// Gameplay 2.0 (Punkt 19): Bedrängt darf auch zurück oder quer zum freien Mann gespielt werden. Vorher nur bis rund 100° neben der
// Blickrichtung (cone −0,2) – der Ausweg nach hinten fehlte, gemessen ging fast jeder zweite Pass unter Druck in eine zugestellte Linie.
// cone −0,8: bis rund 145° (Spielwert); welcher Mitspieler es wird, entscheidet die Passwahl samt Passsicherheit (actions.js).
// Ablage (Trägheit): Der Ball ist beim Festmachen nicht immer sofort in Reichweite – der Auftrag gilt etwas länger als
// der normale Pass (0,3 s), sonst verfiel er oft, bevor der Ball rausging (Spielwert, gemessen mit Kennzahlen aus combos.test).
const LAYOFF_TTL = 0.5;
// Lange am Ball (Spielwerte): after – ab so vielen Sekunden Ballführen; k – Zuwachs der Abspielneigung je weitere Sekunde;
// back – so viele Meter darf die Anspielstation dann auch hinter Ballhöhe stehen (ahead-Schwelle 3 m wird um back verschoben).
// Nicht für den Stürmer, der den Ball gerade festmacht (holdUp): Der legt über die Ablage ab (combos.js).
export const CARRY_PASS = { on: true, after: 1.2, k: 0.8, back: 5 };
// Nachrücken im Ballbesitz (#19, docs/FIS-2.0-45-ANGRIFF-2.md): Beim Eintritt ins Angriffsdrittel aus geordnetem Ballbesitz stand das
// Mittelfeld auf dem Großfeld 12,9 m hinter dem Ball und 15 m hinter seinem Laufziel, nur 23 % sprinteten (Sprint beim Anbieten erst ab
// 0,35 Kraft, mittlere Kraft 0,49). Mit Schalter: Liegt das Ziel lag m vor ihm (Richtung Tor), sprintet er hin, solange die Kraft über
// minSt liegt. lag, minSt Spielwerte; aus = wie vorher (bitgleich).
export const CATCH_UP = { on: false, lag: 6, minSt: 0.2 };
// Auf Nachrücker warten (#19): Der Ballführende lief dem Mittelfeld davon (Sprint, sobald 5 m vor ihm frei sind). Mit Schalter führt er
// den Ball im geordneten Ballbesitz (seit after s; Ballgewinn aus team.js m.lostAt) mit höchstens pace (Anteil des Lauftempos, kein
// Sprint), solange weniger als n Mitspieler vor ihm stehen (> 1 m). Konter (kürzer am Ball) unberührt. Spielwerte; aus = wie vorher.
export const CARRY_WAIT = { on: false, after: 4, n: 2, pace: 0.6 };
// Frei durch (Nutzer 2026-12-17, Befehle wirksam machen): Diagnose Großfeld, Steilpässe hinter eine hohe Linie (Gegner presst hoch): der
// Empfänger hat im Mittel 1,1 Verteidiger torseitig, spielt aber in 32 % zurück (Ablage des Mittelstürmers, ROLE_PLAY.layoff) und kommt in
// 2 s nur 2 m/s voran (Antritt erst ab Kraft 0,5) – der Raum hinter der Linie bleibt ungenutzt, hohes Pressing kostet nichts.
// Frei durch = in der gegnerischen Hälfte, kein Feldspieler des Gegners torseitig (ab 1 m hinter ihm) im Streifen ± wide m.
//   pass – kein Ablegen, kein Pass: mit dem Ball aufs Tor (Schuss entscheidet weiter die Schusswahl)
//   run  – Antritt, solange Kraft > minSt (statt 0,5). Spielwerte.
export const BREAKAWAY = { on: true, pass: true, run: true, wide: 6, minSt: 0.15 };
function clearRun(m, p, s) {
  if (p.pos.x * s <= 0) return false;
  return !m.players.some((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal' && (o.pos.x - p.pos.x) * s > -1 && Math.abs(o.pos.z - p.pos.z) < BREAKAWAY.wide);
}
// Ball behaupten, bis Hilfe kommt (#19 Punkt 3): Stürmer im Angriffsdrittel, geordneter Ballbesitz (seit after s), Gegner bis 3 m vor ihm
// und kein Mitspieler (ohne Abwehr/TW) näher als near m: Er schirmt den Ball ab (wie mit dem Rücken zum Tor), bis zu wait s × Technik;
// in der Zeit rückt der nächste Mitspieler zum Ablegen nach (ai/team.js). Spielwerte; aus = wie vorher.
export const HOLD_WAIT = { on: false, after: 4, near: 8, wait: 2 };
export const PRESS_OUT = { on: true, cone: -0.8 };
// Ball sichern beim Führen (FIS 2.0, docs/FIS-2.0-07-BALLSICHERN.md; Diagnose docs/FIS-2.0-06b-BALLBESITZ.md Teil 2): 7–11 % aller
// Ballbesitze enden 0,2 s nach einer eigenen Berührung beim Führen, ein Gegner stand schon in Reichweite. Schalter aus = wie vorher. Ablegen an (lay 2, Nutzerentscheid 2026-12-04);
// Teilschalter (je einzeln gemessen, Spielwerte):
//   lay    – Ablegen: bedrängt (Gegner < 2,2 m vor ihm) wird die Abspielneigung mit lay multipliziert (1 = wie vorher, Obergrenze 0,95).
//   turn   – Abdrehen: zugestellt (Gegner < 2,2 m vor ihm) dreht er vom nächsten Gegner weg, auch quer und zurück.
//   shield – Abschirmen: zugestellt schirmt jeder den Ball ab (vorher nur bei vorsichtigem Stil, risk < −0,3).
export const CARRY_SAFE = { on: true, lay: 2, turn: false, shield: false };
// Pressingresistenz (FIS 2.0 Schritt 9, docs/FIS-2.0-14-PRESSRESIST.md). Schalter aus = wie vorher (bitgleich).
// Diagnose (Schritt 8e): Bei 87–88 % der bedrängten Pässe ist der nächste Gegner der Jäger; auch wenn er nur stellt, läuft der
// Ballführende selbst auf ihn zu und spielt erst ab, wenn er ihn erreicht hat (Zeit vom Druck bis zum Pass 0,7–1,0 s).
// Mit Schalter: Kommt ein Gegner heran (näher als radius m und erreicht die 2,2 m – Grenze von „bedrängt“ – in weniger als ttc s),
//   – entscheidet er sofort (Bedenkzeit auf quick s gekürzt) und
//   – wählt wie unter Druck (early): Abspielen zum Freien mit der Neigung von „bedrängt“ (CARRY_SAFE.lay).
// radius, ttc, quick sind Spielwerte.
// Ein- und zweikontaktiges Spiel (FIS 2.0 Phase 4, docs/FIS-2.0-20-SCHNELLSPIEL.md). Schalter QUICK_PLAY, aus = wie vorher (bitgleich).
// Diagnose (Phase 4): 57–66 % der Pässe fallen mit Gegner unter 2 m; der Druck entsteht nach der Annahme. Ohne Druck spielt der
// Ballführende nur ab, wenn ein Mitspieler vorn (≥ 3 m) oder außen frei ist; sonst dribbelt er 0,4–0,8 s bis zur nächsten Entscheidung,
// und der Jäger ist da. Teilschalter (je einzeln messen):
//   circ  – Ball laufen lassen: Ohne Druck und ohne freien Mann vorn spielt er mit Chance circ · Qualität einen sicheren Pass quer oder
//           zurück (Mitspieler gap…reach m entfernt, kein Gegner im Umkreis 2,5 m, Passweg frei).
//   tempo – Wer besser ist, entscheidet beim Dribbeln schneller neu: Bedenkzeit · (1 − tempo · Qualität).
// Qualität: Passen (mit MIND-Schicht Übersicht), 0…1. Alle Werte Spielwerte.
//   direct – (#19, 2026-12-16) circ spielt den sicheren Mitspieler direkt an. Ohne direct lief der Pass über die freiwillige Passwahl
//           (actions.js pass, Schwelle 0,35), die Pässe quer/zurück über die Blickrichtung fast immer verwirft – circ wirkte nicht
//           (Großfeld: Pässe je Ballbesitz, Verluste, Tore unverändert). Wahl: der sichere Mitspieler, der am weitesten vorn steht.
export const QUICK_PLAY = { on: false, circ: 0.5, gap: 4, reach: 16, tempo: 0.4, direct: false };
const playQ = (m, p) => (MIND.on ? mindOf(p, 'vision') : cap1(vs(m, p, 'passing')));
export const PRESS_RESIST = { on: false, early: true, radius: 6, ttc: 0.6, quick: 0.15 };
export function pressComing(m, p) {
  for (const o of m.players) {
    if (o.team === p.team || o.role === 'gk' || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z, d = len(rx, rz);
    if (d >= PRESS_RESIST.radius) continue;
    if (d < 2.2) return true;
    const v = -((o.vel.x - p.vel.x) * rx + (o.vel.z - p.vel.z) * rz) / d; // Annäherung in m/s
    if (v > 0.5 && (d - 2.2) / v < PRESS_RESIST.ttc) return true;
  }
  return false;
}
// Langer Ball nur zum freien Stürmer (Balancing-QA V2, docs/BALANCING-QA-14-V2-STYLES.md): Mauern und Konter schlagen den Ball
// aus der eigenen Hälfte nur lang, wenn kein Gegner näher als `radius` Meter an der Spitze steht. Ohne diese Prüfung landete der
// Ball auf dem Kleinfeld fast immer direkt vor dem Tor (Befund I16). `radius` ist ein Spielwert, eingestellt per Messung (2–5 m):
// erst ab 5 m sinkt der Vorteil auch im 7er; hergeleitet: ein hoher Ball über 15–20 m fliegt gut 1,5 s, ein Verteidiger läuft
// darin 6–9 m.
export const LONG_FREE = { on: true, radius: 5 };
export const strikerFree = (m, t) => !LONG_FREE.on || !m.players.some((o) => o.team !== t.team && o.state === 'normal' && dist2d(o.pos, t.pos) < LONG_FREE.radius);


// Flanke beim Befehl „Über außen“ (WIDE_ROUTE.wait, ai/support.js): nur mit Abnehmer im Strafraum (wie beim spitzen Winkel unten).
// Ohne den Befehl (auch Stil „Flügel“) und mit Schalter aus immer erlaubt (wie vorher).
function crossTarget(m, p, oppGoal) {
  const rebuild = wingRebuild(m) && WING_REBUILD.wait && wingStyle(m, p.team);
  if (!rebuild && (!WIDE_ROUTE.on || !WIDE_ROUTE.wait || m.orders?.[p.team]?.route !== 'aussen')) return true;
  const { pitch } = m;
  return m.players.some((t) => t.team === p.team && t !== p && t.role !== 'gk' && t.state === 'normal' && Math.abs(t.pos.x - oppGoal.x) < pitch.halfLength * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.2);
}

function aiDecide(m, p, oppGoal) {
  const { rng, pitch } = m;
  if (wallPush(pitch, m.ball.pos, 1.2).corner) {
    p.pending = { type: 'pass', ttl: 0.4, cone: -0.9 };
    return;
  }
  // Ball beruhigen nach dem Ballgewinn (settle.js): erst den freiesten Mann anspielen, auch zurück; ungestört den Ball kurz halten.
  if (settling(m, p.team)) {
    const near = nearestOpp(m, p.team, p.pos), mate = settleMate(m, p);
    if (mate && (near < SETTLE.press || rng.chance(SETTLE.k))) {
      p.pending = { type: 'pass', targetId: mate.id, ttl: 0.3, cone: -1 };
      return;
    }
    if (near >= 3.5) {
      p.decideTimer = 0.25;
      return;
    }
  }
  const dGoal = dist2d(p.pos, oppGoal);
  const toG = norm(oppGoal.x - p.pos.x, oppGoal.z - p.pos.z);
  const facingDot = p.facing.x * toG.x + p.facing.z * toG.z;
  p.aimZ = rng.range(-2.5, 2.5);

  const st = styleOf(m, p.team);
  const sd = attackDir(m, p.team);
  // Mit dem Rücken zum Tor, Gegner im Nacken: prallen lassen, wenn einer frei nachrückt –
  // sonst den Ball behaupten, bis Hilfe kommt. Nicht ewig: danach wird normal entschieden.
  if (p.role !== 'def' && p.pos.x * sd > -pitch.halfLength * 0.2 && backToGoal(m, p, toG)) {
    const mate = layoffMate(m, p);
    if (mate && rng.chance(Math.min(0.95, (0.45 + 0.35 * soft(p.attrs.passing)) * comboK(m, p)))) {
      p.pending = { type: 'pass', targetId: mate.id, ttl: LAYOFF_TTL, cone: -1 };
      m.layoffBy = { id: p.id, time: m.time };
      m.events.push({ type: 'combo', kind: 'layoff_pass', playerId: p.id, wallId: mate.id });
      return;
    }
    if (m.time - (p.holdUpStart ?? -9) > 3) p.holdUpStart = m.time;
    if (m.time - p.holdUpStart < 0.8 + 1.0 * soft(vs(m, p, 'technique'))) {
      p.holdUp = m.time;
      p.decideTimer = 0.25;
      return;
    }
  }
  if (HOLD_WAIT.on && p.role === 'fwd' && p.pos.x * sd > pitch.halfLength / 3 && m.time - (m.lostAt?.[1 - p.team] ?? -99) >= HOLD_WAIT.after && aloneUnderPressure(m, p, toG)) {
    if (m.time - (p.holdWaitStart ?? -9) > HOLD_WAIT.wait + 3) p.holdWaitStart = m.time;
    if (m.time - p.holdWaitStart < HOLD_WAIT.wait * (0.5 + 0.5 * soft(vs(m, p, 'technique')))) {
      p.holdUp = m.time;
      p.decideTimer = 0.25;
      return;
    }
  }
  // Auf großen Plätzen wird auch von weiter weg abgezogen.
  // Kurze Spiele: früher abziehen, damit überhaupt was passiert.
  // Auf dem großen Platz dauert der Weg nach vorn länger – dort noch etwas mehr.
  const brisk = (shortGame(m) - 1) * (1 + Math.max(0, pitch.halfLength - 20) / 12) * (m.goalPace ?? 1);
  // Kleine Plätze (5er): Die Reichweite schrumpft mit der Feldlänge – sonst ist im Park (34 m) jeder
  // jenseits der Mittellinie schon „in Schussweite" und es gibt fast nur Fernschüsse (gemessen vorher:
  // 59 % der Schüsse aus mehr als 35 % der Feldlänge). Bezug: 7er-Feld (halbe Länge 26 m) bleibt gleich.
  const small = Math.min(1, Math.max(0.75, pitch.halfLength / 22));
  const bigPitch = pitch.halfLength > BIG_PITCH_HL;
  const rel = shootRel(m, p); // Schussauswahl nach Schusswert (shotaim.js SHOT_PICK), aus = 0
  const rawRange = (10 + soft(p.attrs.shooting) * 5 + (hasTrait(p, 'hammer') ? 4 : 0) + st.shoot + st.risk * 0.8 + brisk * 2.5 + SHOT_PICK.range * rel) * small + Math.max(0, (pitch.halfLength - 20) * 0.45);
  // Große Plätze (halbe Länge > 30 m): Reichweite deckeln. Ungedeckelt wuchs sie mit Platzlänge und Raffung auf ~40 m
  // (gemessen: Median 31 m, p90 43 m; echte Profiligen im Mittel ~17 m, CIES 2018/19). Kleinere Plätze bleiben unverändert.
  const range = bigPitch ? Math.min(rawRange, SHOT_RANGE.on ? SHOT_RANGE.cap : BIG_RANGE_CAP) : rawRange;
  // An der Grundlinie: flach zurück in den Rückraum, wenn dort einer frei einläuft.
  if (Math.abs(p.pos.z) > pitch.goalHalfWidth * 1.5) {
    const cb = cutbackMate(m, p, oppGoal);
    if (cb && rng.chance(Math.min(0.95, (0.55 + 0.25 * soft(p.attrs.passing)) * comboK(m, p)))) {
      p.pending = { type: 'pass', targetId: cb.id, ttl: 0.3, cone: -1 };
      m.events.push({ type: 'combo', kind: 'cutback', playerId: p.id, wallId: cb.id });
      return;
    }
  }
  // Flügelspiel: Außen in Tornähe wird geflankt, nicht aus spitzem Winkel geschossen.
  if (st.cross > 0.7 && Math.abs(p.pos.z) > pitch.goalHalfWidth * 2.2 && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.45 && !holdCross(m, p, oppGoal) && crossTarget(m, p, oppGoal) && rng.chance(crossK(m) === 1 ? 0.75 : Math.min(0.95, 0.75 * crossK(m)))) {
    p.pending = crossInto(m, p, oppGoal);
    return;
  }
  // Spitzer Winkel außen, ein Mitspieler im Strafraum: flanken statt aus dem Winkel schießen. Vorher kam
  // die Schussweite zuerst, und jeder Außen schoss aus 12 m von der Seite (gemessen: 0,4–1,3 Flanken je Spiel).
  const acute = Math.abs(p.pos.z) > pitch.goalHalfWidth * 2.2 && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.4;
  if (acute && st.channel !== 'centre') {
    const boxMate = m.players.some((t) => t.team === p.team && t !== p && t.role !== 'gk' && Math.abs(t.pos.x - oppGoal.x) < pitch.halfLength * 0.28 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.2);
    // Ohne Abnehmer im Strafraum nur, wenn er bedrängt wird – sonst kurz warten, bis einer da ist
    // (gemessen: bei 92 % der Flanken stand keiner im Strafraum).
    const pressedA = opponentNear(m, p, 2.2, { field: true });
    if ((boxMate || pressedA) && !holdCross(m, p, oppGoal) && rng.chance(clamp(st.cross * (boxMate ? 1.2 : 0.6) * crossK(m), 0.15, 0.95))) {
      p.pending = crossInto(m, p, oppGoal);
      return;
    }
  }
  // Frühe Flanke: außen im letzten Drittel, bedrängt oder kein Weg nach vorn – Ball in den Strafraum.
  const deepWide = Math.abs(p.pos.z) > pitch.halfWidth * 0.55 && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.55 && !acute;
  if (deepWide && st.channel !== 'centre') {
    const pressed = opponentNear(m, p, 2.5, { field: true });
    const runner = m.players.some((t) => t.team === p.team && t !== p && t.role !== 'gk' && Math.abs(t.pos.x - oppGoal.x) < pitch.halfLength * 0.32 && Math.abs(t.pos.z) < pitch.goalHalfWidth * 2.5);
    if (runner && !holdCross(m, p, oppGoal) && rng.chance(clamp(st.cross * (pressed ? 0.4 : 0.1) * crossK(m), 0.03, 0.9))) {
      p.pending = crossInto(m, p, oppGoal);
      return;
    }
  }
  // Flügelteam (wing.js WING_REBUILD.release): Wer außen vorn schon länger als hold s den Ball führt, ohne zu flanken, spielt zum
  // freien Mitspieler (possess.js safeOption) – statt bis zur Grundlinie zu laufen und den Ball zu verlieren.
  if (wingRebuild(m) && WING_REBUILD.release && wingStyle(m, p.team) && Math.abs(p.pos.z) > pitch.halfWidth * 0.55 && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * 0.55) {
    if (p.wideAt == null || m.time - (p.wideSeen ?? -9) > 1.5) p.wideAt = m.time; // entschieden wird nur alle 0,4–1 s
    p.wideSeen = m.time;
    const mate = m.time - p.wideAt > WING_REBUILD.hold ? safeOption(m, p) : null;
    if (mate) {
      p.pending = { type: 'pass', targetId: mate.id, ttl: 0.3, cone: -1 };
      return;
    }
  }
  // Schussauswahl: „hart" wartet auf die bessere Lage, „locker" schießt auch mal überhastet.
  const skill = aiSkill(m, p);
  const facingNeed = skill > 1 ? 0.45 : skill < 1 ? 0 : 0.2;
  // Kein Dauerfeuer: Steht einer direkt in der Schussbahn, wird meist lieber quergelegt
  // oder weitergedribbelt. Und kurz nach dem eigenen Schuss zieht nicht gleich der
  // Nächste ab – außer beim Abstauber direkt vor dem Tor.
  const lane = { x: p.pos.x + toG.x * Math.min(5, dGoal), z: p.pos.z + toG.z * Math.min(5, dGoal) };
  const blockedLane = m.players.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, p.pos) > 0.4 && distToSegment(o.pos, p.pos, lane) < 0.8);
  const justShot = m.time - (m.lastShotAt?.[p.team] ?? -9) < 0.9 && dGoal > 5;
  // Freie Bahn in guter Lage: Dann wird geschossen – auch aus der Drehung.
  const onTarget = shotOn(m, p, oppGoal);
  // Vollstrecker (profiles.js VOLL): hält den Schuss bei verstellter Bahn seltener zurück.
  const vk = VOLL.on && hasProfile(p, 'vollstrecker') ? VOLL.hold : 1;
  const pk = SHOT_PICK.on ? clamp(1 - SHOT_PICK.hold * rel, 0, 2) : 1; // schwache Schützen halten öfter zurück (SHOT_PICK)
  const hold = !onTarget && ((blockedLane && rng.chance((0.5 - 0.2 * st.risk) * vk * pk)) || (justShot && rng.chance(0.6)));
  // Aus der eigenen Hälfte zählt ein Tor nicht – dann gar nicht erst schießen.
  const ownHalf = p.pos.x * attackDir(m, p.team) <= 0.3;
  // Spitzer Winkel: von außen nur aus der Nähe abziehen (gemessen vorher: 12 % der Ballbesitze außen
  // endeten mit einem Schuss von der Seite, kaum einer mit einer Flanke).
  // Spiel in den Strafraum (boxplay.js BOX_PLAY): steht ein Mitspieler besser, geht der Ball zu ihm (box: zählt
  // in der Statistik nicht als Steilpass); ist der Weg frei, erst näher heran.
  let closer = false;
  if (boxOn(m) && dGoal < BOX_PLAY.from && !ownHalf && p.role !== 'gk') {
    const own = shotXg(m, p), worth = shotWorth(m, p, st, rel);
    const o = BOX_PLAY.pass ? boxOption(m, p, (t) => !offsideNow(m, t)) : null;
    const inside = inArea(m, p.pos, attackDir(m, p.team));
    if (o && o.value > (worth ? own * (inside ? BOX_PLAY.kIn : BOX_PLAY.k) : safeOrder(m, p.team, 'keep') ? BOX_PLAY.minSafe : BOX_PLAY.min)) {
      p.pending = { type: 'pass', targetId: o.target.id, ...(o.lead && !o.lofted ? { through: { x: o.x, z: o.z }, box: true } : null), lofted: o.lofted || undefined, ttl: 0.35, cone: -1 };
      return;
    }
    closer = BOX_PLAY.carry && !inside && carryValue(m, p) > own;
  }
  const angleOk = !closer && Math.abs(p.pos.z) < pitch.goalHalfWidth * ACUTE_Z || !closer && dGoal < ACUTE_SHOT * Math.max(1, pitch.halfLength / 26); // Bezug 7er-Feld
  if (!hold && !ownHalf && angleOk && dGoal < range * (skill > 1 ? 0.9 : 1) && facingDot > (onTarget ? -0.3 : facingNeed) && shotWorth(m, p, st, rel)) {
    const gw = pitch.goalHalfWidth;
    p.pending = {
      type: 'shoot',
      power: clamp(0.3 + dGoal / 20, 0.35, 0.95),
      // Die KI zielt auf die Ecken – mal drin, mal knapp daneben.
      target: { x: oppGoal.x, z: aimZ(m, p, gw, 0.45, 1.05) }, // Zielwahl nach Schusswert (shotaim.js SHOT_AIM.aim)
      ttl: 0.3,
      turn: facingDot < 0.3 || undefined,
    };
    return;
  }
  // Distanzschuss: Wer schießen kann und Platz hat, versucht es auch mal von weiter weg.
  const longRange = range + (bigPitch ? BIG_LONG_EXTRA : 7 * small);
  const space = !m.players.some((o) => o.team !== p.team && o.role !== 'gk' && dist2d(o.pos, p.pos) < 3 && (o.pos.x - p.pos.x) * toG.x + (o.pos.z - p.pos.z) * toG.z > 0);
  if (!hold && !ownHalf && angleOk && dGoal >= range && dGoal < longRange && facingDot > 0.5 && space && shotWorth(m, p, st, rel) && (p.attrs.shooting > 0.55 || hasTrait(p, 'hammer')) && rng.chance((0.18 + brisk * 0.12) * (1 + 0.3 * st.risk))) {
    const gw = pitch.goalHalfWidth;
    p.pending = { type: 'shoot', power: 0.95, target: { x: oppGoal.x, z: aimZ(m, p, gw, 0.4, 1.0) }, ttl: 0.3 };
    return;
  }
  // Frei durch (BREAKAWAY.pass): nicht ablegen, nicht zurückspielen – weiter aufs Tor (carryIntent).
  if (BREAKAWAY.on && BREAKAWAY.pass && clearRun(m, p, sd)) return;
  // Nach dem Doppelpass mit „Kombinieren“ (COMBO_ORDER.drive, combos.js): weiter aufs Tor statt abspielen.
  if (comboDrive(m, p, dGoal)) return;
  // Doppelpass: Die Wand spielt direkt in den Lauf zurück.
  const back = comboReturn(m, p);
  if (back === 'wait') {
    p.holdUp = m.time;
    p.decideTimer = 0.12;
    return;
  }
  if (back) {
    p.pending = back;
    return;
  }
  // Pass in die Tiefe: in den Raum hinter der letzten Linie, wenn einer startet. Befehl
  // und Stil machen ihn häufiger – aber liegt der Raum offen da (ein Mitspieler ist klar
  // vor seinem Gegenspieler), sieht ihn jeder mal, ein guter Passspieler öfter. Sonst würde
  // eine aufgerückte Abwehr nie bestraft.
  const tb = throughTarget(m, p, PERCEPTION.on && PERCEPTION.decide ? (p.seenNow = perceiveAll(m, p)) : null);
  if (tb) {
    // Je Entscheidung – der Ballführende entscheidet jetzt öfter selbst, daher etwas seltener.
    const seen = tb.margin > 0.4 ? (0.08 + 0.2 * soft(p.attrs.passing)) * (1 - (MIND.on ? MIND_FX.see * mindWeak(p, 'vision') : 0)) : 0; // Übersicht: wer schwach ist, übersieht ihn öfter (mind.js)
    if (rng.chance(Math.min(0.9, st.through * 0.55 * adherence(m, p) + seen * passK(m, p, PASS_PICK.see)))) { // Passwahl nach Wert (actpick.js)
      p.pending = { type: 'pass', through: tb.point, targetId: tb.target.id, lofted: tb.lofted || undefined, ttl: 0.4, cone: -0.6 };
      return;
    }
  }
  // Konter und Mauern: aus der eigenen Hälfte lang auf die Spitze, die oben lauert.
  const s0 = attackDir(m, p.team);
  if (st.long > 0 && p.pos.x * s0 < pitch.halfLength * 0.1) {
    const man = NEW_STYLES.on ? targetMan(m, p.team) : null; // Langer Ball auf den Zielspieler, auch gedeckt (newstyles.js)
    const striker = man && (man.pos.x - p.pos.x) * s0 > NEW_STYLES.target.ahead ? man : m.players.find((t) => t.team === p.team && t.role === 'fwd' && (t.pos.x - p.pos.x) * s0 > 8 && strikerFree(m, t));
    if (striker && rng.chance(st.long)) {
      p.pending = { type: 'pass', lofted: true, targetId: striker.id, ttl: 0.4, cone: -0.3 };
      return;
    }
  }
  // Außen an der Grundlinie: Flanke in die Mitte.
  const wide = Math.abs(p.pos.z) > pitch.halfWidth * (st.cross > 0.7 ? 0.45 : 0.55) && Math.abs(p.pos.x - oppGoal.x) < pitch.halfLength * (st.cross > 0.7 ? 0.5 : 0.4);
  if (wide && !holdCross(m, p, oppGoal) && crossTarget(m, p, oppGoal) && rng.chance(crossK(m) === 1 ? st.cross : Math.min(0.95, st.cross * crossK(m)))) {
    p.pending = crossInto(m, p, oppGoal);
    return;
  }
  const underPressure = m.players.some((o) => {
    if (o.team === p.team) return false;
    const dx = o.pos.x - p.pos.x;
    const dz = o.pos.z - p.pos.z;
    const d = len(dx, dz);
    return d < 2.2 && (dx * toG.x + dz * toG.z) / (d || 1) > 0.2;
  }) || (PRESS_RESIST.on && PRESS_RESIST.early && pressComing(m, p)) || (TRANSITION.on && transitionSecure(m, p)) || (BLOCK.on && BLOCK.release && blockedAhead(m, p));
  const selfish = hasProfile(p, 'solist') || hasProfile(p, 'ballmagnet') ? 0.75 : hasProfile(p, 'teamplayer') ? 1.2 : 1;
  // Taktik-Kern B1: bedrängt (oder Gegner im Anlauf) im Aufbau – den sicheren freien Mitspieler anspielen.
  const sk = secureK(m, p);
  if (sk > 0 && (underPressure || pressComing(m, p)) && rng.chance(sk)) {
    const mate = TACTIC_CORE.secure.strict ? coreSafeOption(m, p) : safeOption(m, p);
    if (mate) {
      p.pending = { type: 'pass', targetId: mate.id, ttl: 0.3, cone: -1 };
      return;
    }
  }
  // Befreiungsschlag: Bedrängt im eigenen Drittel schlägt die Abwehr den Ball lieber weg, als ihn im Aufbau zu verlieren.
  if (underPressure && pitch.boundary === 'lines' && p.role === 'def' && p.pos.x * s0 < -pitch.halfLength * CLEAR_ZONE && rng.chance(CLEAR_CHANCE * (1.2 - cap1(vs(m, p, 'passing'))) * errScale(vs(m, p, 'passing')) * (1 - 0.3 * st.risk))) {
    p.pending = { type: 'pass', ttl: 0.3, cone: -0.2, clear: true };
    return;
  }
  // Wandspieler (profiles.js WALL.long): bedrängt in der eigenen Hälfte lang auf ihn – er macht den Ball fest.
  if (WALL.on && WALL.long && underPressure && p.role !== 'gk' && p.pos.x * s0 < 0) {
    const wall = m.players.find((t) => t.team === p.team && t !== p && t.state !== 'down' && hasProfile(t, 'wand') && (t.pos.x - p.pos.x) * s0 > 8);
    if (wall && rng.chance(WALL.long)) {
      p.pending = { type: 'pass', lofted: true, targetId: wall.id, ttl: 0.4, cone: -0.3 };
      return;
    }
  }
  const lay = CARRY_SAFE.on ? CARRY_SAFE.lay : 1;
  if (underPressure && rng.chance(Math.min(0.95, (0.45 + 0.4 * soft(p.attrs.passing)) * aiSkill(m, p) * st.passRate * (1 - 0.2 * st.risk) * selfish * lay * dribbleK(m, p, -DRIBBLE_PICK.press)))) { // Dribbelwahl (actpick.js)
    p.pending = { type: 'pass', ttl: 0.3, cone: PRESS_OUT.on ? PRESS_OUT.cone : -0.2 };
    return;
  }
  if (rng.chance(0.05 * st.passRate)) {
    p.pending = { type: 'pass', ttl: 0.3, cone: -0.2, optional: true };
    return;
  }
  // Aufbau über außen (wideout.js WIDE_OUT.pass): der freie Mann außen, auch weiter als 16 m weg.
  if (WIDE_OUT.pass && wideOn(m) && st.channel !== 'centre') {
    const t = wideMan(m, p);
    if (t && rng.chance(WIDE_OUT.k)) {
      p.pending = { type: 'pass', targetId: t.id, ttl: 0.3, cone: -1 };
      return;
    }
  }
  // Ballbesitzspiel (possess.js POSSESS.keep): vorn kein Raum – sicherer Pass statt Dribbling in den Gegner.
  // Spielphilosophie (philosophy.js PHIL.keep): auch nur für den Stil, dessen Absicht Ballbesitz ist.
  const phk = philKeep(m, p.team);
  if (POSSESS.on && (POSSESS.keep || phk) && !spaceAhead(m, p, phk ? PHIL.keepSpace : POSSESS.space)) {
    const t = safeOption(m, p);
    if (t && rng.chance(phk ? PHIL.keepK : POSSESS.k)) {
      p.pending = { type: 'pass', targetId: t.id, ttl: 0.3, cone: -1 };
      return;
    }
  }
  // Rollenverhalten (roleplay.js ROLE_PLAY.layoff): Mittelstürmer legt auf einen freien Mitspieler neben oder hinter sich ab.
  if (ROLE_PLAY.on && ROLE_PLAY.layoff && p.pos.x * s0 > 0 && roleOf(m, p) === 'MS') {
    let best = null, bd = Infinity;
    for (const t of m.players) {
      if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
      const d = dist2d(t.pos, p.pos);
      if (d < ROLE_PLAY.gap || d > ROLE_PLAY.reach || (t.pos.x - p.pos.x) * s0 > 2) continue;
      if (m.players.some((o) => o.team !== p.team && o.state === 'normal' && (dist2d(o.pos, t.pos) < 2.5 || distToSegment(o.pos, p.pos, t.pos) < 1.3))) continue;
      if (d < bd) { bd = d; best = t; }
    }
    if (best && rng.chance(ROLE_PLAY.k)) {
      p.pending = { type: 'pass', targetId: best.id, ttl: 0.3, cone: -1 };
      return;
    }
  }
  // Rollenverhalten (roleplay.js ROLE_PLAY.dist): IV und 6er verteilen in der eigenen Hälfte, statt den Ball nach vorn zu tragen.
  if (ROLE_PLAY.on && ROLE_PLAY.dist && p.pos.x * s0 < 0 && (p.role === 'def' || p.role === 'mid')) {
    const r = roleOf(m, p);
    if (r === 'IV' || r === '6') {
      let best = null, bx = -Infinity;
      for (const t of m.players) {
        if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
        const d = dist2d(t.pos, p.pos), ahead = (t.pos.x - p.pos.x) * s0;
        if (d < ROLE_PLAY.dGap || d > ROLE_PLAY.dReach || ahead < -ROLE_PLAY.dBack) continue;
        if (m.players.some((o) => o.team !== p.team && o.state === 'normal' && (dist2d(o.pos, t.pos) < 2.5 || distToSegment(o.pos, p.pos, t.pos) < 1.3))) continue;
        if (ahead > bx) { bx = ahead; best = t; }
      }
      if (best && rng.chance(ROLE_PLAY.kd)) {
        p.pending = { type: 'pass', targetId: best.id, ttl: 0.3, cone: -1 };
        return;
      }
    }
  }
  // Ein Mitspieler steht weiter vorn frei? Dann den Ball laufen lassen, statt allein
  // durch drei Leute zu dribbeln – wie oft, hängt vom Passspiel ab.
  const s = attackDir(m, p.team);
  // Lange am Ball (CARRY_PASS): Wer schon eine Weile dribbelt, sucht zunehmend die Anspielstation – auch quer oder zurück.
  const held = CARRY_PASS.on && m.carry?.id === p.id && m.time - (p.holdUp ?? -9) > 1.5 ? Math.max(0, m.time - m.carry.t0 - CARRY_PASS.after) : 0;
  // Wahrnehmung (perception.js, Unterschalter decide): ob ein Freier da ist, entscheidet, was er sieht. Aus = alle Spieler.
  const seenAll = PERCEPTION.on && PERCEPTION.decide ? (p.seenNow ??= perceiveAll(m, p)) : m.players;
  const open = seenAll.find((t) => {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') return false;
    const ahead = (t.pos.x - p.pos.x) * s + (held > 0 ? CARRY_PASS.back : 0);
    const d = dist2d(t.pos, p.pos);
    // Vorne frei – oder außen frei auf gleicher Höhe (Spiel über die Flügel).
    const wideLevel = ahead > -2 && Math.abs(t.pos.z) > pitch.halfWidth * WIDE_LANE && Math.abs(t.pos.z - p.pos.z) > 4 && st.channel !== 'centre';
    if ((ahead < 3 && !wideLevel) || d > 16) return false;
    return !seenAll.some((o) => o.team !== p.team && (dist2d(o.pos, t.pos) < 2.5 || distToSegment(o.pos, p.pos, t.pos) < 1.3));
  });
  if (p.seenNow) p.seenNow = null;
  const sees = MIND.on ? 1 - MIND_FX.open * mindWeak(p, 'vision') : 1; // Übersicht: wer schwach ist, übersieht den Freien öfter (mind.js)
  if (open && rng.chance(Math.min(0.92, (0.25 + 0.35 * soft(p.attrs.passing)) * aiSkill(m, p) * st.passRate * selfish * (1 + CARRY_PASS.k * held) * sees * passK(m, p, PASS_PICK.open)))) p.pending = { type: 'pass', ttl: 0.3, cone: -0.3, optional: true };
  // Ball laufen lassen (QUICK_PLAY.circ): ohne Druck und ohne freien Mann vorn – sicher quer oder zurück, statt in den Jäger zu dribbeln.
  if (QUICK_PLAY.on && QUICK_PLAY.circ && !p.pending && !underPressure && !open && rng.chance(QUICK_PLAY.circ * playQ(m, p))) {
    const safeT = (t) => {
      if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') return false;
      const d = dist2d(t.pos, p.pos);
      if (d < QUICK_PLAY.gap || d > QUICK_PLAY.reach) return false;
      return !seenAll.some((o) => o.team !== p.team && (dist2d(o.pos, t.pos) < 2.5 || distToSegment(o.pos, p.pos, t.pos) < 1.3));
    };
    if (QUICK_PLAY.direct) {
      let best = null;
      for (const t of seenAll) if (safeT(t) && (!best || (t.pos.x - best.pos.x) * s > 0)) best = t;
      if (best) p.pending = { type: 'pass', targetId: best.id, ttl: 0.3, cone: -1 };
    } else if (seenAll.some(safeT)) p.pending = { type: 'pass', ttl: 0.3, cone: -1, optional: true };
  }
}

// Raum hinter der Abwehr: Welcher Mitspieler kommt vor den Verteidigern an den Ball,
// wenn man ihn hinter die letzte Linie spielt? Reines Wettrennen nach Tempo und Weg.
// Balancing-QA I23 (docs/BALANCING-QA-26-I23-ABSEITS.md): 10,6 Abseits je Spiel auf dem Großfeld (Bundesliga etwa 2,4 je Mannschaft,
// statarea.com 2024/25) – 67 % nach Steilpässen, fast immer auf den Stürmer, der beim Abspiel im Median 1,4 m über der Linie stand.
// Mit dem Schalter erkennt der Passgeber eine klare Abseitsstellung mit Chance see und spielt dort nicht hin. see ist ein Spielwert
// (per Messung eingestellt). Schalter aus = wie vorher.
export const OFFSIDE_SENSE = { on: true, see: 0.85 };
export function throughTarget(m, p, seen = null) {
  const { pitch } = m;
  const s = attackDir(m, p.team);
  const all = seen ?? m.players; // Wahrnehmung (perception.js, Unterschalter decide) oder alle
  const opps = all.filter((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal');
  if (!opps.length) return null;
  const lineX = Math.max(...opps.map((o) => o.pos.x * s)); // letzte Linie aus unserer Sicht
  const keeper = all.find((o) => o.team !== p.team && o.role === 'gk');
  const speed = (q) => topSpeed(q) * (0.72 + 0.28 * q.stamina) * 1.25;
  // Reichweite wächst mit dem Feld (bis zum 7er-Rasen 22 m wie bisher; Großfeld weiter).
  const reach = 22 * Math.max(1, pitch.halfLength / 26);
  let best = null;
  for (const t of all) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.role === 'def' || t.state !== 'normal') continue;
    const tx = t.pos.x * s;
    if (tx < p.pos.x * s - 1 || tx < lineX - 10) continue;
    // Steht er im Abseits, sieht der Passgeber das meist (OFFSIDE_SENSE) und spielt ihn nicht an.
    if (OFFSIDE_SENSE.on && pitch.offside && tx > Math.max(lineX, m.ball.pos.x * s) + LEVEL_TOL && m.rng.chance(seeChance(m, p, OFFSIDE_SENSE.see))) continue;
    // Nicht in den Torwartraum – dort holt ihn der Keeper.
    const px = Math.min(Math.max(lineX + 3, tx + 4), pitch.halfLength - keeperBox(pitch).depth - 1);
    if (px < tx + 1.5) continue;
    const point = { x: px * s, z: clamp(t.pos.z + t.vel.z * 0.4, -pitch.halfWidth * 0.8, pitch.halfWidth * 0.8) };
    const d = dist2d(p.pos, point);
    if (d < 6 || d > reach) continue;
    // Wer schon läuft, ist im Vorteil; Verteidiger müssen sich erst umdrehen.
    const runner = dist2d(t.pos, point) / speed(t) - (t.vel.x * s > 2.5 ? 0.3 : 0);
    const chaser = Math.min(...opps.map((o) => dist2d(o.pos, point) / speed(o) + (o.facing.x * s < 0 ? 0.35 : 0.1)));
    const gk = keeper ? dist2d(keeper.pos, point) / (speed(keeper) * 0.9) : Infinity;
    const margin = Math.min(chaser, gk) - runner;
    if (m.debugThrough) (m.debugThrough.margins ??= []).push(+margin.toFixed(2));
    // Risiko: Aggressiv spielt man ihn auch ins Laufduell, sicher nur, wenn er frei ist.
    if (margin < -0.25 - 0.2 * styleOf(m, p.team).risk - passRisk(m, p)) continue; // guter Passgeber traut sich ins engere Laufduell (actpick.js)
    // Zugestellt? Dann eben gelupft – ungenauer, aber drüber.
    // Wer direkt am Ballführer klebt, ist Druck, kein zugestellter Passweg.
    const lofted = opps.some((o) => dist2d(o.pos, p.pos) > 1.5 && dist2d(o.pos, point) > 2 && distToSegment(o.pos, p.pos, point) < 1.3);
    const score = margin - (lofted ? 0.3 : 0) + (hasProfile(t, 'sprinter') ? (SPRINT.on ? SPRINT.through : 0.25) : 0);
    if (!best || score > best.score) best = { target: t, point, margin, lofted, score, lineX, px, tx };
  }
  if (best && deepOn(m)) deepen(m, p, best, opps, keeper, speed, reach, s);
  return best;
}

// Tiefer in den Strafraum (deeppass.js DEEP_PASS): Wen und ob er anspielt, entscheidet weiter der Punkt 3 m hinter der Linie;
// gespielt wird auf den tiefsten Punkt, bei dem der Läufer das Laufduell noch gewinnt (gleiche Rechnung wie oben).
function deepen(m, p, b, opps, keeper, speed, reach, s) {
  const { pitch } = m, t = b.target;
  const xMax = pitch.halfLength - keeperBox(pitch).depth - 1;
  for (const dd of DEEP_PASS.depths) {
    const qx = Math.min(Math.max(b.lineX + dd, b.tx + 4), xMax);
    if (qx <= b.px) continue;
    const q = { x: qx * s, z: b.point.z };
    if (dist2d(p.pos, q) > reach) continue;
    const runner = dist2d(t.pos, q) / speed(t) - (t.vel.x * s > 2.5 ? 0.3 : 0);
    const chaser = Math.min(...opps.map((o) => dist2d(o.pos, q) / speed(o) + (o.facing.x * s < 0 ? 0.35 : 0.1)));
    const gk = keeper ? dist2d(keeper.pos, q) / (speed(keeper) * 0.9) : Infinity;
    if (Math.min(chaser, gk) - runner < DEEP_PASS.need) continue;
    b.px = qx;
    b.point = q;
    b.lofted = opps.some((o) => dist2d(o.pos, p.pos) > 1.5 && dist2d(o.pos, q) > 2 && distToSegment(o.pos, p.pos, q) < 1.3);
  }
}

// Die KI geht in den Zweikampf, wenn ein Gegner den Ball am Fuß hat. Auf
// hartem Boden stochert sie – gegrätscht wird dort nur von Hitzköpfen.
function chooseTackle(m, p, dBall) {
  const { ball, rng } = m;
  const surface = m.pitch.surface;
  if (p.decideTimer > 0 || dBall < 0.6 || dBall > 2.2 || ball.holder) return null;
  const opp = ball.lastTouch && getPlayer(m, ball.lastTouch);
  if (!opp || opp.team === p.team || opp.role === 'gk' || dist2d(opp.pos, ball.pos) > 1.2) return null;
  const tb = norm(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
  if (tb.x * p.facing.x + tb.z * p.facing.z < 0.8) return null;
  if (DUEL.on && dBall >= DUEL.reach) return null; // Zweikampf annehmen (DUEL): erst prüfen, wenn Stochern möglich ist
  const tst = styleOf(m, p.team);
  p.decideTimer = (tst.pressZone === 'high' ? 0.7 : tst.press ? 0.8 : 1.3) / aiSkill(m, p); // nicht im Sekundentakt reingehen

  const tough = hasTrait(p, 'hart_im_nehmen');
  let slideChance = surface.hard ? (p.injury ? 0 : tough ? 0.2 : 0.03) : 0.06 + 0.14 * soft(p.attrs.tackling);
  if (m.derby) slideChance *= 1.4; // im Derby geht man dazwischen
  if (p.yellow) slideChance *= 0.3; // mit Gelb vorbelastet lieber vorsichtig
  if (p.cautious) slideChance = 0; // Ansage von der Bank nach Gelb (touchline.js): keine Grätsche mehr
  if (dBall > 0.9 && rng.chance(slideChance)) return 'slide';
  if (dBall < 1.4 && rng.chance((0.15 + 0.25 * soft(p.attrs.tackling)) * aiSkill(m, p) * (p.cautious ? 0.5 : 1))) return 'poke';
  return null;
}

// Zweikampf annehmen (FIS 2.0 Folgeauftrag 2, Nutzerentscheid 2026-12-12 „Ursache jetzt suchen“). Schalter DUEL, aus = wie vorher.
// Diagnose (60 Spiele je Format, ausgewogen gegen ausgewogen): nach Ballverlust ist in 76–85 % ein Spieler ≤ 2 m am Ballführenden,
// aber nur in 5–6 % gibt es einen Zweikampfversuch; mit Versuch Rückgewinn ≤ 5 s 54–64 %, ohne 28–46 %. Ursache: chooseTackle prüft,
// sobald der Jäger 2,2 m nah ist, und setzt dann die Sperre (1,3 s bei „ausgewogen“) – gezählt (6 Spiele 7er): 554 Prüfungen bei
// 1,4–2,2 m (nur die seltene Grätsche möglich), 56 unter 1,4 m (Stochern möglich). Erst „nach 0,3 s neu prüfen“ (retry) brachte nur
// 5–6 % → 9 % Versuche und Rückgewinn ±2 Punkte. Mit Schalter: geprüft wird erst ab reach m (wie die Stocher-Grenze), dann sind
// Stochern und Grätsche möglich. reach ist die vorhandene Stocher-Reichweite, kein neuer Spielwert.
// Gemessen mit POKE_KEEP (40/60 Spiele je Format): gewonnene Zweikämpfe 27–33 % → 40–43 %, Versuche je Spiel 8–25 → 18–37,
// Fouls gleich, Ballrückgewinn ≤ 5 s gleich (5er 49 → 53 %, sonst ±2); Mannschaftswerte (qa-fis) ohne Abweichung ≥ 2 SE.
// Eingeschaltet zusammen mit POKE_KEEP, Grundwert 0,55 (Nutzerentscheid 2026-12-12).
export const DUEL = { on: true, reach: 1.4 };

// Befreiungsschlag der Abwehr: im eigenen Drittel (Anteil der halben Länge), Grundchance je Entscheidung unter Druck (gewählt, nicht gemessen).
export const CLEAR_ZONE = 0.3;
export const CLEAR_CHANCE = 0.5;

// HOLD_WAIT: Gegner bis 3 m vor ihm (Richtung Tor) und kein Mitspieler aus Mittelfeld/Sturm in HOLD_WAIT.near Metern.
function aloneUnderPressure(m, p, toG) {
  let pressed = false;
  for (const o of m.players) {
    if (o.state !== 'normal' || o === p || o.role === 'gk') continue;
    const d = dist2d(o.pos, p.pos);
    if (o.team === p.team) { if (o.role !== 'def' && d < HOLD_WAIT.near) return false; }
    else if (d < 3 && (o.pos.x - p.pos.x) * toG.x + (o.pos.z - p.pos.z) * toG.z > 0) pressed = true;
  }
  return pressed;
}
