// Präsidium mit Gesichtern (PM-07, cabinet.js) und Ruf des Präsidenten (PM-08, standing.js), ROADMAP 90 b.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { encode, measure } from '../scripts/haltungen.mjs';
import { assembly, ASSEMBLY, candidates, holdAssembly, mood, officeIds, officeOf } from '../src/career/assembly.js';
import { CABINET, cabinet, friendFor, helper, MANNERS, memberOf, nature, remarks, stance, startWeek, voices, WANTS } from '../src/career/cabinet.js';
import { createCareer, currentFixtures, finishRound, humanClub, migrateCareer, nextSeason, prepareMatch, recordResult, seasonOver } from '../src/career/career.js';
import { moveTo, takeOver } from '../src/career/clubchange.js';
import { DESK, desk, openItems, settle, startWeek as startDesk } from '../src/career/desk.js';
import { MATTERS, price } from '../src/career/deskmatters.js';
import { VIEWS } from '../src/career/deskviews.js';
import { buildCost } from '../src/career/facilities.js';
import { coachApplicants } from '../src/career/president.js';
import { board, finishRound as pressureEnd, firedState, nextSeason as pressureSummer } from '../src/career/pressure.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { playQuick } from '../src/career/quickmatch.js';
import { finishRound as yearEnd, outvoted, sacking, standing, STANDING, word } from '../src/career/standing.js';
import { takeOffice } from '../src/career/succession.js';

const COACH = { first: 'Uwe', last: 'Brandt', age: 50, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [], mode: 'president' };
const president = (seed = 4, level = 1) => {
  const c = createCareer({ seed, leagueSize: 20, coach: COACH });
  if (level > 1) moveTo(c, ensureLeagues(c)[level][3].id, level);
  return c;
};
const elected = (seed, level) => {
  const c = president(seed, level);
  holdAssembly(c, { vize: 'kennt', kasse: 'sparsam', jugend: 'herz' });
  return c;
};
const was = { cabinet: DESK.cabinet, standing: DESK.standing };
beforeEach(() => Object.assign(DESK, { cabinet: true, standing: true }));
afterEach(() => Object.assign(DESK, was));
const put = (c, id) => { desk(c).items = [{ id, ctx: MATTERS[id].needs(c, { range: (a) => a, pick: (l) => l[0], next: () => 0.5, int: (a) => a, chance: () => true }) ?? {}, choice: null, text: null }]; desk(c).spent = 0; return desk(c).items[0]; };

describe('Haltungen', () => {
  it('die Tabelle passt zu den Anliegen: gemessen, was jede Antwort im Schnitt bewirkt', () => {
    const now = measure();
    for (const id of Object.keys(MATTERS)) expect(VIEWS[id], id).toEqual(now[id].map(encode));
  });
  it('bei jedem Anliegen stimmt die Haltung mit dem überein, was die Antwort bewirkt', () => {
    const dim = (s, k) => Number(s.split(' ').find((x) => x[0] === k)?.slice(1) ?? 0);
    for (const id of Object.keys(MATTERS)) {
      for (const [office, want, k] of [['kasse', 'geld', 'G'], ['jugend', 'jugend', 'J']]) {
        const says = stance(office, want, id);
        if (!says) continue;
        const v = VIEWS[id].map((s) => dim(s, k));
        says.forEach((x, i) => says.forEach((y, j) => { if (x.s > y.s) expect(v[i], `${office} ${id} ${i}/${j}`).toBeGreaterThan(v[j]); }));
        expect(says.some((x) => x.s > 0) && says.some((x) => x.s < 0), id).toBe(true);
      }
    }
  });
  it('wen ein Anliegen nichts angeht, der sagt nichts', () => {
    expect(stance('jugend', 'jugend', 'maeher')).toBeNull();
    expect(stance('kasse', 'geld', 'maeher')[0]).toMatchObject({ s: -1, why: 'zu teuer' });
    expect(stance('kasse', 'geld', 'eltern')).toBeNull();
  });
  it('steht vorher unter der Antwort, mit Namen', () => {
    const c = elected();
    Object.assign(memberOf(c, 'kasse'), { wants: 'geld', manner: 'direkt' });
    const it = put(c, 'maeher');
    expect(remarks(c, it, 0).find((r) => r.id === 'kasse').text).toContain('dagegen: zu teuer');
    memberOf(c, 'kasse').manner = 'still';
    expect(remarks(c, it, 0).find((r) => r.id === 'kasse').text).toContain('schaut zu Boden');
  });
});

describe('Ämter', () => {
  it('drei Ämter mit je zwei Leuten, die verschieden sind', () => {
    const c = president();
    expect(officeIds(c)).toEqual(['vize', 'kasse', 'jugend']);
    for (const id of officeIds(c)) for (const k of candidates(c, id)) expect([Object.keys(WANTS).includes(k.wants), Object.keys(MANNERS).includes(k.manner), k.age > 30]).toEqual([true, true, true]);
    holdAssembly(c, { vize: 'kennt', kasse: 'werber', jugend: 'herz' });
    expect(cabinet(c).map((m) => m.o.loyal)).toEqual([55, 55, 55]);
    expect(new Set(cabinet(c).map((m) => m.o.who)).size).toBe(3);
  });
  it('wer sich bewährt, tritt wieder an und behält seine Treue', () => {
    const c = elected();
    const { name } = memberOf(c, 'vize');
    memberOf(c, 'vize').loyal = 81;
    c.season += ASSEMBLY.term;
    c.round = 0;
    const again = candidates(c, 'vize').find((k) => k.again);
    expect(again.name).toBe(name);
    holdAssembly(c, { vize: again.kind });
    expect(memberOf(c, 'vize')).toMatchObject({ name, loyal: 81, since: c.season });
  });
  it('wer abgewählt wird, bleibt in Erinnerung', () => {
    const c = elected();
    const { name } = memberOf(c, 'vize');
    c.season += ASSEMBLY.term;
    c.round = 0;
    holdAssembly(c, { vize: 'organisator' });
    expect(assembly(c).gone).toMatchObject([{ name, id: 'vize', why: 'abgewaehlt' }]);
  });
  it('alte Spielstände: Amtsinhaber ohne Meinung bekommen eine, und zwar immer dieselbe', () => {
    DESK.cabinet = false;
    const c = president();
    holdAssembly(c, { vize: 'kennt', jugend: 'herz' });
    DESK.cabinet = true;
    const old = JSON.stringify(c);
    const a = memberOf(migrateCareer(JSON.parse(old)), 'vize');
    const b = memberOf(migrateCareer(JSON.parse(old)), 'vize');
    expect(a).toEqual(b);
    expect(a).toMatchObject({ ...nature(c, a.name), loyal: CABINET.start });
    expect(officeOf(c, 'kasse')).toBeNull(); // die Kasse bleibt leer bis zur nächsten Versammlung
  });
});

describe('Treue', () => {
  it('folgen hebt sie, überstimmen senkt sie, beleidigte Leute stärker', () => {
    const c = elected();
    const o = memberOf(c, 'kasse');
    const lost = (manner, choice) => { Object.assign(o, { wants: 'geld', manner, loyal: 50 }); put(c, 'maeher'); settle(c, 0, choice); return o.loyal - 50; };
    c.cash = price(c, 500);
    expect(lost('direkt', 3)).toBe(CABINET.heard);
    expect(lost('diplomatisch', 0)).toBe(-2);
    expect(lost('beleidigt', 0)).toBe(-7);
    expect(o.last).toEqual([MATTERS.maeher.title, -1]);
  });
  it('unter 25 legt jemand das Amt nieder, der Rückhalt leidet', () => {
    const c = elected(4, 7);
    const trust = board(c).trust;
    const { name } = memberOf(c, 'jugend');
    memberOf(c, 'jugend').loyal = 20;
    startWeek(c);
    expect(officeOf(c, 'jugend')).toBeNull();
    expect(board(c).trust).toBe(trust + CABINET.quit);
    expect(assembly(c).gone.at(-1)).toMatchObject({ name, why: 'ruecktritt' });
    expect(c.week.chat.at(-1).text).toContain(name);
  });
  it('über 75 nimmt jemand ein Anliegen im Monat ab, nach eigenem Kopf und ohne Abend, aber nie eine Geschichte', () => {
    const c = elected();
    c.cash = price(c, 500);
    Object.assign(memberOf(c, 'kasse'), { wants: 'geld', loyal: 90 });
    for (const m of cabinet(c)) if (m.id !== 'kasse') m.o.loyal = 50;
    const it = put(c, 'maeher');
    expect(friendFor(c, it).id).toBe('kasse');
    expect(helper(c, 0, it)).toContain(memberOf(c, 'kasse').name);
    expect(it.choice).toBe(3); // die billigste Antwort
    expect(desk(c).spent).toBe(0);
    expect(friendFor(c, put(c, 'maeher'))).toBeNull(); // erst in vier Wochen wieder
    c.round += CABINET.rest;
    expect(friendFor(c, put(c, 'maeher'))).not.toBeNull();
    const tale = Object.keys(MATTERS).find((id) => MATTERS[id].part === 'stories' && !MATTERS[id].step && stance('kasse', 'geld', id));
    expect(friendFor(c, { id: tale, ctx: {}, choice: null })).toBeNull();
  });
  // Wer das Präsidium immer überstimmt, verliert Leute; wer ihm folgt, behält sie.
  it('zehn Saisons: Die Treue bewegt sich über die ganze Spanne', () => {
    const play = (sign) => {
      const c = elected(5);
      const seen = [];
      let gone = 0;
      for (let week = 0; week < 220; week++) {
        if (week % 22 === 0 && week) { c.season++; c.round = 0; holdAssembly(c, { vize: 'kennt', kasse: 'sparsam', jugend: 'herz' }); }
        for (const [i, it] of desk(c).items.entries()) {
          const v = voices(c, it);
          const score = MATTERS[it.id].options.map((_, k) => v.reduce((s, m) => s + m.says[k].s, 0) * sign);
          c.cash = price(c, 500);
          settle(c, i, score.indexOf(Math.max(...score)));
        }
        seen.push(...cabinet(c).map((m) => m.o.loyal));
        const n = cabinet(c).length;
        c.round++;
        DESK.fresh = false;
        desk(c).seen = {};
        for (const hook of [startDesk, startWeek]) hook(c);
        DESK.fresh = true;
        gone += n - cabinet(c).length;
      }
      return { lo: Math.min(...seen), hi: Math.max(...seen), gone };
    };
    const [against, along] = [play(-1), play(1)];
    expect(against.lo).toBeLessThan(CABINET.leave);
    expect(against.gone).toBeGreaterThan(0);
    expect(along.hi).toBeGreaterThan(90);
    expect(along.gone).toBe(0);
  });
});

describe('Ruf', () => {
  it('acht gehaltene Zusagen in Folge: „Hält Wort“, ein Bruch und der Name ist weg', () => {
    const c = president(4, 7);
    const before = [mood(c), coachApplicants(c)[0].salary];
    for (let i = 0; i < STANDING.word; i++) word(c, true);
    expect(standing(c).traits).toEqual(['haelt_wort']);
    expect(mood(c) - before[0]).toBeCloseTo(ASSEMBLY.word);
    expect(coachApplicants(c)[0].salary / before[1]).toBeCloseTo(0.9, 1);
    word(c, false);
    expect(standing(c).traits).toEqual([]);
  });
  it('vier Entlassungen in drei Saisons: „Trainerfresser“, der beste Bewerber sagt ab', () => {
    const c = president(4, 7);
    const best = [...coachApplicants(c)].sort((a, b) => b.quality - a.quality)[0].name;
    for (let i = 0; i < 4; i++) sacking(c);
    expect(standing(c).traits).toEqual(['trainerfresser']);
    expect(coachApplicants(c).map((x) => x.name)).not.toContain(best);
    expect(coachApplicants(c)).toHaveLength(2);
  });
  it('drei gute Jahre ohne Hilfe: „Sparfuchs“, Bauten kosten ein Zwanzigstel weniger', () => {
    const c = president(4, 3);
    const cost = buildCost(c, 'kunstrasen');
    for (let i = 0; i < 3; i++) { c.season = i + 1; c.round = c.fixtures.length; c.cash = 500; yearEnd(c); yearEnd(c); }
    expect(standing(c).black).toBe(3);
    expect(standing(c).traits).toEqual(['sparfuchs']);
    expect(buildCost(c, 'kunstrasen') / cost).toBeCloseTo(0.95, 2);
  });
  it('höchstens drei Beinamen, ein schlechter verdrängt einen guten', () => {
    const c = president(4, 7);
    standing(c).traits = ['haelt_wort', 'sparfuchs', 'baumeister'];
    for (let i = 0; i < 4; i++) sacking(c);
    expect(standing(c).traits).toEqual(['sparfuchs', 'baumeister', 'trainerfresser']);
  });
  it('Angebote nach einer Abwahl hängen am Ruf, aber es gibt immer mindestens eins', () => {
    const calls = (v, level, ousted = []) => {
      const c = president(4, level);
      Object.assign(standing(c), { v, ousted: [...ousted] });
      board(c).trust = 0;
      pressureSummer(c, {});
      const f = firedState(c);
      expect(f.reason).toBe('president');
      expect(f.offers.length + f.away.length).toBeGreaterThan(0);
      const to = f.offers[0] ?? f.away[0].id;
      expect(takeOver(c, to)).toBe(true);
      expect(standing(c).ousted).toHaveLength(ousted.length + 1); // der Ruf geht mit
      return [f.offers.length, f.away.length];
    };
    expect(calls(90, 7)).toEqual([3, 1]);
    expect(calls(55, 7)).toEqual([2, 1]);
    expect(calls(10, 7)).toEqual([0, 1]);
    expect(calls(50, 7, [0])).toEqual([0, 1]); // zweimal abgewählt: „Gescheitert“
  });
  it('in der untersten Liga und beim zweiten Mal im selben Jahr bleibt ein Verein der eigenen Liga', () => {
    const c = president(4, 7);
    standing(c).v = 5;
    expect(outvoted(c, 1)).toBe(1);
    expect(outvoted(c, 7)).toBe(1);
    c.season++;
    expect(outvoted(c, 7)).toBe(0);
  });
  it('nach dem letzten Spieltag ruft nur die eigene Liga an, und jedes Angebot lässt sich annehmen', () => {
    for (const on of [true, false]) {
      DESK.standing = on;
      const c = president(4, 7);
      if (on) Object.assign(standing(c), { v: 5, ousted: [0] });
      const me = humanClub(c).id;
      const last = c.fixtures.at(-1).find((f) => f.home === me || f.away === me);
      last.result = last.home === me ? { home: 0, away: 1 } : { home: 1, away: 0 }; // zum Schluss noch verloren
      c.round = c.fixtures.length;
      board(c).trust = 0;
      pressureEnd(c);
      const f = firedState(c);
      expect([f.offers.length, f.away.length]).toEqual([on ? 1 : 3, 0]);
      expect(takeOver(c, f.offers[0])).toBe(true);
      expect(firedState(c)).toBeFalsy();
    }
  });
  it('der Ruf gehört zur Person: Wer das Amt übernimmt, fängt neu an', () => {
    const c = president(4, 7);
    sacking(c);
    takeOffice(c, 'neu');
    expect(c.standing).toBeUndefined();
  });
});

describe('ausgeschaltet', () => {
  it('bleibt alles, wie es war: zwei Ämter, kein Ruf, drei Angebote', () => {
    Object.assign(DESK, { cabinet: false, standing: false });
    const c = president(4, 7);
    expect(officeIds(c)).toEqual(['vize', 'jugend']);
    expect(candidates(c, 'kasse')).toEqual([]);
    expect(Object.keys(candidates(c, 'vize')[0])).toEqual(['kind', 'name']);
    holdAssembly(c, { vize: 'kennt', kasse: 'sparsam', jugend: 'herz' });
    expect(cabinet(c)).toEqual([]);
    expect(Object.keys(c.assembly.offices)).toEqual(['vize', 'jugend']);
    board(c).trust = 0;
    pressureSummer(c, {});
    expect([firedState(c).offers.length, c.standing, coachApplicants(c).length]).toEqual([3, undefined, 3]);
  });
  it('mit beiden Teilen läuft eine ganze Saison durch, Speichern und Laden ändert nichts', () => {
    const c = president(8, 3);
    while (!seasonOver(c)) {
      if (c.round === 0 && assembly(c).held !== c.season) holdAssembly(c, { vize: 'organisator', kasse: 'werber', jugend: 'lizenz' });
      for (const it of openItems(c).slice(0, 2)) settle(c, desk(c).items.indexOf(it), MATTERS[it.id].options.length - 1);
      if (!c.week?.breakWeek) for (const f of currentFixtures(c)) { const p = prepareMatch(c, f, {}); playQuick(c, p); recordResult(c, f, p); }
      finishRound(c);
    }
    nextSeason(c);
    const text = JSON.stringify(c);
    expect(JSON.stringify(migrateCareer(JSON.parse(text)))).toBe(text);
    expect(standing(c).done).toBe(1);
  }, 60000);
});
