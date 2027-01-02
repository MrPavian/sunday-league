import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCareer } from '../src/career/career.js';
import { CLUB_KEYS } from '../src/career/clubchange.js';
import { clubLife } from '../src/career/clublife.js';
import { members, SWING } from '../src/career/etat.js';
import { nextSeason, swingText } from '../src/career/members.js';
import { facilities } from '../src/career/facilities.js';

// Mitglieder kommen und gehen (PM-12, ROADMAP 90 b).
function club(level = 5) {
  const c = createCareer({ seed: 9, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
  Object.assign(c, { level, season: 4, mood: 0 });
  return c;
}
const summers = (c, n, summary = {}) => { for (let k = 0; k < n; k++) (c.season++, nextSeason(c, summary)); return members(c); };

describe('Mitglieder kommen und gehen', () => {
  const was = { ...SWING };
  beforeAll(() => Object.assign(SWING, { on: true }));
  afterAll(() => Object.assign(SWING, was));

  it('ohne Besonderes bleibt die Zahl beim Wert der Liga', () => {
    const c = club();
    expect(members(c)).toBe(335);
    expect(summers(c, 5)).toBe(335);
    expect(swingText(c)).toBe('');
  });

  it('günstiger Beitrag und Angebote für Kinder ziehen an, hoher Beitrag vertreibt, nie mehr als 30 % Abstand', () => {
    const good = club();
    clubLife(good).fee = -1;
    for (const id of ['trainingsplatz', 'jugendhaus', 'schulkoop', 'kunstrasen']) facilities(good).built[id] = 1;
    const first = summers(good, 1);
    expect(first).toBeGreaterThan(335);
    expect(swingText(good)).toMatch(/^seit dem Sommer \d+ mehr, Gründe: /);
    expect(summers(good, 12)).toBeGreaterThan(first);
    good.mood = 1;
    expect(summers(good, 12, { promoted: true })).toBeLessThanOrEqual(Math.round(335 * 1.3));
    const bad = club();
    clubLife(bad).fee = 1;
    expect(summers(bad, 1)).toBeLessThan(335);
    expect(swingText(bad)).toMatch(/weniger, Gründe: der hohe Beitrag$/);
    bad.mood = -1;
    clubLife(bad).neighbors = -3;
    expect(summers(bad, 12, { relegated: true })).toBeGreaterThanOrEqual(Math.round(335 * 0.7));
  });

  it('ein Aufstieg wirkt nach und verblasst wieder', () => {
    const c = club();
    const up = summers(c, 1, { promoted: true });
    expect(up).toBeGreaterThan(335);
    expect(summers(c, 6)).toBeLessThan(up);
  });

  it('hängt am Verein; Freizeitliga und Profiligen haben keine Vereinszahl', () => {
    expect(CLUB_KEYS).toEqual(expect.arrayContaining(['pull', 'pullNews']));
    for (const level of [1, 9, 12]) expect(summers(club(level), 2, { promoted: true }), `Liga ${level}`).toBe(0);
    const c = club();
    c.coach.clubSince = c.season + 1;
    summers(c, 1, { promoted: true });
    expect(c.pull).toBeUndefined();
  });

  it('Schalter aus: die Zahl wie bisher, kein Zustand', () => {
    SWING.on = false;
    const c = club();
    clubLife(c).fee = 1;
    expect(summers(c, 3, { promoted: true })).toBe(335);
    expect(c.pull).toBeUndefined();
    c.pull = 0.8; // ein Stand, in dem es schon an war
    expect(members(c)).toBe(335);
    SWING.on = true;
  });
});
