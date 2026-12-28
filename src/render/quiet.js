// Zwischen den Szenen (Roadmap 74 h; Schalter MOTION.quiet): Wer weit weg vom Ball steht oder geht, zieht die Stutzen hoch, steckt das
// Trikot in die Hose, wischt sich den Schweiß ab, stützt sich auf die Knie, reibt sich die Hände; nach dem Abpfiff jubelt oder trauert er. Nur Darstellung: liest den Spielstand und
// verändert ihn nicht, nichts wird gewürfelt.
//
// Für diese Bewegungen gibt es keine Zählungen (gesucht 2026-12-28), alles hier sind Spielwerte. Gemessen im Spiel: Unterbrechungen dauern nur
// rund 1 s, aber auf dem Großfeld steht oder geht jeder 1,2-mal je Minute mindestens 2 s lang mehr als 18 m vom Ball entfernt.
import { hasTrait } from '../data/traits.js';
import { shootoutScore } from '../sim/shootout.js';
import { SIM_STEP, variation } from './reactions.js';

// far – so weit weg vom Ball muss er sein (m), near – so nah bricht er ab, slow/fast – Tempo zum Beginnen und zum Abbrechen (m/s), calm – so lange
// schon ruhig (s), stood – so lange steht er schon, bevor er sich bückt oder dehnt (s); das ist selten,
// darum tut er es dann still-mal so gern, gap – mittlerer Abstand zwischen zwei Bewegungen (s), long – für lange Bewegungen (ab 2 s) so weit weg vom Ball (m).
export const QUIET = { far: 18, near: 9, slow: 1.6, fast: 4, calm: 0.8, stood: 1, still: 5, gap: 42, long: 26, tired: 0.5 };
// Dauer (s); still: nur im Stand (Hände an den Beinen oder ein Bein in der Luft).
export const HABITS = {
  stutzen: { last: 2, still: true },
  trikot: { last: 1.6 },
  zupfen: { last: 1.4 },
  schweiss: { last: 1.3 },
  reiben: { last: 2 },
  nacken: { last: 1.8 },
  puste: { last: 3, still: true },
  dehnenL: { last: 3, still: true },
  dehnenR: { last: 3, still: true },
  schuh: { last: 3, still: true },
  armkreisen: { last: 2.4 },
};

// Was macht er am ehesten? Gewichte nach Wetter, Kraft, Position und Eigenschaften.
export function wishes(p, pitch) {
  const id = pitch.weatherId, heat = id === 'hitze', ice = id === 'frost' || id === 'schnee', cold = ice || (id && (pitch.month >= 11 || pitch.month <= 2)), wet = id === 'regen';
  const spent = Math.max(0, Math.min(1, (QUIET.tired - p.stamina) / 0.3)), gk = p.role === 'gk', old = (p.age ?? 25) >= 33;
  return {
    stutzen: gk ? 0.5 : 1,
    trikot: hasTrait(p, 'ex_profi') ? 0.4 : 0.7,
    zupfen: (heat ? 2.5 : 0.7) * (hasTrait(p, 'meckerer') ? 1.6 : 1),
    schweiss: ice ? 0.1 : (heat ? 3 : wet ? 1.5 : 0.5) + 1.5 * spent,
    reiben: ice ? 2.5 : cold ? 1.5 : gk ? 0.5 : 0,
    nacken: 0.6 + (old ? 0.6 : 0),
    puste: gk ? 0 : 5 * spent * (hasTrait(p, 'raucher') ? 1.6 : 1) * (heat ? 1.4 : 1),
    dehnenL: 0.25 + (old ? 0.25 : 0),
    dehnenR: 0.25 + (old ? 0.25 : 0),
    schuh: 0.25,
    armkreisen: gk ? 1.2 : cold ? 0.4 : 0,
  };
}

// Abpfiff: Was macht er mit dem Ergebnis? won 1 gewonnen, −1 verloren, 0 unentschieden. 'jubel' und 'sad' sind Jubel und Trauer der Figur
// (MatchView), das andere Gesten; null = steht einfach da. Anteile in Hundert, Spielwerte.
const FINAL = {
  1: [['jubel', 45], ['klatschen', 30], ['geballt', 15], ['puste', 10]],
  0: [['klatschen', 25], ['puste', 25], ['schweiss', 15], ['schulter', 10], [null, 25]],
  '-1': [['sad', 35], ['puste', 25], ['haende', 20], ['abwinken', 5], [null, 15]],
};
export function final(won, u, p) {
  if (won < 0 && hasTrait(p, 'meckerer')) return 'abwinken';
  let r = u * 100;
  return FINAL[won].find(([, w]) => (r -= w) < 0)[0];
}
// Wer hat gewonnen? Mit Hinspiel zählt das Gesamtergebnis, nach Elfmeterschießen dieses.
export function result(m, team) {
  const [a, b] = m.shootout?.done ? shootoutScore(m.shootout) : m.score.map((g, i) => g + (m.aggregate?.[i] ?? 0));
  return Math.sign(a - b) * (team === 0 ? 1 : -1) || 0;
}

export function createQuiet() {
  let match = null, n = 0, men = new Map();
  const ok = (m, p, v, d, begin) =>
    p.state === 'normal' && !p.mood && !p.injury && !p.pending && !(p.kickAnim > 0) && !(p.headAnim > 0) && !(p.diveAnim > 0) && !p.shielding && p.holdingId == null && m.ball.holder !== p.id && m.setPiece?.takerId !== p.id && !m.incident &&
    d > (begin ? QUIET.far : QUIET.near) && v < (begin ? QUIET.slow : QUIET.fast);
  return {
    // Nach jedem Schritt der Simulation.
    feed(m) {
      if (match !== m) (match = m), (men = new Map());
      n++;
      for (const p of m.players) {
        let s = men.get(p.id);
        const wait = () => n + (-Math.log(1 - variation('ruhe', p.id, s.count++)) * QUIET.gap) / SIM_STEP;
        if (!s) men.set(p.id, (s = { count: 0, calm: 0, stood: 0, next: 0, now: null, to: 0 })), (s.next = wait());
        if (m.phase === 'ended') {
          if (s.end == null) (s.end = n + (0.1 + 0.6 * variation('ende', p.id)) / SIM_STEP), (s.now = null);
          if (n >= s.end && s.end) (s.now = p.state === 'normal' && !p.injury ? final(result(m, p.team), variation('schluss', p.id, m.score.join()), p) : null), (s.end = 0);
          continue;
        }
        const v = Math.hypot(p.vel.x, p.vel.z), d = Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z);
        s.stood = v < 0.3 ? s.stood + SIM_STEP : 0;
        if (s.now) {
          if (n >= s.to || !ok(m, p, v, d, false) || (HABITS[s.now].still && v > 1)) (s.now = null), (s.next = wait());
          continue;
        }
        s.calm = ok(m, p, v, d, true) ? s.calm + SIM_STEP : 0;
        if (n < s.next || s.calm < QUIET.calm) continue;
        const list = Object.entries(wishes(p, m.pitch)).filter(([g]) => (!HABITS[g].still || s.stood > QUIET.stood) && (HABITS[g].last <= 2 || d > QUIET.long)).map(([g, w]) => [g, HABITS[g].still ? w * QUIET.still : w]);
        let r = variation('was', p.id, s.count) * list.reduce((a, [, w]) => a + w, 0);
        const g = list.find(([, w]) => (r -= w) < 0)?.[0];
        if (g) (s.now = g), (s.to = n + HABITS[g].last / SIM_STEP);
      }
    },
    // Bewegung, die Spieler id gerade zeigt, oder null.
    of: (id) => men.get(id)?.now ?? null,
  };
}
