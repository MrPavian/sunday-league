// Technik gegen die Grätsche (Balancing-QA V6a, docs/BALANCING-QA-16-V6-TECHNIK.md).
import { describe, expect, it } from 'vitest';
import { SLIDE_DODGE, slideDodge } from '../src/sim/tackles.js';

const pl = (attrs) => ({ attrs });

describe('SLIDE_DODGE', () => {
  it('ist eingeschaltet', () => {
    expect(SLIDE_DODGE.on).toBe(true);
    expect(SLIDE_DODGE.k).toBeGreaterThan(0);
  });

  it('nur der technisch Bessere entkommt, mehr Vorsprung = höhere Chance', () => {
    expect(slideDodge(pl({ tackling: 0.5 }), pl({ technique: 0.5 }))).toBe(0);
    expect(slideDodge(pl({ tackling: 0.7 }), pl({ technique: 0.5 }))).toBe(0);
    const small = slideDodge(pl({ tackling: 0.5 }), pl({ technique: 0.6 }));
    const big = slideDodge(pl({ tackling: 0.5 }), pl({ technique: 0.8 }));
    expect(small).toBeGreaterThan(0);
    expect(big).toBeGreaterThan(small);
  });

  it('Werte über 1 zählen weiter, höchstens max', () => {
    const at1 = slideDodge(pl({ tackling: 0.9 }), pl({ technique: 1 }));
    const above = slideDodge(pl({ tackling: 0.9 }), pl({ technique: 1.2 }));
    expect(above).toBeGreaterThan(at1);
    expect(slideDodge(pl({ tackling: 0.1 }), pl({ technique: 3 }))).toBe(SLIDE_DODGE.max);
  });
});

describe('TRICK_SENSE (V6a Teil 2, gemessen ohne Wirkung)', () => {
  it('ist aus', async () => {
    const { TRICK_SENSE } = await import('../src/sim/tricks.js');
    expect(TRICK_SENSE.on).toBe(false);
  });
});
