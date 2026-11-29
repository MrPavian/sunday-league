// Heimvorteil (Balancing-QA V3, docs/BALANCING-QA-13-V3-HOME.md): Platzgewöhnung als Bonus auf alle Werte außer Spielintelligenz.
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, setVenueHome } from '../src/sim/match.js';
import { MIND_SET } from '../src/sim/mind.js';
import { PITCHES } from '../src/sim/pitch.js';
import { HOME_EDGE } from '../src/sim/skill.js';

const SAVED = { ...HOME_EDGE };
afterEach(() => Object.assign(HOME_EDGE, SAVED));
const snap = (m) => [...m.players, ...m.bench.flat()].map((p) => ({ team: p.team, attrs: { ...p.attrs } }));
const fresh = () => createMatch({ seed: 5, pitch: PITCHES.grossfeld, human: false });

describe('Heimvorteil (HOME_EDGE)', () => {
  it('ist eingeschaltet', () => {
    expect(HOME_EDGE.on).toBe(true);
    expect(HOME_EDGE.bonus).toBeGreaterThan(0);
  });

  it('hebt Startelf und Bank des Gastgebers um den Bonus, Spielintelligenz und Gast bleiben', () => {
    const m = fresh();
    const before = snap(m);
    setVenueHome(m, 1);
    expect(m.venueHome).toBe(1);
    const after = snap(m);
    expect(m.bench[1].length).toBeGreaterThan(0);
    after.forEach((p, i) => {
      for (const [k, v] of Object.entries(p.attrs)) {
        const b = before[i].attrs[k];
        if (typeof v !== 'number') continue;
        if (p.team !== 1 || MIND_SET.has(k)) expect(v).toBe(b);
        else expect(v).toBeCloseTo(b > 0.98 || b + HOME_EDGE.bonus <= 0.98 ? b + HOME_EDGE.bonus : Math.max(b, 0.98), 9);
      }
    });
  });

  it('wirkt nur einmal je Spiel', () => {
    const m = fresh();
    setVenueHome(m, 0);
    const once = snap(m);
    setVenueHome(m, 0);
    expect(snap(m)).toEqual(once);
  });

  it('neutraler Ort und Schalter aus ändern nichts', () => {
    const m = fresh();
    const before = snap(m);
    setVenueHome(m, null);
    expect(snap(m)).toEqual(before);
    HOME_EDGE.on = false;
    const m2 = fresh();
    const b2 = snap(m2);
    setVenueHome(m2, 0);
    expect(m2.venueHome).toBe(0);
    expect(snap(m2)).toEqual(b2);
  });

  it('createMatch allein setzt keinen Gastgeber', () => {
    expect(fresh().venueHome).toBeNull();
  });
});
