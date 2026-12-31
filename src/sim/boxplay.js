// Spiel in den Strafraum (Audit P1 7b, ROADMAP 63 Teil D, docs/TAKTIK-KERN-09-STRAFRAUM.md). Schalter BOX_PLAY, aus = wie vorher
// (bitgleich). An seit 2026-12-24 (Nutzerentscheid). Nur Großfeld. Jeder Teil hat einen eigenen Schalter.
// Diagnose (StatsBomb Open Data, 80 Spitzenspiele, gegen das Spiel): Von 100 Ballbesitzen führen echt 13 in den Strafraum, im Spiel 4–5;
// wer das Angriffsdrittel erreicht, schießt echt zu 21 %, im Spiel zu 46 %. Schüsse von außen bringen echt 3,5 % Tore, aus dem Strafraum
// 15,9 %. Gründe: ai/decide.js fragte zuerst nach dem Schuss, ohne ihn mit einem Mitspieler in besserer Lage zu vergleichen; und der
// Strafraum war leer (Ball 17–25 m vor dem Tor: 0,3 statt 1,5 Mitspieler, 1,1 statt 3,1 Gegner; StatsBomb 360, 16 Spiele).
//   pass  – Pass zum Mitspieler, wenn dessen Chance (chances.js shotXg an der Stelle) mal Ankunft (actions.js passRisk) mehr wert ist als
//           der eigene Schuss (mal k, im Strafraum kIn); flach, sonst hoch in den Strafraum (lofted: hohe Bälle kommen echt zu 27 % an).
//           Ohne eigene Schusslage muss der Pass min wert sein, bei den Befehlen „Sicher“/„Ball halten“ (philosophy.js safeOrder)
//           minSafe – sonst wirkten sie nur noch halb so stark. Höchstens from m vor dem Tor.
//   carry – vor dem Strafraum lieber step m weiter führen, wenn der Weg frei ist und die Chance dort (mal keep) mehr wert ist.
//   shots – Mindest-Chance für den Schuss: minOut von außen, minIn im Strafraum (statt decide.js SHOT_VALUE.min überall): Mit pass und
//           carry schießt von außen nur noch, wer nichts Besseres hat, und im Gedränge wird abgeschlossen.
//   fill  – Besetzung: Ball näher als fillFrom m am Tor – die Stürmer, der ballferne Außen und die vordersten Zentralen (höchstens fillN)
//           laufen auf feste Plätze im Strafraum (erster und langer Pfosten, Elfmeterpunkt, Rückraum). fillN je Spielweise: Konter und Mauern
//           schicken weniger Leute mit (mit 4 überall gewann Konter +0,45 Tore je Spiel). driven – Flanke aus dem Halbfeld halbhoch statt hoch
//           (echt sind 67 % der Flanken hoch, 12 % halbhoch, 20 % flach).
//   drop  – Abwehr fällt mit: Ball näher als dropFrom m am eigenen Tor – die letzte Linie steht dropA + dropB · Ballabstand vor der
//           Torlinie (echt 9,6 m bei Ball 11–16 m, 12,6 bei 17–25 m, 14,1 bei 25–35 m; Spiel 14,2 / 18,0 / 21,3). Ohne das
//           kommt keiner in den Strafraum – die Abseitslinie liegt davor. Mittelfeldspieler, die höchstens midReach m davor stehen, gehen
//           midGap m torseitig vom Ball (alle im Sprint: Kraft am Ende 63 → 55 %, so 58 %).
//   lane  – Schussbahn zustellen: Ball näher als laneFrom m am eigenen Tor – es sichert ab, wer der Linie Ball–Tormitte am nächsten ist,
//           im Sprint an der nächsten Stelle dieser Linie laneMin … laneMax m vor dem Ball (Ball laneLead s vorausgedacht); ein zweiter Mann
//           (höchstens laneTwo m weg) auch. Vorher lief der Absicherer einem Punkt 3,5 m vor dem fahrenden Ball hinterher (5–6 m Rückstand).
//           sprint, midSprint – gesprintet wird dabei (drop, lane) erst ab so vielen m Rückstand (Mittelfeld midSprint).
//           Echt steht bei 70 % der Schüsse aus dem Strafraum ein Gegner höchstens 1,2 m neben der Schussbahn, im Spiel bei 12 %.
//   out   – Ins Toraus geklärt: Abwehraktionen im eigenen Strafraum oder daneben gehen mit den Quoten outP [im Strafraum, daneben] zur Ecke
//           (gleiche Quelle; cut – hart gespielter Pass vom Bein geblockt, take – Pass abgefangen, tackle – Zweikampf, clear – bedrängt mit
//           dem Fuß geklärt). Vorher ging keine Klärung ins Toraus, echt kommen so zwei Drittel der Ecken zustande. outNear – bedrängt ab
//           so vielen m.
// Werte ohne Quelle sind Spielwerte.
import { clamp, dist2d } from '../core/math.js';
import { passRisk } from './actions.js';
import { shotXg } from './chances.js';
import { opponentNear } from './context.js';
import { attackDir } from './players.js';

export const BOX_PLAY = { on: true,
  pass: true, from: 38, k: 2, kIn: 2.5, min: 0.07, minSafe: 0.15, lofted: 0.27,
  carry: true, step: 5, keep: 0.8,
  shots: true, minOut: 0.05, minIn: 0.05,
  fill: true, driven: 0.3, fillFrom: 38, fillN: { konter: 2, mauern: 2, ausgewogen: 3, kurzpass: 3, positionsspiel: 3, sonst: 4 },
  drop: true, dropFrom: 38, dropA: 7.5, dropB: 0.22, midGap: 3, midReach: 8, midSprint: 6,
  lane: true, laneFrom: 28, laneMin: 2, laneMax: 8, laneTwo: 6, laneLead: 0.3, sprint: 3,
  out: true, outP: { cut: [0.31, 0.28], take: [0.13, 0.08], tackle: [0.17, 0.1], clear: [0.12, 0.02] }, outNear: 2.5 };
export const boxOn = (m) => BOX_PLAY.on && (m.pitch.base ?? m.pitch.id) === 'grossfeld';

// Liegt der Punkt im Strafraum (16,5 × 40,3 m), auf den die Angriffsrichtung s zielt?
export const inArea = (m, pos, s) => m.pitch.halfLength - pos.x * s < 16.5 && Math.abs(pos.z) < 20.16;

const SPOT = { team: 0, pos: { x: 0, z: 0 } };
const xgAt = (m, team, x, z, head = false) => ((SPOT.team = team), (SPOT.pos.x = x), (SPOT.pos.z = z), shotXg(m, SPOT, { head }));

// Beste Anspielstation Richtung Tor: { target, x, z, lofted, value } oder null.
export function boxOption(m, p, onside) {
  const s = attackDir(m, p.team), hl = m.pitch.halfLength;
  let best = null;
  for (const t of m.players) {
    if (t.team !== p.team || t === p || t.role === 'gk' || t.state !== 'normal') continue;
    if (t.pos.x * s < hl - 30 || !onside(t)) continue;
    for (const lead of [0, 4]) { // in den Fuß oder ein Stück vor ihm Richtung Tor
      const gx = s * hl - t.pos.x, gz = -t.pos.z, g = Math.hypot(gx, gz) || 1;
      const x = t.pos.x + (gx / g) * lead, z = t.pos.z + (gz / g) * lead;
      const d = Math.hypot(x - p.pos.x, z - p.pos.z);
      if (d < 4 || d > 35 || hl - x * s < 2) continue;
      const v = clamp(3.5 + d * 0.75, 5.5, 16);
      if (lead && dist2d(t.pos, { x, z }) / 6 > d / (v * 0.85) + 0.2) continue;
      let free = 9;
      for (const o of m.players) if (o.team !== p.team && o.role !== 'gk') free = Math.min(free, Math.hypot(o.pos.x - x, o.pos.z - z));
      const flat = (1 - passRisk(m, p, { x, z }, v)) * (0.5 + 0.5 * Math.min(1, free / 3)) * xgAt(m, p.team, x, z);
      const high = d >= 12 && inArea(m, { x, z }, s) ? BOX_PLAY.lofted * xgAt(m, p.team, x, z, true) : 0;
      const value = Math.max(flat, high);
      if (!best || value > best.value) best = { target: t, x, z, lofted: high > flat, lead: lead > 0, value };
    }
  }
  return best;
}

// Chance nach step m Führen Richtung Tor (0, wenn ein Gegner im Weg steht).
export function carryValue(m, p) {
  const s = attackDir(m, p.team), gx = s * m.pitch.halfLength - p.pos.x, gz = -p.pos.z, g = Math.hypot(gx, gz) || 1;
  if (g < BOX_PLAY.step + 6) return 0;
  const ux = gx / g, uz = gz / g;
  for (const o of m.players) {
    if (o.team === p.team || o.role === 'gk' || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z, a = rx * ux + rz * uz;
    if (a > -0.5 && a < BOX_PLAY.step + 2 && Math.abs(rz * ux - rx * uz) < 2.5) return 0;
  }
  return BOX_PLAY.keep * xgAt(m, p.team, p.pos.x + ux * BOX_PLAY.step, p.pos.z + uz * BOX_PLAY.step);
}

// Laufziel im Strafraum für p oder null. Reihenfolge: Stürmer, ballferner Außen (nur wenn der Ball außen ist), dann der vorderste Zentrale;
// mindestens ein Zentraler bleibt als Anspielstation draußen.
export function boxSpot(m, p, s) {
  const { pitch, ball } = m, hl = pitch.halfLength;
  if (hl - ball.pos.x * s > BOX_PLAY.fillFrom || p.role === 'def' || p.role === 'gk' || ball.lastTouch === p.id) return null;
  const wideBall = Math.abs(ball.pos.z) > pitch.halfWidth * 0.4, sb = Math.sign(ball.pos.z) || 1;
  const wide = (q) => Math.abs(q.home.z) > pitch.halfWidth * 0.3;
  const free = m.players.filter((q) => q.team === p.team && q.state === 'normal' && ball.lastTouch !== q.id);
  const fw = free.filter((q) => q.role === 'fwd' && !(wide(q) && Math.sign(q.home.z) === sb && wideBall)).sort((a, b) => a.home.z * sb - b.home.z * sb);
  const far = wideBall ? free.filter((q) => q.role === 'mid' && wide(q) && Math.sign(q.home.z) === -sb) : [];
  const mids = free.filter((q) => q.role === 'mid' && !wide(q)).sort((a, b) => b.pos.x * s - a.pos.x * s || (a.id < b.id ? -1 : 1));
  const list = [...fw, ...far, ...mids.slice(0, Math.max(0, mids.length - 1))].slice(0, BOX_PLAY.fillN[m.plan?.[p.team]?.style] ?? BOX_PLAY.fillN.sonst);
  const i = list.indexOf(p);
  if (i < 0) return null;
  // Plätze: m vor der Torlinie, seitlich in Torbreiten (+ = Ballseite).
  const w = pitch.goalHalfWidth;
  if (p.role === 'mid') return far.includes(p) ? { x: (hl - 8) * s, z: -sb * 1.9 * w } : { x: (hl - (i === list.length - 1 ? 17 : 12)) * s, z: sb * (i % 2 ? 0.3 : -0.6) * w };
  const k = fw.length > 1 ? fw.indexOf(p) / (fw.length - 1) : 0.4; // 0 = ballfern … 1 = ballnah
  return { x: (hl - (k > 0.5 ? 6 : 9)) * s, z: sb * (-1 + 1.8 * k) * w };
}

// Höchster erlaubter x-Wert (Angriffsrichtung des Verteidigers, + = weg vom eigenen Tor) für einen Verteidiger oder null.
export function dropX(m, p, s) {
  const hl = m.pitch.halfLength, d = hl + m.ball.pos.x * s;
  if (d > BOX_PLAY.dropFrom) return null;
  const line = BOX_PLAY.dropA + BOX_PLAY.dropB * d - hl;
  if (p.role === 'def') return line;
  const mid = Math.max(line + 3, d - BOX_PLAY.midGap - hl); // torseitig vom Ball
  return p.role === 'mid' && p.pos.x * s - mid < BOX_PLAY.midReach ? mid : null;
}

// Platz in der Schussbahn für q (eigenes Tor g; Ball laneLead s vorausgedacht): nächster Punkt der Linie Ball–Tormitte, laneMin … laneMax m vor dem Ball.
export function laneSpot(m, g, q) {
  const { ball } = m, b = { x: ball.pos.x + ball.vel.x * BOX_PLAY.laneLead, z: ball.pos.z + ball.vel.z * BOX_PLAY.laneLead };
  const dx = g.x - b.x, dz = g.z - b.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const a = clamp((q.x - b.x) * ux + (q.z - b.z) * uz, Math.min(BOX_PLAY.laneMin, L * 0.5), Math.min(BOX_PLAY.laneMax, L * 0.7));
  return { x: b.x + ux * a, z: b.z + uz * a };
}

// Abwehraktion kind (outP) von p: geht der Ball neben dem Tor ins Toraus? Setzt dann den Ball und gibt true zurück.
export function boxOut(m, p, kind) {
  if (!boxOn(m) || !BOX_PLAY.out || p.role === 'gk') return false;
  const { ball, pitch, rng } = m, s = attackDir(m, p.team), d = pitch.halfLength + ball.pos.x * s;
  if (d > 16.5 || (kind === 'clear' && !opponentNear(m, p, BOX_PLAY.outNear))) return false;
  if (!rng.chance(BOX_PLAY.outP[kind][Math.abs(ball.pos.z) < 20.16 ? 0 : 1])) return false;
  const side = Math.sign(ball.pos.z) || 1, z = side * Math.max(pitch.goalHalfWidth + rng.range(1.5, 7), Math.abs(ball.pos.z));
  const dx = -s * (d + 1), dz = z - ball.pos.z, L = Math.hypot(dx, dz), v = 7 + 0.5 * L; // kommt sicher über die Linie (Spielwert)
  ball.vel.x = (dx / L) * v;
  ball.vel.z = (dz / L) * v;
  ball.vel.y = rng.range(0.5, 2);
  return true;
}
