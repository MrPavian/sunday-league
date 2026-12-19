// Taktik sichtbar (ROADMAP Punkt 49): Greift ein Befehl der eigenen Mannschaft, sagt es ein kurzer Hinweis
// („Pressing greift: Ballgewinn in der gegnerischen Hälfte“). Liest nur das Spielprotokoll (matchlog.js) und
// die Ereignisse – kein Zufall, keine Wirkung aufs Spiel.
import { tr } from '../core/i18n.js';
import { orderOf } from './plan.js';

// Abstände (Spielwerte, Anteil der Spieldauer): je Regel höchstens alle RULE_GAP, insgesamt höchstens alle ALL_GAP.
const RULE_GAP = 0.15;
const ALL_GAP = 0.05;
const KEEP_PASSES = 8; // so viele Pässe in Folge gelten als „Ball läuft“
const COUNTER_TIME = 10; // s vom Ballgewinn bis zum Abschluss

const surname = (p) => (p?.name ?? '').split(' ').slice(-1)[0];
const has = (m, team, group, values) => values.includes(orderOf(m, team, group));

export function createOrderFeedback(m, team) {
  return { m, team, passIdx: 0, turnIdx: 0, possIdx: 0, crosses: [], last: {}, lastAny: -1e9, keepShown: null };
}

// Nach jedem Schritt mit dessen Ereignissen aufrufen. Gibt einen Text zurück oder null.
export function feedOrderFeedback(fb, events) {
  const { m, team } = fb;
  const log = m.log;
  if (!log || team == null || m.phase === 'ended') return null;
  for (const e of events) {
    if (e.type === 'pass' && e.cross && m.players.find((p) => p.id === e.playerId)?.team === team) fb.crosses.push({ kicker: e.playerId, t: m.time });
  }
  const found = [];
  // Ballgewinne
  for (; fb.turnIdx < log.turnovers.length; fb.turnIdx++) {
    const t = log.turnovers[fb.turnIdx];
    if (t.to === team && t.third === 'att' && has(m, team, 'press', ['hoch', 'mittel'])) found.push(['press', tr('Pressing greift: Ballgewinn in der gegnerischen Hälfte.', 'The press is working: ball won in their half.')]);
  }
  // Abgeschlossene Ballbesitze: Gegner kam bis vors Tor und ohne Abschluss – der Block hält.
  for (; fb.possIdx < log.poss.length - 1; fb.possIdx++) {
    const p = log.poss[fb.possIdx];
    if (p.team !== team && p.maxAdv > 1 / 3 && p.shots === 0 && (has(m, team, 'press', ['tief']) || has(m, team, 'guard', ['konter']) || has(m, team, 'shape', ['kompakt']))) found.push(['block', tr('Der Block hält: Angriff ohne Abschluss abgefangen.', 'The block holds: attack snuffed out without a shot.')]);
  }
  // Laufender Ballbesitz
  const cur = log.cur;
  if (cur?.team === team && cur.passes >= KEEP_PASSES && fb.keepShown !== cur && (has(m, team, 'build', ['halten', 'kurz']) || has(m, team, 'risk', ['sicher']) || has(m, team, 'tempo', ['ruhig']))) {
    fb.keepShown = cur;
    found.push(['keep', tr(`Ball läuft: ${cur.passes} Pässe in Folge.`, `The ball is moving: ${cur.passes} passes in a row.`)]);
  }
  if (cur?.team === team && cur.shots > 0 && cur.how !== 'restart' && cur.startThird !== 'att' && fb.counterShown !== cur && m.time - cur.start <= COUNTER_TIME && has(m, team, 'route', ['konter'])) {
    fb.counterShown = cur;
    found.push(['counter', tr(`Konter: Abschluss ${Math.max(1, Math.round(m.time - cur.start))} s nach dem Ballgewinn.`, `Counter-attack: a shot ${Math.max(1, Math.round(m.time - cur.start))} s after winning the ball.`)]);
  }
  // Entschiedene Pässe (done wird gesetzt, sobald ein anderer den Ball berührt)
  for (; fb.passIdx < log.passes.length; fb.passIdx++) {
    const ps = log.passes[fb.passIdx];
    if (ps.done == null) {
      if (m.time - ps.t < 5) break; // noch unterwegs
      continue; // nie entschieden (Aus, Pfiff)
    }
    if (ps.team !== team || !ps.done) continue;
    const rec = m.players.find((p) => p.id === ps.receiver);
    const cross = fb.crosses.find((c) => c.kicker === ps.kicker && Math.abs(c.t - ps.t) < 0.05);
    if (cross && has(m, team, 'route', ['aussen'])) found.push(['cross', tr(`Über außen: Die Flanke kommt an – ${surname(rec)}.`, `Down the wing: the cross finds ${surname(rec)}.`)]);
    else if (ps.combo && has(m, team, 'route', ['kombi'])) found.push(['combo', tr(`Doppelpass klappt – ${surname(rec)} bekommt ihn zurück.`, `One-two comes off – ${surname(rec)} gets it back.`)]);
    else if (ps.through && (has(m, team, 'route', ['tiefe', 'konter']) || has(m, team, 'tempo', ['schnell']) || has(m, team, 'build', ['direkt']))) found.push(['through', tr(`Steilpass kommt an – ${surname(rec)} ist durch.`, `Through ball arrives – ${surname(rec)} is in.`)]);
  }
  fb.crosses = fb.crosses.filter((c) => m.time - c.t < 5);
  const gap = (m.duration ?? 600);
  if (m.time - fb.lastAny < gap * ALL_GAP) return null;
  for (const [rule, text] of found) {
    if (m.time - (fb.last[rule] ?? -1e9) < gap * RULE_GAP) continue;
    fb.last[rule] = m.time;
    fb.lastAny = m.time;
    return text;
  }
  return null;
}
