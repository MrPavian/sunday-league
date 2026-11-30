// Unterzahl kostet Kraft (Balancing-QA V5, docs/BALANCING-QA-15-V5-SHORT.md).
import { afterEach, describe, expect, it } from 'vitest';
import { SHORT_HANDED, shortHanded } from '../src/sim/actions.js';

const SAVED = { ...SHORT_HANDED };
afterEach(() => Object.assign(SHORT_HANDED, SAVED));

const match = (...teams) => ({ sentOff: teams.map((team) => ({ team })) });

describe('SHORT_HANDED', () => {
  it('ist eingeschaltet', () => {
    expect(SHORT_HANDED.on).toBe(true);
    expect(SHORT_HANDED.drain).toBeGreaterThan(0);
  });

  it('zählt Spieler weniger als der Gegner', () => {
    expect(shortHanded({ sentOff: [] }, 0)).toBe(0);
    expect(shortHanded({}, 0)).toBe(0);
    expect(shortHanded(match(0), 0)).toBe(1);
    expect(shortHanded(match(0), 1)).toBe(0);
    expect(shortHanded(match(0, 0), 0)).toBe(2);
    expect(shortHanded(match(0, 1), 0)).toBe(0);
    expect(shortHanded(match(0, 0, 1), 0)).toBe(1);
  });

  it('Schalter aus: kein Unterschied', () => {
    SHORT_HANDED.on = false;
    expect(shortHanded(match(0, 0), 0)).toBe(0);
  });
});
