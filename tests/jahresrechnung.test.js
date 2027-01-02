import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, heading, lastYears, thisYear } from '../src/career/books.js';
import { createCareer, currentFixtures, finishRound, humanClub, migrateCareer, nextSeason, seasonOver } from '../src/career/career.js';
import { CLUB_KEYS } from '../src/career/clubchange.js';
import { book } from '../src/career/finances.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

// Jahresrechnung (PM-12, ROADMAP 90 b): zählt je Saison mit, ohne die Kasse zu ändern.
const president = (seed = 41) => createCareer({ seed, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
function playSeason(c) {
  const me = humanClub(c).id;
  while (!seasonOver(c)) {
    for (const f of currentFixtures(c)) f.result = f.home === me ? { home: 2, away: 0, goals: [] } : f.away === me ? { home: 1, away: 1, goals: [] } : { home: 1, away: 1, goals: [] };
    finishRound(c);
  }
}

describe('Jahresrechnung', () => {
  const was = { ...BOOKS };
  beforeAll(() => Object.assign(BOOKS, { on: true }));
  afterAll(() => Object.assign(BOOKS, was));

  it('fasst gleiche Posten zusammen, egal wie viele Zuschauer oder Spieler darin stehen', () => {
    expect(heading('Eintritt (312 Zuschauer)')).toBe('Eintritt');
    expect(heading('Getränkeverkauf (90 Zuschauer) – Wirt Rudi – mit Grill')).toBe('Getränkeverkauf');
    expect(heading('Fahrgeld für 5 gute Leute')).toBe('Fahrgeld');
    expect(heading('Expenses for 7 players')).toBe('Expenses');
    expect(heading('Kabine: Handwerker')).toBe('Kabine');
    expect(heading('Spenden an den Verein')).toBe('Spenden an den Verein');
  });

  it('Einnahmen minus Ausgaben ist genau das, was sich in der Kasse getan hat', () => {
    const c = president(7);
    const start = c.cash;
    const before = thisYear(c) ? thisYear(c).in - thisYear(c).out : 0;
    playSeason(c);
    const y = thisYear(c);
    expect(y.in).toBeGreaterThan(0);
    expect(y.out).toBeGreaterThan(0);
    expect(y.in - y.out - before).toBeCloseTo(c.cash - start, 1);
  });

  it('der Saisonwechsel schließt das Jahr ab: eine Zeile mit dem größten Posten auf jeder Seite', () => {
    const c = president(7);
    c.cash = 1e6;
    book(c, 'Erbe von Oma Erna', 500000);
    book(c, 'Neues Dach (Handwerker)', -300000);
    playSeason(c);
    const { in: inc, out } = thisYear(c);
    nextSeason(c);
    expect(c.books).toHaveLength(1);
    expect(c.books[0]).toMatchObject({ s: 1, up: ['Erbe von Oma Erna', 500000], down: ['Neues Dach', 300000] });
    expect(Math.abs(c.books[0].in - inc)).toBeLessThan(inc * 0.5); // Prämien zum Saisonende kommen noch dazu
    expect(c.books[0].out).toBeGreaterThanOrEqual(Math.round(out));
    expect(thisYear(c)?.in ?? 0).toBeLessThan(inc); // die neue Saison beginnt bei null
  });

  it('höchstens dreißig Jahre, und angezeigt werden die letzten zehn, das jüngste zuerst', () => {
    const c = president(7);
    c.books = [];
    for (let s = 1; s <= 35; s++) {
      c.season = s;
      book(c, 'Spende', s);
      book(c, 'Farbe', -1);
    }
    expect(c.books).toHaveLength(BOOKS.years);
    expect(lastYears(c).map((y) => y.s)).toEqual([34, 33, 32, 31, 30, 29, 28, 27, 26, 25]);
  });

  it('hängt am Verein und übersteht Speichern und Laden', () => {
    expect(CLUB_KEYS).toEqual(expect.arrayContaining(['books', 'bookYear']));
    const c = president(7);
    playSeason(c);
    nextSeason(c);
    const copy = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(copy.books).toEqual(c.books);
  });

  it('die Kassenseite zeigt Jahr, größten Posten und Balken', () => {
    const c = president(7);
    c.books = [{ s: 1, in: 900, out: 400, up: ['Spende <b>', 500], down: ['Kabine', 300] }, { s: 2, in: 100, out: 250, up: null, down: ['Strafe', 200] }];
    const html = Clubhouse.prototype.booksBlock.call({ career: c });
    expect(html).toContain('am meisten kostete Strafe');
    expect(html).toContain('width:100%');
    expect(html).toMatch(/class="minus">-150/);
    expect(html).not.toContain('Spende <b>');
    expect(html).not.toMatch(/undefined|NaN|null/);
    expect(Clubhouse.prototype.booksBlock.call({ career: president(8) })).toContain('Der erste Abschluss');
  });

  it('Schalter aus: kein Zustand, keine Anzeige', () => {
    BOOKS.on = false;
    const c = president(7);
    playSeason(c);
    nextSeason(c);
    expect(c.books).toBeUndefined();
    expect(c.bookYear).toBeUndefined();
    expect(Clubhouse.prototype.booksBlock.call({ career: c })).toBe('');
    BOOKS.on = true;
  });
});
