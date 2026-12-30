import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { LINEUP } from '../src/sim/lineup.js';
import { penaltySpot, setPieceDistance, startSetPiece } from '../src/sim/setpieces.js';
import { setPenaltyTaker } from '../src/sim/touchline.js';
import { attackDir } from '../src/sim/players.js';
import { dist2d } from '../src/core/math.js';

// Aufstellen bei Standards (sim/lineup.js, Nutzerfund 2026-12-30): Alle gehen an ihren Platz, erst dann beginnt die Pause vor der Ausführung.
const DT = 1 / 60;
const was = LINEUP.on, wasGoal = LINEUP.goal;
afterEach(() => ((LINEUP.on = was), (LINEUP.goal = wasGoal)));

function match(venue, seed, secs = 12) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false });
  for (let i = 0; i < 60 * secs || m.phase !== 'play'; i++) stepMatch(m, undefined, DT);
  m.events.length = 0;
  return m;
}
const spotFor = (m, type) => {
  const s = attackDir(m, 0), { halfLength: hl, halfWidth: hw } = m.pitch;
  if (type === 'freekick') return { x: s * (hl - Math.min(20, hl * 0.5)), z: 3 };
  if (type === 'penalty') return penaltySpot(m, 0);
  if (type === 'corner') return { x: s * hl, z: hw };
  if (type === 'goalkick') return { x: -s * (hl - 4), z: 0 };
  return { x: s * 3, z: hw };
};
// Spielt bis zum Ende des Aufstellens: größter Weg je Schritt (Spieler, Ball), Dauer, Spieluhr.
function line(m, type, more) {
  startSetPiece(m, { type, team: 0, spot: spotFor(m, type) });
  more?.(m);
  const t0 = m.time, last = new Map(m.players.map((p) => [p.id, { ...p.pos }]));
  let jump = 0, ball = 0, b = { ...m.ball.pos }, n = 0;
  while (!m.setPiece.lineup.done && n++ < 60 * 20) {
    stepMatch(m, undefined, DT);
    for (const p of m.players) {
      const q = last.get(p.id);
      if (q) jump = Math.max(jump, dist2d(p.pos, q));
      last.set(p.id, { ...p.pos });
    }
    ball = Math.max(ball, dist2d(m.ball.pos, b));
    b = { ...m.ball.pos };
  }
  return { jump, ball, secs: n * DT, clock: m.time - t0 };
}

describe('Aufstellen bei Standards', () => {
  for (const [venue, types] of [['grossfeld', ['freekick', 'throwin', 'corner', 'penalty', 'goalkick']], ['park', ['freekick', 'throwin']], ['halle', ['freekick', 'corner']]])
    it(`${venue}: niemand springt, danach steht jeder an seinem Platz, die Uhr steht`, () => {
      LINEUP.on = true;
      for (const type of types) {
        const m = match(venue, 5), { jump, ball, secs, clock } = line(m, type), L = m.setPiece.lineup;
        expect(jump, type).toBeLessThan(0.2); // m je Schritt (7 m/s sind 0,117, dazu das Ausweichen)
        expect(ball, type).toBeLessThan(0.5); // Ball in die Hand
        expect(secs, type).toBeLessThan(LINEUP.max + 0.5);
        expect(clock, type).toBe(0);
        for (const w of L.men) expect(dist2d(m.players.find((p) => p.id === w.id).pos, w), type).toBeLessThan(0.02);
        if (type === 'freekick') for (const p of m.players) if (p.team === 1) expect(dist2d(p.pos, L.spot)).toBeGreaterThanOrEqual(setPieceDistance(m.pitch) - 0.05);
        expect(m.phaseTimer, type).toBeGreaterThan(0.5); // die Pause beginnt erst jetzt
      }
    }, 60000);

  it('letzte Ecke bei Rückstand: Der Torwart läuft selbst nach vorn, er springt nicht dorthin', () => {
    LINEUP.on = true;
    const m = match('grossfeld', 5), gk = m.players.find((p) => p.team === 0 && p.role === 'gk');
    (m.score = [0, 1]), (m.time = m.duration * 0.99);
    const { jump, secs } = line(m, 'corner');
    expect(gk.pos.x * attackDir(m, 0)).toBeGreaterThan(m.pitch.halfLength * 0.6);
    expect(jump).toBeLessThan(0.2);
    expect(secs).toBeLessThan(LINEUP.max - 0.5); // die Grenze greift nicht
  });

  it('Freistoß vor dem Tor: Angreifer und Gegenspieler stehen im Strafraum', () => {
    LINEUP.on = true;
    const m = match('grossfeld', 5), s = attackDir(m, 0);
    line(m, 'freekick');
    const box = (team) => m.players.filter((p) => p.team === team && p.role !== 'gk' && s * p.pos.x > m.pitch.halfLength - 20 && !m.wallIds.includes(p.id) && p.id !== m.setPiece.takerId).length;
    expect(box(0)).toBeGreaterThanOrEqual(3);
    expect(box(1)).toBeGreaterThanOrEqual(3);
  });

  it('Elfmeter, anderer Schütze gewählt: der Neue geht hin und schießt, der Alte geht auf dessen Platz', () => {
    LINEUP.on = true;
    const m = match('grossfeld', 5);
    let old, neu;
    const { jump } = line(m, 'penalty', () => {
      old = m.players.find((p) => p.id === m.setPiece.takerId);
      neu = m.players.find((p) => p.team === 0 && p.role !== 'gk' && p !== old);
      expect(setPenaltyTaker(m, neu)).toBe(true);
    });
    expect(jump).toBeLessThan(0.2);
    expect(dist2d(neu.pos, m.ball.pos)).toBeLessThan(1.5);
    expect(dist2d(old.pos, m.ball.pos)).toBeGreaterThan(3);
    let shot = null;
    for (let i = 0; i < 600 && !shot; i++) {
      stepMatch(m, undefined, DT);
      shot = m.events.find((e) => e.type === 'shot');
      m.events.length = 0;
    }
    expect(shot?.playerId).toBe(neu.id);
  });

  // Tor schießen: Ball kurz vor die Linie legen und hineinrollen lassen, dann bis zum Anstoß spielen.
  function toKickoff(venue) {
    const m = match(venue, 5), s = attackDir(m, 0), p = m.players.find((q) => q.team === 0 && q.role === 'fwd') ?? m.players.find((q) => q.team === 0 && q.role !== 'gk');
    Object.assign(m.ball, { holder: null, lastTouch: p.id });
    Object.assign(m.ball.pos, { x: s * (m.pitch.halfLength - 0.3), y: 0.11, z: 0 });
    Object.assign(m.ball.vel, { x: s * 12, y: 0, z: 0 });
    (m.touchFrom = { id: p.id, x: s * (m.pitch.halfLength - 3), z: 0 }), (m.lastTouchTeam = 0);
    let last = new Map(), jump = 0, n = 0;
    while (!(m.phase === 'setpiece' && m.setPiece.type === 'kickoff' && (!m.setPiece.lineup || m.setPiece.lineup.done)) && n++ < 60 * 25) {
      last = new Map(m.players.map((q) => [q.id, { ...q.pos }]));
      stepMatch(m, undefined, DT);
      for (const q of m.players) if (last.has(q.id)) jump = Math.max(jump, dist2d(q.pos, last.get(q.id)));
    }
    return { m, jump, secs: n * DT };
  }
  for (const venue of ['grossfeld', 'park'])
    it(`${venue}, nach einem Tor: alle traben zurück, niemand springt, danach steht jeder wie beim Anstoß sonst auch`, () => {
      LINEUP.on = true;
      LINEUP.goal = false;
      const old = toKickoff(venue);
      expect(old.m.score).toEqual([1, 0]);
      expect(old.jump).toBeGreaterThan(3); // so war es: mit einem Schlag an der Mittellinie
      LINEUP.goal = true;
      const { m, jump, secs } = toKickoff(venue);
      expect(m.score).toEqual([1, 0]);
      expect(jump).toBeLessThan(0.2);
      expect(secs).toBeLessThan(2.5 + LINEUP.max);
      for (const p of m.players) expect(dist2d(p.pos, old.m.players.find((q) => q.id === p.id).pos), p.id).toBeLessThan(0.02);
      expect(dist2d(m.ball.pos, { x: 0, z: 0 })).toBeLessThan(0.02);
      expect(m.log.poss).toEqual(old.m.log.poss); // Ballbesitz-Statistik wie ohne Zurücktraben (Anstoß beginnt in der Mitte, nicht am Tor)
    });

  it('Schalter aus: wie vorher, der Schütze steht sofort am Ball', () => {
    LINEUP.on = false;
    const m = match('grossfeld', 5);
    startSetPiece(m, { type: 'freekick', team: 0, spot: spotFor(m, 'freekick') });
    expect(m.setPiece.lineup).toBeUndefined();
    expect(dist2d(m.players.find((p) => p.id === m.setPiece.takerId).pos, m.ball.pos)).toBeLessThan(1.5);
  });
});
