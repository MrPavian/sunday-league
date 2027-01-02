// Echte Wahlen (PM-06, election.js), ROADMAP 90 b.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assembly, ASSEMBLY, candidates, holdAssembly } from '../src/career/assembly.js';
import { memberOf } from '../src/career/cabinet.js';
import { createCareer, humanClub, migrateCareer, playerOf, releasePlayer } from '../src/career/career.js';
import { moveTo, takeOver } from '../src/career/clubchange.js';
import { DESK, desk, eveningsLeft } from '../src/career/desk.js';
import { aftermath, campaign, campaigning, campaignLeft, campaignStep, CAMPS, camps, election, ELECTION, electionDue, finishRound, forecast, grievances, holdElection, nextSeason, PLEDGES, rivalOf, settleRival, startWeek } from '../src/career/election.js';
import { board, finishRound as pressureEnd, firedState, TRUST } from '../src/career/pressure.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { situation } from '../src/career/situation.js';
import { BAN_SEASONS } from '../src/career/sponsors.js';
import { standing } from '../src/career/standing.js';

const COACH = { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' };
// Präsident in der Saison der Wahl, vor dem ersten Spieltag.
const president = ({ seed = 4, level = 6, season = 4 } = {}) => {
  const c = createCareer({ seed, leagueSize: 20, coach: COACH });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][3].id, level);
  Object.assign(c, { season, election: { next: season } });
  Object.assign(c.coach, { clubSince: 1, presidentSince: 1 });
  return c;
};
const broken = (c) => (election(c).broken = [{ season: c.season - 1, camp: 'fans', text: 'Diese Saison wird gebaut' }]);
const was = { cabinet: DESK.cabinet, standing: DESK.standing, election: DESK.election };
beforeEach(() => Object.assign(DESK, { cabinet: true, standing: true, election: true }));
afterEach(() => Object.assign(DESK, was));

describe('Wer antritt', () => {
  it('ohne Anlass tritt niemand an, dann reicht ein Handzeichen', () => {
    const c = president();
    startWeek(c);
    expect(rivalOf(c)).toBeNull();
    const r = holdAssembly(c, {});
    expect(r.lines[0]).toContain('Handzeichen');
    expect(election(c)).toMatchObject({ next: c.season + ELECTION.every, result: { won: true } });
    expect(campaigning(c)).toBe(false);
  });
  it('jeder Anlass bringt jemanden mit eigenem Grund, der schwerste zuerst', () => {
    const c = president();
    expect(grievances(c)).toEqual([]);
    broken(c);
    c.assembly = { ...assembly(c), gone: [{ id: 'kasse', name: 'Ute Brandl', age: 51, wants: 'geld', manner: 'direkt', why: 'ruecktritt', season: 3 }] };
    standing(c).sacked = [2, 3];
    c.sponsorBans = [{ id: 'krume', until: 4 + BAN_SEASONS }];
    board(c).trust = 20;
    expect(grievances(c).map((g) => g.why)).toEqual(['amt', 'wort', 'sponsor', 'trainer', 'rueckhalt']);
    startWeek(c);
    const r = rivalOf(c);
    expect(r).toMatchObject({ name: 'Ute Brandl', camp: 'geld', wants: 'geld', manner: 'direkt' });
    expect(r.also.length).toBeGreaterThanOrEqual(3);
    for (const g of grievances(c)) expect(g.who()).toMatchObject({ name: expect.any(String), age: expect.any(Number), role: expect.any(String) });
  });
  it('wer vor mehr als einer Amtszeit ging, hat keinen Anlass mehr', () => {
    const c = president({ season: 8 });
    c.assembly = { ...assembly(c), gone: [{ name: 'Ute Brandl', wants: 'geld', manner: 'direkt', why: 'ruecktritt', season: 3 }] };
    expect(grievances(c)).toEqual([]);
  });
  it('ein Publikumsliebling geht: das merkt sich der Fanclub, ein Ersatzspieler nicht', () => {
    const c = president();
    const [star, other] = humanClub(c).squad;
    c.players[star].apps = ELECTION.favourite;
    expect(releasePlayer(c, other, { force: true })).toBe(true);
    expect(election(c).lost).toBeUndefined();
    const { name } = playerOf(c, star);
    releasePlayer(c, star, { force: true });
    expect(election(c).lost).toEqual([{ season: c.season, name, apps: ELECTION.favourite }]);
    expect(grievances(c)[0]).toMatchObject({ why: 'liebling', camp: 'fans' });
  });
  it('in der Freizeitliga gibt es nur das Handzeichen', () => {
    const c = president({ level: 1 });
    broken(c);
    startWeek(c);
    expect(rivalOf(c)).toBeNull();
    expect(holdAssembly(c, {}).lines[0]).toContain('Handzeichen');
  });
  it('meldet sich ab der Winterpause im Jahr davor, nicht früher', () => {
    const c = president({ season: 3 });
    election(c).next = 4;
    broken(c);
    startWeek(c);
    expect(rivalOf(c)).toBeNull();
    c.round = Math.ceil(c.fixtures.length / 2);
    startWeek(c);
    expect(rivalOf(c).name).toBeTruthy();
    expect(situation(c).some((l) => l.sign === '!' && l.part === 'election' && l.text.includes(rivalOf(c).name))).toBe(true);
    expect(c.week.chat.some((m) => m.text.includes(rivalOf(c).name))).toBe(true);
  });
});

describe('Lager und Wahlkampf', () => {
  it('die Anteile ergeben in jeder Liga hundert, oben zählen Fans und Geldgeber mehr', () => {
    for (let level = 1; level <= 12; level++) {
      const c = { ...president(), level };
      expect(camps(c).reduce((s, x) => s + x.share, 0)).toBeCloseTo(100, 6);
    }
    for (const id of ['fans', 'geld']) expect(CAMPS[id].share[1]).toBeGreaterThan(CAMPS[id].share[0]);
  });
  it('mehr Rückhalt und ein besserer Ruf helfen, ein Gegner schadet, am meisten in seinem Lager', () => {
    const c = president();
    const before = camps(c);
    board(c).trust += 20;
    expect(forecast(c)).toBeGreaterThan(before.reduce((s, x) => s + (x.share * x.v) / 100, 0));
    board(c).trust -= 20;
    standing(c).v += 20;
    expect(forecast(c)).toBeGreaterThan(before.reduce((s, x) => s + (x.share * x.v) / 100, 0));
    standing(c).v -= 20;
    broken(c);
    startWeek(c);
    const loss = camps(c).map((x, i) => [x.id, before[i].v - x.v]);
    expect(loss.every(([, d]) => d > 0)).toBe(true);
    expect(loss.sort((a, b) => b[1] - a[1])[0][0]).toBe(rivalOf(c).camp);
  });
  it('zwei Abende: Aussprache, Fürsprache, Versprechen; jeder kostet einen freien Abend', () => {
    const c = president();
    broken(c);
    startWeek(c);
    rivalOf(c).manner = 'beleidigt';
    c.assembly = { ...assembly(c), held: 0, offices: { kasse: { kind: 'sparsam', name: 'Ada Kern', age: 50, since: 3, until: 4, who: 'o9', wants: 'geld', manner: 'direkt', loyal: 80 } } };
    desk(c).spent = 0;
    const free = eveningsLeft(c);
    expect(campaign(c).map((o) => o.id)).toEqual(['talk', 'ally', ...Object.keys(PLEDGES).map((id) => `pledge:${id}`)]);
    const v0 = forecast(c);
    expect(campaignStep(c, 'ally')).toContain('Ada Kern');
    const v1 = forecast(c);
    expect(v1).toBeGreaterThan(v0);
    expect(eveningsLeft(c)).toBe(free - 1);
    desk(c).spent = 0;
    campaignStep(c, 'pledge:fans');
    expect(forecast(c)).toBeGreaterThan(v1);
    expect(campaignLeft(c)).toBe(0);
    expect(campaign(c)).toEqual([]);
    expect(campaignStep(c, 'talk')).toBeNull();
  });
  it('nach der Aussprache wiegt der Anlass halb so schwer, oder die Kandidatur ist vom Tisch', () => {
    const seen = new Set();
    for (let seed = 1; seed < 40 && seen.size < 2; seed++) {
      const c = president({ seed });
      broken(c);
      startWeek(c);
      rivalOf(c).manner = 'diplomatisch';
      const v0 = forecast(c);
      campaignStep(c, 'talk');
      expect(forecast(c)).toBeGreaterThan(v0);
      seen.add(!!rivalOf(c));
      if (rivalOf(c)) continue;
      const [gone] = c.election.log;
      startWeek(c);
      expect(rivalOf(c)).toBeNull(); // es bleibt beim Handzeichen …
      board(c).trust = 20;
      startWeek(c);
      expect(gone).not.toContain(rivalOf(c).name); // … außer der Rückhalt fehlt: Dann findet sich jemand anderes
    }
    expect(seen.size).toBe(2);
  });
  it('vor einer Wahl gibt es keinen Misstrauensantrag', () => {
    const c = president();
    const poor = (x) => { board(x).trust = 5; x.fixtures = [[{ home: humanClub(x).id, away: x.clubs.find((k) => !k.human).id, result: { home: 0, away: 3 } }], ...x.fixtures.slice(1)]; x.round = 1; pressureEnd(x); return board(x).votes.length + (firedState(x) ? 1 : 0); };
    expect(poor(c)).toBe(0);
    const free = president();
    election(free).next = 9;
    expect(poor(free)).toBeGreaterThan(0);
  });
});

describe('Wahltag', () => {
  const contest = (v, seed = 4) => {
    const c = president({ seed });
    broken(c);
    startWeek(c);
    board(c).trust = v;
    return c;
  };
  it('mit wenig Rückhalt verloren: abgewählt, und es rufen Vereine an', () => {
    const c = contest(5);
    const { name } = rivalOf(c);
    const r = holdAssembly(c, { vize: 'kennt' });
    expect(r.pct).toBeLessThan(50);
    expect(r.lines).toHaveLength(1);
    expect(firedState(c)).toMatchObject({ reason: 'president' });
    expect(firedState(c).offers.length + firedState(c).away.length).toBeGreaterThan(0);
    expect(c.assembly.offices.vize).toBeUndefined(); // den Rest der Versammlung leitet die Nachfolge
    expect(c.week.chat.some((m) => m.text.includes(name) && m.text.includes('abgewählt'))).toBe(true);
    const next = firedState(c).offers[0] ?? firedState(c).away[0].id;
    takeOver(c, next);
    expect(c.election?.rival).toBeUndefined();
    expect(election(c).next).toBeGreaterThan(c.season);
  });
  it('mit viel Rückhalt gewonnen: im Amt, mehr Rückhalt, das Ergebnis je Lager bleibt stehen', () => {
    const c = contest(95);
    campaignStep(c, 'pledge:fans');
    const r = holdAssembly(c, { vize: 'kennt', kasse: 'sparsam', jugend: 'herz' });
    expect(firedState(c)).toBeNull();
    expect(r.lines.length).toBeGreaterThan(3);
    expect(election(c).result).toMatchObject({ won: true, season: c.season });
    expect(election(c).result.camps).toHaveLength(Object.keys(CAMPS).length);
    expect(election(c).pledge).toMatchObject({ camp: 'fans', season: c.season });
    expect(aftermath(c).rival.name).toBe(election(c).result.name);
  });
  it('knapp gewonnen heißt neu anfangen: mindestens der Rückhalt nach einem überstandenen Antrag', () => {
    const c = contest(95);
    c.election.plus = Object.fromEntries(Object.keys(CAMPS).map((k) => [k, 60]));
    board(c).trust = 10;
    holdElection(c);
    expect(board(c).trust).toBeGreaterThanOrEqual(TRUST.after);
  });
  it('wer die Versammlung nicht einberuft, wird trotzdem gewählt, mit Abzug', () => {
    const c = contest(60);
    const v = forecast(c);
    assembly(c).held = c.season; // assembly.js startWeek nach dem dritten Spieltag
    c.round = ASSEMBLY.until + 1;
    startWeek(c);
    expect(election(c).result ?? firedState(c)).toBeTruthy();
    expect(election(c).result.pct).toBeLessThanOrEqual(v - ELECTION.missed + ELECTION.noise + 1);
  });
  it('die Hand reichen: kommt beim nächsten freien Amt zur Wahl, oder will es noch einmal wissen', () => {
    const c = contest(95);
    rivalOf(c).manner = 'diplomatisch';
    rivalOf(c).wants = 'geld';
    const { name } = rivalOf(c);
    holdAssembly(c, {});
    desk(c).spent = 0;
    expect(settleRival(c, true)).toContain(name);
    expect(candidates(c, 'kasse').some((k) => k.name === name && k.ran)).toBe(true);
    c.season += 1;
    holdAssembly(c, { kasse: candidates(c, 'kasse').find((k) => k.ran).kind });
    expect(memberOf(c, 'kasse').name).toBe(name);
    expect(memberOf(c, 'kasse')).not.toHaveProperty('ran');
    expect(candidates(c, 'vize').some((k) => k.ran)).toBe(false);
    const d = contest(95, 6);
    rivalOf(d).manner = 'beleidigt';
    campaignStep(d, 'pledge:fans');
    holdAssembly(d, {});
    settleRival(d, false);
    expect(election(d).sulk.runs).toBe(1);
    d.season = election(d).next;
    d.assembly.held = 0;
    d.round = 0;
    startWeek(d);
    expect(rivalOf(d)).toMatchObject({ why: 'revanche', runs: 1 });
  });
});

describe('Versprechen', () => {
  const pledged = (camp) => {
    const c = president();
    broken(c);
    startWeek(c);
    board(c).trust = 95;
    desk(c).spent = 0;
    campaignStep(c, `pledge:${camp}`);
    holdElection(c);
    return JSON.parse(JSON.stringify(c)); // wie nach dem Laden
  };
  it('gehalten: zählt bei der nächsten Wahl nach; gebrochen: ist der nächste Anlass', () => {
    const c = pledged('geld');
    c.round = c.fixtures.length;
    c.cash = election(c).pledge.base + 10;
    finishRound(c);
    expect(election(c)).toMatchObject({ credit: { geld: ELECTION.kept } });
    expect(grievances(c)).toEqual([]);
    const d = pledged('geld');
    d.round = d.fixtures.length;
    d.cash = election(d).pledge.base - 10;
    finishRound(d);
    d.season += 1;
    nextSeason(d);
    expect(election(d).broken).toEqual([{ season: d.season, camp: 'geld', text: PLEDGES.geld.label }]);
    d.season = election(d).next;
    expect(grievances(d).map((g) => g.why)).toContain('wort');
  });
  it('jedes Wahlversprechen lässt sich halten und brechen', () => {
    const make = {
      eltern: [(c) => (desk(c).growth.youth = 0.5), (c) => (desk(c).growth.youth = -0.1)],
      altherren: [(c) => ((c.clubLife.neighbors = 2), (c.platz.cond = 0.9)), (c) => (c.clubLife.neighbors = -2)],
      mannschaft: [() => {}, (c) => standing(c).sacked.push(c.season)],
      fans: [() => {}, (c) => (election(c).lost = [{ season: c.season, name: 'X', apps: 80 }])],
      geld: [(c) => (c.cash += 50), (c) => (c.cash -= 50)],
    };
    for (const camp of Object.keys(PLEDGES)) make[camp].forEach((f, i) => {
      const c = pledged(camp);
      f(c);
      c.round = c.fixtures.length;
      finishRound(c);
      expect(!!election(c).credit?.[camp], `${camp} ${i}`).toBe(i === 0);
    });
  });
});

describe('Amtszeit', () => {
  it('ein alter Spielstand bekommt die erste Wahl frühestens im nächsten Jahr', () => {
    const c = president({ season: 9 });
    delete c.election;
    const d = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(electionDue(d)).toBe(false);
    expect(election(d).next).toBe(10);
  });
  it('nach einer Übergabe im Wahljahr hat die neue Person drei Jahre', () => {
    const c = president();
    broken(c);
    startWeek(c);
    c.coach.presidentSince = c.season;
    expect(election(c)).toEqual({ next: c.season + ELECTION.every });
  });
  it('ausgeschaltet bleibt alles, wie es war', () => {
    DESK.election = false;
    const c = president();
    delete c.election;
    startWeek(c);
    finishRound(c);
    nextSeason(c);
    releasePlayer(c, humanClub(c).squad[3], { force: true });
    const r = holdAssembly(c, { vize: 'kennt' });
    expect(r.lines.some((l) => l.includes('Wahl') || l.includes('Handzeichen'))).toBe(false);
    expect(c.election).toBeUndefined();
  });
});
