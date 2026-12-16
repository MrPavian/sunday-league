import { describe, expect, it } from 'vitest';
import { REST, restSpot } from '../src/sim/restdef.js';

// Restverteidigung (restdef.js REST, Folgeauftrag 5), eingeschaltet (Nutzerentscheid 2026-12-14); Mindestabstand spread
// eingeschaltet (Nutzerentscheid 2026-12-16).
const pl = (id, team, role, x, z) => ({ id, team, role, state: 'normal', pos: { x, z }, home: { x, z } });
const scene = (defs) => {
  const opp = [pl(10, 1, 'fwd', -10, 4), pl(11, 1, 'fwd', -8, -6), pl(12, 1, 'mid', 5, 0)];
  return { phase: 'play', setPiece: null, ball: { pos: { x: 0, z: 0 } }, pitch: { halfLength: 40, halfWidth: 25 }, players: [...defs, ...opp] };
};

describe('Restverteidigung', () => {
  it('ist eingeschaltet', () => {
    expect(REST.on).toBe(true);
    expect(REST.keepMid).toBe(true);
    expect(REST.maxBack).toBeGreaterThan(0);
  });
  it('die zwei tiefsten Verteidiger stellen die vordersten Gegner torseitig zu', () => {
    const d1 = pl(1, 0, 'def', -20, -8), d2 = pl(2, 0, 'def', -20, 8);
    const m = scene([d1, d2]);
    const a = restSpot(m, d1), b = restSpot(m, d2);
    expect(a?.rest).toBe(true);
    expect(b?.rest).toBe(true);
    // torseitig vor einem der vordersten Gegner (eigenes Tor bei −x)
    for (const sp of [a, b]) expect(Math.min(...[-10, -8].map((x) => sp.x - x))).toBeLessThan(0);
    expect(Math.min(a.x, b.x)).toBeGreaterThanOrEqual(0 - 40 * REST.maxBack - 1e-9); // nicht weiter als maxBack hinter dem Ball
  });
  it('bei drei Verteidigern bleibt der zentrale im Raum; vor einem Standard keiner', () => {
    const l = pl(1, 0, 'def', -20, -10), c = pl(2, 0, 'def', -21, 0), r = pl(3, 0, 'def', -20, 10);
    const m = scene([l, c, r]);
    expect(restSpot(m, c)).toBeNull();
    expect(restSpot(m, l)).not.toBeNull();
    m.setPiece = { taken: false };
    expect(restSpot(m, l)).toBeNull();
  });
  it('zwei Zusteller halten quer Abstand, auch wenn die Gegner dicht beieinander stehen', () => {
    expect(REST.spread).toBeGreaterThan(0);
    const d1 = pl(1, 0, 'def', -20, -8), d2 = pl(2, 0, 'def', -20, 8);
    const m = scene([d1, d2]);
    m.players[2].pos.z = 1; // die zwei vordersten Gegner fast nebeneinander
    m.players[3].pos.z = -1;
    const a = restSpot(m, d1), b = restSpot(m, d2);
    expect(Math.abs(a.z - b.z)).toBeGreaterThanOrEqual(REST.spread * 25 - 1e-9);
    expect(a.z).toBeLessThan(b.z); // jeder auf der Seite seines Systemplatzes
  });
});
