// Die Lage im Amt (PM-05, career/situation.js): höchstens fünf Zeilen, jede mit Zeichen, Folge und einem Ziel, das es wirklich gibt.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, finishRound, humanClub, startWeek } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { DESK, desk } from '../src/career/desk.js';
import { MATTERS } from '../src/career/deskmatters.js';
import { deductPoints } from '../src/career/debt.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { board } from '../src/career/pressure.js';
import { platz } from '../src/career/platz.js';
import { LINES, MOST, situation } from '../src/career/situation.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const was = { situation: DESK.situation, fresh: DESK.fresh };
beforeEach(() => Object.assign(DESK, { situation: true, fresh: true }));
afterEach(() => Object.assign(DESK, was));

const president = (seed, level = 1) => {
  const c = createCareer({ seed, leagueSize: 20, coach: { first: 'Kim', last: 'Brandt', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', mode: 'president' } });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][2].id, level);
  return c;
};
const playRound = (c) => {
  for (const f of currentFixtures(c)) f.result = { home: 1, away: 1, goals: [] };
  finishRound(c);
};
const house = (c) => Object.assign(Object.create(Clubhouse.prototype), { career: c, h: {} });
const signs = (c) => situation(c).map((l) => l.sign);

describe('Die Lage', () => {
  it('ausgeschaltet und für Trainer gibt es keine Zeilen und keine Karte', () => {
    const c = president(3);
    expect(situation(c).length).toBeGreaterThan(0);
    DESK.situation = false;
    expect(situation(c)).toEqual([]);
    expect(house(c).situationCard()).toBe('');
    DESK.situation = true;
    delete c.coach.office;
    expect(situation(c)).toEqual([]);
  });

  it('höchstens fünf Zeilen in fester Reihenfolge, über ganze Saisons und mehrere Ligen', () => {
    const order = Object.keys(MOST);
    const kinds = new Set();
    for (const [seed, level] of [[4, 1], [5, 5], [6, 9], [7, 12]]) {
      const c = president(seed, level);
      for (let k = 0; k < 12; k++) {
        const lines = situation(c);
        expect(lines.length).toBeLessThanOrEqual(LINES);
        const at = lines.map((l) => order.indexOf(l.sign));
        expect(at).toEqual([...at].sort((a, b) => a - b));
        for (const s of order) expect(at.filter((i) => order[i] === s).length).toBeLessThanOrEqual(MOST[s]);
        for (const l of lines) {
          kinds.add(l.sign);
          expect(l.text).not.toMatch(/undefined|NaN|null|\[object/);
          expect(l.text).toMatch(/[.!?]$/);
        }
        playRound(c);
      }
    }
    expect(kinds).toEqual(new Set(order)); // alle vier Arten kommen vor
  });

  it('jedes Ziel einer Zeile steht auch auf der Seite', () => {
    const c = president(8, 9);
    c.cash = -5000;
    c.debt = { season: c.season, bailouts: 0, minusWeeks: 6, paid: 0 };
    platz(c).vertrag = { typ: 'pacht', von: c.season - 3, bis: c.season + 1, mul: 1 };
    board(c).trust = 30;
    const seen = new Set();
    for (let k = 0; k < 8; k++) {
      for (const l of situation(c)) {
        if (l.tab !== 'me' || seen.has(l.part)) continue;
        seen.add(l.part);
        expect(house(c).tab_me(), l.text).toMatch(new RegExp(`<(section|div|h4)[^>]* data-part="${l.part}"`));
      }
      c.round++;
      startWeek(c);
    }
    expect(seen.size).toBeGreaterThan(2);
  });

  it('wer kaum noch Rückhalt hat, liest die Folge; beim zweiten Mal geht es um das Amt', () => {
    const c = president(9, 6);
    expect(signs(c)).not.toContain('!');
    board(c).trust = 31;
    expect(situation(c)[0]).toMatchObject({ sign: '!', tab: 'me', part: 'trust' });
    expect(situation(c)[0].text).toContain('31 von 100');
    board(c).trust = 20;
    expect(situation(c)[0].text).toContain('Nach dem nächsten Spiel');
    board(c).votes = [c.season];
    expect(situation(c)[0].text).toContain('kostet dich das Amt');
  });

  it('wer abgewählt ist, liest nur noch das', () => {
    const c = president(9, 6);
    board(c).fired = { season: c.season, round: c.round, reason: 'president', offers: [], away: [] };
    expect(situation(c)).toHaveLength(1);
    expect(situation(c)[0]).toMatchObject({ sign: '!', tab: 'home' });
  });

  it('die Pacht meldet sich schon zwei Saisons vor dem Ende', () => {
    const c = president(10, 5);
    const lease = (left) => {
      platz(c).vertrag = { typ: 'pacht', von: 1, bis: c.season + left - 1, mul: 1 };
      return situation(c).find((l) => /Pacht/.test(l.text));
    };
    expect(lease(4)).toBe(undefined);
    expect(lease(3)).toBe(undefined);
    expect(lease(2)).toMatchObject({ sign: '!', tab: 'cash', part: 'anlage' });
    expect(lease(2).text).toContain('nach der nächsten Saison');
    expect(lease(1).text).toContain('nach dieser Saison');
  });

  it('Schulden nennen die Wochen bis zum Punktabzug, ein Abzug wirkt nach', () => {
    const c = president(11, 9);
    c.cash = -100;
    c.debt = { season: c.season, bailouts: 0, minusWeeks: 7, paid: 0 };
    expect(situation(c).find((l) => /Minus/.test(l.text)).text).toContain('Nächste Woche');
    c.cash = 1000;
    deductPoints(c, 3, 'Test');
    expect(situation(c).find((l) => l.sign === '↺').text).toContain('3 Punkte Abzug');
  });

  it('was liegen blieb und was gekauft ist, wirkt nach', () => {
    const c = president(12, 2);
    const d = desk(c);
    d.last = [];
    d.growth = { youth: 0, team: 0 };
    d.seen = { maeher: (c.season + 4) * 100 };
    expect(situation(c).find((l) => l.sign === '↺').text).toContain(MATTERS.maeher.title);
    d.last = ['Liegen geblieben: eins', 'Liegen geblieben: zwei'];
    expect(situation(c).find((l) => l.sign === '↺').text).toContain('blieben 2 Anliegen liegen');
  });

  it('ohne Frist, Termin und Versprechen steht genau das da', () => {
    const c = president(13);
    Object.assign(desk(c), { items: [], due: [], last: [], seen: {}, growth: { youth: 0, team: 0 } });
    Object.assign(c, { offers: [], plan: null });
    c.round = 5;
    c.assembly = { held: c.season, result: null, oath: null, offices: {} };
    c.councils = undefined;
    c.presse = undefined;
    c.budgetPace = undefined;
    c.hired ??= { id: 'x', name: 'Test', happy: 60, since: c.season, until: c.season + 2 };
    Object.assign(c.hired, { happy: 60, until: c.season + 2 });
    expect(situation(c)).toEqual([]);
    expect(house(c).situationCard()).toContain('Gerade brennt nichts');
  });

  it('die Startseite zeigt die zwei dringendsten Zeilen, das Büro alle', () => {
    const c = president(14, 6);
    board(c).trust = 30;
    const rows = (html) => (html.match(/class="lage"/g) ?? []).length;
    expect(rows(house(c).deskHint())).toBe(Math.min(2, situation(c).length));
    expect(rows(house(c).situationCard())).toBe(situation(c).length);
    expect(house(c).tab_me().indexOf('data-testid="situation"')).toBeLessThan(house(c).tab_me().indexOf('data-testid="desk"'));
    expect(humanClub(c).human).toBe(true);
  });
});
