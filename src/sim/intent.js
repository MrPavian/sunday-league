// Team Intelligence (FIS 2.0 Schritt 5, docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 5): Spielphase und Mannschaftsabsicht.
// Schalter INTENT (aus = Spiel bitgleich wie vorher). Jede Teilschicht hat einen eigenen Schalter und wird einzeln gemessen.
//
// Phasen (aus dem Ballbesitz, den ai/team.js updateTactics je Schritt bestimmt; m.lostAt = Zeitpunkt des letzten Ballverlusts):
//   BESITZ  – eigener Ball, länger als win Sekunden
//   GEWINN  – eigener Ball seit weniger als win Sekunden (Umschalten nach Ballgewinn)
//   VERLUST – Gegner am Ball seit weniger als loss Sekunden (Umschalten nach Ballverlust)
//   GEGNER  – Gegner am Ball, länger als loss Sekunden
// Teilschichten (wirken in ai/team.js gegen den Ball):
//   counterpress – Gegenpressing: In der Phase VERLUST gehen die n Nächsten (außer dem Jäger) im Umkreis radius · halbe Länge auf den
//                  Ball, statt nach dem Ballverlust CAUGHT_TIME lang „raus“ zu sein. Vorbild: Gegenpressing in den ersten Sekunden
//                  nach Ballverlust (Masterprompt Abschnitt 11); n, radius sind Spielwerte.
//                  duel (Schritt 5 Teil 2): die Gegenpresser dürfen den Zweikampf annehmen (stochern/grätschen wie der Jäger,
//                  ai/decide.js chooseTackle) – vorher konnte nur der Jäger den Ball gewinnen.
//                  choose (Kompendium 8.2/8.3, keine starre Reaktion): Gegenpressing nur, wenn es Aussicht hat – nicht im eigenen
//                  Drittel, nicht bei tiefem Stil (line ≤ deepLine) und nur mit lokaler Gleich- oder Überzahl am Ball (eigene Feldspieler
//                  gegen Gegner im Umkreis radius). Sonst verzögert der Jäger und die anderen ziehen sich zurück (wie vorher).
//   lane         – Passweg zustellen: Bei Pressing (Stil/Befehl, styleOf press) stellt ein Mittelfeldspieler oder Stürmer den
//                  gefährlichsten Passweg des Ballführenden zu (Punkt at des Wegs vom Ball zum Mitspieler). Ziel: der Gegner, der
//                  zwischen min und max Metern entfernt am weitesten Richtung unseres Tores steht und frei ist. Die Aufgabe hält
//                  hold Sekunden (coord.js). Masterprompt Abschnitt 11: „dritter Spieler schließt Passwege“. Spielwerte.
//   trigger      – Pressingauslöser (FIS 2.0 Schritt 8c, docs/FIS-2.0-11-PRESSING.md; Masterprompt Abschnitt 11): Beim Abspiel des
//                  Gegners prüft die Mannschaft den Pass – Rückpass (back), langsamer Pass (slow, m/s), Empfänger an der Seitenlinie
//                  (side, Anteil der halben Breite), Empfänger mit dem Rücken zum Spielfeld (turned) – und eine verunglückte Annahme
//                  (touch). Dann laufen die n Nächsten im Umkreis radius · halbe Länge sofort auf den Empfänger (Sprint, Zweikampf
//                  erlaubt), für window Sekunden oder bis der Ball gewonnen ist. Anders als der 2026-11-20 entfernte Versuch starten
//                  sie schon beim Pass, nicht erst nach der Annahme. Alle Werte Spielwerte.
import { dist2d, hypot } from '../core/math.js';
import { assign, holders, release } from './coord.js';
import { attackDir, clampToPitch, getPlayer } from './players.js';
import { styleOf } from './plan.js';

export const INTENT = {
  on: false,
  win: 3,
  loss: 3,
  counterpress: { on: true, n: 2, radius: 0.25, duel: false, choose: false },
  lane: { on: true, min: 6, max: 18, at: 0.45, reach: 14, hold: 0.6 },
  trigger: { on: false, n: 2, radius: 0.3, window: 1.5, back: true, slow: 7, side: 0.8, turned: true, touch: true },
};
export const PHASES = ['BESITZ', 'GEWINN', 'VERLUST', 'GEGNER'];

// Phase einer Mannschaft aus dem aktuellen Ballbesitz (possession: Team oder null).
export function phaseOf(m, team, possession) {
  if (possession === team) return m.time - (m.lostAt?.[1 - team] ?? -99) < INTENT.win ? 'GEWINN' : 'BESITZ';
  return m.time - (m.lostAt?.[team] ?? -99) < INTENT.loss ? 'VERLUST' : 'GEGNER';
}

// Einmal je Schritt aus updateTactics: Phase merken (m.intent), Phasenwechsel als Ereignis für Messung und Analytics.
export function updateIntent(m, possession) {
  const out = (m.intent ??= [{ phase: null, since: 0 }, { phase: null, since: 0 }]);
  for (let team = 0; team < 2; team++) {
    const phase = phaseOf(m, team, possession);
    if (phase !== out[team].phase) {
      out[team] = { phase, since: m.time };
      if (phase !== 'VERLUST') release(m, team, 'counterpress');
    }
  }
}

// Lohnt Gegenpressing (choose)? Ball nicht im eigenen Drittel, Stil nicht tief, am Ball mindestens so viele eigene wie gegnerische
// Feldspieler im Umkreis R. Spielwerte: deepLine.
const DEEP_LINE = -0.1;
function counterpressMakesSense(m, team, s, R) {
  const { ball, pitch } = m;
  if ((ball.pos.x * s) / pitch.halfLength < -1 / 3) return false;
  if (styleOf(m, team).line <= DEEP_LINE) return false;
  let own = 0, opp = 0;
  for (const p of m.players) {
    if (p.role === 'gk' || p.state !== 'normal' || dist2d(p.pos, ball.pos) >= R) continue;
    if (p.team === team) own++;
    else opp++;
  }
  return own >= opp;
}

// Gegen den Ball: Aufgaben aus der Absicht auf m.tactics legen. used – ids, die schon eine feste Aufgabe haben (Jäger, Absicherer,
// zweiter Presser); pool – Feldspieler des Teams ohne den gesteuerten.
export function applyIntentDefence(m, team, { used, pool }) {
  if (m.phase !== 'play') return;
  const { ball, pitch } = m;
  const phase = m.intent?.[team]?.phase;
  const s = attackDir(m, team);
  const busy = new Set([...used].filter((id) => id != null));
  const free = (p) => p && p.state === 'normal' && p.role !== 'gk' && p.id !== m.controlledId && !busy.has(p.id);
  // Gegenpressing nach Ballverlust: die n Nächsten auf den Ball, einen Meter torseitig.
  if (INTENT.counterpress.on && phase === 'VERLUST') {
    const R = INTENT.counterpress.radius * pitch.halfLength;
    const ok = !INTENT.counterpress.choose || counterpressMakesSense(m, team, s, R);
    const near = !ok ? [] : m.players.filter((p) => p.team === team && free(p) && dist2d(p.pos, ball.pos) < R).sort((a, b) => dist2d(a.pos, ball.pos) - dist2d(b.pos, ball.pos)).slice(0, INTENT.counterpress.n);
    for (const p of near) {
      m.tactics[p.id] = { type: 'mark', ...clampToPitch(pitch, ball.pos.x - s * 1, ball.pos.z), ...(INTENT.counterpress.duel ? { cp: true } : null) };
      busy.add(p.id);
    }
  }
  if (INTENT.trigger.on && (phase === 'GEGNER' || phase === 'VERLUST')) pressTrigger(m, team, s, free, busy);
  // Passweg zustellen beim Pressing.
  const st = styleOf(m, team);
  if (INTENT.lane.on && st.press && (phase === 'GEGNER' || phase === 'VERLUST')) {
    const L = INTENT.lane;
    const carrier = getPlayer(m, ball.lastTouch);
    if (!carrier || carrier.team === team || carrier.role === 'gk' || dist2d(carrier.pos, ball.pos) > 1.5) { release(m, team, 'lane'); return; }
    // Gefährlichster Empfänger: am weitesten Richtung unseres Tores, frei (kein Verteidiger näher als 2 m).
    let target = null, best = -Infinity;
    for (const o of m.players) {
      if (o.team === team || o === carrier || o.role === 'gk' || o.state !== 'normal') continue;
      const d = dist2d(o.pos, carrier.pos);
      if (d < L.min || d > L.max) continue;
      if (m.players.some((q) => q.team === team && q.role !== 'gk' && dist2d(q.pos, o.pos) < 2)) continue;
      const v = -o.pos.x * s; // Richtung unseres Tores
      if (v > best) { best = v; target = o; }
    }
    if (!target) { release(m, team, 'lane'); return; }
    const spot = clampToPitch(pitch, carrier.pos.x + (target.pos.x - carrier.pos.x) * L.at, carrier.pos.z + (target.pos.z - carrier.pos.z) * L.at);
    const mine = holders(m, team);
    const p = assign(m, team, 'lane', () => {
      const c = pool.filter((q) => free(q) && q.role !== 'def' && !(mine.has(q.id) && m.tasks[team].lane?.id !== q.id) && dist2d(q.pos, spot) < L.reach);
      return c.sort((a, b) => dist2d(a.pos, spot) - dist2d(b.pos, spot))[0] ?? null;
    }, { hold: L.hold, valid: (q) => free(q) && dist2d(q.pos, spot) < L.reach });
    if (p) m.tactics[p.id] = { type: 'mark', ...spot };
  } else release(m, team, 'lane');
}


// Pressingauslöser (trigger): erkennen und die n Nächsten auf den Empfänger schicken. Zählt Auslöser in m.trigStats (nur Messung).
function pressTrigger(m, team, s, free, busy) {
  const T = INTENT.trigger;
  const { ball, pitch } = m;
  const act = (m.pressTrig ??= [null, null]);
  let why = null, id = null;
  const ps = m.pass;
  if (ps && ps.team !== team && m.time - ps.time < 0.3 && !(ps.trig ??= [false, false])[team]) {
    ps.trig[team] = true;
    const r = getPlayer(m, ps.targetId);
    if (r) {
      const v = hypot(ball.vel.x, ball.vel.z);
      if (T.back && ball.vel.x * s > 2) why = 'back';
      if (!why && T.slow && v < T.slow) why = 'slow';
      if (!why && T.side && Math.abs(r.pos.z) > pitch.halfWidth * T.side) why = 'side';
      if (!why && T.turned && r.facing && r.facing.x * s > 0.5) why = 'turned';
      if (why) id = r.id;
    }
  }
  if (!why && T.touch) {
    const c = getPlayer(m, ball.lastTouch);
    if (c && c.team !== team && c.badTouchAt != null && m.time - c.badTouchAt < 0.3 && c.badTouchSeen !== c.badTouchAt) {
      c.badTouchSeen = c.badTouchAt;
      why = 'touch';
      id = c.id;
    }
  }
  if (why) {
    act[team] = { id, from: m.time, until: m.time + T.window, why };
    const st = (m.trigStats ??= {});
    st[why] = (st[why] ?? 0) + 1;
  }
  const a = act[team];
  if (!a) return;
  const r = getPlayer(m, a.id);
  if (m.time > a.until || !r || m.lastTouchTeam === team || (m.pass && m.pass.time > a.from && m.pass.kicker === a.id)) { // abgelaufen, Ball gewonnen oder weitergespielt
    act[team] = null;
    return;
  }
  const R = T.radius * pitch.halfLength;
  const spot = clampToPitch(pitch, r.pos.x - s * 1, r.pos.z); // einen Meter vor dem Empfänger, auf der Seite unseres Tores
  const near = m.players.filter((p) => p.team === team && free(p) && dist2d(p.pos, r.pos) < R).sort((a, b) => dist2d(a.pos, r.pos) - dist2d(b.pos, r.pos)).slice(0, T.n);
  for (const p of near) {
    m.tactics[p.id] = { type: 'run', ...spot, cp: true };
    busy.add(p.id);
  }
}
