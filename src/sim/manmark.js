// Gegenspieler aufnehmen (Audit P1-7, ROADMAP 63, docs/TAKTIK-KERN-23-DECKUNG.md). Schalter MAN_MARK, aus = wie vorher (bitgleich). An seit
// 2026-12-27 (Nutzerentscheid). Nur Großfeld. Vorher deckte jeder nur den Gegner, der gerade bei seinem Raumpunkt stand (ai/team.js),
// danach zogen gemeinsame Linie und Zurückfallen alle auf dieselbe Höhe. Diagnose (SkillCorner Open Data, 20 Spiele, gegen das Spiel):
// Angreifer im Strafraum haben echt zu 38 % keinen Gegner binnen 3 m, im Spiel zu 56 %; der nächste steht echt zu 69 % torseitig, im Spiel
// zu 41 %. Baut der Gegner im eigenen Drittel auf, ist der nächste Gegner echt 6,5 m von der Anspielstation weg, im Spiel 10,2 m.
//   box   – Ball näher als from m am eigenen Tor: Wer von Abwehr und Mittelfeld einem Angreifer ohne Ball in der Zone (area m vor der
//           Torlinie, side m neben der Mitte) am nächsten ist (höchstens reach m), deckt ihn gap m torseitig statt der Linie zu folgen.
//   press – Zustellen beim Aufbau des Gegners: Ball weiter vorn als line (Anteil der halben Länge aus Sicht des Verteidigers) – die n
//           Nächsten je Spielweise nehmen die Anspielstationen binnen near m vom Ball auf (höchstens reach m weit weg); so viele Verteidiger
//           wie spare bleiben in der Kette. gap je Spielweise: eng am Mann (Pressing) oder locker zwischen Mann und Tor. Ohne n: Raumdeckung.
//   lead  – der Gegner wird um so viele Sekunden seines Laufs vorausgedacht: Der Verteidiger bleibt torseitig, statt hinterherzulaufen.
//   keep  – eine Zuordnung zählt um so viele m näher: Der Verteidiger bleibt bei seinem Mann, statt ihn dauernd zu übergeben.
//   man   – Trainerbefehl „Mann gegen Mann“ auf kleinen Plätzen (plan.js SMALL_ORDERS): Jeder nimmt den Nächsten, überall; der Absicherer bleibt hinten
//           (deckte er auch, kostete das im Hinterhof 0,45 Tore je Spiel). Mit gap 1,2 brachte es auf Asche 0,3–0,6 Tore je Spiel, mit 2 ist es ausgeglichen.
// Werte ohne Quelle sind Spielwerte.
import { dist2d, norm } from '../core/math.js';
import { styleOf } from './plan.js';
import { attackDir, clampToPitch } from './players.js';

export const MAN_MARK = { on: true, minFormat: 11, keep: 3,
  box: { on: true, from: 35, area: 20, side: 22, reach: 9, gap: 1.2, lead: 0.4, sprint: 2 },
  press: { on: true, line: { pressing: 1 / 6, sonst: 1 / 3 }, near: 30, reach: 18, lead: 0, sprint: 4, spare: { pressing: 2, sonst: 5 },
    n: { pressing: 7, offensiv: 4, kurzpass: 3, positionsspiel: 4 }, gap: { pressing: 1.5, offensiv: 4, sonst: 5 } },
  man: { reach: 99, gap: 2, lead: 0.2, sprint: 2.5 } };

// Setzt die Aufträge der Spieler aus free (nicht Jäger, nicht zweiter Presser) auf ihren Gegenspieler um; der Absicherer nur, wenn er im
// hohen Pressing als dritter Mann auf den Ball ginge. seen(m, o): wo der Verteidiger den Gegner sieht (Reaktionszeit, ai/team.js reactPos).
export function manMark(m, team, ownGoal, free, seen) {
  const whole = !!styleOf(m, team).man;
  if (!whole && (!MAN_MARK.on || (m.pitch.format ?? 5) < MAN_MARK.minFormat)) return;
  const s = attackDir(m, team), hl = m.pitch.halfLength, { ball } = m, style = m.plan?.[team]?.style;
  const n = MAN_MARK.press.n[style] ?? 0, high = !whole && MAN_MARK.press.on && n > 0 && ball.pos.x * s > hl * (MAN_MARK.press.line[style] ?? MAN_MARK.press.line.sonst);
  const deep = !high && MAN_MARK.box.on && dist2d(ball.pos, ownGoal) < MAN_MARK.box.from;
  const old = (m.manOf ??= [{}, {}])[team];
  m.manOf[team] = {};
  if (!high && !deep && !whole) return;
  const C = whole ? MAN_MARK.man : high ? MAN_MARK.press : MAN_MARK.box, gap = high ? C.gap[style] ?? C.gap.sonst : C.gap;
  const own = styleOf(m, team).watch ? m.watch?.[team] : null; // Sonderbewacher und sein Mann (tasks.js)
  const opp = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.id !== ball.lastTouch && o.id !== own?.star && o.state === 'normal'
    && (whole || (high ? dist2d(o.pos, ball.pos) < C.near : hl + o.pos.x * s < C.area && Math.abs(o.pos.z) < C.side)));
  let who = free.filter((p) => p.id !== own?.man && (m.tactics[p.id]?.type === 'zone' || m.tactics[p.id]?.type === 'mark'));
  if (high) { // die spare hintersten Verteidiger bleiben als Absicherung in der Kette
    const back = who.filter((p) => p.role === 'def').sort((a, b) => a.pos.x * s - b.pos.x * s).slice(0, C.spare[style] ?? C.spare.sonst);
    who = who.filter((p) => !back.includes(p));
  } else if (!whole) who = who.filter((p) => p.role !== 'fwd');
  const pairs = [];
  for (const o of opp) {
    const q = seen(m, o), at = { x: q.x + o.vel.x * C.lead, z: q.z + o.vel.z * C.lead }, d = norm(ownGoal.x - at.x, ownGoal.z - at.z), spot = { x: at.x + d.x * gap, z: at.z + d.z * gap };
    for (const p of who) { const w = dist2d(p.pos, spot); if (w < C.reach) pairs.push({ p, o, w, spot, c: w - (old[p.id] === o.id ? MAN_MARK.keep : 0) }); }
  }
  pairs.sort((a, b) => a.c - b.c);
  const got = new Set();
  let left = high ? n : Infinity;
  for (const { p, o, w, spot } of pairs) {
    if (!left) break;
    if (got.has(p.id) || got.has(o.id)) continue;
    got.add(p.id).add(o.id);
    left--;
    m.manOf[team][p.id] = o.id;
    m.tactics[p.id] = { type: 'mark', ...clampToPitch(m.pitch, spot.x, spot.z), trap: w > C.sprint };
  }
}
