import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCareer, humanClub } from '../src/career/career.js';
import { euroSeasonEnd, euroSlots, evenPots, playSlot, startEuro } from '../src/career/europa.js';
import { COEF, COEF_MIN, coefOf, euroPoints } from '../src/career/eurocoef.js';
import { EURO_POOL } from '../src/career/europadata.js';

const was = COEF.on;
beforeAll(() => (COEF.on = true));
afterAll(() => (COEF.on = was));

const qualified = (seed, kind) => {
  const c = createCareer({ seed });
  c.level = 12;
  c.euroQual = { season: c.season, kind, domestic: { eu1: [], eu2: [], eu3: [] } };
  return c;
};
const playOut = (c, cup) => {
  for (let i = 0; i < 60 && !cup.done; i++) playSlot(c, cup, cup.cursor);
  return cup;
};
const strength = (club) => -club.squad[0]; // nur die Reihenfolge zählt
const abroad = (tier) => ({ ...EURO_POOL.find((x) => x.tier === tier), human: false, domestic: false });

// Ein kleiner Wettbewerb von Hand: a gewinnt beide Spiele der Ligaphase, b holt ein Remis, c nichts.
const small = (kind) => ({
  kind,
  field: ['a', 'b', 'c'].map((id) => ({ id })),
  lp: { days: [[{ home: 'a', away: 'b', hg: 2, ag: 0 }], [{ home: 'c', away: 'a', hg: 0, ag: 1 }], [{ home: 'b', away: 'c', hg: 1, ag: 1 }]] },
  final: ['a', 'b', 'c'],
  ko: {
    po: [{ a: 'b', b: 'c', legs: [{ home: 'b', away: 'c', hg: 3, ag: 0 }] }],
    r16: [{ a: 'a', b: 'b', legs: [{ home: 'b', away: 'a', hg: 1, ag: 1 }, { home: 'a', away: 'b', hg: 2, ag: 0 }] }],
  },
});

describe('Klubkoeffizient und Lostöpfe', () => {
  it('Punkte: Sieg 2, Remis 1, Zuschläge für Platz und Runden, nichts aus den K.-o.-Play-offs, Mindestpunkte nur für die Ligaphase', () => {
    expect(euroPoints(small('eu1'))).toEqual({ a: 4 + 12 + 1.5 + 3, b: 1 + 11.75 + 1.5 + 1, c: 1 + 11.5 });
    expect(euroPoints(small('eu2'))).toEqual({ a: 4 + 6 + 1 + 3, b: 3 + 5.75 + 1 + 1, c: 3 + 5.5 });
    expect(euroPoints(small('eu3'))).toEqual({ a: 4 + 4 + 0.5 + 3, b: 2.5 + 3.75 + 0.5 + 1, c: 2.5 + 3.5 });
  });

  it('Summe der letzten fünf Saisons, mindestens der Wert eines deutschen Neulings', () => {
    const c = createCareer({ seed: 3 });
    c.season = 9;
    const own = { id: humanClub(c).id, human: true, country: 'ger' };
    c.euroCoef = { 3: { [own.id]: 99 }, 4: { [own.id]: 10 }, 8: { [own.id]: 20.5 } };
    expect(coefOf(c, own, strength)).toBe(30.5);
    c.euroCoef = { 8: { [own.id]: 4 } };
    expect(coefOf(c, own, strength)).toBe(COEF_MIN);
    // Ausland: fünf Fünftel des Grundwerts, echte Ergebnisse ersetzen ihre Saison
    const club = abroad(5);
    const base = coefOf(c, club, strength);
    c.euroCoef[8][club.id] = 20;
    expect(coefOf(c, club, strength)).toBeCloseTo(base * 0.8 + 20, 2);
    expect(coefOf(c, abroad(1), strength)).toBeGreaterThan(coefOf(c, abroad(4), strength));
  });

  it('alter Spielstand ohne Koeffizient: die Jahre davor werden aus der erreichten Runde geschätzt', () => {
    const c = createCareer({ seed: 3 });
    c.season = 6;
    const own = { id: humanClub(c).id, human: true, country: 'ger' };
    c.euroHistory = [{ season: 4, kind: 'eu1', reached: 'qf' }, { season: 5, kind: 'eu1', reached: 'win' }];
    expect(coefOf(c, own, strength)).toBe(8 + 6 + 2 * 3.5 + (8 + 6 + 4 * 3.5));
  });

  it('Auslosung: nie das eigene Land, kein Gegner doppelt, höchstens zwei aus einem Land, aus jedem Topf gleich viele, Heim und Auswärts ausgewogen', () => {
    for (const [kind, games, pots] of [['eu1', 8, 4], ['eu2', 8, 4], ['eu3', 6, 6]]) for (let seed = 1; seed <= 6; seed++) {
      const cup = startEuro(qualified(seed, kind));
      const by = Object.fromEntries(cup.field.map((f) => [f.id, f]));
      const block = (f) => (pots === 6 ? f.pot >> 1 : f.pot);
      expect(cup.lp.days).toHaveLength(games);
      for (const d of cup.lp.days) expect(new Set(d.flatMap((g) => [g.home, g.away])).size).toBe(36);
      for (const f of cup.field) {
        const mine = cup.lp.days.flat().filter((g) => g.home === f.id || g.away === f.id);
        const opp = mine.map((g) => by[g.home === f.id ? g.away : g.home]);
        const count = (list) => Object.values(list.reduce((n, k) => ((n[k] = (n[k] ?? 0) + 1), n), {}));
        expect(new Set(opp.map((o) => o.id)).size).toBe(games);
        expect(opp.every((o) => o.country !== f.country)).toBe(true);
        expect(Math.max(...count(opp.map((o) => o.country)))).toBeLessThanOrEqual(2);
        expect(count(opp.map((o) => o.pot))).toEqual(Array(pots).fill(games / pots));
        expect(count(opp.filter((_, i) => mine[i].home === f.id).map(block))).toEqual(Array(games / 2).fill(1));
      }
    }
  });

  it('Töpfe nach dem Koeffizienten, nicht nach der Stärke: Der Neuling beginnt hinten, Erfolge heben ihn, der Titelverteidiger steht in Topf 1', () => {
    const c = qualified(5, 'eu1');
    const cup = startEuro(c);
    const means = [0, 1, 2, 3].map((p) => cup.field.filter((f) => f.pot === p).reduce((s, f) => s + f.coef, 0) / 9);
    expect(means).toEqual([...means].sort((a, b) => b - a));
    expect(cup.field[0]).toMatchObject({ human: true, coef: COEF_MIN, pot: 3 });
    const d = qualified(5, 'eu1');
    d.season = 7;
    d.euroQual.season = 7;
    d.euroCoef = Object.fromEntries([2, 3, 4, 5, 6].map((s) => [s, { [humanClub(d).id]: 14 }]));
    const later = startEuro(d).field;
    expect(later[0].coef).toBe(70);
    expect(later[0].pot).toBe(Math.floor(later.filter((f) => f.coef > 70).length / 9));
    expect(later[0].pot).toBeLessThan(3);
    d.pokale = {};
    d.euroCoef = {};
    d.euroHistory = [{ season: 6, kind: 'eu1', reached: 'win' }];
    expect(startEuro(d).field[0].pot).toBe(0);
  });

  it('am Saisonende stehen die Punkte aller Teilnehmer fest, ältere als fünf Jahre fallen heraus', () => {
    const c = qualified(4, 'eu3');
    c.season = 8;
    c.euroQual.season = 8;
    c.euroCoef = { 3: { x: 1 }, 4: { x: 1 } };
    const cup = playOut(c, startEuro(c));
    euroSeasonEnd(c, { pos: 10, level: 12, rows: c.clubs.map((club) => ({ club })) });
    expect(Object.keys(c.euroCoef)).toEqual(['4', '8']);
    expect(Object.keys(c.euroCoef[8])).toHaveLength(36);
    expect(Math.min(...Object.values(c.euroCoef[8]))).toBeGreaterThanOrEqual(2.5);
    expect(c.euroCoef[8][cup.winner]).toBe(Math.max(...Object.values(c.euroCoef[8])));
  });

  it('dritter Wettbewerb: sechs Spieltage vor der Winterpause, auch in der echten Ligagröße; die anderen beiden bleiben bei acht', () => {
    const md = (kind, n) => euroSlots(n, kind).filter((s) => s.stage === 'lp');
    expect([md('eu1', 34), md('eu2', 34), md('eu3', 34), md('eu3', 10)].map((x) => x.length)).toEqual([8, 8, 6, 6]);
    expect(md('eu3', 34).every((s) => s.day === 'thu' && s.week < 17)).toBe(true);
  });

  it('bei sechs Vereinen je Topf höchstens drei aus einem Land', () => {
    const order = Array.from({ length: 36 }, (_, i) => `v${i}`);
    const country = Object.fromEntries(order.map((id, i) => [id, i < 5 ? 'eng' : id]));
    const pots = evenPots(order, country, 6);
    expect(pots.slice(0, 6).filter((id) => country[id] === 'eng')).toHaveLength(3);
    expect([...pots].sort()).toEqual([...order].sort());
  });
});
