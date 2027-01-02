import { afterEach, describe, expect, it } from 'vitest';
import { createCareer, startWeek } from '../src/career/career.js';
import { assemblyDue, holdAssembly } from '../src/career/assembly.js';
import { moveTo } from '../src/career/clubchange.js';
import { DESK } from '../src/career/desk.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { appointCoach, coachApplicants, fireCoach } from '../src/career/president.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

// Seite „Du“ des Präsidenten in drei Unterseiten (clubhouse/desk.js mePages, ROADMAP 90 b)
const was = { ...DESK };
afterEach(() => Object.assign(DESK, was));
const president = (seed, level = 1) => {
  const c = createCareer({ seed, leagueSize: 20, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][2].id, level);
  if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
  return c;
};
const house = (c) => Object.assign(Object.create(Clubhouse.prototype), { career: c, h: {} });
const page = (html, id) => html.split(`<div data-page="${id}"`)[1].split('<div data-page="')[0];
const buttons = (html) => new Set([...html.matchAll(/data-action="(\w+)" data-value="([^"]*)"/g)].map((m) => `${m[1]} ${m[2]}`));

describe('Seite „Du“ in Unterseiten', () => {
  it('zeigt genau eine von drei Unterseiten, zuerst „Diese Woche“', () => {
    const h = house(president(3, 6));
    const open = (html) => [...html.matchAll(/<div data-page="(\w+)"( hidden)?>/g)].filter((m) => !m[2]).map((m) => m[1]);
    expect(h.tab_me().match(/data-page="/g)).toHaveLength(3);
    expect(open(h.tab_me())).toEqual(['week']);
    for (const id of ['long', 'self']) {
      h.mePage = id;
      expect(open(h.tab_me())).toEqual([id]);
      expect(h.tab_me()).toContain(`aria-selected="true" data-action="mePage" data-value="${id}"`);
    }
  });

  it('kein Knopf der langen Seite geht verloren, bis auf die beiden Abkürzungen zur Kasse', () => {
    for (const [seed, level, prep] of [[4, 1, () => {}], [5, 6, (c) => holdAssembly(c, { oath: 'kasse', vize: 'kennt' })], [6, 9, (c) => fireCoach(c)]]) {
      const c = president(seed, level);
      startWeek(c);
      prep(c);
      const split = house(c).tab_me();
      DESK.pages = false;
      const long = house(c).tab_me();
      DESK.pages = true;
      expect(long).not.toContain('data-page');
      const lost = [...buttons(long)].filter((b) => !buttons(split).has(b) && !['clubSub anlage', 'tab cash'].includes(b));
      expect(lost).toEqual([]);
      for (const html of [split, long]) expect(html).not.toMatch(/undefined|NaN|\[object/);
    }
  });

  it('jede Karte steht dort, wo man sie sucht; die Versammlung zählt am Reiter „Langfristig“', () => {
    const c = president(7, 6);
    startWeek(c);
    const h = house(c);
    const html = h.tab_me();
    for (const [id, cards] of [['week', ['situation', 'desk', 'coach-talk']], ['long', ['assembly', 'trust', 'budget', 'experts', 'rhythm']], ['self', ['privat', 'difficulty']]]) {
      for (const card of cards) expect(page(html, id), card).toContain(`data-testid="${card}"`);
    }
    expect(assemblyDue(c)).toBe(true);
    const count = (id) => Number(h.tab_me().split(`data-value="${id}">`)[1].match(/^[^<]*(?:<span class="ui-badge">(\d+))?/)[1] ?? 0);
    expect(count('long')).toBe(1);
    expect(count('week')).toBe(h.deskCount() - 1);
    holdAssembly(c, {});
    expect(count('long')).toBe(0);
    expect(count('week')).toBe(h.deskCount());
  });

  it('ohne Trainer steht die Suche unter „Diese Woche“', () => {
    const c = president(8, 6);
    expect(page(house(c).tab_me(), 'long')).toContain('data-action="fireCoach"');
    fireCoach(c);
    const html = house(c).tab_me();
    expect(page(html, 'week')).toContain('data-action="hireCoach"');
    expect(page(html, 'long')).not.toContain('office-coach');
  });

  it('ein Sprung blättert zur Unterseite, auf der das Ziel steht, und klappt es auf', () => {
    const c = president(9, 6);
    const h = house(c);
    const jumps = [];
    const target = (id) => ({ closest: () => (h.mePage === id ? null : { dataset: { page: id } }), matches: () => true, scrollIntoView() { jumps.push([h.mePage, this.open]); } });
    h.mePage = 'week';
    h.partFocus = 'experts';
    h.root = { querySelector: (sel) => (sel.startsWith('[data-part="experts"]') ? target('long') : null) };
    h.render = function render() { this.jump(); };
    h.render();
    expect(jumps).toEqual([['long', true]]);
    expect(h.partFocus).toBe(null);
  });

  it('wer als Trainer arbeitet, sieht die Seite wie bisher; Ansehen verändert nichts', () => {
    const c = createCareer({ seed: 10, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'coachOnly' } });
    expect(house(c).tab_me()).not.toContain('data-page');
    const p = president(11);
    house(p).tab_me();
    const before = JSON.stringify(p);
    house(p).tab_me();
    expect(JSON.stringify(p) === before).toBe(true); // zweimal ansehen ändert nichts
  });
});
