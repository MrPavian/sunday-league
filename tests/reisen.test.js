import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, finishRound, finishWinterBreak, humanClub, humanFixture, prepareMatch, simulateSync, startWeek, winterRound } from '../src/career/career.js';
import { campCost, campDue, campOf, CAMPS, coachSays, fameOf, finishRound as campRound, goOnTour, holdCamp, nextSeason, overseas, REGIONS, SITES, sitesFor, TOUR, tourDue, tourEffect, tourOf, tourOffer } from '../src/career/camps.js';
import { CLUBLIFE_EVENTS } from '../src/career/clublife.js';
import { CLUB_KEYS, moveTo } from '../src/career/clubchange.js';
import { LEAGUES } from '../src/career/clubs.js';
import { facilities } from '../src/career/facilities.js';
import { friendlyGames, prepareFriendly, recordFriendly, tourGames } from '../src/career/friendlies.js';
import { licenseNeeds } from '../src/career/license.js';
import { isCoach } from '../src/career/personal.js';
import { known, styleNow } from '../src/career/playidea.js';
import { appointCoach, coachApplicants } from '../src/career/president.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { relationsAmong } from '../src/career/relations.js';
import { cupOf } from '../src/career/tournament.js';
import { tripOffered } from '../src/career/trip.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const page = (c, part) => {
  const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
  h.career = c;
  return h[part]();
};
const was = CAMPS.on;
beforeEach(() => { CAMPS.on = true; });
afterEach(() => { CAMPS.on = was; });

const career = (level, mode = 'coach', seed = 7) => {
  const c = createCareer({ seed, leagueSize: 20, coach: { first: 'Uwe', last: 'Brandt', age: 50, relation: 'single', profession: 'Elektriker', style: 'libero', children: [], mode } });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][2].id, level);
  c.cash = Math.max(c.cash, 50000);
  return c;
};
const winter = (level) => {
  const c = career(level);
  while (c.round < winterRound(c)) {
    for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 0 };
    finishRound(c);
  }
  c.cash = 50000;
  expect(c.week.breakWeek).toBe('winter');
  return c;
};

describe('Abschlussfahrt', () => {
  it('bis zur Regionalliga wie bisher, ab der 3. Liga nur nach einem Aufstieg, ohne Schalter überall', () => {
    for (const level of [1, 5, 9]) expect(tripOffered({ level }, false)).toBe(true);
    for (const level of [10, 12]) expect([tripOffered({ level }, false), tripOffered({ level }, true)]).toEqual([false, true]);
    CAMPS.on = false;
    expect(tripOffered({ level: 12 }, false)).toBe(true);
  });

  it('am Saisonende der Profiligen: Aufsteiger dürfen buchen, alle anderen nicht', () => {
    const end = (won) => {
      const c = career(11), me = humanClub(c).id; 
      for (const n of licenseNeeds(c, 12)) for (const id of n.fac ?? []) facilities(c).built[id] = c.season; // Zulassung erfüllt
      c.cash = 1e9;
      for (const r of c.fixtures) for (const f of r) f.result = { home: f.home === me === won ? 3 : 0, away: f.away === me === won ? 3 : 0 };
      c.round = c.fixtures.length;
      return page(c, 'seasonEnd');
    };
    expect(end(true)).toContain('data-action="trip"');
    expect(end(false)).not.toContain('data-action="trip"');
  });
});

describe('Trainingslager', () => {
  it('Orte je Liga: im Sommer See, Sportschule, Berge, im Winter Belek ab der Kreisliga A', () => {
    const at = (level, when) => sitesFor({ level }, when);
    expect(at(1, 'sommer')).toEqual(['see']);
    expect(at(5, 'sommer')).toEqual(['see', 'sportschule']);
    expect(at(8, 'sommer')).toEqual(['sportschule', 'berge']);
    expect(at(12, 'sommer')).toEqual(['sportschule', 'berge']);
    expect([at(3, 'winter'), at(4, 'winter'), at(12, 'winter')]).toEqual([[], ['belek'], ['belek']]);
  });

  it('ersetzt das alte Ereignis; ohne Schalter bleibt alles beim Alten', () => {
    const c = career(6);
    expect(CLUBLIFE_EVENTS.trainingslager.needs(c)).toBe(null);
    CAMPS.on = false;
    expect(CLUBLIFE_EVENTS.trainingslager.needs(c)).toEqual({});
    expect([campDue(c, 'sommer'), tourDue(career(12)), holdCamp(c, 'sportschule')]).toEqual([false, false, null]);
  });

  it('jedes sportliche Lager bringt Ausdauer, Eingespieltheit, Freundschaften und Stimmung; der Schwerpunkt entscheidet, wovon mehr; einmal je Sommer', () => {
    const run = (focus, site = 'berge') => {
      const c = career(8);
      c.tripShare = 1; // alle fahren mit
      humanClub(c).drill = { [styleNow(c)]: 0.4 };
      const squad = humanClub(c).squad.filter((i) => !isCoach(c, i)), rels = () => relationsAmong(c, squad).length, was = { rels: rels(), cash: c.cash, cost: campCost(c, site).club, mood: c.mood ?? 0 };
      const text = holdCamp(c, site, focus);
      expect(c.cash).toBe(was.cash - was.cost);
      expect(holdCamp(c, site, focus)).toBe(null);
      return { text, legs: Math.min(...squad.map((i) => c.players[i].legs ?? 0)), idea: known(c, styleNow(c)) - 0.4, rels: rels() - was.rels, mood: c.mood - was.mood };
    };
    const k = run('kondition'), s = run('spielidee'), t = run('team'), school = run('kondition', 'sportschule');
    for (const r of [k, s, t, school]) for (const x of ['legs', 'idea', 'rels', 'mood']) expect(r[x], x).toBeGreaterThan(0);
    expect([k.legs / s.legs, k.legs / t.legs, k.legs / school.legs].map((x) => +x.toFixed(2))).toEqual([2, 2, 1.5]);
    expect(s.idea / k.idea).toBeCloseTo(2, 1);
    expect([k.rels, t.rels]).toEqual([1, 3]);
    expect(t.mood).toBeGreaterThan(k.mood);
    expect(k.text).toContain('Ausdauer +15');
  });

  it('die Ausdauer wirkt im Spiel, lässt von Spieltag zu Spieltag nach und ist im Sommer weg; der See bringt sie nicht', () => {
    const c = career(12), lake = career(1);
    const stamina = () => new Map(prepareMatch(c, humanFixture(c), {}).match.players.map((x) => [x.poolIndex, x.attrs.stamina]));
    const squad = humanClub(c).squad.filter((i) => !isCoach(c, i)), still = () => { c.mood = 0; for (const i of squad) c.players[i].form = 0; }; // nur die Ausdauer aus dem Lager vergleichen
    still();
    const before = stamina();
    holdCamp(c, 'sportschule', 'spielidee');
    still();
    const after = stamina(), both = squad.filter((i) => before.get(i) < 0.9 && after.has(i)), idx = both[0], { legs } = c.players[idx];
    expect(legs).toBeCloseTo(0.05, 5);
    expect(both.length).toBeGreaterThan(3);
    for (const i of both) expect(after.get(i) - before.get(i)).toBeCloseTo(legs, 5);
    campRound(c);
    expect(c.players[idx].legs).toBeLessThan(legs);
    for (let i = 0; i < 40; i++) campRound(c);
    expect(c.players[idx].legs).toBe(undefined);
    holdCamp(lake, 'see');
    expect(Object.values(lake.players).some((r) => r.legs)).toBe(false);
  });

  it('Profis: Der Verein zahlt für alle und den Stab, Amateure zahlen ihren Teil und fahren nicht alle mit', () => {
    const pro = campCost(career(11), 'berge'), ama = campCost(career(8), 'berge');
    expect([pro.people, pro.club]).toEqual([pro.players, pro.per * (pro.players + pro.staff)]);
    expect(ama.people).toBeLessThan(ama.players);
    expect(ama.own).toBeGreaterThan(0);
  });

  it('im Winter nur in der Pause und statt des Hallenturniers; danach geht es normal weiter', () => {
    const c = winter(9), round = c.round;
    expect(campDue(c, 'winter')).toBe(true);
    expect(holdCamp(c, 'belek', 'kondition')).toContain('Sonne');
    expect([cupOf(c, 'halle').skipped ?? cupOf(c, 'halle').stage === 'done', campDue(c, 'winter'), campOf(c, 'winter').site]).toEqual([true, false, 'belek']);
    finishWinterBreak(c);
    expect([c.round, c.week.breakWeek ?? null]).toEqual([round, null]);
    expect(campDue(career(9), 'winter')).toBe(false);
  });

  it('als Präsident wählt der Trainer den Schwerpunkt', () => {
    const c = career(9, 'president');
    appointCoach(c, coachApplicants(c)[0]);
    c.mood = -0.5;
    holdCamp(c, 'berge', 'kondition');
    expect(campOf(c, 'sommer').focus).toBe('team');
  });
});

describe('Karten auf der Startseite', () => {
  it('Lager und Werbereise: Auswahl, danach Bericht und Spiele; ausgeschaltet nichts', () => {
    const c = career(12), low = career(2);
    expect(page(c, 'campCard')).toContain('data-value="berge"');
    expect(page(c, 'campCard')).toContain('data-action="lagerTour"');
    expect(page(low, 'campCard')).not.toContain('lagerTour');
    goOnTour(c, 'usa', 7);
    holdCamp(c, 'berge', 'team');
    expect(page(c, 'campCard').match(/data-action="onFriendly"/g).length).toBe(2);
    expect(page(c, 'friendlyCard')).not.toContain(tourGames(c)[0].name);
    expect(page(winter(9), 'breakCard')).toContain('data-value="belek"');
    CAMPS.on = false;
    expect([page(c, 'campCard'), page(c, 'campWinter')]).toEqual(['', '']);
  });
});

describe('Werbereise', () => {
  it('nur in der 1. Liga und nur vor dem ersten Spieltag', () => {
    expect([10, 11, 12].map((l) => tourDue(career(l)))).toEqual([false, false, true]);
    const c = career(12);
    c.round = 1;
    expect(tourDue(c)).toBe(false);
  });

  it('bei voller Bekanntheit rund 5 Mio. € in sieben und 10 Mio. € in zwölf Tagen, ohne Namen kaum mehr als der Zuschuss', () => {
    const c = career(12), star = { ...c, history: Array.from({ length: 6 }, () => ({ level: 12, pos: 1 })), pokale: { eu1: { season: c.season, kind: 'eu1' } }, camps: { done: {}, pop: { asien: 1 } } };
    expect(fameOf(star, 'asien')).toBeGreaterThan(0.95);
    expect(tourOffer(star, 'asien', 7).income / 1e6).toBeCloseTo(5, 0);
    expect(tourOffer(star, 'asien', 12).income / 1e6).toBeCloseTo(10, 0);
    expect(tourOffer(c, 'asien', 7).income).toBeLessThan(1500000);
    expect(tourOffer(c, 'asien', 7).income).toBeGreaterThan(TOUR.grant);
  });

  it('bringt Geld und Bekanntheit, kostet Kraft und Form; nach zwölf Tagen kein Sommerlager mehr', () => {
    const a = career(12), b = career(12), cash = a.cash;
    const t = goOnTour(a, 'asien', 7);
    expect(a.cash).toBe(cash + t.net);
    expect(a.players[humanClub(a).squad[1]].fitness).toBeLessThan(0.95);
    expect(fameOf(a, 'asien')).toBeGreaterThan(fameOf(b, 'asien'));
    expect([goOnTour(a, 'usa', 7), campDue(a, 'sommer')]).toEqual([null, true]);
    goOnTour(b, 'usa', 12);
    expect([campDue(b, 'sommer'), tourGames(b).length]).toEqual([false, 4]);
  });

  it('als Präsident sagt der Trainer vorher seine Meinung und ist danach unzufriedener', () => {
    const c = career(12, 'president');
    appointCoach(c, coachApplicants(c)[0]);
    const happy = c.hired.happy;
    expect(coachSays(c, 'usa', 7)).toContain('9 Stunden');
    goOnTour(c, 'usa', 7);
    expect(c.hired.happy).toBeLessThan(happy);
    expect(coachSays(career(12), 'usa', 7)).toBe(null);
  });

  it('Spiele im fremden Stadion, ohne Übungseffekt; was offen bleibt, bekommt ein Ergebnis', () => {
    const c = career(12);
    goOnTour(c, 'afrika', 7);
    const n = friendlyGames(c).findIndex((g) => g.tour), drill = known(c, styleNow(c));
    const p = prepareFriendly(c, n, { duration: 20 });
    expect([p.pitch.id, p.tour, p.pitch.name]).toEqual(['stadion', true, `${friendlyGames(c)[n].name} Stadium`]);
    simulateSync(p);
    recordFriendly(c, p);
    expect(friendlyGames(c)[n].result).toBeTruthy();
    expect(known(c, styleNow(c))).toBe(drill);
    c.round = 1;
    startWeek(c);
    expect(tourGames(c).every((g) => g.result)).toBe(true);
    expect(c.week.chat.some((m) => m.text.includes('Werbereise'))).toBe(true);
  });

  it('steigert Bekanntheit und Absatz: Fanartikel nach Übersee an jedem Spieltag, ohne neue Reise jedes Jahr weniger', () => {
    const c = career(12), plan = tourEffect(c, 'asien', 12);
    campRound(c);
    expect([overseas(c), c.camps]).toEqual([0, undefined]);
    const t = goOnTour(c, 'asien', 12), cash = c.cash;
    expect([t.fame, t.sold]).toEqual([plan.fame, plan.sold]);
    expect([t.fame[1] - t.fame[0] > 10, t.sold[0], t.sold[1] > 10000]).toEqual([true, 0, true]);
    campRound(c);
    expect(c.cash - cash).toBe(t.sold[1]);
    expect(page(c, 'campCard')).toContain(`von ${t.fame[0]} auf ${t.fame[1]} von 100`);
    nextSeason(c);
    expect([overseas(c) > 0, overseas(c) < t.sold[1]]).toEqual([true, true]);
    for (let i = 0; i < 12; i++) nextSeason(c);
    expect([c.camps.pop, overseas(c)]).toEqual([{}, 0]);
  });

  it('gehört zum Verein; Namen sind erfunden und kommen in den Ligen nicht vor', () => {
    expect(CLUB_KEYS).toContain('camps');
    const names = Object.values(REGIONS).flatMap((r) => r.clubs.map((x) => x[0]));
    expect(new Set(names).size).toBe(names.length);
    const own = new Set(Object.values(LEAGUES).flatMap((l) => l.clubs.map((x) => x.name)));
    for (const n of names) expect(own.has(n)).toBe(false);
    expect(Object.values(SITES).every((s) => s.name && s.text)).toBe(true);
    expect(tourOf(career(12))).toBe(null);
  });
});
