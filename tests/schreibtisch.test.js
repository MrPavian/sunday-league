import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createCareer, currentFixtures, finishRound, humanClub, humanFixture, migrateCareer, nextSeason, playerOf, seasonOver } from '../src/career/career.js';
import { assembly, assemblyDue, ASSEMBLY, candidates, holdAssembly, OATHS, oathsFor, officeOf } from '../src/career/assembly.js';
import { BUDGET, canPlan, forecast, POTS, potsOf, setPot, weekCost } from '../src/career/clubbudget.js';
import { answerCoach, canTalk, contractEnd, demand, talkCoach, topicsFor } from '../src/career/coachtalk.js';
import { DESK, desk, deskOn, eveningsLeft, growthOf, openItems, optionsOf, settle, startWeek } from '../src/career/desk.js';
import { CASH_RULE, cashRule } from '../src/career/debt.js';
import { MATTERS, pay, price } from '../src/career/deskmatters.js';
import { PRICES } from '../src/career/deskprices.js';
import { appointCoach, coachApplicants } from '../src/career/president.js';
import { board } from '../src/career/pressure.js';
import { canSeat, guestName, GUESTS, guestsFor, HALF, halfChoice, halfDue, halfOptions, seat } from '../src/career/stand.js';
import { createRng } from '../src/core/rng.js';
import { HalftimePanel } from '../src/ui/HalftimePanel.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

// Der Schreibtisch des Präsidenten (ROADMAP 84). Der Schalter steht nur in diesen Tests an, solange er im Spiel aus ist.
const input = (mode = 'president') => ({ first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode });
function president(seed = 41, level = 1) {
  const c = createCareer({ seed, coach: input() });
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
const house = (c) => {
  const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
  h.career = c;
  return h;
};

describe('Schalter aus', () => {
  it('nichts ändert sich: kein Schreibtisch, kein Zustand, keine Bildschirme', () => {
    const was = DESK.on;
    DESK.on = false;
    const c = president();
    playRound(c);
    expect(c.desk).toBeUndefined();
    expect(c.budget).toBeUndefined();
    expect(c.assembly).toBeUndefined();
    expect(growthOf(c, 'youth')).toBe(1);
    const h = house(c);
    expect(h.deskBlock() + h.coachTalkBlock() + h.standBlock() + h.deskHint()).toBe('');
    expect(h.deskCount()).toBe(0);
    DESK.on = was;
  });
});

describe('Schreibtisch des Präsidenten', () => {
  let was;
  beforeAll(() => {
    was = DESK.on;
    DESK.on = true;
  });
  afterAll(() => {
    DESK.on = was;
  });

  it('nur für Präsidenten: Ein Trainer bekommt nichts davon', () => {
    const c = createCareer({ seed: 42, coach: input('coachOnly') });
    playRound(c);
    expect(deskOn(c, 'matters')).toBe(false);
    expect(c.desk).toBeUndefined();
    expect(assemblyDue(c)).toBe(false);
    expect(house(c).deskBlock()).toBe('');
  });

  it('jede Woche ein bis drei Anliegen aus verschiedenen Ecken; dieselbe Saat gibt dieselben', () => {
    const a = president(7), b = president(7);
    for (let k = 0; k < 8; k++) {
      const items = desk(a).items;
      expect(items.length).toBeGreaterThanOrEqual(1);
      expect(items.length).toBeLessThanOrEqual(3);
      expect(new Set(items.map((it) => MATTERS[it.id].area)).size).toBe(items.length);
      expect(desk(b).items).toEqual(items);
      playRound(a);
      playRound(b);
    }
  });

  it('erledigen kostet einen Abend und den genannten Betrag; ohne freien Abend geht nichts mehr', () => {
    const c = president(9);
    const d = desk(c);
    d.items = [{ id: 'maeher', ctx: {}, choice: null, text: null }, { id: 'eltern', ctx: {}, choice: null, text: null }, { id: 'papierkram', ctx: {}, choice: null, text: null }];
    const cash = c.cash;
    const cost = optionsOf(c, d.items[0])[0].cost;
    expect(cost).toBe(price(c, MATTERS.maeher.options[0].cost));
    expect(settle(c, 0, 0)).toBeTruthy();
    expect(cash - c.cash).toBe(cost);
    expect(settle(c, 0, 1)).toBe(null); // schon erledigt
    expect(eveningsLeft(c)).toBe(DESK.evenings - 1);
    expect(settle(c, 1, 0)).toBeTruthy();
    expect(eveningsLeft(c)).toBe(0);
    expect(settle(c, 2, 0)).toBe(null);
    expect(openItems(c)).toHaveLength(1);
  });

  it('zu teuer: Die Möglichkeit ist gesperrt und kostet nichts', () => {
    const c = president(9);
    c.cash = 0;
    desk(c).items = [{ id: 'maeher', ctx: {}, choice: null, text: null }];
    expect(optionsOf(c, desk(c).items[0])[0].off).toBe(true);
    expect(settle(c, 0, 0)).toBe(null);
    expect(c.cash).toBe(0);
  });

  it('echte Preise: Ein Mäher kostet überall gleich viel, ein Kuchen auch, und nichts wird in höheren Ligen billiger', () => {
    const at = (level) => (key) => price({ level }, key);
    for (let level = 1; level <= 12; level++) {
      expect(at(level)('maeherNeu')).toBe(2500);
      expect(at(level)('maeherAlt')).toBeLessThan(2500);
      expect(at(level)('kuchen')).toBe(10);
      if (level > 1) for (const key of Object.keys(PRICES)) expect(at(level)(key), key).toBeGreaterThanOrEqual(at(level - 1)(key));
    }
    for (const [id, m] of Object.entries(MATTERS)) for (const o of m.options) if (o.cost) expect(PRICES[o.cost], id).toBeTruthy();
  });

  it('wer einen neuen Mäher kauft, hat vier Saisons Ruhe', () => {
    const c = president(9);
    desk(c).items = [{ id: 'maeher', ctx: {}, choice: null, text: null }];
    expect(settle(c, 0, 0)).toBeTruthy();
    const year = c.season;
    for (let k = 0; k < 30; k++) {
      c.season = year + (k % 4);
      c.round = k % 9;
      startWeek(c);
      expect(desk(c).items.some((it) => it.id === 'maeher')).toBe(false);
    }
  });

  it('ein Ordnungsgeld drückt die Kasse nicht ins Minus: Der Vorstand gleicht aus, höchstens einmal je Woche gezählt; ohne Vorstand der Kassenwart', () => {
    const c = president(9);
    c.cash = 10;
    const trust = board(c).trust;
    pay(c, 'Ordnungsgeld', 'gefehlt');
    pay(c, 'Mahngebühr', 'mahnung');
    expect(c.cash).toBe(0);
    expect(cashRule(c)).toBe('vorstand');
    expect(c.debt.bailouts).toBe(1);
    expect(board(c).trust).toBe(trust - CASH_RULE.trustHit);
    const k = president(9);
    delete k.pressure;
    k.cash = 10;
    expect(cashRule(k)).toBe('stilllegen');
    pay(k, 'Ordnungsgeld', 'gefehlt');
    expect(k.cash).toBe(0);
    expect(k.week.chat.at(-1).text).toMatch(/Kassenwart/);
    k.difficulty = 'hart';
    expect(cashRule(k)).toBe('schulden');
    pay(k, 'Ordnungsgeld', 'gefehlt');
    expect(k.cash).toBe(-price(k, 'gefehlt'));
  });

  it('was liegen bleibt, hat Folgen und steht in der nächsten Woche da', () => {
    const c = president(11);
    desk(c).items = [{ id: 'eltern', ctx: {}, choice: null, text: null }];
    playRound(c);
    expect(desk(c).last).toHaveLength(1);
    expect(desk(c).last[0]).toMatch(/^Liegen geblieben/);
    expect(c.week.chat.some((m) => m.text === desk(c).last[0])).toBe(true);
    expect(house(c).deskItems()).toContain('Liegen geblieben');
  });

  it('alle Anliegen, Antworten und Folgen laufen in allen Ligen, die sie betreffen', () => {
    const fresh = {}; // dieselben Karrieren wie president(20 + k), nur einmal gegründet und dann kopiert
    for (const level of [1, 4, 8, 9, 11, 12]) {
      for (const [id, m] of Object.entries(MATTERS)) {
        if (level < (m.from ?? 1) || level > (m.to ?? 12)) continue;
        for (let k = 0; k <= m.options.length; k++) {
          const c = structuredClone((fresh[k] ??= president(20 + k, 1)));
          c.level = level;
          c.cash = 1e8;
          const ctx = m.needs(c, createRng(5)) ?? {};
          const it = { id, ctx, choice: null, text: null };
          desk(c).items = [it];
          desk(c).spent = 0;
          const texts = [m.text(c, ctx)];
          if (k < m.options.length) {
            if (optionsOf(c, it)[k].off) continue; // passt gerade nicht (z. B. kein eigener Platz)
            texts.push(settle(c, 0, k));
          } else texts.push(m.ignore(c, ctx, createRng(6)));
          for (const t of texts) {
            expect(typeof t, `${id} ${k}`).toBe('string');
            expect(t, `${id} ${k}`).not.toMatch(/undefined|NaN|\[object|null/);
            expect(t.length).toBeGreaterThan(10);
          }
          expect(Number.isFinite(c.cash) && Number.isFinite(c.mood ?? 0) && Number.isFinite(c.hired.happy), id).toBe(true);
        }
      }
    }
  });

  it('das Entwicklungskonto ist gedeckelt und beginnt jede Saison neu', () => {
    const c = president(13);
    for (let k = 0; k < 60; k++) {
      desk(c).items = [{ id: 'eltern', ctx: {}, choice: null, text: null }];
      desk(c).spent = 0;
      settle(c, 0, 1);
      MATTERS.eltern.ignore(c, {}, createRng(k));
    }
    expect(Math.abs(desk(c).growth.youth)).toBeLessThanOrEqual(0.2);
    expect(growthOf(c, 'youth')).toBeCloseTo(1 + desk(c).growth.youth, 10);
    while (!seasonOver(c)) playRound(c);
    nextSeason(c);
    expect(desk(c).growth).toEqual({ youth: 0, team: 0 });
  });

  describe('Haushaltsplan', () => {
    it('normal kostet nichts; großzügig kostet, sparsam bringt nur einen Teil davon', () => {
      const c = president(15);
      expect(weekCost(c)).toBe(0);
      expect(setPot(c, 'jugend', 1)).toBe(true);
      const up = weekCost(c);
      expect(up).toBeGreaterThan(0);
      setPot(c, 'jugend', -1);
      expect(weekCost(c)).toBeLessThan(0);
      expect(-weekCost(c)).toBe(Math.round(up * BUDGET.save));
      expect(forecast(c, { trainer: 1, kader: 1, jugend: 1, platz: 1 })).toBeLessThan(forecast(c, potsOf(c)));
    });

    it('bucht jede Woche und wirkt auf Jugend und Mannschaft', () => {
      const c = president(15);
      setPot(c, 'jugend', 1);
      setPot(c, 'trainer', -1);
      const n = c.fixtures.length;
      desk(c).growth = { youth: 0, team: 0 };
      desk(c).items = [];
      playRound(c);
      expect(c.budget.pots).toMatchObject({ jugend: 1, trainer: -1 });
      expect(desk(c).growth.youth).toBeCloseTo(POTS.jugend.up / n, 10);
      expect(desk(c).growth.team).toBeCloseTo(POTS.trainer.down / n, 10);
    });

    it('nach dem ersten Spieltag ist genau ein Nachtrag möglich, er kostet Rückhalt', () => {
      const c = president(16, 4);
      setPot(c, 'platz', 1);
      playRound(c);
      expect(canPlan(c)).toBe(true);
      const trust = board(c).trust;
      expect(setPot(c, 'platz', 0)).toBe(true);
      expect(board(c).trust).toBe(trust - BUDGET.trust);
      expect(canPlan(c)).toBe(false);
      expect(setPot(c, 'platz', 1)).toBe(false);
    });
  });

  describe('Gespräch mit dem Trainer', () => {
    it('ein Thema je Woche, kostet einen Abend', () => {
      const c = president(17);
      const joy = c.hired.happy;
      expect(topicsFor(c)).toContain('lage');
      expect(talkCoach(c, 'lage').lines).toHaveLength(2);
      expect(c.hired.happy).toBeGreaterThan(joy);
      expect(eveningsLeft(c)).toBe(DESK.evenings - 1);
      expect(canTalk(c)).toBe(false);
      expect(talkCoach(c, 'klartext')).toBe(null);
    });

    it('ein versprochener Neuzugang wird eingefordert: gehalten freut ihn, gebrochen nicht', () => {
      for (const kept of [true, false]) {
        const c = president(18);
        expect(talkCoach(c, 'wunsch').ask).toBe('wunsch');
        answerCoach(c, 'yes');
        const pos = c.hired.wish.pos;
        const by = c.hired.wish.by;
        const joy = c.hired.happy;
        if (kept) {
          const idx = c.clubs.filter((k) => !k.human).flatMap((k) => k.squad).find((i) => playerOf(c, i).position === pos);
          for (const k of c.clubs) if (!k.human) k.squad = k.squad.filter((i) => i !== idx);
          humanClub(c).squad.push(idx);
          playRound(c, [1, 1]);
          expect(c.hired.wish).toBe(null);
          expect(c.hired.happy).toBeGreaterThan(joy);
        } else {
          humanClub(c).squad = [...c.hired.wish.had];
          let weeks = 0;
          while (c.round < by && weeks++ < 30) {
            c.hired.wish.had = [...humanClub(c).squad]; // niemand kommt von allein dazu
            playRound(c, [1, 1]);
          }
          expect(c.round).toBe(by);
          expect(c.hired?.wish ?? null).toBe(null);
          expect(c.week.chat.some((m) => /versprochen/.test(m.text))).toBe(true);
        }
      }
    });

    it('Vertrag: verlängern hält ihn; wer ihn auslaufen lässt, steht im Sommer ohne Trainer da', () => {
      for (const extend of [true, false]) {
        const c = president(19);
        const name = c.hired.name;
        c.hired.until = c.season;
        expect(contractEnd(c)).toBe(c.season);
        if (extend) {
          const pay = demand(c, 2);
          expect(pay).toBeGreaterThan(c.hired.salary);
          expect(talkCoach(c, 'vertrag').ask).toBe('vertrag');
          answerCoach(c, '2');
          expect(c.hired.salary).toBe(pay);
          expect(contractEnd(c)).toBe(c.season + 2);
        }
        while (!seasonOver(c)) {
          if (c.hired) c.hired.happy = 80; // hier geht es nur um den Vertrag
          playRound(c, [2, 0]);
        }
        nextSeason(c);
        expect(c.hired?.name === name).toBe(extend);
      }
    });
  });

  describe('Mitgliederversammlung', () => {
    it('Beitrag, Versprechen und Ämter gelten danach; ein zweites Mal gibt es sie nicht', () => {
      const c = president(21);
      expect(assemblyDue(c)).toBe(true);
      const who = candidates(c, 'vize').find((k) => k.kind === 'organisator');
      const r = holdAssembly(c, { fee: 1, oath: 'kasse', vize: 'organisator', jugend: 'lizenz' });
      expect(r.pct).toBeGreaterThanOrEqual(12);
      expect(r.pct).toBeLessThanOrEqual(98);
      expect(officeOf(c, 'vize').name).toBe(who.name);
      expect(eveningsLeft(c)).toBe(DESK.evenings + 1);
      expect(desk(c).growth.youth).toBeCloseTo(ASSEMBLY.youth.lizenz, 10);
      expect(assembly(c).oath).toMatchObject({ id: 'kasse', season: c.season, kept: null });
      expect(holdAssembly(c, {})).toBe(null);
    });

    it('das Versprechen wird im nächsten Jahr geprüft', () => {
      for (const rich of [true, false]) {
        const c = president(22);
        holdAssembly(c, { oath: 'kasse' });
        while (!seasonOver(c)) playRound(c);
        c.cash = rich ? 1e6 : 0;
        nextSeason(c);
        expect(assembly(c).oath.kept).toBe(c.cash > assembly(c).oath.base);
        expect(assembly(c).oath.kept).toBe(rich);
        const html = house(c).assemblyCard();
        expect(html).toContain(rich ? 'gehalten' : 'nicht gehalten');
        expect(holdAssembly(c, {}).lines[0]).toMatch(rich ? /ist gehalten/ : /nicht gehalten/);
      }
    });

    it('nicht einberufen: Die Mitglieder nehmen es übel, und es gibt keine zweite Gelegenheit', () => {
      const c = president(23, 4);
      for (let k = 0; k <= ASSEMBLY.until; k++) playRound(c, [1, 1]);
      expect(assemblyDue(c)).toBe(false);
      expect(c.week.chat.some((m) => /Keine Mitgliederversammlung/.test(m.text))).toBe(true);
    });

    it('jedes Versprechen lässt sich geben und prüfen', () => {
      const c = president(24);
      for (const id of Object.keys(OATHS)) {
        const base = OATHS[id].base(c);
        expect(typeof OATHS[id].label(c)).toBe('string');
        expect(typeof OATHS[id].kept(c, base, { pos: 3 })).toBe('boolean');
      }
      expect(oathsFor(c).length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Tribüne', () => {
    // Bis zum nächsten eigenen Heimspiel vorspulen.
    const toHome = (c) => {
      while (!canSeat(c) && !seasonOver(c)) playRound(c, [1, 1]);
      expect(humanFixture(c).home).toBe(humanClub(c).id);
      return c;
    };

    it('Gast wählen, Pause entscheiden, nach dem Spiel kommt die Reaktion', () => {
      const c = toHome(president(25));
      const cash = c.cash;
      expect(seat(c, 'nachbar')).toBe(true);
      expect(halfDue(c)).toBe(true);
      expect(halfOptions(c).map((o) => o.id)).toEqual(expect.arrayContaining(['runde', 'gast', 'kabine', 'sitzen']));
      expect(halfChoice(c, 'runde', [1, 0])).toBeTruthy();
      expect(cash - c.cash).toBe(price(c, HALF.runde.cost));
      expect(halfChoice(c, 'kabine', [1, 0])).toBe(null); // nur eine Entscheidung je Pause
      playRound(c, [3, 0]);
      expect(c.week.chat.some((m) => /Auf der Tribüne/.test(m.text))).toBe(true);
    });

    it('alle Gäste und Pausen laufen ohne Fehler, bei Führung und Rückstand', () => {
      for (const id of Object.keys(HALF)) for (const score of [[2, 0], [0, 2]]) {
        const c = toHome(president(26, 3));
        seat(c, 'nachbar');
        const text = halfChoice(c, id, score);
        expect(text, id).toMatch(/\S{3}/);
        expect(text).not.toMatch(/undefined|NaN/);
      }
      const c = toHome(president(27, 3));
      const rng = createRng(1);
      for (const id of guestsFor(c)) for (const end of ['win', 'lose']) expect(GUESTS[id][end](c, rng)).toMatch(/\S{3}/);
    });

    it('ein Sponsor als Gast: der Eingeladene, sonst der unzufriedenste; ein Sieg stimmt ihn freundlicher, ausgeschaltet gibt es ihn nicht', () => {
      const c = toHome(president(28, 3));
      c.sponsors = [{ id: 'klinikum', rel: 60, slot: 'trikot' }, { id: 'baecker', name: 'Bäcker', boss: 'Frau Krume', rel: 40, slot: 'bande' }];
      const was = DESK.sponsor;
      DESK.sponsor = false;
      expect(guestsFor(c)).not.toContain('sponsor');
      DESK.sponsor = true;
      try {
        expect(guestName(c, 'sponsor')).toContain('Bäcker');
        c.sponsors[0].guest = c.season * 100 + c.round;
        expect(seat(c, 'sponsor')).toBe(true);
        expect(c.desk.stand.sponsor).toBe('klinikum');
        const rng = createRng(1);
        for (const [end, sign] of [['win', 1], ['lose', -1]]) {
          const rel = c.sponsors[0].rel;
          expect(GUESTS.sponsor[end](c, rng)).not.toMatch(/undefined|null/);
          expect(Math.sign(c.sponsors[0].rel - rel)).toBe(sign);
        }
        c.sponsors = []; // der Vertrag ist weg, bevor abgerechnet wird
        expect(() => playRound(c, [3, 0])).not.toThrow();
      } finally {
        DESK.sponsor = was;
      }
    });

    it('in der Pause des 3D-Spiels öffnet sich die Wahl, danach steht der Satz da', () => {
      const root = { addEventListener(_, f) { this.click = f; }, hidden: true, innerHTML: '', querySelector: () => null, classList: { add() {}, remove() {}, toggle() {} } };
      vi.stubGlobal('window', { addEventListener() {} });
      const panel = new HalftimePanel(root);
      vi.unstubAllGlobals();
      const picked = [];
      const teams = [{ name: 'FC Eins' }, { name: 'SV Zwei' }];
      panel.openStand({ teams, score: [1, 0] }, 1, { options: [{ id: 'sitzen', label: 'Sitzen', note: '' }, { id: 'runde', label: 'Runde', note: '5 €', off: true }], pick: (id) => (picked.push(id), 'Der Kaffee ist dünn.') });
      expect(root.innerHTML).toContain('SV Zwei 0:1 FC Eins');
      expect(root.innerHTML).toMatch(/data-id="runde" disabled/);
      panel.openedAt = -1e6;
      root.click({ target: { closest: () => ({ dataset: { action: 'stand', id: 'sitzen' } }) } });
      expect(picked).toEqual(['sitzen']);
      expect(root.innerHTML).toContain('Der Kaffee ist dünn.');
      expect(root.innerHTML).not.toContain('data-action="stand"');
    });
  });

  it('die Bildschirme zeigen alles an, die Knöpfe wirken', () => {
    const c = president(28);
    const h = house(c);
    const all = h.tab_me();
    for (const id of ['assembly', 'desk', 'budget', 'coach-talk']) expect(all).toContain(`data-testid="${id}"`);
    expect(all).not.toMatch(/undefined|NaN|\[object/);
    expect(h.deskHint()).toContain('Mitgliederversammlung');
    expect(h.deskCount()).toBe(openItems(c).length + 1);
    h.deskAction('deskAgenda', 'fee:1');
    h.deskAction('deskAgenda', 'oath:kasse');
    h.deskAction('deskAgenda', 'vize:kennt');
    h.deskAction('deskVote');
    expect(assembly(c).oath.id).toBe('kasse');
    expect(h.assemblyCard()).toContain('data-testid="assembly-result"');
    h.deskAction('deskPot', 'trainer:1');
    expect(potsOf(c).trainer).toBe(1);
    h.deskAction('deskTalk', 'wunsch');
    expect(h.coachTalkBlock()).toContain('data-action="deskAnswer"');
    h.deskAction('deskAnswer', 'no');
    expect(h.coachTalkBlock()).not.toContain('data-action="deskAnswer"');
    const i = desk(c).items.findIndex((it) => optionsOf(c, it).some((o) => !o.off));
    h.deskAction('deskPick', `${i}:${optionsOf(c, desk(c).items[i]).find((o) => !o.off).i}`);
    expect(desk(c).items[i].text).toBeTruthy();
    expect(h.deskItems()).toContain('reply ok');
  });

  it('alte Spielstände ohne Schreibtisch laden und laufen eine Saison weiter', () => {
    DESK.on = false;
    const old = president(29);
    playRound(old);
    DESK.on = true;
    const c = migrateCareer(JSON.parse(JSON.stringify(old)));
    expect(c.desk).toBeUndefined();
    startWeek(c);
    expect(desk(c).items.length).toBeGreaterThan(0);
    while (!seasonOver(c)) playRound(c, [1, 0]);
    nextSeason(c);
    const back = migrateCareer(JSON.parse(JSON.stringify(c)));
    expect(back.desk).toEqual(c.desk);
    expect(house(back).tab_me()).toContain('data-testid="desk"');
  });
});
