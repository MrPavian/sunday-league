// Ton nach Ort (audio/space.js) und Zurufe der Spieler (render/calls.js): nur Bild und Ton, das Spiel bleibt gleich.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { placeSound, SPACE, syllables } from '../src/audio/space.js';
import { CALLS, createCalls, WORDS } from '../src/render/calls.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';

describe('Ton nach Ort', () => {
  const ear = { x: 10, z: 0, half: 14 };
  it('rechts ist rechts, weiter weg ist leiser und dumpfer, nah heran ist lauter', () => {
    const mid = placeSound({ x: 10, z: 0 }, ear), right = placeSound({ x: 20, z: 0 }, ear), far = placeSound({ x: 60, z: 10 }, ear);
    expect([mid.pan, mid.gain, mid.hz]).toEqual([0, 1, SPACE.hz]);
    expect(right.pan).toBeGreaterThan(0.4);
    expect(placeSound({ x: 0, z: 0 }, ear).pan).toBeCloseTo(-right.pan);
    expect(far.pan).toBe(1);
    expect(far.gain).toBeLessThan(0.6);
    expect(far.hz).toBeLessThan(SPACE.hz / 2);
    expect(placeSound({ x: 10, z: 0 }, { ...ear, half: 7 }).gain).toBe(SPACE.loud);
  });
});

describe('Zurufe der Spieler', () => {
  it('jeder Satz lässt sich in Silben sprechen', () => {
    expect(syllables('Hintermann!').length).toBe(3);
    for (const text of Object.values(WORDS).flat()) for (const syllable of syllables(text)) expect(syllable.flat().every((hz) => hz > 200)).toBe(true);
  });

  const was = CALLS.on;
  beforeAll(() => (CALLS.on = true));
  afterAll(() => (CALLS.on = was));

  it('ab und zu ein Zuruf mit Abstand, passend zur Lage, der Spielstand bleibt gleich', () => {
    const m = createMatch({ seed: 9101, pitch: PITCHES.park, human: false }), calls = createCalls(), times = [], kinds = new Set();
    for (let k = 0; m.phase !== 'ended' && k < 60000; k++) {
      stepMatch(m, undefined, 1 / 60);
      const before = k % 600 ? null : JSON.stringify(m), call = calls.feed(m);
      if (before) expect(JSON.stringify(m)).toBe(before);
      m.events.length = 0;
      if (!call) continue;
      times.push(k / 60);
      kinds.add(call.kind);
      expect(call.text.length).toBeGreaterThan(2);
      expect(m.players).toContain(call.player);
      expect(calls.current()).toBe(call);
      const carrier = m.players.find((p) => p.id === m.ball.lastTouch);
      if (['man', 'time', 'here'].includes(call.kind)) expect(call.player.team).toBe(carrier.team);
    }
    expect(times.length).toBeGreaterThan(6);
    expect(times.length).toBeLessThan(40);
    expect(Math.min(...times.slice(1).map((t, i) => t - times[i]))).toBeGreaterThanOrEqual(CALLS.gap - 0.05);
    expect(kinds.size).toBeGreaterThan(1);
  });

  it('ausgeschaltet ruft niemand', () => {
    CALLS.on = false;
    const m = createMatch({ seed: 9101, pitch: PITCHES.park, human: false }), calls = createCalls();
    for (let k = 0; k < 3000; k++) {
      stepMatch(m, undefined, 1 / 60);
      expect(calls.feed(m)).toBe(null);
      m.events.length = 0;
    }
    expect(calls.current()).toBe(null);
    CALLS.on = true;
  });
});
