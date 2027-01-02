// Frischer Schreibtisch (PM-10, desk.js DESK.fresh): Ein Anliegen ruht eine ganze Saison, der Vorrat reicht über die Spieltage, und wer
// wiederkommt, erinnert an das letzte Mal.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, finishRound, migrateCareer, nextSeason, seasonOver } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { again, DESK, desk, nowOf, settle, startWeek } from '../src/career/desk.js';
import { MATTERS } from '../src/career/deskmatters.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const was = DESK.fresh;
beforeEach(() => (DESK.fresh = true));
afterEach(() => (DESK.fresh = was));

const president = (seed, level = 1) => {
  const c = createCareer({ seed, leagueSize: 20, coach: { first: 'Kim', last: 'Brandt', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', mode: 'president' } });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][2].id, level);
  return c;
};
const playRound = (c) => {
  for (const f of currentFixtures(c)) f.result = { home: 1, away: 1, goals: [] };
  finishRound(c);
};
// Zwei Saisons nur am Schreibtisch: liefert je Saison die gezogenen Anliegen (ohne Geschichten) und die leeren Wochen.
function seasons(c, n) {
  const out = [];
  const rounds = c.fixtures.length;
  for (let s = 0; s < n; s++) {
    const drawn = [];
    let empty = 0;
    for (let r = 0; r < rounds; r++) {
      Object.assign(c, { round: r, season: (c.season ?? 1) + (r === 0 && s ? 1 : 0) });
      startWeek(c);
      const plain = desk(c).items.filter((it) => MATTERS[it.id].part !== 'stories');
      drawn.push(...plain.map((it) => it.id));
      if (!desk(c).items.length) empty++;
    }
    out.push({ drawn, empty, rounds });
  }
  return out;
}

describe('Frischer Schreibtisch', () => {
  it('kein Anliegen zweimal in einer Saison, in allen Ligen', () => {
    for (let level = 1; level <= 12; level++) {
      const c = president(30 + level, level);
      for (const s of seasons(c, 2)) {
        expect(new Set(s.drawn).size, `Liga ${level}`).toBe(s.drawn.length);
        expect(s.drawn.length, `Liga ${level}`).toBeGreaterThan(s.rounds * 0.5); // der Vorrat reicht für mehr als jede zweite Woche
      }
    }
  });

  it('der Vorrat verteilt sich: In der letzten Hälfte der Saison liegt noch fast so viel wie in der ersten', () => {
    let early = 0;
    let late = 0;
    for (let k = 0; k < 12; k++) {
      const c = president(50 + k, 2 + (k % 11));
      const half = c.fixtures.length / 2;
      for (let r = 0; r < c.fixtures.length; r++) {
        c.round = r;
        startWeek(c);
        const n = desk(c).items.filter((it) => MATTERS[it.id].part !== 'stories').length;
        if (r < half) early += n;
        else late += n;
      }
    }
    expect(late).toBeGreaterThan(early * 0.6);
    expect(late).toBeLessThan(early * 1.5);
  });

  it('ausgeschaltet kommt nichts aus dem neuen Vorrat und nichts ins Gedächtnis', () => {
    DESK.fresh = false;
    const c = president(3, 9);
    for (let k = 0; k < 20; k++) {
      c.round = k;
      startWeek(c);
      expect(desk(c).items.every((it) => MATTERS[it.id].part !== 'fresh' && !it.past)).toBe(true);
    }
    expect(desk(c).past).toBeUndefined();
  });

  it('wer wiederkommt, erinnert an Wahl und Ausgang; Geld allein macht keinen schlechten Ausgang', () => {
    const c = president(5, 3);
    c.cash = 1e6;
    desk(c).items = [{ id: 'spind', ctx: {}, choice: null, text: null }];
    settle(c, 0, 2); // neue Spinde: kostet, wirkt gut
    const year = c.season;
    expect(desk(c).past.spind).toEqual([year, 2, 1]);
    c.season = year + 4;
    const it1 = { id: 'spind', ctx: {}, choice: null, text: null, past: desk(c).past.spind };
    expect(again(c, it1)).toMatch(/Vor 4 Saisons hast du dich dafür entschieden: „Neue Spinde für alle“\. Das ging gut\.$/);
    desk(c).items = [it1];
    const html = Object.assign(new Clubhouse({ addEventListener() {} }, { onChange() {} }), { career: c }).deskItems();
    expect(html).toContain('data-testid="again"');
    expect(html.match(/wie beim letzten Mal/g)).toHaveLength(1);
  });

  it('Liegengebliebenes wird auch so erinnert, und nach einem Wechsel im Amt war es der Vorgänger', () => {
    const c = president(6, 3);
    desk(c).items = [{ id: 'spind', ctx: {}, choice: null, text: null }];
    c.round = 1;
    startWeek(c);
    const [year, choice] = desk(c).past.spind;
    expect(choice).toBe(-1);
    c.season = year + 1;
    expect(again(c, { id: 'spind', past: desk(c).past.spind })).toContain('Letzte Saison blieb es liegen.');
    c.legacy = { ...(c.legacy ?? {}), eras: [{ name: 'Erika Muster', office: 'president', from: 1, to: year }] };
    expect(again(c, { id: 'spind', past: [year, 1, -1] })).toMatch(/hat sich Erika Muster dafür entschieden: .* Das ging schief\.$/);
  });

  it('beim neuen Verein kommt nicht gleich wieder, was diese Saison schon auf dem Tisch lag; Gekauftes bleibt zurück', () => {
    const c = president(7, 5);
    desk(c).seen = { spind: nowOf(c) - 3, maeher: (c.season + 4) * 100 };
    moveTo(c, ensureLeagues(c)[5][4].id, 5);
    expect(desk(c).seen.spind).toBeLessThanOrEqual(nowOf(c));
    expect(desk(c).seen.maeher).toBeLessThanOrEqual(nowOf(c));
    expect(desk(c).past).toBeUndefined();
  });

  it('ein Spielstand mit Gedächtnis lässt sich speichern, laden und weiterspielen', () => {
    let c = president(8, 2);
    for (let k = 0; k < 6; k++) {
      if (desk(c).items.length) settle(c, 0, 1);
      playRound(c);
    }
    c = migrateCareer(JSON.parse(JSON.stringify(c))) ?? c;
    while (!seasonOver(c)) playRound(c);
    nextSeason(c);
    expect(Object.keys(desk(c).past).length).toBeGreaterThan(3);
    playRound(c);
    expect(c.round).toBe(1);
  });
});
