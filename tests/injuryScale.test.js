// Verletzungen je Spiel statt je Simulationssekunde, gemeinsamer Faktor (Balancing-QA V9, docs/BALANCING-QA-21-V9-VERLETZUNGEN.md).
import { describe, expect, it } from 'vitest';
import { INJURY_SCALE, injuryScale, KNOCK_PER_MATCH } from '../src/sim/knocks.js';

describe('V9 Verletzungen', () => {
  it('beide Schalter an, Faktor 0,5', () => {
    expect(KNOCK_PER_MATCH.on).toBe(true);
    expect(INJURY_SCALE.on).toBe(true);
    expect(injuryScale()).toBe(0.5);
  });
  it('Schalter aus: Faktor 1', () => {
    INJURY_SCALE.on = false;
    expect(injuryScale()).toBe(1);
    INJURY_SCALE.on = true;
  });
});
