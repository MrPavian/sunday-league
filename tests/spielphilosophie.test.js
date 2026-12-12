import { describe, expect, it } from 'vitest';
import { PHIL, philBase, philKeep, philOffer } from '../src/sim/philosophy.js';
import { STYLES } from '../src/sim/tactics.js';

// Spielphilosophie (philosophy.js PHIL, Folgeauftrag 2): sicherer Pass, Freilaufen und strengere Passwahl für Kurzpass sind
// eingeschaltet (Nutzerentscheide 2026-12-12); Risiko und Zug nach vorn bleiben aus (gemessen passiv bzw. ohne Gewinn, ROADMAP).
const match = (style) => ({ plan: [{ style }, { style: 'ausgewogen' }] });

describe('Spielphilosophie', () => {
  it('sicherer Pass, Freilaufen und Passwahl an, Risiko und Zug nach vorn aus', () => {
    expect(PHIL.on).toBe(true);
    expect(PHIL.keep).toBe(true);
    expect(PHIL.risk).toBe(false);
    expect(PHIL.fwd).toBe(false);
    expect(PHIL.keepK).toBeGreaterThan(0);
    expect(PHIL.keepSpace).toBeGreaterThan(0);
    expect(PHIL.offer).toBe(true);
    expect(PHIL.safe).toBe(true);
    expect(PHIL.safeK).toBeGreaterThan(0);
  });
  it('Freilaufen: nur die nächsten Mitspieler am eigenen Ballführenden bei Kurzpass', () => {
    const pl = (id, team, x, role = 'mid') => ({ id, team, role, state: 'normal', pos: { x, z: 0 } });
    const players = [pl(1, 0, 0), pl(2, 0, 3), pl(3, 0, 5), pl(4, 0, 7), pl(5, 0, 9), pl(6, 0, -20, 'gk'), pl(7, 1, 2)];
    const m = { plan: [{ style: 'kurzpass' }, { style: 'ausgewogen' }], players, ball: { pos: { x: 0, z: 0 }, lastTouch: 1 }, lastTouchTeam: 0 };
    const offers = players.filter((p) => philOffer(m, p)).map((p) => p.id);
    expect(offers).toEqual([2, 3, 4].slice(0, PHIL.offerN));
    m.plan[0].style = 'ausgewogen';
    expect(players.some((p) => philOffer(m, p))).toBe(false);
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
