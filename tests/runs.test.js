// FIS 2.0 Schritt 8b: Läufe und Abseitslinie (src/sim/runs.js RUNS, docs/FIS-2.0-10-LAEUFE.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { RUNS, offsideLineX, offsideNow } from '../src/sim/runs.js';
import { supportSpot } from '../src/sim/ai/support.js';
import { outfieldIntent } from '../src/sim/ai/decide.js';
import { choosePassTarget } from '../src/sim/options.js';
import { OFFSIDE_MARGIN } from '../src/sim/ai/common.js';

const keep = { ...RUNS };
afterEach(() => Object.assign(RUNS, keep));
const runs = (o) => Object.assign(RUNS, { on: true, hold: false, back: false, sense: false }, o);

// Team 0 greift an (Richtung s). Abwehr von Team 1 bei x ≈ 20 (Torwart 50), Ballführer bei 5, Stürmer bei 26 (abseits).
function scene() {
  const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = m.sidesSwapped ? -1 : 1;
  const t0 = m.players.filter((p) => p.team === 0);
  const t1 = m.players.filter((p) => p.team === 1);
  t1.forEach((p, i) => (p.pos = { x: s * (p.role === 'gk' ? 50 : 20 - i * 0.1), y: 0, z: i - 5 }));
  t0.forEach((p, i) => (p.pos = { x: s * (-20 + i), y: 0, z: 25 - i }));
  const kicker = t0.find((p) => p.role === 'mid');
  const fwd = t0.find((p) => p.role === 'fwd');
  kicker.pos = { x: s * 5, y: 0, z: 0 };
  kicker.facing = { x: s, z: 0 };
  m.ball.pos = { x: s * 5.4, y: 0.11, z: 0 };
  m.ball.lastTouch = kicker.id;
  m.lastTouchTeam = 0;
  fwd.pos = { x: s * 26, y: 0, z: 2 };
  return { m, s, kicker, fwd, t0 };
}

describe('Läufe und Abseitslinie (RUNS)', () => {
  it('Standard (Nutzerentscheid 2026-12-04): alle drei Teile an', () => {
    expect(keep).toMatchObject({ on: true, hold: true, back: true, sense: true });
  });

  it('Abseitslinie: vorletzter Gegner (mit Torwart), mindestens Ball und Mittellinie', () => {
    const { m, fwd, kicker } = scene();
    expect(offsideLineX(m, 0)).toBeCloseTo(19.9, 5); // vorderster Feldspieler 19,9, Torwart 50
    expect(offsideNow(m, fwd)).toBe(true);
    expect(offsideNow(m, kicker)).toBe(false);
  });

  it('hold: Freilaufen wählt keinen Punkt hinter der Abseitslinie', () => {
    runs({ hold: true });
    const { m, s, fwd } = scene();
    fwd.supportSpot = null;
    const sp = supportSpot(m, fwd, 1 / 60);
    expect(sp.x * s).toBeLessThanOrEqual(19.9 - OFFSIDE_MARGIN + 1e-9);
  });

  it('back: im Abseits, Ziel dahinter – er sprintet zurück', () => {
    for (const back of [false, true]) {
      runs({ back });
      const { m, s, fwd } = scene();
      fwd.stamina = 1;
      m.tactics = { [fwd.id]: { x: s * 22.5, z: 2, type: 'support' } };
      const out = outfieldIntent(m, fwd, 1 / 60);
      expect(out.sprint).toBe(back);
    }
  });

  it('sense: der Passgeber spielt den Abseitsstehenden nicht an', () => {
    for (const sense of [false, true]) {
      runs({ sense });
      const { m, s, kicker, fwd, t0 } = scene();
      m.rng = { ...m.rng, chance: () => true };
      for (const q of t0) if (q !== kicker && q !== fwd) q.pos = { x: -s * 40, y: 0, z: 30 }; // weit hinten, außerhalb des Kegels: nur der Stürmer kommt infrage
      const { target } = choosePassTarget(m, kicker, { type: 'pass' }, { cone: 0, outfieldThrow: false, zone: null });
      expect(target?.id ?? null).toBe(sense ? null : fwd.id);
    }
  });
});
