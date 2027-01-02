// Nachfolge im Präsidium (ROADMAP 90 b, PM-01, src/career/succession.js): Präsident folgt auf Präsident, der Trainer bleibt.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assembly } from '../src/career/assembly.js';
import { createCareer, humanClub, migrateCareer, nextSeason, playerOf } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { deskOn } from '../src/career/desk.js';
import { MATTERS } from '../src/career/deskmatters.js';
import { build, facilities } from '../src/career/facilities.js';
import { planOf, startPlan } from '../src/career/futureplan.js';
import { legacy, stepDown, succeed, successionCandidates } from '../src/career/legacy.js';
import { coachName, isPresident } from '../src/career/personal.js';
import { appointCoach, coachApplicants } from '../src/career/president.js';
import { board } from '../src/career/pressure.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { inheritance, officeCandidates, officeChoice, predecessor, SUCCESSION } from '../src/career/succession.js';

beforeEach(() => (SUCCESSION.office = true));
const was = SUCCESSION.office;
afterEach(() => (SUCCESSION.office = was));

const person = (age, extra = {}) => ({ first: 'Uwe', last: 'Brandt', age, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [{ name: 'Lena', age: 25, sex: 'w' }, { name: 'Tom', age: 9, sex: 'm' }], mode: 'president', ...extra });
function president(seed, age = 60, extra = {}) {
  const c = createCareer({ seed, coach: person(age, extra) });
  c.cash = 5000;
  expect(appointCoach(c, coachApplicants(c)[0]).ok).toBe(true);
  return c;
}
const summer = (c) => ((c.round = c.fixtures.length), stepDown(c));
const skip = (c) => ((c.round = c.fixtures.length), nextSeason(c), (c.cash = Math.max(c.cash, 5000)), c.hired || appointCoach(c, coachApplicants(c)[0]));
const reload = (c) => migrateCareer(JSON.parse(JSON.stringify(c)));

describe('Nachfolge im Präsidium', () => {
  it('ein Kind übernimmt: Trainer, Bau, Plan und Versprechen laufen weiter, die Ära steht in der Reihe', () => {
    const c = president(501);
    c.level = 2; // Platz vorhanden
    startPlan(c, 'dorf', 5);
    assembly(c).oath = { id: 'kasse', season: c.season, base: 0, kept: null };
    facilities(c).building = { id: 'grill', weeks: 3, mode: 'handwerker' };
    c.coach.clubSince = 1;
    const hired = c.hired;
    hired.happy = 90;
    board(c).trust = 90;
    summer(c);
    expect(officeChoice(c)).toBe(true);
    expect(inheritance(c)).toHaveLength(3);
    const lena = officeCandidates(c).find((x) => x.type === 'kind');
    succeed(c, lena, null, { office: true });
    expect(isPresident(c)).toBe(true);
    expect(coachName(c)).toBe('Lena Brandt');
    expect(c.hired).toBe(hired);
    expect(hired.happy).toBe(70); // halb zur Mitte
    expect(c.coach).toMatchObject({ bornPresident: true, presidentSince: c.season + 1, mode: 'coachOnly', clubSince: 1 });
    expect(humanClub(c).squad).not.toContain(c.coach.idx);
    expect(planOf(c)).toBeTruthy();
    expect(facilities(c).building.id).toBe('grill');
    expect(assembly(c).oath.id).toBe('kasse');
    expect(legacy(c).eras.at(-1)).toMatchObject({ name: 'Uwe Brandt', office: 'president', how: 'kind', successor: 'Lena Brandt' });
    expect(legacy(c).notes.join(' ')).toMatch(/an der Spitze.*Übergabemappe/);
    const before = c.season;
    nextSeason(c);
    expect(c.season).toBe(before + 1);
    expect(deskOn(c, 'matters')).toBe(true);
  });

  it('höchstens vier Namen und immer jemand Neues; Vize und Jugendleitung bekommen eine Figur, ihr Amt wird frei', () => {
    for (const type of ['vize', 'jugend']) {
      const c = president(502);
      assembly(c).offices = { vize: { name: 'Karin Vogt', kind: 'kennt', since: 1, until: 3 }, jugend: { name: 'Ömer Aslan', kind: 'herz', since: 1, until: 3 } };
      summer(c);
      const list = officeCandidates(c);
      expect(list.length).toBeLessThanOrEqual(5);
      expect(list.at(-1).type).toBe('neu');
      const cand = list.find((x) => x.type === type);
      expect(cand.age).toBe(officeCandidates(c).find((x) => x.type === type).age);
      succeed(c, cand, null, { office: true });
      expect(coachName(c)).toBe(cand.name);
      expect(playerOf(c, c.coach.idx).age).toBe(cand.age);
      expect(assembly(c).offices[type]).toBeUndefined();
      expect(Object.keys(assembly(c).offices)).toHaveLength(1);
    }
  });

  it('wer noch spielt, hört dafür auf; jemand Neues kommt direkt ins Präsidium, auch mit 30', () => {
    const c = president(503, 60, { children: [] });
    summer(c);
    const cap = officeCandidates(c).find((x) => x.type === 'kapitaen');
    expect(humanClub(c).squad).toContain(cap.idx);
    succeed(c, cap, null, { office: true });
    expect(humanClub(c).squad).not.toContain(cap.idx);
    nextSeason(c);
    summer(c);
    const n = humanClub(c).squad.length;
    succeed(c, { type: 'neu', name: 'Eda Kurt' }, person(30, { first: 'Eda', last: 'Kurt', children: [] }), { office: true });
    expect(coachName(c)).toBe('Eda Kurt');
    expect(isPresident(c)).toBe(true);
    expect(humanClub(c).squad).toHaveLength(n);
    expect(legacy(c).eras).toHaveLength(2);
  });

  it('„Jemand übernimmt die Mannschaft“ bleibt wie bisher: Nachfolger an der Linie, der Trainer geht', () => {
    const c = president(504);
    summer(c);
    succeed(c, successionCandidates(c).find((x) => x.type === 'kind'));
    expect(isPresident(c)).toBe(false);
    expect(c.hired).toBe(null);
  });

  it('ohne Entscheidung: mit 80 übergibt die Familie das Amt, drei Präsidenten nacheinander, mit Speichern und Laden', () => {
    let c = president(505, 69);
    for (let s = 0; s < 70 && legacy(c).eras.length < 2; s++) {
      skip(c);
      c = reload(c);
      expect(isPresident(c)).toBe(true);
      expect(playerOf(c, c.coach.idx).age).toBeLessThanOrEqual(81);
    }
    const { eras } = legacy(c);
    expect(eras.map((e) => e.office)).toEqual(['president', 'president']);
    expect(eras[1].from).toBe(eras[0].to + 1);
    expect(eras[1].name).toBe(eras[0].successor);
  });

  it('wer die Nachfolge angetreten hat, bleibt auch bei einem neuen Verein im Präsidium', () => {
    const c = president(506);
    summer(c);
    succeed(c, officeCandidates(c)[0], null, { office: true });
    nextSeason(c);
    moveTo(c, ensureLeagues(c)[3][2].id, 3);
    expect(isPresident(c)).toBe(true);
    expect(c.hired).toBeFalsy();
  });

  it('der alte Präsident kommt zu Besuch, aber nur nach einer Übergabe und nicht ewig', () => {
    const m = MATTERS.ehrenpraesident;
    const c = president(507);
    expect(m.needs(c)).toBeNull();
    summer(c);
    succeed(c, officeCandidates(c)[0], null, { office: true });
    nextSeason(c);
    expect(m.needs(c)).toEqual({ name: 'Uwe Brandt' });
    for (const o of m.options) expect(typeof o.run(c, m.needs(c), { next: () => 0.5, chance: () => true, pick: (x) => x[0], range: (a) => a, int: (a) => a })).toBe('string');
    c.season += 40;
    expect(predecessor(c)).toBeNull();
  });
});

describe('Nachfolge im Präsidium: Schalter', () => {
  it('aus: wie bisher, der Nachfolger steht an der Linie', () => {
    SUCCESSION.office = false;
    const c = president(508);
    skip(c); // im Jahr einer Einstellung fragt niemand nach dem Aufhören (appointCoach setzt legacy.decided)
    c.coach.flags.forceEnd = true;
    skip(c);
    expect(officeChoice(c)).toBe(false);
    expect(isPresident(c)).toBe(false);
  });

  it('Trainerkarrieren sind mit und ohne Schalter gleich', () => {
    const run = (on) => {
      SUCCESSION.office = on;
      const c = createCareer({ seed: 509, coach: person(77, { mode: 'coachOnly' }) });
      for (let s = 0; s < 6; s++) {
        c.round = c.fixtures.length;
        nextSeason(c);
      }
      expect(legacy(c).eras.length).toBeGreaterThan(0);
      return JSON.stringify(c);
    };
    expect(run(true)).toBe(run(false));
  });
});
