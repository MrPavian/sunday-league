// Unscharfe Kulisse und sparsamere Eckenschatten (ROADMAP 72 e). Das Bild selbst prüft der Browser; hier, was ohne Grafik feststeht.
import { describe, expect, it } from 'vitest';
import { SOFT } from '../src/render/softbackdrop.js';
import { NET_DEPTH, PITCHES } from '../src/sim/pitch.js';

describe('Unscharfe Kulisse in Wiederholungen', () => {
  it('beginnt auf jedem Platz erst hinter dem Tornetz und ist höchstens so groß, dass zwischen den Abfragen nichts ausgelassen wird', () => {
    for (const p of Object.values(PITCHES)) expect(p.goalDepth ?? NET_DEPTH, p.id).toBeLessThanOrEqual(SOFT.from);
    expect(SOFT.to).toBeGreaterThan(SOFT.from);
    expect((SOFT.radius * 500) / 3).toBeLessThan(2);
  });
});
