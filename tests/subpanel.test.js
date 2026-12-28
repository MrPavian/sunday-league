// Auswechselfenster (ui/SubPanel.js): Die Mannschaft steht als Marken auf dem Platz. In keinem Spielsystem dürfen sie sich überdecken,
// auch nicht auf einem 320 px breiten Handy (Tafel dort 284 × 256 px, Marke etwa 53 × 44 px).
import { describe, expect, it } from 'vitest';
import { SYSTEMS, systemFormation } from '../src/sim/tactics.js';
import { pitchSpot } from '../src/ui/SubPanel.js';

describe('Marken im Auswechselfenster', () => {
  it('überdecken sich in keinem Spielsystem und bleiben auf dem Platz', () => {
    let systems = 0;
    for (const [format, list] of Object.entries(SYSTEMS)) for (const id of Object.keys(list)) {
      const f = systemFormation(format, id);
      const spots = f.map((e) => pitchSpot(e, f.map((x) => ({ formationEntry: x }))));
      systems++;
      spots.forEach(([x, y], i) => {
        expect(x, `${format} ${id}`).toBeGreaterThanOrEqual(9.5);
        expect(x, `${format} ${id}`).toBeLessThanOrEqual(90.5);
        for (const [x2, y2] of spots.slice(i + 1)) expect(Math.abs(x - x2) * 2.84 >= 50 || Math.abs(y - y2) * 2.56 >= 44, `${format} ${id}: ${x} ${y} / ${x2} ${y2}`).toBe(true);
      });
    }
    expect(systems).toBeGreaterThan(15);
  });
});
