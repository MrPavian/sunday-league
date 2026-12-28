// Echte Ligagrößen (realleagues.js): Vereine, Auf- und Abstieg, Relegation, Umschalten der Ligagröße, Vereinswechsel (pyramid.js closeGap).
import { describe, expect, it } from 'vitest';
import { createCareer, finishRound, humanClub, nextSeason, seasonOver, setVerband, table } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { ensureLeagues, ensureOutside } from '../src/career/pyramid.js';
import { edges, REAL_LEAGUE, REAL_RULES, outsideClubs, realClubs, zoneOf, zones } from '../src/career/realleagues.js';
import { goalName, targetPos } from '../src/career/board.js';
import { euroSeasonEnd } from '../src/career/europa.js';
import { relegationNeeded, startRelegation } from '../src/career/relegation.js';

const LEVELS = Object.keys(REAL_RULES).map(Number);
const double = (list) => list.filter((x, i) => list.indexOf(x) !== i);

// Ganze Saison in fester Reihenfolge; der eigene Verein landet auf Platz `myPos`.
function finishAt(c, myPos) {
  const cpu = c.clubs.filter((x) => !x.human).map((x) => x.id);
  const order = [...cpu.slice(0, myPos - 1), humanClub(c).id, ...cpu.slice(myPos - 1)];
  const rank = Object.fromEntries(order.map((id, i) => [id, i]));
  while (!seasonOver(c)) {
    for (const f of c.fixtures[c.round]) f.result ??= rank[f.home] < rank[f.away] ? { home: 2, away: 0 } : { home: 0, away: 2 };
    finishRound(c);
  }
  expect(table(c).findIndex((r) => r.club.human) + 1).toBe(myPos);
}
// Jede Liga voll besetzt, kein Verein und kein Name doppelt, Spielplan passend.
function complete(c) {
  const leagues = ensureLeagues(c);
  const real = c.leagueSize === REAL_LEAGUE;
  for (const l of LEVELS) expect(leagues[l].length, `Stufe ${l}`).toBe(real ? REAL_RULES[l].size - (l === c.level ? 1 : 0) : 5);
  const n = real ? REAL_RULES[c.level].size : c.leagueSize;
  expect(c.clubs).toHaveLength(n);
  expect(c.fixtures).toHaveLength(2 * (n - 1));
  expect(double(Object.values(leagues).flat().map((d) => d.id))).toEqual([]);
  expect(Object.values(leagues).flat().map((d) => d.id)).not.toContain(humanClub(c).id);
  expect(double(c.clubs.map((d) => d.name))).toEqual([]);
}

describe('Vereine und Regeln', () => {
  it('jede Liga ist voll, Namen und Kennungen sind eindeutig, Kürzel je Liga auch', () => {
    for (const l of LEVELS) {
      expect(realClubs(l)).toHaveLength(REAL_RULES[l].size - (l === 1 ? 1 : 0)); // Freizeitliga: der eigene Verein ist der zehnte
      expect(double(realClubs(l).map((d) => d.short)), `Stufe ${l}`).toEqual([]);
    }
    const all = [...LEVELS.flatMap(realClubs), ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap(outsideClubs)];
    expect(double(all.map((d) => d.id))).toEqual([]);
    expect(double(all.map((d) => d.name))).toEqual([]);
    for (const d of all) expect(Object.values(d.tiers).reduce((a, b) => a + b, 0), d.name).toBeCloseTo(1, 1);
  });

  it('jede Grenze hat Auf- und Absteiger; wo es nur eine Liga im Land gibt, gehen genauso viele rauf wie runter', () => {
    for (const l of LEVELS.slice(0, -1)) {
      const lo = REAL_RULES[l];
      const hi = REAL_RULES[l + 1];
      expect(lo.up).toBeGreaterThan(0);
      expect(hi.down).toBeGreaterThanOrEqual(lo.up);
      expect(Boolean(lo.playUp)).toBe(Boolean(hi.playDown)); // Relegation hat immer zwei Seiten
      if (l >= 10) expect(hi.down).toBe(lo.up);
    }
    const z = zones({ leagueSize: REAL_LEAGUE, level: 11, pro: true, clubs: [] });
    expect([1, 2, 3, 4, 15, 16, 17, 18].map((p) => zoneOf(z, p))).toEqual(['up', 'up', 'playUp', null, null, 'playDown', 'down', 'down']);
    const small = zones({ leagueSize: 8, level: 3, pro: true, clubs: new Array(8) });
    expect([1, 2, 3, 6, 7, 8].map((p) => zoneOf(small, p))).toEqual(['up', 'playUp', null, null, 'playDown', 'down']); // kurze Saison wie bisher
  });
});

describe('Saisonwechsel in echter Größe', () => {
  it('Meister der Freizeitliga steigt auf, in der Kreisklasse geht es als Vorletzter wieder runter – alle Ligen bleiben voll', () => {
    const c = createCareer({ seed: 7, leagueSize: REAL_LEAGUE });
    complete(c);
    expect(c.clubs).toHaveLength(10);
    finishAt(c, 1);
    nextSeason(c);
    expect(c.level).toBe(2);
    complete(c);
    finishAt(c, 15);
    nextSeason(c);
    expect(c.level).toBe(1);
    complete(c);
    for (let l = 1; l <= 9; l++) expect(ensureOutside(c)[l]).toHaveLength(l <= 6 ? 3 : 9); // Nachbarstaffeln geben so viele ab, wie sie bekommen
  });

  it('Relegation: Gegner ist der Verein auf dem Relegationsplatz, nach einem Sieg tauschen beide die Liga', () => {
    const up = createCareer({ seed: 7, leagueSize: REAL_LEAGUE });
    finishAt(up, 2);
    expect(relegationNeeded(up)).toMatchObject({ kind: 'up', other: 2 });
    const r = startRelegation(up);
    expect(ensureLeagues(up)[2].map((d) => d.id)).toContain(r.clubId);
    Object.assign(r, { done: true, won: true });
    nextSeason(up);
    expect(up.level).toBe(2);
    complete(up);
    expect(ensureLeagues(up)[2].map((d) => d.id)).not.toContain(r.clubId);

    finishAt(up, 13);
    expect(relegationNeeded(up)).toMatchObject({ kind: 'stay', other: 1 });
    const s = startRelegation(up);
    Object.assign(s, { done: true, won: false });
    nextSeason(up);
    expect(up.level).toBe(1);
    complete(up);
    expect(ensureLeagues(up)[2].map((d) => d.id)).toContain(s.clubId);
  });

  it('Ligagröße umstellen: von acht auf echt und zurück, Verband mit regionalen Namen', () => {
    const c = createCareer({ seed: 12, leagueSize: 8 });
    setVerband(c, 'bayern');
    finishAt(c, 4);
    c.nextLeagueSize = REAL_LEAGUE;
    nextSeason(c);
    complete(c);
    const names = Object.values(ensureLeagues(c)).flat().map((d) => d.name);
    expect(double(names)).toEqual([]);
    finishAt(c, 5);
    c.nextLeagueSize = 8;
    nextSeason(c);
    complete(c);
  });
});

describe('Vereinswechsel in eine andere Liga', () => {
  it('beide Ligen behalten ihre Vereinszahl (früher hatte die neue einen zu wenig, die alte einen zu viel)', () => {
    for (const leagueSize of [6, 8, REAL_LEAGUE]) {
      const c = createCareer({ seed: 5, leagueSize });
      for (const to of [4, 9, 2]) {
        const target = ensureLeagues(c)[to][1].id;
        expect(moveTo(c, target, to)).toBeTruthy();
        expect(c.level).toBe(to);
        expect(humanClub(c).id).toBe(target);
        complete(c);
      }
    }
  });
});

describe('Was am Tabellenplatz hängt', () => {
  it('Saisonziele: Aufstieg bis zur Relegation, Klassenerhalt über den Abstiegsplätzen, 1. Liga Europapokal; kurze Saison wie bisher', () => {
    const c = createCareer({ seed: 7, leagueSize: REAL_LEAGUE });
    const at = (level) => {
      if (level !== c.level) moveTo(c, ensureLeagues(c)[level][2].id, level);
      return ['aufstieg', 'obere', 'erhalt'].map((t) => targetPos(c, t));
    };
    expect(at(1)).toEqual([2, 5, 9]);
    expect(at(5)).toEqual([2, 8, 12]);
    expect(at(10)).toEqual([3, 10, 16]);
    expect(at(12)).toEqual([6, 9, 15]);
    expect(goalName(c, 'aufstieg')).toMatch(/Europa/);
    expect(goalName(c, 'erhalt')).toMatch(/Klassenerhalt|relegation/);
    const small = createCareer({ seed: 7, leagueSize: 8 });
    expect(['aufstieg', 'obere', 'erhalt'].map((t) => targetPos(small, t))).toEqual([2, 4, 7]);
    expect(edges(zones(small))).toEqual({ top: 2, low: 7 });
  });

  it('Europapokal mit 18 Vereinen: Plätze 1 bis 4, 5 und 6; der Platz des Pokalsiegers zählt, auch wenn es ein anderer Verein ist', () => {
    const run = (pos, winner = null) => {
      const c = createCareer({ seed: 7, leagueSize: REAL_LEAGUE });
      moveTo(c, ensureLeagues(c)[12][2].id, 12);
      const me = humanClub(c);
      const others = c.clubs.filter((x) => !x.human);
      const rows = [...others.slice(0, pos - 1), me, ...others.slice(pos - 1)].map((club) => ({ club }));
      if (winner) c.pokale = { bund: { kind: 'bund', season: c.season, done: true, winner: rows[winner - 1].club.id } };
      euroSeasonEnd(c, { pos, level: 12, rows });
      const d = c.euroQual?.domestic;
      return [c.euroQual?.kind ?? null, d ? [d.eu1.length, d.eu2.length, d.eu3.length] : null];
    };
    expect([1, 4, 5, 6, 7].map((p) => run(p)[0])).toEqual(['eu1', 'eu1', 'eu2', 'eu3', null]);
    expect(run(1)[1]).toEqual([3, 1, 1]);
    expect(run(6, 2)).toEqual(['eu2', [4, 1, 1]]); // Pokalsieger steht oben: 5 und 6 in den zweiten, 7 in den dritten Wettbewerb
    expect(run(7, 2)).toEqual(['eu3', [4, 2, 0]]);
    expect(run(6, 12)).toEqual(['eu3', [4, 2, 0]]); // Pokalsieger weit unten: Plätze der Liga bleiben, sein Platz kommt dazu
    expect(run(7, 6)).toEqual(['eu3', [4, 2, 0]]); // Pokalsieger auf Platz 6 geht in den zweiten, Platz 7 rückt nach
    expect(run(9, 9)).toEqual(['eu2', [4, 1, 1]]); // selbst Pokalsieger
  });
});
