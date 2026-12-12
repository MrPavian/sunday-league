import { describe, expect, it } from 'vitest';
import { DUEL } from '../src/sim/ai/decide.js';
import { POKE_KEEP } from '../src/sim/tackles.js';

// Zweikampf annehmen (decide.js DUEL) und Stochern erobert den Ball (tackles.js POKE_KEEP), eingeschaltet (Nutzerentscheid
// 2026-12-12): Der Jäger prüft erst in Stocher-Reichweite; getroffener Ball wird zum Stochernden gezogen, der Ballführende kurz gesperrt.
describe('Zweikampf', () => {
  it('DUEL und POKE_KEEP sind eingeschaltet, Werte im erwarteten Bereich', () => {
    expect(DUEL.on).toBe(true);
    expect(DUEL.reach).toBeGreaterThan(0.6);
    expect(DUEL.reach).toBeLessThan(2.2);
    expect(POKE_KEEP.on).toBe(true);
    expect(POKE_KEEP.min).toBeLessThan(POKE_KEEP.max);
    expect(POKE_KEEP.max).toBeLessThan(3); // langsamer als der alte Abpraller (3–5 m/s)
    expect(POKE_KEEP.lock).toBeGreaterThan(0);
    expect(POKE_KEEP.base).toBeGreaterThan(0.32);
  });
});
