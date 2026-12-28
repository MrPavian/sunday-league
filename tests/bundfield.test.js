// Bundespokal mit vollem Teilnehmerfeld (64, ROADMAP 11.9): alle Paarungen jeder Runde, der echte Sieger steht fest.
import { describe, expect, it } from 'vitest';
import { createCareer, finishRound, humanClub, simulateSync } from '../src/career/career.js';
import { bundDraw, profiDelta, fieldRound, humanTie, pokalClub, preparePokalMatch, recordPokalResult, startPokal } from '../src/career/pokal.js';
import { FIELD_AMATEURS, FIELD_PROS, PROFI_KLASSEN } from '../src/career/bundespokal.js';
import { PRO_TARGET, techShare } from '../src/sim/niveau.js';
import { moveTo } from '../src/career/clubchange.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { REAL_LEAGUE } from '../src/career/realleagues.js';

const play = (seed, forceWin = false) => {
  const c = createCareer({ seed });
  c.level = 5;
  c.bundQual = c.season;
  const cup = startPokal(c, 'bund');
  let guard = 0;
  while (!cup.done && guard++ < 40) {
    const t = humanTie(c, 'bund');
    if (t) {
      const p = preparePokalMatch(c, 'bund', t, { duration: 20 });
      simulateSync(p);
      if (forceWin) p.match.score = p.match.teams[0].name === humanClub(c).name ? [3, 0] : [0, 3];
      recordPokalResult(c, p);
    } else {
      for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 0 };
      finishRound(c);
    }
  }
  return { c, cup };
};

describe('Bundespokal: volles Feld', () => {
  it('64 Vereine: 18 Erst-, 18 Zweitligisten, 27 Amateure und der eigene Verein, alle Namen verschieden', () => {
    const pros = FIELD_PROS();
    expect(pros.filter((p) => p.klass === 'erst')).toHaveLength(18);
    expect(pros.filter((p) => p.klass === 'zweit')).toHaveLength(18);
    expect(FIELD_AMATEURS()).toHaveLength(27);
    const all = [...pros, ...FIELD_AMATEURS()];
    expect(new Set(all.map((x) => x.name)).size).toBe(all.length);
    expect(new Set(all.map((x) => x.short)).size).toBe(all.length);
  });

  it('jede Runde halbiert das Feld; nach dem Ausscheiden wird zu Ende gespielt, der Sieger kommt aus dem Feld', () => {
    const { c, cup } = play(21);
    expect(cup.done).toBe(true);
    const rounds = new Set(cup.fieldTies.map((t) => t.round));
    expect(cup.fieldTies).toHaveLength(63 - cup.ties.length); // 63 Spiele im K.-o. mit 64; die eigenen stehen in cup.ties
    expect(rounds.size).toBe(6);
    expect(cup.alive).toHaveLength(1);
    expect(cup.winner).toBe(cup.alive[0]);
    if (cup.out) expect(cup.winner).not.toBe(humanClub(c).id);
    expect(pokalClub(c, cup, cup.winner)?.name).toBeTruthy();
    // Gegner im eigenen Spiel ist immer ein Verein aus dem Feld.
    for (const g of cup.guests) expect(cup.field.some((p) => p.id === g.fieldId)).toBe(true);
  }, 120000);

  it('die Vereine der Ligen sind dabei: alle aus der 1. und 2. Liga, vier aus der 3. Liga; Ligagegner treten selbst an', () => {
    for (const [leagueSize, level] of [[REAL_LEAGUE, 5], [REAL_LEAGUE, 11], [8, 4], [8, 12]]) {
      const c = createCareer({ seed: 9, leagueSize });
      moveTo(c, ensureLeagues(c)[level][1].id, level);
      c.bundQual = c.season;
      const cup = startPokal(c, 'bund');
      const ids = cup.field.map((f) => f.id);
      expect(new Set(ids).size).toBe(64);
      expect(new Set(cup.field.map((f) => f.name)).size).toBe(64);
      for (const l of [11, 12]) for (const d of ensureLeagues(c)[l]) expect(ids, d.name).toContain(d.id);
      expect(cup.field.filter((f) => f.level === 12)).toHaveLength(18);
      expect(cup.field.filter((f) => f.level === 11)).toHaveLength(18);
      expect(cup.field.filter((f) => f.level === 10)).toHaveLength(4);
      if (level < 11) continue;
      // Zweimal gegen Amateure gewonnen, dann warten Profis: Aus der eigenen Liga kommt der Verein selbst, kein Doppelgänger.
      cup.round = 2;
      cup.alive = [humanClub(c).id, c.clubs.find((x) => !x.human).id];
      bundDraw(c, cup);
      const tie = cup.ties.at(-1);
      const opp = pokalClub(c, cup, tie.home === humanClub(c).id ? tie.away : tie.home);
      expect(c.clubs).toContain(opp);
      expect(preparePokalMatch(c, 'bund', tie, { duration: 4 }).match.teams.map((t) => t.name)).toContain(opp.name);
    }
  });

  it('wer alles gewinnt, ist Sieger; in jeder Runde stehen alle Paarungen fest', () => {
    const { c, cup } = play(23, true);
    expect(cup.winner).toBe(humanClub(c).id);
    for (let r = 0; r < 6; r++) expect(fieldRound(cup, r)).toHaveLength([31, 15, 7, 3, 1, 0][r]);
  }, 120000);
});

describe('Schonung der Profis', () => {
  it('richtet sich nach dem Gegner: Gegen einen Oberligisten schrumpft der Vorsprung, gegen einen Drittligisten wird der Profi nie schwächer als er', () => {
    const attr = (opp) => profiDelta(PROFI_KLASSEN.erst, 'mid', 4, opp).technique;
    expect(attr(0)).toBe(attr(129)); // Oberliga und darunter: eingemessener Wert wie bisher
    expect(attr(165)).toBeGreaterThan(attr(129));
    const strengthOf = (opp) => 129 + attr(opp) * 100 * techShare('mid', 4);
    expect(strengthOf(165)).toBeGreaterThan(165);
    expect(strengthOf(250)).toBeCloseTo(PRO_TARGET[12], 5); // schwächer als der Gegner: niemand wird geschont
  });
});
