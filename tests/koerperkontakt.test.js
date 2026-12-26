// Körperkontakt (src/sim/contact.js CONTACT, docs/TAKTIK-KERN-19-KOERPERKONTAKT.md): Abstand halten und Zusammenstoß.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CONTACT, bump, staggers, steer } from '../src/sim/contact.js';
import { BUMP, bumpPlan } from '../src/render/reactions.js';

const man = (id, team, x, z, vx, vz, strength = 0.5) => ({ id, team, role: 'mid', state: 'normal', pos: { x, z }, vel: { x: vx, z: vz }, attrs: { strength } });
const match = (players, ball = { x: 40, z: 30 }) => ({ time: 10, players, events: [], setPiece: null, ball: { pos: { ...ball, y: 0 } } });

let was;
beforeAll(() => ((was = CONTACT.on), (CONTACT.on = true)));
afterAll(() => (CONTACT.on = was));

describe('Abstand halten', () => {
  it('bremst vor einem Stehenden ab und weicht zur Seite aus', () => {
    const a = man('a', 0, 0, 0, 5, 0), b = man('b', 1, 1.2, 0.1, 0, 0);
    const v = steer(match([a, b]), a, 6, 0);
    expect(v.x).toBeLessThan(3);
    expect(Math.abs(v.z)).toBeGreaterThan(0.5);
    expect(Math.hypot(v.x, v.z)).toBeLessThanOrEqual(6 + 1e-9);
  });
  it('lässt freie Läufe unverändert: niemand in der Nähe, der andere läuft weg oder steht hinter ihm', () => {
    const a = man('a', 0, 0, 0, 5, 0);
    for (const b of [man('b', 1, 9, 0, 0, 0), man('b', 1, 1.5, 0, 7, 0), man('b', 1, -1, 0, 0, 0)]) {
      const v = steer(match([a, b]), a, 6, 0);
      expect([v.x, v.z]).toEqual([6, 0]);
    }
  });
  it('gilt nicht im Kampf um den Ball', () => {
    const a = man('a', 0, 0, 0, 5, 0), b = man('b', 1, 1.2, 0, 0, 0);
    expect(steer(match([a, b], { x: 1.5, z: 0 }), a, 6, 0).x).toBe(6);
  });
});

describe('Zusammenstoß', () => {
  it('nimmt das Tempo aufeinander zu, der Kräftigere verliert weniger', () => {
    const a = man('a', 0, 0, 0, 4, 1, 0.8), b = man('b', 1, 0.5, 0, -3, 0, 0.3), m = match([a, b]);
    bump(m, a, b, 1, 0);
    expect(a.vel.x).toBeCloseTo(b.vel.x, 6);
    expect(a.vel.z).toBe(1); // quer zum Stoß bleibt alles
    expect(4 - a.vel.x).toBeLessThan(b.vel.x + 3);
    expect(staggers(m, a) && staggers(m, b)).toBe(true);
    expect(m.events.map((e) => [e.type, e.playerId])).toEqual([['bump', 'a'], ['bump', 'b']]);
  });
  it('leichte Berührungen bringen niemanden aus dem Tritt, Trennen kostet nichts', () => {
    const a = man('a', 0, 0, 0, 1, 0), b = man('b', 1, 0.5, 0, 0.2, 0), m = match([a, b]);
    bump(m, a, b, 1, 0);
    expect(staggers(m, a) || staggers(m, b)).toBe(false);
    const c = man('c', 0, 0, 0, -2, 0);
    bump(m, c, b, 1, 0);
    expect(c.vel.x).toBe(-2);
    expect(m.events).toEqual([]);
  });
  it('das Taumeln folgt der Richtung des Stoßes', () => {
    const e = { type: 'bump', playerId: 'a', nx: 0, nz: 1, force: 3 };
    expect(bumpPlan(e, 0).vicAct).toBe('taumelVorn'); // yaw 0 blickt nach +z: Stoß in den Rücken
    expect(bumpPlan(e, Math.PI).vicAct).toBe('taumelRueck');
    expect(bumpPlan(e, Math.PI / 2)).toMatchObject({ vicAct: 'taumelSeite', s: -1, k: 1 });
    expect(bumpPlan({ ...e, force: BUMP.from / 2 }, 0)).toBe(null);
  });
});
