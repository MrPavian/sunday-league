import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { BALANCE, closeBook, facts, finishRound, nickname, NICKNAMES, tally, tenure } from '../src/career/balance.js';
import { createCareer, humanClub, nextSeason } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { FACILITIES, facilities } from '../src/career/facilities.js';
import { legacy, stepDown, succeed } from '../src/career/legacy.js';
import { appointCoach, coachApplicants } from '../src/career/president.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { officeCandidates, SUCCESSION } from '../src/career/succession.js';
import { WEAR } from '../src/career/wear.js';

// Vermächtnis (PM-16, ROADMAP 90 b): fünf Sätze und ein Name, alles aus dem Spielstand.
function club({ level = 4, seed = 9 } = {}) {
  const c = createCareer({ seed, coach: { first: 'Erika', last: 'Test', age: 52, relation: 'verheiratet', profession: 'Koch', style: 'libero', children: [{ name: 'Lena', age: 25, sex: 'w' }], mode: 'president' } });
  if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
  delete c.tenure; // jeder Test fängt mit eigenen Werten an
  return Object.assign(c, { level, cash: 10000 });
}
const big = Object.keys(FACILITIES).filter((id) => FACILITIES[id].weeks >= BALANCE.big);

describe('Vermächtnis', () => {
  const was = { ...BALANCE }, wear = WEAR.on, office = SUCCESSION.office;
  beforeAll(() => ((BALANCE.on = true), (WEAR.on = true), (SUCCESSION.office = true)));
  afterAll(() => (Object.assign(BALANCE, was), (WEAR.on = wear), (SUCCESSION.office = office)));

  it('jeder Satz stimmt mit dem Spielstand überein', () => {
    const c = club();
    tenure(c);
    for (const id of ['stadion', 'trainingshalle', 'kunstrasen']) facilities(c).built[id] = 2;
    facilities(c).built.duschen = 1;
    c.history = [{ season: 1, pos: 1, promoted: true }, { season: 2, pos: 4 }, { season: 3, pos: 2, promoted: true }];
    Object.assign(c, { season: 4, level: 6, cash: 51000 });
    c.tenure.kids = [1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = 0; i < 14; i++) tally(c, i < 11 ? 'kept' : 'broken');
    c.tenure.minus = 2;
    c.tenure.last = 0;
    const f = facts(c);
    expect(f).toMatchObject({ seasons: 4, from: 4, to: 6, titles: 1, ups: 2, downs: 0, built: 4, kids: 8, cash: 41000, minus: 2, kept: 11, broken: 3 });
    const b = closeBook(c, 'Erika Test');
    expect(b.lines).toEqual([
      'Übernommen in der Kreisliga A Kanalbezirk, übergeben in der Landesliga Staffel Kanal, dazwischen eine Meisterschaft.',
      '4 neue Bauten.',
      '8 Kinder aus der eigenen Jugend schafften den Sprung in die Erste.',
      '41.000 € mehr in der Kasse als am ersten Tag, 2 Jahre im Minus.',
      'Von 14 Versprechen 11 gehalten.',
    ]);
    expect(b.stays[0]).toBe('Am Eingang hängt jetzt ein Schild: „Trainingshalle Erika Test“.');
    expect(b.stays.at(-1)).toBe('Das Jugendturnier heißt jetzt „Test-Cup“.');
    expect(c.tenure).toBeUndefined(); // die Nächsten fangen bei null an
  });

  it('wer nach dem letzten Spieltag als Meister geht, nimmt den Titel mit', () => {
    const c = club();
    tenure(c);
    const me = humanClub(c).id;
    const play = (mine) => c.fixtures.flat().forEach((f) => (f.result = { home: f.home === me ? mine : f.away === me ? 3 - mine : 1, away: f.away === me ? mine : f.home === me ? 3 - mine : 1 }));
    play(3);
    expect(facts(c).titles).toBe(0); // die Saison läuft noch
    c.round = c.fixtures.length;
    expect(facts(c).titles).toBe(1);
    play(0);
    expect(facts(c).titles).toBe(0);
    play(3);
    stepDown(c);
    succeed(c, officeCandidates(c).find((x) => x.type === 'kind'), null, { office: true });
    const era = legacy(c).eras.at(-1);
    expect([era.titles, era.best]).toEqual([1, 1]); // Ära und Bilanz sagen dasselbe
    expect(era.book.lines[0]).toMatch(/dazwischen eine Meisterschaft\.$/);
  });

  it('als eigenes Kind zählt, wer in dieser Amtszeit zum ersten Mal spielt', () => {
    const c = club();
    tenure(c);
    const [neu, alt, bank] = humanClub(c).squad.filter((i) => i !== c.coach.idx);
    c.players[neu] = { ...c.players[neu], fromYouth: true, apps: 1 };
    c.players[alt] = { ...c.players[alt], fromYouth: true, apps: 5, total: { apps: 40, goals: 2 } };
    c.players[bank] = { ...c.players[bank], fromYouth: true, apps: 0 };
    finishRound(c);
    finishRound(c);
    expect(c.tenure.kids).toEqual([neu]);
  });

  it('laufende Karriere: Liga, Bauten und Kinder aus dem Spielstand, Geld ab heute', () => {
    const c = club({ level: 6 });
    c.history = [{ season: 1, pos: 1, promoted: true }, { season: 2, pos: 3 }];
    c.season = 8;
    facilities(c).built = { duschen: 3 };
    expect(tenure(c)).toMatchObject({ late: 8, level: 5, built: [] });
    c.cash += 500;
    expect(closeBook(c, 'Erika Test').lines[3]).toMatch(/^500 € mehr in der Kasse als im Jahr \d{4}\.$/);
  });

  it('mindestens zehn verschiedene Namen, keiner davon zufällig', () => {
    const base = { seasons: 9, from: 5, to: 5, titles: 0, ups: 0, downs: 0, built: 0, big: [], redone: 0, ruins: [], kids: 0, cash: 10, minus: 1, kept: 0, broken: 0, sacked: 0 };
    const of = (x) => nickname({ ...base, ...x }).id;
    expect(of({})).toBe('still');
    const all = [of({ seasons: 30 }), of({ to: 9 }), of({ to: 2 }), of({ ups: 3, downs: 3 }), of({ titles: 6 }), of({ big: big.slice(0, 6) }), of({ ruins: ['a', 'b', 'c'] }), of({ kids: 15 }), of({ minus: 0 }),
      of({ cash: -5000, minus: 7 }), of({ kept: 12 }), of({ kept: 1, broken: 9 }), of({ sacked: 6 }), of({ seasons: 1 })];
    expect(all).toEqual(NICKNAMES.map((n) => n.id));
  });

  it('bei der Amtsübergabe steht die Bilanz in der Ära, die Zählung beginnt neu', () => {
    const c = club();
    tenure(c);
    c.round = c.fixtures.length;
    stepDown(c);
    succeed(c, officeCandidates(c).find((x) => x.type === 'kind'), null, { office: true });
    expect(legacy(c).eras.at(-1).book.lines).toHaveLength(5);
    nextSeason(c);
    expect(c.tenure).toMatchObject({ s: c.season });
    expect(c.tenure.late).toBeUndefined();
  });

  it('abgewählt: Das Bild hängt trotzdem, etwas schief', () => {
    const c = club();
    tenure(c);
    expect(moveTo(c, ensureLeagues(c)[c.level][1].id, c.level, 'vote')).toBe(true);
    expect(c.pastClubs.at(-1).book.stays.at(-1)).toMatch(/schief/);
    const level = 10; // die Grundausstattung des neuen Vereins hat niemand in dieser Amtszeit gebaut
    expect(moveTo(c, ensureLeagues(c)[level][1].id, level, 'vote')).toBe(true);
    expect(Object.keys(facilities(c).built).length).toBeGreaterThan(4);
    expect(facts(c)).toMatchObject({ built: 0, cash: 0, from: level, to: level });
  });

  it('Wechsel im Sommer: Die neue Saison zählt nicht mehr mit, und ohne gespielte Saison gibt es keine Bilanz', () => {
    const c = club();
    const sommer = () => { tenure(c); expect(moveTo(c, ensureLeagues(c)[c.level][1].id, c.level)).toBe(true); return c.pastClubs.at(-1); };
    expect(sommer().book).toBeUndefined();
    c.round = c.fixtures.length;
    nextSeason(c);
    expect(sommer().book).toMatchObject({ from: c.season - 1, to: c.season - 1 });
  });

  it('Schalter aus: kein Zustand, Ära wie bisher', () => {
    BALANCE.on = false;
    const c = club();
    c.round = c.fixtures.length;
    stepDown(c);
    succeed(c, officeCandidates(c).find((x) => x.type === 'kind'), null, { office: true });
    nextSeason(c);
    expect(c.tenure).toBeUndefined();
    expect(legacy(c).eras.at(-1).book).toBeUndefined();
    BALANCE.on = true;
  });
});
