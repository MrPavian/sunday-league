import { describe, expect, it } from 'vitest';
import { createCareer, humanClub, playerOf } from '../src/career/career.js';
import { weeklyMood } from '../src/career/events.js';
import { buildCost, sponsorMul } from '../src/career/facilities.js';
import { youthFactor } from '../src/career/bridge.js';
import { coachPerk } from '../src/career/personal.js';
import { CLUB_PERKS, clubPerk, jobPerk } from '../src/data/jobs.js';
import { JOB_EN, JOBS_V3, NAME_EDITION, NAME_EDITION_EN, NAME_EDITIONS, PROFESSIONS } from '../src/data/names.js';

const start = (profession, mode = 'coachOnly') => createCareer({ seed: 11, coach: { first: 'Toni', last: 'Test', age: 40, style: 'spielmacher', relation: 'single', children: [], profession, mode } });

describe('Berufe', () => {
  it('neue Berufe sind in der Liste, übersetzt und nicht doppelt; ältere Auflagen behalten ihre Liste', () => {
    for (const job of ['Ergotherapeut', 'Sozialarbeiter', 'Hausarzt', 'Architekt', 'Gastwirt']) expect(PROFESSIONS, job).toContain(job);
    expect(new Set(PROFESSIONS).size).toBe(PROFESSIONS.length);
    for (const job of PROFESSIONS) expect(JOB_EN[job], job).toBeTruthy();
    expect(NAME_EDITIONS[9].jobs).toBe(JOBS_V3);
    expect(NAME_EDITIONS[NAME_EDITION].jobs).toBe(PROFESSIONS);
    expect(NAME_EDITIONS[NAME_EDITION_EN].jobs).toBe(PROFESSIONS);
    expect(JOBS_V3).not.toContain('Ergotherapeut');
  });
  it('jede Vereins-Wirkung hat einen Text, frei eingetippte Formen zählen mit', () => {
    for (const job of PROFESSIONS) if (clubPerk(job)) expect(CLUB_PERKS[clubPerk(job)].label, job).toBeTruthy();
    expect(clubPerk('Ergotherapeutin')).toBe('heilung');
    expect(clubPerk(' sozialarbeiterin ')).toBe('stimmung');
    expect(clubPerk('Bankkauffrau')).toBe('sponsoren');
    expect(jobPerk('Ergotherapeutin')?.medic).toBe(true);
    expect(clubPerk('Angestellter')).toBe(null);
    expect(clubPerk('')).toBe(null);
  });
  it('der eigene Beruf hilft dem Verein, auch als Trainer oder Präsident', () => {
    const none = start('Angestellter');
    expect(coachPerk(none)).toBe(null);
    for (const mode of ['player', 'coachOnly', 'president']) expect(coachPerk(start('Ergotherapeut', mode)), mode).toBe('heilung');
    expect(sponsorMul(start('Vertriebler')) / sponsorMul(none)).toBeCloseTo(1.03, 6);
    const kunst = buildCost(none, 'kunstrasen');
    expect(buildCost(start('Elektriker'), 'kunstrasen')).toBe(Math.round(kunst * 0.95));
    const idx = humanClub(none).squad[0];
    expect(youthFactor(start('Sportlehrer'), idx, 10) - youthFactor(none, idx, 10)).toBeCloseTo(0.05, 6);
    const social = start('Sozialarbeiter');
    none.mood = social.mood = 0;
    for (const c of [none, social]) for (const i of humanClub(c).squad) playerOf(c, i).traits = playerOf(c, i).traits.filter((t) => t !== 'teamchemie');
    weeklyMood(none), weeklyMood(social);
    expect(social.mood - none.mood).toBeCloseTo(0.02, 6);
  });
  it('ein Sozialarbeiter im Kader hebt die Stimmung wie ein Teamchemie-Typ, auf dem Platz ändert sein Beruf nichts', () => {
    const c = start('Angestellter');
    const squad = humanClub(c).squad.filter((i) => i !== c.coach.idx);
    for (const i of squad) Object.assign(playerOf(c, i), { profession: 'Angestellter', traits: [] });
    c.mood = 0;
    weeklyMood(c);
    expect(c.mood).toBe(0);
    playerOf(c, squad[0]).profession = 'Sozialarbeiter';
    weeklyMood(c);
    expect(c.mood).toBeCloseTo(0.02, 6);
    expect(jobPerk('Sozialarbeiter')).not.toHaveProperty('team');
    expect(jobPerk('Sozialarbeiter')).not.toHaveProperty('attrs');
  });
  it('ohne selbst angelegte Figur (alte Spielstände) ändert sich nichts', () => {
    expect(coachPerk(createCareer({ seed: 11 }))).toBe(null);
  });
});
