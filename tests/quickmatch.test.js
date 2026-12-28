// Schnellspiele für große Ligen (quickmatch.js): vollständige Werte, fest je Spiel, Verteilung wie gemessen; welche Spiele voll gerechnet werden.
import { describe, expect, it } from 'vitest';
import { fullFixtures } from '../src/career/bgsim.js';
import { createCareer, currentFixtures, humanClub, prepareMatch, recordResult } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { expectedGoals, playQuick } from '../src/career/quickmatch.js';
import { REAL_LEAGUE } from '../src/career/realleagues.js';

const atLevel = (level, leagueSize = REAL_LEAGUE) => {
  const c = createCareer({ seed: 9, leagueSize });
  moveTo(c, ensureLeagues(c)[level][3].id, level);
  return c;
};
const mine = (c) => (f) => [f.home, f.away].includes(humanClub(c).id);

describe('Schnellspiel', () => {
  it('Tore, Spielzeiten und Werte sind vollständig, das Ergebnis geht den normalen Weg, dasselbe Spiel endet gleich', () => {
    for (const level of [3, 8]) {
      const c = atLevel(level);
      for (const f of currentFixtures(c).filter((x) => !mine(c)(x))) {
        const m = playQuick(c, prepareMatch(c, f));
        expect(playQuick(c, prepareMatch(c, f)).stats).toEqual(m.stats);
        const st = Object.values(m.stats.players);
        expect(m.stats.goals).toHaveLength(m.score[0] + m.score[1]);
        expect(st.reduce((a, p) => a + p.goals, 0)).toBe(m.score[0] + m.score[1]);
        expect(st.reduce((a, p) => a + p.assists, 0)).toBeLessThanOrEqual(m.score[0] + m.score[1]);
        expect(m.stats.goals.every((g) => g.scorerId !== g.assistId)).toBe(true);
        const n = m.players.filter((p) => p.team === 0).length + m.players.filter((p) => p.team === 1).length;
        expect(st.reduce((a, p) => a + p.seconds, 0)).toBeCloseTo(n * m.duration, 5); // immer gleich viele auf dem Platz
        const apps = (id) => c.clubs.find((k) => k.id === id).squad.reduce((a, i) => a + (c.players[i].apps ?? 0), 0);
        const before = apps(f.home);
        recordResult(c, f, prepareAndPlay(c, f));
        expect([f.result.home, f.result.away]).toEqual(m.score);
        expect(apps(f.home)).toBeGreaterThanOrEqual(before + n / 2);
      }
    }
  });

  it('Heimvorteil und Stärke wirken, Außenseiter gewinnen trotzdem manchmal', () => {
    const [h, a] = expectedGoals(130, 130);
    expect(h + a).toBeGreaterThan(3);
    expect(h).toBeGreaterThan(a);
    expect(expectedGoals(140, 130)[0]).toBeGreaterThan(h);
    expect(expectedGoals(140, 130)[1]).toBeLessThan(a);
    // Oberliga, 280 Spiele (Hin- und Rückrunde ohne eigene): gemessen 3,40 Tore und 22 % Remis in der vollen Simulation.
    const c = atLevel(8);
    const games = c.fixtures.flat().filter((f) => !mine(c)(f)).map((f) => playQuick(c, prepareMatch(c, f)).score);
    const share = (cond) => games.filter(cond).length / games.length;
    const goals = games.reduce((s, [x, y]) => s + x + y, 0) / games.length;
    expect(goals).toBeGreaterThan(2.9);
    expect(goals).toBeLessThan(3.9);
    expect(share(([x, y]) => x === y)).toBeGreaterThan(0.12);
    expect(share(([x, y]) => x === y)).toBeLessThan(0.32);
    expect(share(([x, y]) => x > y)).toBeGreaterThan(share(([x, y]) => x < y));
    expect(share(([x, y]) => x + y <= 1)).toBeGreaterThan(0.05); // 0:0 und 1:0 …
    expect(share(([x, y]) => x + y >= 6)).toBeGreaterThan(0.05); // … und torreiche Spiele
  });
});
const prepareAndPlay = (c, f) => {
  const p = prepareMatch(c, f);
  playQuick(c, p);
  return p;
};

describe('Welche Spiele voll gerechnet werden', () => {
  it('echte Ligagröße: drei neben dem eigenen, zuerst die nächsten Gegner; Freizeitliga und kurze Saison: alle', () => {
    const c = atLevel(8);
    const others = currentFixtures(c).filter((f) => !mine(c)(f));
    const full = fullFixtures(c, others);
    expect(others).toHaveLength(8);
    expect(full).toHaveLength(3);
    const opp = (r) => { const f = c.fixtures[r].find(mine(c)); return f.home === humanClub(c).id ? f.away : f.home; };
    expect(full.flatMap((f) => [f.home, f.away])).toContain(opp(c.round + 1));
    expect(full.flatMap((f) => [f.home, f.away])).toContain(opp(c.round + 2));
    expect(fullFixtures(c, currentFixtures(c)).some(mine(c))).toBe(true); // unbeobachtetes eigenes Spiel: nie schnell
    c.round = c.fixtures.length - 1;
    expect(fullFixtures(c, currentFixtures(c).filter((f) => !mine(c)(f)))).toHaveLength(3); // letzter Spieltag
    const start = createCareer({ seed: 9, leagueSize: REAL_LEAGUE });
    expect(fullFixtures(start, currentFixtures(start).filter((f) => !mine(start)(f)))).toHaveLength(4);
    const small = atLevel(8, 8);
    expect(fullFixtures(small, currentFixtures(small).filter((f) => !mine(small)(f)))).toHaveLength(3);
  });
});
