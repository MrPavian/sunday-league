// KI des Torwarts: Stellung, Herauslaufen, Flanken, Abwurf.
// Aus sim/ai.js verschoben (FIS 2.0 Schritt 3, docs/FIS-2.0-01-ARCHITEKTUR.md 2.1), Code unverändert.
import { CORNER_SET, cornerOn } from '../cornerset.js';
import { soft } from '../skill.js';
import { clamp, dist2d, hypot, len, norm } from '../../core/math.js';
import { BALL_AIR, ballSpeed, flightPath } from '../ball.js';
import { attackDir, distToSegment, getPlayer } from '../players.js';
import { HAND_ZONE, inHandZone } from '../actions.js';
import { keeperReaction, keeperZone } from './common.js';
import { opponentNear } from '../context.js';
import { ROLE_PLAY } from '../roleplay.js';
import { BUILD_SAFE } from '../buildsafe.js';
import { leadHold } from '../leadplay.js';
import { styleOf } from '../plan.js';
import { keepOn, keeperSpot } from '../keepreal.js';

// Mitspieler in Wurfweite, um den im Umkreis von 4 m kein Gegner steht.
function openMate(m, gk) {
  const s = attackDir(m, gk.team);
  let best = null;
  let bestScore = -Infinity;
  for (const t of m.players) {
    if (t.team !== gk.team || t === gk || t.state !== 'normal') continue;
    const d = dist2d(t.pos, gk.pos);
    if (d < 4 || d > (ROLE_PLAY.on && ROLE_PLAY.build ? ROLE_PLAY.gkReach : 16) || (t.pos.x - gk.pos.x) * s < -1) continue;
    const near = Math.min(...m.players.filter((o) => o.team !== gk.team).map((o) => dist2d(o.pos, t.pos)));
    const lane = m.players.some((o) => o.team !== gk.team && distToSegment(o.pos, gk.pos, t.pos) < 1.5);
    if (near < (BUILD_SAFE.on && BUILD_SAFE.gk ? BUILD_SAFE.gkNear : 4) || lane) continue;
    const score = near - d * 0.1;
    if (score > bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

// Nur für die Darstellung (render/player/release.js): in wie viel Sekunden er den Ball aus der Hand gibt und an wen, wenn alles so bleibt.
export function releasePlan(m, p) {
  const crowded = opponentNear(m, p, keeperZone(m.pitch) * 0.6);
  return { left: (crowded ? 3 : 1) + leadHold(m, p.team) - p.holdTimer, mate: openMate(m, p) };
}

// Seitlicher Spielraum des Torwarts bei einer Flanke (Anteil der halben Torbreite), Spielwert.
export const KEEPER_CROSS_Z = 0.35;
// Torwart fängt Flanken ab: bis depth Meter vor der Linie, wenn der Ball unter height Meter herunterkommt und er mit speed (m/s)
// rechtzeitig dort ist (Spielwerte, eingemessen auf Eckentore; 3,5 m ließ die Eckentore bei 13 %).
export const KEEPER_CLAIM = { depth: 5.5, height: 2.6, speed: 6.5 };
// Mitspielender Torwart: back m hinter dem Ball, höchstens bis zur Mittellinie, side Anteil der halben Breite auf der freien Seite (Spielwerte).
export const KEEPER_JOIN = { back: 5, side: 0.25 };
// Enge Deckung bei Flanken: Abstand des Verteidigers vor seinem Mann zum eigenen Tor hin (m).
export const CROSS_MARK_GAP = 0.3;
export function keeperIntent(m, p, dt) {
  const { ball, pitch } = m;
  const s = attackDir(m, p.team);
  const goalX = -s * pitch.halfLength;
  const gw = pitch.goalHalfWidth;
  p.dribbleDir = { x: s, z: 0 };

  if (ball.holder === p.id) {
    p.holdTimer += dt;
    p.facing = { x: s, z: 0 };
    // Erst abwerfen, wenn die Gegner aus dem Strafraum sind (spätestens nach 3 s). Die Regel erlaubt 8 s (IFAB Regel 12,
    // seit 1.7.2025; sonst Eckstoß für den Gegner) – der Torwart wird nie vom Menschen gesteuert und bleibt immer darunter.
    // Ist ein Mitspieler frei, wirft er kurz – sonst Abschlag weit nach vorne.
    const crowded = opponentNear(m, p, keeperZone(pitch) * 0.6);
    const lh = leadHold(m, p.team); // bei Führung: Zeit lassen (leadplay.js LEAD.manage), unter den 8 s der Regel
    if (!p.pending && (p.holdTimer > 3 + lh || (p.holdTimer > 1.0 + lh && !crowded))) {
      const free = openMate(m, p);
      p.pending = free ? { type: 'pass', ttl: 0.5, cone: -0.2, targetId: free.id } : { type: 'pass', ttl: 0.5, cone: -0.2, lofted: true, minDist: 9 };
    }
    return { move: { x: 0, z: 0 }, sprint: false };
  }
  p.holdTimer = 0;

  // Außerhalb des Torraums gibt es keine Hände: Hat er den Ball am Fuß, spielt er ihn sofort weg –
  // kurz zum freien Mitspieler oder weit nach vorne.
  if (!ball.holder && !p.pending && ball.lastTouch === p.id && ball.lastAction === 'dribble' && ball.pos.y < 0.7 && dist2d(p.pos, ball.pos) < 1.2 && !inHandZone(pitch, ball.pos, goalX, 0.2)) {
    const free = openMate(m, p);
    p.pending = free ? { type: 'pass', ttl: 0.5, cone: -0.2, targetId: free.id } : { type: 'pass', ttl: 0.5, cone: -0.2, lofted: true, minDist: 9 };
  }

  // Elfmeter: auf der Linie warten, dann eine Ecke raten – wie im Elfmeterschießen.
  const sp = m.setPiece;
  if (sp?.type === 'penalty' && sp.team !== p.team && (!sp.taken || m.time - (m.penaltyKick ?? -9) < 1.2)) {
    if (!sp.taken) {
      p.penaltyDive = m.rng.chance(0.2) ? 0 : m.rng.chance(0.5) ? 1 : -1;
      return { move: { x: 0, z: 0 }, sprint: false };
    }
    if (m.time - m.penaltyKick < keeperReaction(m, p) * 0.8) return { move: { x: 0, z: 0 }, sprint: false };
    const dz = (p.penaltyDive ?? 0) * gw * 0.6 - p.pos.z;
    if (p.penaltyDive && p.diveAnim <= 0) {
      p.diveAnim = 0.5;
      p.diveSide = p.penaltyDive * -s;
    }
    return { move: { x: 0, z: Math.abs(dz) < 0.05 ? 0 : Math.sign(dz) }, sprint: true };
  }

  // Mit nach vorn bei der letzten Ecke (setpieces.js keeperUp): bleibt im gegnerischen Strafraum, bis die Ecke getreten ist und
  // der Ball kurz unterwegs war, dann im Sprint zurück.
  if (p.upFront) {
    const up = p.upFront;
    const cs = m.setPiece;
    if (up.until == null && !(cs?.type === 'corner' && cs.team === p.team && !cs.taken)) up.until = m.time + 2.5;
    if ((up.until == null || m.time < up.until) && ball.pos.x * s > 0 && !(ball.holder != null && m.players.find((o) => o.id === ball.holder)?.team !== p.team)) {
      const spot = { x: s * (pitch.halfLength - Math.min(9, pitch.halfLength * 0.38) + 1.5), z: clamp(ball.pos.z * 0.3, -3, 3) };
      const d = { x: spot.x - p.pos.x, z: spot.z - p.pos.z };
      const l = Math.hypot(d.x, d.z);
      return { move: l < 0.4 ? { x: 0, z: 0 } : { x: d.x / l, z: d.z / l }, sprint: false };
    }
    p.upFront = null;
  }

  // Torwart spielt mit (Trainerbefehl, plan.js SMALL_ORDERS): Hat ein Mitspieler den Ball in der gegnerischen Hälfte, rückt er als
  // Anspielstation hinter dem Ball bis zur Mittellinie auf. Bei Ballverlust geht es unten im Sprint zurück ins Tor.
  if (styleOf(m, p.team).gkJoin && (!sp || sp.taken) && !ball.holder && getPlayer(m, ball.lastTouch)?.team === p.team && ball.lastTouch !== p.id && ball.pos.x * s > 0 && ball.lastAction !== 'shoot') {
    const d = { x: s * Math.min(0, ball.pos.x * s - KEEPER_JOIN.back) - p.pos.x, z: -Math.sign(ball.pos.z) * pitch.halfWidth * KEEPER_JOIN.side - p.pos.z }, l = hypot(d.x, d.z);
    return { move: l < 0.4 ? { x: 0, z: 0 } : { x: d.x / l, z: d.z / l }, sprint: l > 4 };
  }

  let tx = goalX + s * 0.8;
  let tz = clamp(ball.pos.z * 0.4, -gw - 0.2, gw + 0.2);
  const spot = keepOn(m, 'stand') ? keeperSpot(pitch, ball.pos) : null; // Linie Ball–Tormitte (keepreal.js)
  if (spot) tz = spot.z;
  // Reaktionszeit: Erst nach einem Moment erkennt der Keeper die Schussrichtung –
  // bis dahin bleibt er, wo er war. Gute Keeper sind schneller.
  const reaction = keeperReaction(m, p);
  const reacting = m.shotTime != null && m.time - m.shotTime < reaction;
  // Flanke des Gegners in der Luft (noch kein Schuss): mittig bleiben, leicht zur Ballseite – dann reagiert er auf den Kopfball.
  // Vorher lief er dorthin, wo die Flanke seine Linie gekreuzt hätte (meist an den Pfosten), und der Kopfball ging in die
  // freie Ecke (real kommen 11–13 % der Kopfbälle aufs Tor rein: MLS 2011–2015, Frauen-WM 2019).
  const crossing = m.pass?.cross && m.pass.team !== p.team && !ball.holder && ball.lastAction !== 'shoot' && ball.lastAction !== 'header';
  if (reacting && p.keeperTz != null) tz = p.keeperTz;
  else if (crossing) tz = clamp(ball.pos.z * 0.15, -gw * KEEPER_CROSS_Z, gw * KEEPER_CROSS_Z);
  else if (ball.vel.x * -s > 2) {
    const t = (tx - ball.pos.x) / ball.vel.x;
    if (t > 0 && t < 2) tz = clamp(ball.pos.z + ball.vel.z * t, -gw - 0.6, gw + 0.6);
  }
  p.keeperTz = tz;
  // Eins gegen eins: Kommt ein Gegner mit Ball frei aufs Tor, geht der Keeper raus
  // und verkürzt den Winkel – auf der Linie zwischen Ball und Tormitte.
  const carrier = ball.lastTouch && getPlayer(m, ball.lastTouch);
  const sweep = pitch.keeperSweep;
  // Großfeld: Bei gegnerischem Ballbesitz im Anflug steht er etwas vor der Linie, auf der Linie zwischen Ball und Tormitte.
  if (sweep && carrier && carrier.team !== p.team && !ball.holder) {
    const dBall = hypot(ball.pos.x - goalX, ball.pos.z);
    if (dBall < 30) {
      const dir0 = norm(ball.pos.x - goalX, ball.pos.z);
      const stance = clamp(sweep.stanceK * dBall - sweep.stanceOff, 0.8, sweep.stanceMax);
      tx = spot ? goalX + s * spot.out : goalX + dir0.x * stance;
    }
  }
  if (!reacting && carrier && carrier.team !== p.team && ball.pos.y < 0.6 && dist2d(carrier.pos, ball.pos) < 1.3) {
    const dGoal = hypot(ball.pos.x - goalX, ball.pos.z);
    const covered = m.players.some((o) => o.team === p.team && o !== p && o.state === 'normal' && distToSegment(o.pos, ball.pos, { x: goalX, z: 0 }) < 1 && dist2d(o.pos, { x: goalX, z: 0 }) < dGoal);
    if (dGoal < (sweep?.duelFrom ?? 11) && !covered) {
      // Nur bis an den Rand des Torraums: weiter draußen dürfte er den Ball nicht mehr mit den Händen spielen
      // (Großfeld: bis zum Strafraum der Simulation, pitch.keeperSweep).
      const out = clamp(dGoal * 0.35, 0.8, sweep?.outMax ?? HAND_ZONE.depth) * (0.7 + 0.3 * soft(p.attrs.keeping));
      const dir = norm(ball.pos.x - goalX, ball.pos.z);
      tx = goalX + dir.x * out;
      tz = dir.z * out;
    }
  }
  // Freie Bälle vor dem Tor holt er sich – ohne Hände (außerhalb des Torraums) aber nur, wenn
  // sie nah am Tor liegen; weiter draußen wäre er mit dem Fuß im Gewühl.
  const dMe = dist2d(p.pos, ball.pos);
  const beaten = m.players.some((o) => o.team !== p.team && dist2d(o.pos, ball.pos) < dMe - 0.5);
  const claim = (sweep?.claim ?? HAND_ZONE.depth) + 0.5;
  if (!ball.holder && !beaten && Math.abs(ball.pos.x - goalX) < claim && Math.abs(ball.pos.z) < Math.max(claim, gw + 1) && ballSpeed(ball) < 6) {
    tx = ball.pos.x;
    tz = ball.pos.z;
  }
  // Flanke in den Fünfmeterraum, wo er die Hände nehmen darf (Großfeld: im ganzen Strafraum): rausgehen und abfangen.
  // Vorher blieb er auf der Linie und hatte bei 1 % der Ecken den ersten Kontakt; Eckentore Großfeld 14,5 % (real 2,6–4,6 %,
  // WM 2022 / Copa América 2021). Mit KEEPER_CLAIM 8 % – dafür weniger Kopfballtore (vom Nutzer so entschieden, 2026-10-29).
  if (crossing && sweep?.handsInBox) {
    const g = 9.81;
    const path = BALL_AIR.on ? flightPath(m) : null; // Bahn mit Luftwiderstand und Effet (Punkt 23)
    const depth = m.setPiece?.zones && cornerOn(m, 'guard') && ball.lastTouch === m.setPiece.takerId ? CORNER_SET.claim : KEEPER_CLAIM.depth; // Ecke wie echt
    for (let i = 0, t = 0.05; path ? i < path.n : t <= 2.5; i++, t += 0.05) {
      const q = path?.at(i);
      if (q) t = q.t;
      const y = q ? q.y : ball.pos.y + ball.vel.y * t - 0.5 * g * t * t;
      if ((q ? q.vy : ball.vel.y - g * t) > 0 || y > KEEPER_CLAIM.height) continue;
      const sx = q ? q.x : ball.pos.x + ball.vel.x * t;
      const sz = q ? q.z : ball.pos.z + ball.vel.z * t;
      if (Math.abs(sx - goalX) < depth && Math.abs(sz) < gw + 2 && dist2d(p.pos, { x: sx, z: sz }) <= KEEPER_CLAIM.speed * t + 0.6) {
        tx = sx;
        tz = sz;
      }
      break;
    }
  }
  const dx = tx - p.pos.x;
  const dz = tz - p.pos.z;
  const d = len(dx, dz);
  if (d < 0.15) return { move: { x: 0, z: 0 }, sprint: false };
  const n = norm(dx, dz);
  const k = Math.min(1, d / 1.5);
  return { move: { x: n.x * k, z: n.z * k }, sprint: d > 2 };
}
