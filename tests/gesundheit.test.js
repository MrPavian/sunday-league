// Lebenswege, Teile Krankheit, Rückkehr nach Verletzung und Psyche (ROADMAP 79 c, d, e; src/career/health.js).
import { beforeEach, describe, expect, it } from 'vitest';
import { createCareer, finishRound, humanClub, playerOf, seasonOver, startWeek } from '../src/career/career.js';
import { eventView, resolveEvent, rolledEventIds } from '../src/career/events.js';
import { LIFEPATHS } from '../src/career/farewell.js';
import { depressionRate, drawHeavy, HEALTH, HEALTH_EVENTS, healthWeek, heartRate, invalidOut, kneeBack, tearsAgain } from '../src/career/health.js';
import { derbyThisWeek } from '../src/career/derby.js';
import { endCareer, INJURY_EVENTS } from '../src/career/injuries.js';
import { setHeavy } from '../src/career/privat.js';
import { createRng } from '../src/core/rng.js';
import { getLang, setLang } from '../src/core/i18n.js';

beforeEach(() => {
  LIFEPATHS.on = false;
  setLang('de');
});

const mates = (c) => humanClub(c).squad.filter((i) => i !== c.coach?.idx && playerOf(c, i).age >= 18);
// Karriere mitten in der Saison, ohne Derby und ohne offene Entscheidung.
function ready(seed = 5, season = 1) {
  const c = createCareer({ seed });
  LIFEPATHS.on = true;
  c.season = season;
  for (let n = 0; n < 6 && (derbyThisWeek(c) || !n); n++) next(c);
  Object.assign(c.week, { event: null });
  c.flags.injuryNews = c.flags.invalid = null;
  c.eventLog = [];
  c.health = { drawn: c.season, careRound: 99, slump: c.season };
  for (const i of mates(c)) Object.assign(c.players[i], { injuryWeeks: 0, awayWeeks: 0 });
  return c;
}
function next(c) {
  for (const f of c.fixtures[c.round]) f.result ??= { home: 1, away: 0 };
  finishRound(c);
  if (c.week?.breakWeek) startWeek(c);
}

describe('Schalter', () => {
  it('ausgeschaltet bleibt der Spielstand, wie er ist, und nichts davon wird ausgelost', () => {
    const c = createCareer({ seed: 5 });
    for (let n = 0; n < 4 && !seasonOver(c); n++) next(c);
    expect(c.health).toBeUndefined();
    const s = mates(c)[0];
    kneeBack(c, s, { type: 'kreuzband' });
    expect(c.players[s].knee).toBeUndefined();
    expect(tearsAgain(c, s, 1)).toBe(false);
    LIFEPATHS.on = true;
    expect(Object.keys(HEALTH_EVENTS).filter((id) => rolledEventIds().includes(id))).toEqual([]);
  });

  it('ohne „Schwere Ereignisse“ gibt es keine lange Krankheit, kein Herz und keine Depression', () => {
    const c = ready(5, 4);
    setHeavy(c, false);
    for (let k = 0; k < 200; k++) expect(drawHeavy(c, {}, createRng(k))).toBe(null);
    setHeavy(c, true);
    expect([...Array(200).keys()].some((k) => drawHeavy(c, {}, createRng(k)))).toBe(true);
  });
});

describe('Zahlen', () => {
  it('stehen wie in den Quellen', () => {
    expect([17, 20, 35, 50, 70].map(depressionRate)).toEqual([0, 0.043, 0.057, 0.085, 0.05]);
    expect(heartRate(25)).toBe(0);
    expect(heartRate(55)).toBeCloseTo(0.0043, 4); // 3,4 % (45–54) auf 7,7 % (55–64) in zehn Jahren
    expect(heartRate(85)).toBeCloseTo(0.0111, 4);
    for (let a = 31; a < 90; a++) expect(heartRate(a, true)).toBeLessThan(heartRate(a));
  });

  it('das Kreuzband reißt bei 23 % der Rückkehrer unter 25 und bei 20 % der übrigen noch einmal', () => {
    const c = ready();
    const s = mates(c)[0];
    c.players[s].knee = { season: c.season };
    for (const [age, want] of [[22, 0.23], [30, 0.2]]) {
      playerOf(c, s).age = age;
      let hit = 0;
      for (let seed = 1; seed <= 3000; seed++) {
        c.seed = seed * 7919;
        let torn = false;
        for (const season of [0, 1]) for (let r = 0; r < c.fixtures.length; r++) torn ||= tearsAgain({ ...c, season: c.season + season }, s, r);
        hit += torn;
      }
      expect(Math.abs(hit / 3000 - want)).toBeLessThan(0.025);
    }
    expect(tearsAgain({ ...c, season: c.season + 2 }, s, 0)).toBe(false);
  });

  it('Grippe trifft im Schnitt 14 % des Kaders, eine Woche lang', () => {
    let sick = 0;
    let all = 0;
    const base = ready();
    for (let seed = 1; seed <= 200; seed++) {
      const c = structuredClone(base);
      c.seed = seed * 6101;
      c.health.flu = c.round;
      healthWeek(c);
      const out = mates(c).filter((i) => c.players[i].awayWeeks === 1);
      for (const i of out) expect(c.week.availability[i]).toBe('no');
      const lines = out.map((i) => c.week.chat.find((x) => x.from === i)?.text).filter(Boolean);
      expect(new Set(lines).size).toBe(lines.length); // jeder schreibt etwas anderes
      sick += out.length;
      all += mates(c).length;
    }
    expect(Math.abs(sick / all - HEALTH.flu)).toBeLessThan(0.03);
  });
});

describe('Psyche', () => {
  const low = (choice) => {
    const c = ready(5, 3);
    const s = mates(c)[0];
    c.health.due = { id: 'tief', idx: s, round: c.round, club: humanClub(c).id };
    healthWeek(c);
    expect(c.week.event.id).toBe('tief');
    const text = resolveEvent(c, choice);
    expect(text).toContain('0800 1110111'); // Hilfe-Nummer immer dabei
    return { c, s, left: c.health.low.left };
  };

  it('Druck verlängert die Pause, der Weg zum Arzt verkürzt sie, und jeder kommt zurück', () => {
    const [doctor, push, time] = [0, 1, 2].map(low);
    expect(doctor.left).toBeLessThan(time.left);
    expect(time.left).toBeLessThan(push.left);
    for (const { c, s } of [doctor, push, time]) {
      let visits = 0;
      for (let n = 0; n < 30 && c.health.low; n++) {
        c.week.event = null;
        healthWeek(c);
        if (c.week.event?.id === 'tief_besuch') visits++;
        if (c.health.low) expect(c.week.availability[s]).toBe('no');
      }
      expect(c.health.low).toBe(null);
      expect(visits).toBe(1);
      expect(c.players[s].awayWeeks).toBe(0);
      expect(c.week.availability[s]).toBe('yes');
      expect(humanClub(c).squad).toContain(s);
    }
  });

  it('auch auf Englisch mit einer Adresse für Hilfe', () => {
    setLang('en');
    const c = ready(5, 3);
    c.health.due = { id: 'tief', idx: mates(c)[0], round: c.round, club: humanClub(c).id };
    healthWeek(c);
    expect(resolveEvent(c, 0)).toContain('findahelpline.com');
  });
});

describe('Krankheit im Ehrenamt', () => {
  it('die Vertretung springt ein und gibt das Amt nach der Rückkehr wieder ab', () => {
    const c = ready(5, 3);
    const old = { idx: null, name: 'Horst Beispiel', since: 1 };
    c.staff.platzwart = old;
    c.health.due = { id: 'amt_krank', role: 'platzwart', round: c.round, club: humanClub(c).id };
    healthWeek(c);
    expect(c.week.event.id).toBe('amt_krank');
    resolveEvent(c, 0);
    expect(c.staff.platzwart.sub).toBe(true);
    expect(c.staff.platzwart.name).not.toBe(old.name);
    for (let n = 0; n < 20 && c.health.sick; n++) healthWeek(c);
    expect(c.staff.platzwart).toEqual(old);
  });

  it('nach einem Herzproblem bleibt er, geht mit Dank oder entscheidet selbst – niemand stirbt daran', () => {
    for (const choice of [0, 1, 2]) {
      const c = ready(5, 3);
      c.staff.wirt = { idx: null, name: 'Horst Beispiel', since: 1 };
      c.health.due = { id: 'herz', key: 'nHorst Beispiel', round: c.round, club: humanClub(c).id };
      healthWeek(c);
      expect(c.week.event.id).toBe('herz');
      resolveEvent(c, choice);
      if (choice === 0) expect(c.staff.wirt.name).toBe('Horst Beispiel');
      if (choice === 1) expect(c.staff.wirt).toBe(null);
      expect(c.farewell?.dead ?? []).toEqual([]);
    }
  });

  it('erst der Kurs, zwei Jahre später der Defibrillator – und nur, wenn genug in der Kasse ist', () => {
    const c = ready(5, 3);
    c.health.careRound = 0;
    healthWeek(c);
    expect(c.week.event.id).toBe('vorsorge');
    const before = c.cash;
    resolveEvent(c, 0);
    expect(before - c.cash).toBe(93); // zweimal 46,31 €
    const ask = (cash) => ((c.week.event = null), (c.cash = cash), healthWeek(c), c.week.event?.id);
    expect(ask(9000)).toBeUndefined();
    c.season += 2;
    c.health.drawn = c.season;
    c.health.slump = c.season;
    expect(ask(2000)).toBeUndefined();
    expect(ask(9000)).toBe('defi');
    resolveEvent(c, 0);
    expect(c.cash).toBe(9000 - HEALTH.aed);
  });
});

describe('Zusammenbruch am Spielfeldrand', () => {
  it('kommt höchstens einmal je Karriere, geht immer gut aus und erzählt, ob jemand helfen konnte', () => {
    let hits = 0;
    const base = ready(5, 4);
    for (let seed = 1; seed <= 20000; seed++) {
      const c = { ...base, seed: seed * 37, week: { ...base.week, event: null }, health: { ...base.health }, eventLog: [] };
      healthWeek(c);
      if (c.week.event?.id !== 'zusammenbruch') continue;
      hits++;
      expect(c.week.event.text).toContain('Er kommt durch');
      c.week.event = null;
      c.season += 9;
      c.health.drawn = c.season;
      for (let n = 0; n < 5; n++) healthWeek(c);
      expect(c.week.event?.id).not.toBe('zusammenbruch');
    }
    expect(Math.abs((hits / 20000) * base.fixtures.length - HEALTH.collapse)).toBeLessThan(0.025);
    expect(hits).toBeGreaterThan(0);
    const text = (h) => HEALTH_EVENTS.zusammenbruch.text({ ...base, health: h });
    expect(text({})).toContain('Notruf');
    expect(text({ aid: 1 })).toContain('prüfen, rufen, drücken');
    expect(text({ aid: 1, aed: 3 })).toContain('Defibrillator');
  });
});

describe('Nach der Verletzung', () => {
  it('ein Viertel traut sich nach dem Kreuzbandriss nicht zurück', () => {
    let fear = 0;
    const c = ready();
    const s = mates(c)[0];
    for (let seed = 1; seed <= 2000; seed++) {
      c.seed = seed * 31;
      kneeBack(c, s, { type: 'kreuzband' });
      fear += c.players[s].knee.fear;
    }
    expect(Math.abs(fear / 2000 - 0.25)).toBeLessThan(0.03);
    c.players[s].knee.fear = true;
    healthWeek(c);
    expect(c.week.event.id).toBe('knie_angst');
  });

  it('nach der Sportinvalidität kommt er mit einem Plan zurück', () => {
    for (const [choice, role] of [[0, 'Jugendtrainer'], [1, 'Schiedsrichter']]) {
      const c = ready();
      const s = mates(c)[0];
      endCareer(c, s, null);
      invalidOut(c, s);
      healthWeek(c);
      expect(c.week.event).toBe(null); // nicht sofort
      c.season++;
      c.health.drawn = c.season;
      c.health.slump = c.season;
      healthWeek(c);
      expect(c.week.event.id).toBe('umschulung');
      resolveEvent(c, choice);
      expect(c.alumni.find((a) => a.idx === s).role).toBe(role);
    }
  });
});

describe('Texte', () => {
  it('jede Entscheidung funktioniert in beiden Sprachen, auch oft hintereinander', () => {
    for (const lang of ['de', 'en']) {
      setLang(lang);
      expect(getLang()).toBe(lang);
      const base = ready(5, 3);
      for (const [id, def] of Object.entries(HEALTH_EVENTS)) {
        for (let k = 0; k < def.options.length; k++) {
          for (let seed = 1; seed <= 12; seed++) {
            const c = structuredClone(base);
            c.seed = seed;
            const s = mates(c)[0];
            const a = mates(c)[1];
            if (id === 'umschulung') endCareer(c, a, null);
            const role = id === 'herz' && seed % 2 ? null : 'platzwart';
            c.staff.platzwart = { idx: null, name: 'Horst Beispiel', since: 1 };
            const ctx = { s, name: 'Horst Beispiel', names: ['Ali', 'Ben', 'Cem'], role, old: a };
            c.week.event = { id, ctx, members: [], text: def.text(c, ctx), options: def.options.map((o) => (typeof o.label === 'function' ? o.label(c, ctx) : o.label)), choice: null, result: null };
            for (const t of [c.week.event.text, ...c.week.event.options, resolveEvent(c, k)]) {
              expect(typeof t).toBe('string');
              expect(t).not.toMatch(/undefined|null|NaN|\$\{/);
            }
            expect(eventView(c, c.week.event)).toBeTruthy();
          }
        }
      }
    }
    setLang('de');
    const c = ready();
    expect(INJURY_EVENTS.diagnose.text(c, { idx: mates(c)[0], type: 'kreuzband', weeks: 20, again: true })).toContain('Wieder das Kreuzband');
  });
});
