// FIS 2.0 Schritt 8d: Überzahl am Ball (profiles.js PRESS_COUNT, docs/FIS-2.0-12-UEBERZAHL.md).
import { afterEach, describe, expect, it } from 'vitest';
import { PRESS_COUNT, pressCrowd } from '../src/sim/profiles.js';

const keep = { ...PRESS_COUNT };
afterEach(() => Object.assign(PRESS_COUNT, keep));
const pl = (id, team, x, z, role = 'mid') => ({ id, team, role, state: 'normal', pos: { x, y: 0, z } });

describe('Überzahl am Ball (PRESS_COUNT)', () => {
  it('Schalter ist aus', () => {
    expect(keep).toMatchObject({ on: false, count: 0, options: 0 });
  });
  it('count: der nächste Gegner zählt wie bisher, jeder weitere im Umkreis erhöht die Passstreuung', () => {
    Object.assign(PRESS_COUNT, { on: true, count: 0.3, options: 0 });
    const p = pl('p', 0, 0, 0);
    const one = { players: [p, pl('a', 1, 1, 0)] };
    const two = { players: [p, pl('a', 1, 1, 0), pl('b', 1, 0, 1.5)] };
    expect(pressCrowd(one, p)).toBe(1);
    expect(pressCrowd(two, p)).toBeCloseTo(1 + 0.3 * (3 - 1.5) / 3, 10);
    expect(pressCrowd({ players: [p, pl('a', 1, 5, 0), pl('b', 1, 0, 5)] }, p)).toBe(1); // nicht bedrängt: nichts
  });
  it('options: Anteil zugestellter Anspielstationen', () => {
    Object.assign(PRESS_COUNT, { on: true, count: 0, options: 0.4 });
    const p = pl('p', 0, 0, 0);
    const m = { players: [p, pl('a', 1, 1, 0), pl('m1', 0, 10, 0), pl('m2', 0, -10, 0), pl('c', 1, 10.5, 0)] };
    expect(pressCrowd(m, p)).toBeCloseTo(1 + 0.4 * 0.5, 10); // m1 zugestellt, m2 frei
    Object.assign(PRESS_COUNT, { on: false });
    expect(pressCrowd(m, p)).toBe(1);
  });
});
