// Erste Ballberührung nach Lage (Realism Spec 2.0 Kap. 6, src/sim/firsttouch.js FIRST_TOUCH, docs/AUDIT-REALISM-2.0.md P0-1):
// Ball von hinten, Gegnerdruck, hoher Ball und schwacher Fuß machen die Annahme schwerer; ein langsamer Ball verspringt nur unter
// Druck oder mit dem Rücken zum Ball. Schalter aus: Spiel bitgleich (scripts/fis-hash.mjs).
import { describe, expect, it } from 'vitest';
import { FIRST_TOUCH, touchFail, touchSituation } from '../src/sim/firsttouch.js';
import { footOf } from '../src/sim/habits.js';

// Annahmelage: Spieler bei (0, 0), Blick nach +x; Ball 1 m entfernt, kommt von vorn (from = 1) oder hinten (from = −1).
function lage({ from = 1, speed = 11, y = 0, opp = 20, side = 0, name = 'Test' } = {}) {
  const p = { id: 1, name, team: 0, role: 'mid', pos: { x: 0, z: 0 }, facing: { x: 1, z: 0 } };
  const o = { id: 2, team: 1, role: 'def', pos: { x: 0, z: opp } };
  const ball = { pos: { x: from * 1, y, z: side }, vel: { x: -from * speed, y: 0, z: 0 } };
  return { m: { ball, players: [p, o] }, p };
}

describe('Erste Ballberührung (FIRST_TOUCH)', () => {
  it('Schalter aus (Nutzerentscheid zum Einschalten steht aus)', () => {
    expect(FIRST_TOUCH.on).toBe(false);
  });

  it('erkennt Ball von vorn/hinten, Druck und Flughöhe', () => {
    const v = lage({ from: 1 }), h = lage({ from: -1 }), d = lage({ opp: 1 }), a = lage({ y: 1 });
    expect(touchSituation(v.m, v.p).cos).toBeCloseTo(1);
    expect(touchSituation(h.m, h.p).cos).toBeCloseTo(-1);
    expect(touchSituation(d.m, d.p).press).toBeGreaterThan(0.5);
    expect(touchSituation(v.m, v.p).press).toBe(0);
    expect(touchSituation(a.m, a.p).air).toBe(true);
  });

  it('harter Ball: von hinten, bedrängt, in der Luft schwerer als von vorn, frei, flach', () => {
    const fail = (o) => { const l = lage(o); return touchFail(l.m, l.p, 11, 0.2); };
    const base = fail({});
    expect(fail({ from: -1 })).toBeGreaterThan(base);
    expect(fail({ opp: 1 })).toBeGreaterThan(base);
    expect(fail({ y: 1 })).toBeGreaterThan(base);
  });

  it('schwacher Fuß: Ball auf der Seite des schwachen Fußes schwerer', () => {
    // Blick +x: rechts = (−facing.z, facing.x) = (0, 1), also liegt +z rechts, −z links. footOf: 1 = Rechtsfuß, −1 = Linksfuß.
    const strong = footOf(lage({}).p);
    const fail = (z) => { const k = lage({ side: z }); return touchFail(k.m, k.p, 11, 0.2); };
    const onStrong = fail(0.3 * strong), onWeak = fail(-0.3 * strong);
    expect(onWeak).toBeGreaterThan(onStrong);
  });

  it('langsamer Ball: frei und von vorn nie verunglückt, unter Druck oder von hinten manchmal', () => {
    const slow = (o) => { const l = lage({ speed: 5, ...o }); return touchFail(l.m, l.p, 5, 0); };
    expect(slow({})).toBe(0);
    expect(slow({ opp: 1 })).toBeGreaterThan(0);
    expect(slow({ from: -1 })).toBeGreaterThan(0);
    expect(slow({ from: -1, opp: 1 })).toBeLessThan(0.1);
  });
});
