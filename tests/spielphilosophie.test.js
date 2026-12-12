import { describe, expect, it } from 'vitest';
import { PHIL, philBase, philKeep } from '../src/sim/philosophy.js';
import { STYLES } from '../src/sim/tactics.js';

// Spielphilosophie (philosophy.js PHIL, Folgeauftrag 2): nur der sichere Pass für Kurzpass ist eingeschaltet (Nutzerentscheid
// 2026-12-12); Risiko und Zug nach vorn bleiben aus (gemessen passiv bzw. ohne Gewinn, ROADMAP).
const match = (style) => ({ plan: [{ style }, { style: 'ausgewogen' }] });

describe('Spielphilosophie', () => {
  it('sicherer Pass an, Risiko und Zug nach vorn aus', () => {
    expect(PHIL.on).toBe(true);
    expect(PHIL.keep).toBe(true);
    expect(PHIL.risk).toBe(false);
    expect(PHIL.fwd).toBe(false);
    expect(PHIL.keepK).toBeGreaterThan(0);
    expect(PHIL.keepSpace).toBeGreaterThan(0);
  });
  it('nur Kurzpass spielt nach seiner Absicht sicher', () => {
    expect(philKeep(match('kurzpass'), 0)).toBe(true);
    expect(philKeep(match('kurzpass'), 1)).toBe(false);
    expect(philKeep(match('konter'), 0)).toBe(false);
    expect(philKeep(match('ausgewogen'), 0)).toBe(false);
  });
  it('Grundwerte der Stile bleiben unverändert, solange Risiko und Zug nach vorn aus sind', () => {
    for (const style of Object.keys(STYLES)) {
      const base = { risk: 0, ...STYLES[style] };
      expect(philBase(style, base)).toEqual(base);
    }
  });
});
