import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCareer } from '../src/career/career.js';
import { absenceMul, facilities, FACILITIES, fansMul, STAND_TIERS } from '../src/career/facilities.js';
import { licenseNeeds } from '../src/career/license.js';
import { condition, finishRound, nextSeason, renovate, strength, topic, WEAR } from '../src/career/wear.js';

// Gebäude altern, Sanierung, Schaden (PM-11, ROADMAP 90 b).
function club(ids, { level = 8, mode = 'president' } = {}) {
  const c = createCareer({ seed: 9, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode } });
  Object.assign(c, { level, season: 3, cash: 1e6 });
  facilities(c).built = Object.fromEntries(ids.map((id) => [id, 2]));
  return c;
}
const summers = (c, n) => { for (let k = 0; k < n; k++) (c.season++, nextSeason(c)); return c; };

describe('Erhalt und Sanierung', () => {
  const was = { ...WEAR };
  beforeAll(() => Object.assign(WEAR, { on: true }));
  afterAll(() => Object.assign(WEAR, was));

  it('altert über 8 bis 15 Saisons: neu, gut, abgenutzt, marode', () => {
    const c = club(['kabine', 'ballmaschine', 'kunstrasen']);
    const seen = [];
    for (let k = 0; k < 13; k++) { summers(c, 1); seen.push(condition(c, 'kabine').id); }
    expect([...new Set(seen)]).toEqual(['neu', 'gut', 'abgenutzt', 'marode']);
    expect(seen.indexOf('marode') + 1).toBe(12);
    expect(strength(club(['kabine']), 'kabine')).toBe(1);
  });

  it('marode wirkt halb, gesperrt gar nicht; die Zulassung bleibt', () => {
    const c = club(['duschen', 'stadion', 'flutlicht']);
    c.pro = true;
    const ok = licenseNeeds(c, 9).filter((x) => x.id !== 'geld').map((x) => x.ok);
    expect(absenceMul(c)).toBeCloseTo(0.92);
    const full = fansMul(c);
    summers(c, 16);
    expect(absenceMul(c)).toBeCloseTo(0.96);
    expect(fansMul(c)).toBeCloseTo(1 + (full - 1) / 2);
    c.facilities.shut = { id: 'duschen', weeks: 3 };
    expect(absenceMul(c)).toBe(1);
    expect(licenseNeeds(c, 9).filter((x) => x.id !== 'geld').map((x) => x.ok)).toEqual(ok);
  });

  it('von den Tribünen altert nur die höchste Stufe, Verträge altern nie', () => {
    const c = summers(club(['grill', 'tribuene', 'stehstufen', 'sitzplaetze', 'schulkoop', 'jugendhaus']), 1);
    expect(Object.keys(c.facilities.worn).sort()).toEqual(['grill', 'jugendhaus', 'sitzplaetze']);
    expect(STAND_TIERS.length).toBeGreaterThan(5);
  });

  it('ein Thema je Saison: Handwerker wie neu, Eigenarbeit billiger und halb so lange', () => {
    const c = summers(club(['duschen', 'kabine', 'kraftraum', 'parkplatz']), 8);
    const t = topic(c);
    expect(t).toMatchObject({ group: 'heim', ids: ['duschen', 'kabine'], bad: false });
    expect(t.cost).toBe(Math.round((6000 + 18000) * 0.25 * 0.4)); // Eigenanteil 40 %
    expect(t.diy).toBe(Math.round(t.cost / 2));
    const cash = c.cash;
    expect(renovate(c)).toBeTruthy();
    expect(c.cash).toBe(cash - t.cost);
    expect(condition(c, 'kabine').id).toBe('neu');
    expect(topic(c)).toBeNull(); // diese Saison ist Schluss
    expect(renovate(c)).toBeNull();
    summers(c, 1);
    expect(topic(c).group).toBe('team');
    renovate(c, 'einsatz');
    expect(c.facilities.worn.kraftraum).toBe(WEAR.diy);
  });

  it('ohne Geld keine Sanierung; der Topf „Gelände“ bremst oder beschleunigt', () => {
    const c = summers(club(['kabine']), 9);
    c.cash = 10;
    expect(renovate(c)).toBeNull();
    const aged = (platz) => { const k = club(['kabine']); k.budget = { season: k.season, pots: { platz } }; return summers(k, 1).facilities.worn.kabine; };
    expect(aged(1)).toBeLessThan(aged(0));
    expect(aged(-1)).toBeGreaterThan(aged(0));
  });

  it('marode: höchstens ein Schaden je Saison, drei Wochen gesperrt, mit Rechnung', () => {
    let hit = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const c = summers(club(['kabine', 'duschen']), 13);
      c.seed = seed;
      const cash = c.cash;
      let starts = 0;
      for (c.round = 1; c.round <= 21; c.round++) { if (c.round > 18 && !c.facilities.shut) break; const was = !!c.facilities.shut; finishRound(c); if (!was && c.facilities.shut) starts++; }
      expect(starts).toBeLessThanOrEqual(1);
      expect(c.cash < cash).toBe(starts === 1);
      expect(c.facilities.shut).toBeUndefined();
      hit += starts;
    }
    expect(hit).toBeGreaterThan(3);
    const fresh = club(['kabine']);
    for (fresh.round = 1; fresh.round <= 18; fresh.round++) finishRound(fresh);
    expect(fresh.facilities.hurt).toBeUndefined();
  });

  it('Schalter aus oder als Trainer: nichts altert', () => {
    const coach = summers(club(['kabine'], { mode: 'coach' }), 15);
    expect(coach.facilities.worn).toBeUndefined();
    WEAR.on = false;
    const c = summers(club(['kabine']), 15);
    expect([c.facilities.worn, topic(c), condition(c, 'kabine'), strength(c, 'kabine')]).toEqual([undefined, null, null, 1]);
    WEAR.on = true;
    expect(FACILITIES.kabine).toBeTruthy();
  });
});
