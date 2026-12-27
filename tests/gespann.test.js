// Gespann: Assistenten an der Linie (sim/officials.js OFFICIALS, render/assistants.js, Audit P2-12b).
import { afterEach, describe, expect, it } from 'vitest';
import { officialsFor } from '../src/career/referees.js';
import { ASSIST, boardSub, boardTime, FOURTH_FIG, stepAssistant, stepBoardQueue } from '../src/render/assistants.js';
import { warmupSpot } from '../src/render/reactions.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { minute90 } from '../src/sim/minute.js';
import { FOURTH, OFFICIALS, addedMinute, assistantSpot, assistantsOn, offsideMiss, raiseFlag } from '../src/sim/officials.js';
import { LEVEL_TOL, MISS, checkOffside, judgeKick } from '../src/sim/offside.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { startSetPiece } from '../src/sim/setpieces.js';

const before = [OFFICIALS.on, FOURTH.on];
afterEach(() => { [OFFICIALS.on, FOURTH.on] = before; });

// Letzte Linie von Team 1 bei 20 m, der Stürmer von Team 0 by m dahinter; er bekommt den Pass. chance: Antwort des Zufalls.
function pass(by, chance) {
  const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  const s = attackDir(m, 0), seen = [];
  m.rng = { ...m.rng, chance: (p) => (seen.push(p), chance) };
  m.players.filter((p) => p.team === 1).forEach((p, i) => (p.pos = { x: s * (p.role === 'gk' ? 50 : 20 - i * 0.1), z: i - 5 }));
  const line = m.players.filter((p) => p.team === 1).map((p) => p.pos.x * s).sort((a, b) => b - a)[1];
  const kicker = m.players.find((p) => p.team === 0 && p.role === 'mid'), runner = m.players.find((p) => p.team === 0 && p.role === 'fwd');
  for (const p of m.players) if (p.team === 0) p.pos = { x: s * 2, z: p.pos.z };
  runner.pos = { x: s * (line + by), z: 3 };
  m.ball.pos = { x: s * 2, y: 0.11, z: 0 };
  m.ball.lastTouch = kicker.id;
  judgeKick(m, kicker, null, 'pass');
  checkOffside(m, startSetPiece);
  m.ball.lastTouch = runner.id;
  return { m, s, whistle: checkOffside(m, startSetPiece), p: seen[0] };
}

describe('Assistenten: wer hat welche', () => {
  it('Karriere: vom Verband ab Kreisliga A, darunter keine', () => {
    expect([1, 3, 4, 5, 12].map((l) => officialsFor(l).assistants)).toEqual([false, false, true, true, true]);
  });
  it('vierter Offizieller ab der 3. Liga', () => {
    expect([5, 9, 10, 12].map((l) => officialsFor(l).fourth)).toEqual([false, false, true, true]);
  });
  it('Testspiel: nur auf dem Platz mit Abseits; aus = niemand', () => {
    const m = (id) => createMatch({ seed: 1, pitch: PITCHES[id], human: false });
    OFFICIALS.on = true;
    expect(['grossfeld', 'sportplatz', 'halle', 'park'].map((id) => assistantsOn(m(id)))).toEqual([true, false, false, false]);
    OFFICIALS.on = false;
    expect(assistantsOn(m('grossfeld'))).toBe(false);
  });
});

describe('Assistenten: Abseits', () => {
  it('knapp wird geraten, klar fast immer gesehen', () => {
    expect(offsideMiss(LEVEL_TOL, LEVEL_TOL)).toBe(0.5);
    expect(offsideMiss(1, LEVEL_TOL)).toBeGreaterThan(MISS);
    expect(offsideMiss(2, LEVEL_TOL)).toBeLessThan(MISS / 2);
    expect(offsideMiss(4, LEVEL_TOL)).toBeLessThan(0.01);
  });
  it('die Chance im Spiel hängt am Abstand, und bei Abseits geht die Fahne in der richtigen Hälfte hoch', () => {
    OFFICIALS.on = true;
    const near = pass(0.5, false), far = pass(4, false);
    expect(near.p).toBeCloseTo(offsideMiss(0.5, LEVEL_TOL), 5);
    expect(far.p).toBeCloseTo(offsideMiss(4, LEVEL_TOL), 5);
    expect(far.whistle).toBe(true);
    expect(far.m.flag.i).toBe(far.s > 0 ? 0 : 1);
    const missed = pass(0.5, true);
    expect([missed.whistle, missed.m.flag]).toEqual([false, undefined]);
  });
  it('ausgeschaltet gilt überall dieselbe Chance und es gibt keine Fahne', () => {
    OFFICIALS.on = false;
    const a = pass(4, false);
    expect([a.p, a.whistle, a.m.flag]).toEqual([MISS, true, undefined]);
  });
});

describe('Assistenten: Laufweg', () => {
  it('je einer pro Hälfte, auf Höhe des vorletzten Verteidigers oder des Balls, auf gegenüberliegenden Seiten', () => {
    const { m, s } = pass(4, true); // kein Pfiff: die Kette bleibt stehen
    m.ball.pos = { x: 0, y: 0.11, z: 0 };
    const i = s > 0 ? 0 : 1, a = assistantSpot(m, i), b = assistantSpot(m, 1 - i);
    expect(a.x * s).toBeCloseTo(20, 0);
    expect(Math.sign(a.z)).toBe(-Math.sign(b.z));
    expect(Math.abs(a.z)).toBeGreaterThan(m.pitch.halfWidth);
    m.ball.pos.x = s * 40;
    expect(assistantSpot(m, i).x * s).toBe(40);
    m.ball.pos.x = -s * 40;
    expect(assistantSpot(m, i).x * s).toBeCloseTo(20, 0); // die Kette steht noch dort
  });
  it('läuft mit begrenztem Tempo nach und bleibt mit gehobener Fahne stehen', () => {
    const { m } = pass(4, false), st = {};
    m.flag = undefined;
    m.ball.pos.x = 0;
    stepAssistant(st, m, 0, 1 / 60);
    const x = st.x;
    m.ball.pos.x = 50;
    let top = 0;
    for (let k = 0; k < 60; k++) stepAssistant(st, m, 0, 1 / 60), (top = Math.max(top, Math.abs(st.v)));
    expect(st.x).toBeGreaterThan(x + 1);
    expect(top).toBeLessThanOrEqual(ASSIST.top);
    raiseFlag(m, 10);
    let up = false;
    for (let k = 0; k < 90; k++) up = stepAssistant(st, m, 0, 1 / 60);
    expect([up, Math.abs(st.v) < 0.01]).toEqual([true, true]);
    m.time += ASSIST.flag;
    expect(stepAssistant(st, m, 0, 1 / 60)).toBe(false);
  });
  it('Aufwärmer auf seiner Seite stehen hinter ihm', () => {
    OFFICIALS.on = true;
    const m = createMatch({ seed: 1, pitch: PITCHES.grossfeld, human: false });
    expect(warmupSpot(m, 1).z).toBeLessThan(assistantSpot(m, 0).z - 0.55); // Körperbreite
  });
});

describe('Vierter Offizieller', () => {
  const play = (fourth) => {
    const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false }), boards = [], plus = [];
    m.officials.fourth = fourth;
    while (m.phase !== 'ended') {
      stepMatch(m, undefined, 1 / 60);
      for (const e of m.events) if (e.type === 'added_time') boards.push({ ...e, minute: minute90(m) });
      m.events.length = 0;
      const n = addedMinute(m);
      if (n && plus.at(-1) !== n) plus.push(n);
    }
    return { m, boards, plus };
  };
  it('zeigt je Hälfte einmal die Nachspielzeit, die Uhr zählt sie hoch – am Spiel ändert sich nichts', () => {
    FOURTH.on = true;
    const a = play(true), b = play(false);
    expect(a.boards.map((e) => [e.half, e.minute])).toEqual([[1, 45], [2, 90]]);
    const up = (n) => Array.from({ length: n }, (_, i) => i + 1);
    expect(a.plus).toEqual([...up(a.boards[0].minutes), ...up(a.boards[1].minutes)]);
    expect([b.boards, b.plus]).toEqual([[], []]);
    expect([a.m.score, a.m.time, a.m.ball.pos]).toEqual([b.m.score, b.m.time, b.m.ball.pos]);
  }, 60_000);
  it('mehrere Wechsel kommen nacheinander auf die Tafel, dann verschwindet sie', () => {
    const st = { queue: [boardSub(10, 17), boardTime(4)], t: 0 }, seen = [];
    for (let k = 0; k < 60 * (2 * FOURTH_FIG.show + 1); k++) {
      const s = stepBoardQueue(st, 1 / 60)?.map((x) => x[0]).join(' ') ?? '';
      if (seen.at(-1) !== s) seen.push(s);
    }
    expect(seen).toEqual(['10 17', '+4', '']);
  });
});
