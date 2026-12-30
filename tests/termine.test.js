import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, finishRound, humanClub, humanFixture, migrateCareer, nextSeason, playerOf, seasonOver, table } from '../src/career/career.js';
import { assembly, holdAssembly, mood } from '../src/career/assembly.js';
import { bigHomeGame, CIRCLES, COUNCIL, councilEvery, councilIn, councils, councilTrust, dueCouncils, GUARD, guardOf, holdCouncil, holdGuard, holdSearch, motionsOf, searchOf, setEvery } from '../src/career/councils.js';
import { DESK, desk, eveningsLeft, growthOf, optionsOf, settle } from '../src/career/desk.js';
import { MATTERS, price } from '../src/career/deskmatters.js';
import { advise, appointExpert, delegate, dismissExpert, EXPERT, EXPERTS, experts, fee, freeSeat, restOf, seats } from '../src/career/experts.js';
import { PLAN, planNeed, planOf, planVote, startPlan, VISIONS } from '../src/career/futureplan.js';
import { appointCoach, coachApplicants } from '../src/career/president.js';
import { board } from '../src/career/pressure.js';
import { createRng } from '../src/core/rng.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

// Termine des Präsidenten (ROADMAP 86). Die Schalter stehen nur in diesen Tests an, solange sie im Spiel aus sind.
const PARTS = ['council', 'safety', 'plan', 'experts'];
function president(seed = 41, level = 1) {
  const c = createCareer({ seed, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
  c.level = level;
  c.cash = Math.max(20000, 200 * price(c, 1)); // reicht in jeder Liga für alles (deskprices.js)
  if (!c.hired) expect(appointCoach(c, coachApplicants(c)[0]).ok).toBe(true);
  return c;
}
// Spieltag ohne Simulation: eigene Spiele mit festem Ergebnis, alles andere unentschieden.
function playRound(c, own = [2, 0]) {
  const me = humanClub(c).id;
  for (const f of currentFixtures(c)) {
    const home = f.home === me;
    f.result = home || f.away === me ? { home: home ? own[0] : own[1], away: home ? own[1] : own[0], goals: [] } : { home: 1, away: 1, goals: [] };
  }
  finishRound(c);
}
const until = (c, ok, own) => {
  while (!ok(c) && !seasonOver(c)) playRound(c, own);
  expect(ok(c)).toBeTruthy();
  return c;
};
const house = (c) => {
  const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
  h.career = c;
  return h;
};
const clean = (html) => expect(html).not.toMatch(/undefined|NaN|\[object|null/);

describe('Schalter aus', () => {
  it('kein Zustand, keine Bildschirme, dieselbe Karriere wie ohne die neuen Teile', () => {
    const was = PARTS.map((p) => DESK[p]);
    for (const p of PARTS) DESK[p] = false;
    const c = president();
    holdAssembly(c, { oath: 'kasse', plan: 'jugend', years: 3 });
    playRound(c);
    playRound(c);
    expect(c.councils).toBeUndefined();
    expect(c.plan).toBeUndefined();
    expect(c.experts).toBeUndefined();
    const h = house(c);
    expect(h.councilCards() + h.planCard() + h.expertCard() + h.planAgenda({ plan: null, years: '3' })).toBe('');
    expect(h.councilCount()).toBe(0);
    PARTS.forEach((p, k) => (DESK[p] = was[k]));
  });
});

describe('Termine des Präsidenten', () => {
  let was;
  beforeAll(() => {
    was = PARTS.map((p) => DESK[p]);
    for (const p of PARTS) DESK[p] = true;
  });
  afterAll(() => PARTS.forEach((p, k) => (DESK[p] = was[k])));

  describe('Feste Runden', () => {
    it('kommen nach Plan, höchstens zwei je Woche, und nur für Präsidenten', () => {
      const c = president(7);
      const seen = [];
      while (!seasonOver(c)) {
        const due = dueCouncils(c);
        expect(due.length).toBeLessThanOrEqual(COUNCIL.perWeek);
        seen.push(...due.map((id) => `${id}:${c.round}`));
        playRound(c);
      }
      expect(seen).toContain(`stab:${COUNCIL.start.stab}`);
      expect(seen).toContain(`stab:${COUNCIL.start.stab + COUNCIL.steps[1]}`);
      const t = createCareer({ seed: 7, coach: { first: 'Uwe', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'coachOnly' } });
      for (let k = 0; k < 4; k++) playRound(t);
      expect(t.councils).toBeUndefined();
    });

    it('ein Beschluss kostet einen Abend und Geld, sein Ziel wird beim nächsten Mal geprüft', () => {
      for (const win of [true, false]) {
        const c = until(president(8), (k) => dueCouncils(k).includes('stab'));
        const left = eveningsLeft(c);
        const goal = motionsOf(c, 'stab').find((m) => m.id === 'punkte').goal;
        expect(goal).toMatch(/^\d+ Punkte aus \d+ Spielen$/);
        expect(holdCouncil(c, 'stab', 'punkte').motion).toBe('punkte');
        expect(eveningsLeft(c)).toBe(left - 1);
        expect(dueCouncils(c)).not.toContain('stab');
        expect(holdCouncil(c, 'stab', 'material')).toBe(null); // diese Woche schon getagt
        const base = councils(c).open.stab.base;
        until(c, (k) => dueCouncils(k).includes('stab'), win ? [2, 0] : [0, 1]);
        const trust = councilTrust(c, 'stab');
        const cash = c.cash;
        const cost = motionsOf(c, 'stab').find((m) => m.id === 'material').cost;
        const e = holdCouncil(c, 'stab', 'material');
        expect(table(c).find((r) => r.club.human).pts >= base).toBe(win);
        expect(e.lines[0]).toMatch(win ? /mal gehalten/i : /nicht gehalten/);
        expect(councilTrust(c, 'stab') > trust).toBe(win);
        expect(cash - c.cash).toBe(cost);
      }
    });

    it('wer fehlt, für den entscheiden die anderen, und das Verhältnis leidet', () => {
      const c = until(president(9), (k) => dueCouncils(k).includes('stadt'));
      until(c, () => councils(c).log.stadt);
      expect(councils(c).log.stadt).toMatchObject({ away: true });
      expect(councilTrust(c, 'stadt')).toBeLessThan(COUNCIL.trust.start);
      expect(c.week.chat.some((m) => /Ohne dich beschlossen/.test(m.text))).toBe(true);
    });

    it('wie oft: „nie“ schafft die Runde ab, „oft“ holt sie früher zurück', () => {
      const c = president(10);
      expect(setEvery(c, 'stab', 0)).toBe(true);
      expect(councilIn(c, 'stab')).toBe(null);
      for (let k = 0; k < 4; k++) playRound(c);
      expect(councils(c).log.stab).toBeUndefined();
      expect(councilTrust(c, 'stab')).toBeLessThan(COUNCIL.trust.start);
      expect(setEvery(c, 'stab', 3)).toBe(true);
      expect(councilEvery(c, 'stab')).toBe(3);
      expect(councilIn(c, 'stab')).toBeLessThanOrEqual(3);
      expect(setEvery(c, 'stab', 4)).toBe(false);
    });

    it('der Suchauftrag bringt Namen für die gesuchte Position; der Trainer greift selbst zu', () => {
      let found = 0, joined = 0;
      for (let seed = 30; seed < 42; seed++) {
        const c = until(president(seed), (k) => dueCouncils(k).includes('scouts'));
        const squad = new Set(humanClub(c).squad);
        expect(holdSearch(c, { pos: 'gk', effort: 1, by: seed % 2 ? 'coach' : 'me' })).toBeTruthy();
        while (searchOf(c) && !seasonOver(c)) {
          const n = searchOf(c).found;
          playRound(c);
          if ((c.councils.search?.found ?? 0) > n) {
            const r = c.week.rumors.find((x) => /^Suchauftrag/.test(x.source) && playerOf(c, x.idx).position === 'gk');
            expect(r).toBeTruthy();
            found++;
          }
        }
        if (seed % 2) joined += humanClub(c).squad.filter((i) => !squad.has(i) && playerOf(c, i).position === 'gk').length;
      }
      expect(found).toBeGreaterThan(12);
      expect(joined).toBeGreaterThan(0);
    });

    it('alle Beschlüsse und Berichte laufen in allen Ligen', () => {
      for (const level of [1, 4, 8, 9, 12]) {
        for (const [id, d] of Object.entries(CIRCLES)) {
          for (const mid of Object.keys(d.motions)) {
            const c = president(50, 1);
            c.level = level;
            c.cash = 1e8;
            if (!d.needs(c)) continue;
            councils(c).due = [id];
            for (const row of d.report(c)) for (const t of row) expect(t).not.toMatch(/undefined|NaN|\[object|null/);
            if (!motionsOf(c, id).some((m) => m.id === mid)) continue;
            const e = holdCouncil(c, id, mid);
            for (const t of e.lines) expect(t.length).toBeGreaterThan(10);
            for (const good of [true, false]) if (d.motions[mid].kept) (good ? d.motions[mid].good : d.motions[mid].bad)(c);
            expect(Number.isFinite(c.cash) && Number.isFinite(c.hired.happy), `${id} ${mid}`).toBe(true);
          }
        }
      }
    });
  });

  describe('Sicherheitsrunde', () => {
    it('nur vor großen Heimspielen ab der Bezirksliga; Vorbereitung senkt das Risiko', () => {
      const fines = { ordner: 0, keine: 0 };
      const start = president(60, 1);
      start.level = 10;
      start.cash = 1e9;
      while (humanFixture(start).home !== humanClub(start).id) playRound(start, [1, 1]);
      const save = JSON.stringify(start);
      for (let seed = 1; seed <= 60; seed++) {
        for (const pick of ['ordner', 'keine']) {
          const c = JSON.parse(save);
          c.seed = seed;
          councils(c).guard = { season: c.season, round: c.round, pick: null, text: null };
          if (pick === 'ordner') expect(holdGuard(c, 'ordner')).toBe(true);
          expect(holdGuard(c, 'nichts')).toBe(false);
          playRound(c, [1, 1]);
          const { text } = c.councils.guard;
          expect(text.length).toBeGreaterThan(20);
          fines[pick] += /Ärger|Pyrotechnik/.test(text) ? 1 : 0;
        }
      }
      expect(fines.keine).toBeGreaterThan(fines.ordner);
      expect(fines.ordner / 60).toBeLessThan(COUNCIL.guard.risk);
      const low = president(61);
      expect(bigHomeGame(low)).toBe(false);
      for (const g of Object.values(GUARD)) expect(g.risk).toBeLessThan(1);
    });
    it('ersetzt das alte Einzelanliegen „Sicherheitsgespräch“', () => {
      const c = president(62);
      expect(MATTERS.sicherheit.needs(c)).toBe(null);
      DESK.safety = false;
      expect(MATTERS.sicherheit.needs(c)).toEqual({});
      DESK.safety = true;
    });
  });

  describe('Zukunftsplan', () => {
    it('wird in der Versammlung beschlossen und Etappe für Etappe abgerechnet', () => {
      for (const good of [true, false]) {
        const c = president(70);
        const r = holdAssembly(c, { plan: 'kasse', years: '3' });
        expect(r.lines.some((l) => /Zukunftsplan/.test(l))).toBe(true);
        expect(planOf(c)).toMatchObject({ id: 'kasse', years: 3, steps: [] });
        expect(startPlan(c, 'jugend', 3)).toBe(null); // einer reicht
        for (let y = 1; y <= 3; y++) {
          while (!seasonOver(c)) playRound(c);
          c.plan.base = good ? -1e12 : 1e12;
          if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
          nextSeason(c);
          expect(c.plan.steps).toHaveLength(y);
          expect(c.plan.steps.at(-1)).toBe(good);
          expect(planVote(c)).toBe(good ? PLAN.vote : -PLAN.vote);
        }
        expect(c.plan.over).toBe(good);
        expect(planOf(c)).toBe(null); // danach ist Platz für einen neuen
      }
    });
    it('der Schwerpunkt wirkt auf die Entwicklung, jede Etappe lässt sich prüfen', () => {
      const c = president(71);
      startPlan(c, 'jugend', 5);
      desk(c).items = [];
      const n = c.fixtures.length;
      const youth = desk(c).growth.youth;
      playRound(c);
      expect(desk(c).growth.youth - youth).toBeCloseTo(VISIONS.jugend.focus.youth / n, 10);
      expect(growthOf(c, 'youth')).toBeGreaterThan(1);
      for (const v of Object.values(VISIONS)) {
        expect(typeof v.goal(c)).toBe('string');
        expect(typeof v.kept(c, v.base(c), { pos: 3, promoted: false })).toBe('boolean');
        v.bonus?.(c);
      }
      expect(planNeed(3)).toBe(2);
      expect(planNeed(5)).toBe(3);
      expect(mood(c)).toBe(mood(c, 0));
    });
  });

  describe('Beraterteam', () => {
    it('Plätze nach Liga, ehrenamtlich unten, Honorar oben', () => {
      const c = president(80);
      expect(seats(c)).toBe(2);
      expect(appointExpert(c, 'recht') && appointExpert(c, 'bau')).toBe(true);
      expect(freeSeat(c)).toBe(false);
      expect(appointExpert(c, 'presse')).toBe(false);
      expect(fee(c)).toBe(0);
      expect(dismissExpert(c, 'bau')).toBe(true);
      expect(freeSeat(c)).toBe(true);
      c.level = 10;
      expect(seats(c)).toBe(4);
      expect(fee(c)).toBe(price(c, 'honorar'));
    });

    it('ein Gutachten zeigt jeden möglichen Ausgang, ohne etwas zu verändern', () => {
      for (const [id, m] of Object.entries(MATTERS)) {
        const c = president(81, 1);
        c.level = m.from ?? 1;
        const ctx = m.needs(c, createRng(5)) ?? {};
        const who = Object.keys(EXPERTS).find((k) => EXPERTS[k].area === m.area);
        appointExpert(c, who);
        desk(c).items = [{ id, ctx, choice: null, text: null }];
        const before = JSON.stringify(c);
        const a = advise(c, 0);
        delete desk(c).items[0].advice;
        expect(JSON.stringify(c), id).toBe(before);
        expect(a).toHaveLength(m.options.length);
        for (const list of a) expect(list.reduce((s, x) => s + x.p, 0), id).toBe(10);
        m.options.forEach((o, k) => expect(a[k], id).toHaveLength(o.run.odds?.length ?? 1));
      }
    });

    it('übernimmt ein Anliegen ohne Abend, danach ist Pause', () => {
      const c = president(82);
      appointExpert(c, 'bau');
      desk(c).items = [{ id: 'maeher', ctx: {}, choice: null, text: null }, { id: 'eltern', ctx: {}, choice: null, text: null }];
      desk(c).spent = DESK.evenings;
      expect(delegate(c, 0, 0)).toBe(null); // gerade erst berufen
      experts(c).bau.used -= EXPERT.rest;
      expect(restOf(c, 'bau')).toBe(0);
      expect(delegate(c, 1, 0)).toBe(null); // nicht sein Gebiet
      expect(settle(c, 0, 0)).toBe(null); // kein Abend frei
      expect(delegate(c, 0, 0)).toBeTruthy();
      expect(eveningsLeft(c)).toBe(0);
      expect(restOf(c, 'bau')).toBe(EXPERT.rest);
    });
  });

  it('Bildschirme und Knöpfe: Runde, Suche, Plan und Team lassen sich bedienen', () => {
    const c = president(90);
    const h = house(c);
    clean(h.deskBlock());
    h.deskAction('deskAgenda', 'plan:dorf');
    expect(h.assemblyCard()).toContain('years:5');
    h.deskAction('deskAgenda', 'years:5');
    h.deskAction('deskVote', '');
    expect(planOf(c)).toMatchObject({ id: 'dorf', years: 5 });
    expect(h.planCard()).toContain('Ein Verein für alle');
    h.deskAction('deskExpert', 'recht');
    expect(h.expertCard()).toContain('Verabschieden');
    until(c, (k) => dueCouncils(k).includes('scouts'));
    expect(h.councilCount()).toBeGreaterThan(0);
    clean(h.councilCards());
    h.deskAction('deskSearch', 'pos:gk');
    h.deskAction('deskSearch', 'effort:0');
    h.deskAction('deskSearch', 'go');
    expect(searchOf(c)).toMatchObject({ pos: 'gk', effort: 0 });
    clean(h.deskBlock());
    h.deskAction('deskEvery', 'stab:3');
    expect(councilEvery(c, 'stab')).toBe(3);
    // Gutachten und Übernahme über die Oberfläche
    experts(c).recht.used -= 10;
    const area = Object.keys(MATTERS).find((id) => MATTERS[id].area === 'verband' && MATTERS[id].options.some((o) => o.run.odds));
    desk(c).items = [{ id: area, ctx: {}, choice: null, text: null }];
    desk(c).spent = 0;
    h.deskAction('deskAdvice', '0');
    expect(h.deskItems()).toMatch(/\d von 10: /);
    h.deskAction('deskTeam', '0');
    expect(h.deskItems()).toContain('deskLend');
    const free = optionsOf(c, desk(c).items[0]).find((o) => !o.off);
    h.deskAction('deskLend', `0:${free.i}`);
    expect(desk(c).items[0].choice).toBe(free.i);
    expect(eveningsLeft(c)).toBe(DESK.evenings);
    clean(h.deskBlock());
  });

  it('übersteht Speichern und Laden, neue Saison beginnt mit frischem Kalender', () => {
    const c = president(91);
    holdAssembly(c, { plan: 'jugend', years: 3 });
    for (let k = 0; k < 4; k++) playRound(c);
    const load = migrateCareer(JSON.parse(JSON.stringify(c))) ?? JSON.parse(JSON.stringify(c));
    expect(load.councils).toEqual(c.councils);
    while (!seasonOver(c)) playRound(c);
    expect(Object.keys(councils(c).open)).toHaveLength(0);
    if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
    nextSeason(c);
    expect(councils(c).next).toEqual(COUNCIL.start);
    expect(assembly(c).held).not.toBe(c.season);
    expect(Number.isFinite(board(c).trust)).toBe(true);
  });
});
