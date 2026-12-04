// FIS 2.0 Schritt 7: Raum- und Druckmodell (src/sim/space.js, docs/FIS-2.0-08-RAUM.md).
import { describe, expect, it } from 'vitest';
import { SPACE, arrival, control } from '../src/sim/space.js';

const pl = (id, team, x, z, { vx = 0, vz = 0, ant = 0.5, pace = 0.5 } = {}) => ({ id, team, state: 'normal', pos: { x, y: 0, z }, vel: { x: vx, y: 0, z: vz }, attrs: { anticipation: ant, pace }, traits: [] });

describe('Raummodell', () => {
  it('Schalter ist aus (Freilaufen und Passwahl wie vorher)', () => {
    expect(SPACE.on).toBe(false);
    expect(SPACE.support).toBe(0);
    expect(SPACE.options).toBe(0);
  });
  it('Ankunftszeit: wer schon hinläuft oder besser antizipiert, ist früher da', () => {
    const pt = { x: 10, z: 0 };
    const still = arrival(pl('a', 0, 0, 0), pt);
    expect(arrival(pl('b', 0, 0, 0, { vx: 6 }), pt)).toBeLessThan(still);
    expect(arrival(pl('c', 0, 0, 0, { vx: -6 }), pt)).toBeCloseTo(still, 10); // Weglaufen kostet hier nichts extra (vereinfacht)
    expect(arrival(pl('d', 0, 0, 0, { ant: 1 }), pt)).toBeLessThan(still);
  });
  it('Kontrolle: beim eigenen Spieler fast 1, beim Gegner fast 0, genau dazwischen 0,5', () => {
    const m = { players: [pl('a', 0, 0, 0), pl('o', 1, 20, 0)] };
    expect(control(m, 0, { x: 1, z: 0 })).toBeGreaterThan(0.95);
    expect(control(m, 0, { x: 19, z: 0 })).toBeLessThan(0.05);
    expect(control(m, 0, { x: 10, z: 0 })).toBeCloseTo(0.5, 10);
    expect(control({ players: [pl('a', 0, 0, 0)] }, 0, { x: 5, z: 0 })).toBe(1);
  });
});
