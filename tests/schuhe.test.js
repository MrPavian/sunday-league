// Fußballschuhe (render/player/model.js bootsFor, ROADMAP Punkt 46): sechs Modelle ohne Marken, fest je Spieler, wählbar;
// Schiedsrichter schlicht schwarz.
import { describe, expect, it } from 'vitest';
import { BOOT_MODELS, bootsFor } from '../src/render/player/model.js';

describe('Fußballschuhe', () => {
  it('fest je Spieler (gleicher Hash, gleiches Modell); über viele Spieler alle sechs Modelle, Klassiker am häufigsten', () => {
    expect(bootsFor({}, 12345)).toEqual(bootsFor({}, 12345));
    const count = {};
    for (let h = 1; h <= 2000; h++) count[bootsFor({}, h * 2654435761 >>> 0).model] = (count[bootsFor({}, h * 2654435761 >>> 0).model] ?? 0) + 1;
    expect(Object.keys(count).sort()).toEqual([...BOOT_MODELS].sort());
    expect(Math.max(...Object.values(count))).toBe(count.klassik);
  });

  it('selbst gewählt geht vor; Schiedsrichter immer schwarz; höchstens ein Zusatzteil', () => {
    for (const m of BOOT_MODELS) expect(bootsFor({ boots: m }, 7).model).toBe(m);
    for (let h = 1; h < 200; h++) expect(bootsFor({}, h, true).model).toBe('klassik');
    for (const m of BOOT_MODELS) expect([null, 'sole', 'collar', 'stripe']).toContain(bootsFor({ boots: m }, 7).extra);
  });
});
