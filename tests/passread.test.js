// Übersicht bei der Passwahl (passread.js PASS_READ, Folgeauftrag 3).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { choosePassTarget } from '../src/sim/options.js';
import { PASS_READ, readWeak } from '../src/sim/passread.js';

const keep = { ...PASS_READ };
afterEach(() => Object.assign(PASS_READ, keep));

// 40 Passwahlen aus derselben Lage (Zufallsstrom läuft weiter): Wie viele verschiedene Ziele werden gewählt?
const picks = (vision) => {
  const m = createMatch({ seed: 7, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const p = m.players.find((q) => q.team === 0 && q.role === 'mid');
  p.attrs.vision = vision;
  const seen = new Set();
  for (let i = 0; i < 40; i++) seen.add(choosePassTarget(m, p, { type: 'pass' }, { cone: -1, outfieldThrow: false, zone: null }).target?.id);
  return seen.size;
};

describe('Übersicht bei der Passwahl (PASS_READ)', () => {
  it('Schalter ist an, k = 1,2 (Nutzerentscheid 2026-12-08)', () => {
    expect(keep.on).toBe(true);
    expect(keep.k).toBe(1.2);
  });
  it('Schwäche: ab hi 0, bei lo und darunter 1', () => {
    expect(readWeak({ attrs: { vision: 0.9 } })).toBe(0);
    expect(readWeak({ attrs: { vision: 0.1 } })).toBe(1);
    expect(readWeak({ attrs: { vision: (PASS_READ.hi + PASS_READ.lo) / 2 } })).toBeCloseTo(0.5);
  });
  it('aus: immer dieselbe Wahl; an: schwache Übersicht streut, starke nicht', () => {
    PASS_READ.on = false;
    expect(picks(0.1)).toBe(1);
    PASS_READ.on = true;
    expect(picks(0.9)).toBe(1);
    expect(picks(0.1)).toBeGreaterThan(1);
  });
});
