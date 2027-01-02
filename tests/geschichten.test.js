import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, finishRound, humanClub, migrateCareer, nextSeason, seasonOver } from '../src/career/career.js';
import { DESK, desk, openTales, optionsOf, settle, startWeek } from '../src/career/desk.js';
import { AREAS, MATTERS, price } from '../src/career/deskmatters.js';
import { appointCoach, coachApplicants } from '../src/career/president.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

// Geschichten über mehrere Wochen und eigene Anliegen je Ligastufe (ROADMAP 89 a).
function president(seed = 41, level = 1) {
  const c = createCareer({ seed, coach: { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'president' } });
  c.level = level;
  c.cash = 1e8;
  if (!c.hired) expect(appointCoach(c, coachApplicants(c)[0]).ok).toBe(true);
  return c;
}
function playRound(c) {
  const me = humanClub(c).id;
  for (const f of currentFixtures(c)) f.result = f.home === me ? { home: 2, away: 0, goals: [] } : f.away === me ? { home: 0, away: 2, goals: [] } : { home: 1, away: 1, goals: [] };
  finishRound(c);
  if (!c.hired) appointCoach(c, coachApplicants(c)[0]);
}
const put = (c, id, ctx = MATTERS[id].needs(c, { pick: (a) => a[0] })) => {
  desk(c).items = [{ id, ctx, choice: null, text: null }];
  desk(c).spent = 0;
};
const of = (part) => Object.entries(MATTERS).filter(([, m]) => m.part === part);
const clean = (t, hint) => {
  expect(typeof t, hint).toBe('string');
  expect(t, hint).not.toMatch(/undefined|NaN|\[object|null/);
};

describe('Präsident auf Dauer', () => {
  let was;
  beforeAll(() => {
    was = { ...DESK };
    Object.assign(DESK, { on: true, stories: true, leagues: true, chains: false }); // die Folgen über Jahre prüft folgen.test.js
  });
  afterAll(() => Object.assign(DESK, was));

  it('Schalter aus: keine Geschichte, kein eigenes Anliegen, kein Zustand', () => {
    Object.assign(DESK, { stories: false, leagues: false, fresh: false });
    const c = president(5);
    for (let k = 0; k < 9; k++) {
      expect(desk(c).items.every((it) => !MATTERS[it.id].part)).toBe(true);
      playRound(c);
    }
    expect(desk(c).due).toBeUndefined();
    expect(openTales(c)).toEqual([]);
    Object.assign(DESK, { stories: true, leagues: true, fresh: true });
  });

  it('jede Ligastufe hat aus jedem Gebiet ein eigenes Anliegen und mindestens fünf Geschichten', () => {
    for (let level = 1; level <= 12; level++) {
      const here = (m) => level >= (m.from ?? 1) && level <= (m.to ?? 12);
      expect(new Set(of('leagues').filter(([, m]) => here(m)).map(([, m]) => m.area)), `Liga ${level}`).toEqual(new Set(Object.keys(AREAS)));
      expect(of('stories').filter(([, m]) => !m.step && here(m)).length, `Liga ${level}`).toBeGreaterThanOrEqual(5);
    }
  });

  it('jede Geschichte geht auf jedem Weg zu Ende, und jeder Abschnitt kommt vor', () => {
    const met = new Set();
    for (const [id, m] of of('stories').filter(([, x]) => !x.step)) {
      const c = president(100, m.from ?? 1);
      // Von jedem Abschnitt aus jede Antwort (und das Liegenlassen) mit zwölf Würfen: welche Abschnitte folgen?
      const next = {};
      const visit = (at, ctx) => {
        if (next[at]) return;
        met.add(at);
        next[at] = new Set();
        const follow = new Map();
        expect(MATTERS[at].tale, at).toBe(m.tale);
        for (let roll = 0; roll < 12; roll++) {
          c.round = roll;
          put(c, at, ctx);
          clean(MATTERS[at].text(c, ctx), at);
          const open = optionsOf(c, desk(c).items[0]).filter((o) => !o.off);
          for (let k = 0; k <= open.length; k++) {
            put(c, at, ctx);
            desk(c).due = [];
            clean(k < open.length ? settle(c, 0, open[k].i) : MATTERS[at].ignore(c, ctx), `${at} ${k}`);
            expect(desk(c).due.length, `${at} ${k}`).toBeLessThanOrEqual(1); // jede Antwort führt zu höchstens einem Abschnitt
            for (const s of desk(c).due) {
              expect(s.in).toBeGreaterThan(0);
              next[at].add(s.id);
              follow.set(s.id, s.ctx);
            }
          }
        }
        for (const [s, x] of follow) visit(s, x);
      };
      visit(id, m.needs(c, { pick: (a) => a[0] }));
      // Kein Kreis (nur die Spielgemeinschaft stellt ihre erste Frage selbst noch einmal) und mindestens zwei Abschnitte
      const depth = (at, path = []) => {
        expect(path, at).not.toContain(at);
        return 1 + Math.max(0, ...[...next[at]].filter((s) => s !== at || at !== 'jsg').map((s) => depth(s, [...path, at])));
      };
      expect(depth(id), id).toBeGreaterThanOrEqual(2);
    }
    expect(of('stories').map(([id]) => id).filter((id) => !met.has(id))).toEqual([]);
  });

  it('eine Entscheidung kommt Wochen später zurück, mit denselben Leuten', () => {
    const c = president(7);
    desk(c).due = [];
    put(c, 'talent', { kid: 'Emre' });
    settle(c, 0, 0);
    expect(desk(c).items[0].effects.map((e) => e.text)).toContain('Fortsetzung folgt');
    expect(desk(c).due).toEqual([{ id: 'talent_geld', in: 4, ctx: { kid: 'Emre' } }]);
    expect(openTales(c)).toEqual(['Das Talent']);
    for (let k = 0; k < 3; k++) {
      startWeek(c);
      expect(desk(c).items.some((it) => it.id === 'talent_geld')).toBe(false);
    }
    startWeek(c);
    expect(desk(c).items[0]).toMatchObject({ id: 'talent_geld', ctx: { kid: 'Emre' }, choice: null });
    const cash = c.cash;
    settle(c, 0, 1);
    expect(c.cash - cash).toBe(price(c, 'ausbildungHalb'));
  });

  it('höchstens ein Abschnitt je Woche, höchstens zwei Geschichten zugleich, keine zweimal in drei Saisons', () => {
    const c = president(12, 5);
    const begun = [];
    for (let y = 0; y < 3; y++) {
      while (!seasonOver(c)) {
        const d = desk(c);
        const tales = d.items.filter((it) => MATTERS[it.id].part === 'stories');
        expect(tales.length).toBeLessThanOrEqual(1);
        expect(new Set(d.items.map((it) => MATTERS[it.id].area)).size).toBe(d.items.length);
        expect(d.items.length).toBeLessThanOrEqual(3);
        for (const it of tales) if (!MATTERS[it.id].step) begun.push(it.id);
        d.items.forEach((it, i) => settle(c, i, optionsOf(c, it).find((o) => !o.off).i));
        expect(d.due.length).toBeLessThanOrEqual(DESK.tales);
        playRound(c);
      }
      if (y < 2) nextSeason(c);
      c.level = 5;
    }
    expect(begun.length).toBeGreaterThan(2);
    const again = begun.filter((id, i) => begun.indexOf(id) !== i && id !== 'jsg'); // die Spielgemeinschaft stellt ihre erste Frage selbst noch einmal
    expect(again).toEqual([]);
  });

  it('über den Sommer bleibt eine Geschichte liegen und wird danach abgerechnet, andere Anliegen nicht', () => {
    const c = president(14);
    while (!seasonOver(c)) playRound(c);
    desk(c).items = [{ id: 'eltern', ctx: {}, choice: null, text: null }, { id: 'getraenke', ctx: {}, choice: null, text: null }];
    desk(c).due = [];
    nextSeason(c);
    expect(desk(c).last).toHaveLength(1);
    expect(desk(c).last[0]).toMatch(/Verdächtigen/);
    expect(desk(c).due).toMatchObject([{ id: 'getraenke_wieder' }]);
  });

  it('geht der Trainer, endet seine Geschichte; der Vizepräsident erledigt keine nebenbei', () => {
    const c = president(15);
    desk(c).due = [{ id: 'lizenz_worte', in: 1, ctx: { name: 'Jemand Anderes' } }];
    startWeek(c);
    expect(desk(c).items.some((it) => it.id === 'lizenz_worte')).toBe(false);
    desk(c).due = [{ id: 'lizenz_worte', in: 1, ctx: { name: c.hired.name } }];
    startWeek(c);
    expect(desk(c).items[0].id).toBe('lizenz_worte');
    (c.assembly ??= {}).offices = { ...c.assembly.offices, vize: { kind: 'kennt', name: 'Uschi Test' } };
    for (let k = 0; k < 12; k++) {
      c.round = k % 8;
      desk(c).due = [];
      desk(c).items = [{ id: 'getraenke', ctx: {}, choice: null, text: null }];
      startWeek(c);
      expect(desk(c).last[0]).toMatch(/^Liegen geblieben/);
    }
  });

  it('der Schreibtisch zeigt Fortsetzung und laufende Geschichten, auch nach dem Laden', () => {
    const c = president(16);
    desk(c).due = [{ id: 'jsg_farben', in: 3, ctx: { club: 'FC Nebenan' } }];
    put(c, 'talent_weg', { kid: 'Mika' });
    const again = JSON.parse(JSON.stringify(c));
    const load = migrateCareer(again) ?? again;
    for (const k of [c, load]) {
      const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
      h.career = k;
      const html = h.deskItems();
      expect(html).toContain('Fortsetzung');
      expect(html).toContain('Läuft noch: Die Spielgemeinschaft');
      expect(html).toContain('Mika ruft an');
    }
  });
});
