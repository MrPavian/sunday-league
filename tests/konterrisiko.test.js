// Konterrisiko in der Passwahl (sim/lossrisk.js LOSS_RISK, docs/TAKTIK-KERN-11-KONTERRISIKO.md): Vor dem eigenen Tor geht der Ball zum
// sicheren Mitspieler, vorn darf er riskant bleiben. Nur Großfeld.
import { afterEach, describe, expect, it } from 'vitest';
import { LOSS_RISK, lossDanger, lossOn } from '../src/sim/lossrisk.js';
import { createMatch } from '../src/sim/match.js';
import { choosePassTarget } from '../src/sim/options.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';

const keep = { ...LOSS_RISK };
afterEach(() => Object.assign(LOSS_RISK, keep));

// Ballführender bei x (Meter in Angriffsrichtung): vorn ein Mitspieler hinter einem Gegner im Passweg, seitlich ein freier.
function scene(x) {
  const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  const s = attackDir(m, 0), at = (p, dx, z) => (p.pos = { x: s * (x + dx), y: 0, z });
  for (const q of m.players) q.pos = { x: (q.team ? s : -s) * 50, y: 0, z: q.id % 2 ? 33 : -33 }; // Gegner tief: kein Abseits
  const [p, ahead, side] = m.players.filter((q) => q.team === 0 && q.role !== 'gk');
  const foe = m.players.find((q) => q.team === 1 && q.role !== 'gk');
  at(p, 0, 0);
  at(ahead, 14, 0);
  at(side, 1, 12);
  at(foe, 9, 1.2);
  p.facing = { x: s, z: 0 };
  return { m, ahead, side, pick: () => choosePassTarget(m, p, { cone: -1 }, { cone: -1, outfieldThrow: false, zone: null }).target };
}

describe('Konterrisiko in der Passwahl', () => {
  it('Schalter an (Nutzerentscheid 2026-12-25), nur auf dem Großfeld', () => {
    expect(LOSS_RISK.on).toBe(true);
    expect(lossOn({ pitch: PITCHES.grossfeld })).toBe(true);
    expect(lossOn({ pitch: PITCHES.rasenplatz })).toBe(false);
    LOSS_RISK.on = false;
    expect(lossOn({ pitch: PITCHES.grossfeld })).toBe(false);
  });

  it('Gefahr nur in der eigenen Hälfte, vor dem Tor am größten, zentral mehr als außen', () => {
    const m = createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false }), s = attackDir(m, 0);
    const d = (x, z) => lossDanger(m, 0, s * x, z);
    expect(d(-35, 0)).toBeGreaterThan(d(-15, 0));
    expect(d(-15, 0)).toBeGreaterThan(0);
    expect(d(0, 0)).toBeCloseTo(0, 9);
    expect(d(35, 0)).toBeCloseTo(0, 9);
    expect(d(-35, 0)).toBeGreaterThan(d(-35, 30));
  });

  it('vor dem eigenen Tor zum sicheren Mann, ohne Schalter und vorn weiter steil', () => {
    LOSS_RISK.on = false;
    const a = scene(-35);
    expect(a.pick()).toBe(a.ahead);
    LOSS_RISK.on = true;
    expect(a.pick()).toBe(a.side);
    const b = scene(30);
    expect(b.pick()).toBe(b.ahead);
  });
});
