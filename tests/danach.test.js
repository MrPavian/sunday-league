// Wie es nach einem Lebensweg weitergeht (ROADMAP 79, src/career/afterwards.js): der Gerettete, der Nachlass, das offene Ohr –
// und die Mannschaft, die Anteil nimmt.
import { beforeEach, describe, expect, it } from 'vitest';
import { AFTER, AFTER_EVENTS, estate, estateSum, later, laterWeek, saved } from '../src/career/afterwards.js';
import { createCareer, finishRound, humanClub, playerOf, startWeek } from '../src/career/career.js';
import { eventView, resolveEvent, rolledEventIds } from '../src/career/events.js';
import { elders, farewell, FAREWELL, farewellWeek, LIFEPATHS, people } from '../src/career/farewell.js';
import { HEALTH, HEALTH_EVENTS } from '../src/career/health.js';
import { museum } from '../src/career/museum.js';
import { setHeavy } from '../src/career/privat.js';
import { setRelation } from '../src/career/relations.js';
import { setLang } from '../src/core/i18n.js';
import { createRng } from '../src/core/rng.js';

beforeEach(() => {
  LIFEPATHS.on = false;
  setLang('de');
});
const mates = (c) => humanClub(c).squad.filter((i) => i !== c.coach?.idx && playerOf(c, i).age >= 18);
const ready = (seed = 5) => {
  const c = createCareer({ seed });
  LIFEPATHS.on = true;
  c.week.event = null;
  c.health = { drawn: c.season };
  return c;
};
// Vorgemerktes sofort fällig machen und als Entscheidung setzen.
const fire = (c) => {
  for (const x of c.later) Object.assign(x, { season: c.season, round: c.round });
  c.week.event = null;
  return laterWeek(c);
};

describe('Vormerken', () => {
  it('kommt nach den vorgesehenen Wochen, über das Saisonende hinweg in der nächsten Saison; gezogen wird nichts davon', () => {
    const c = ready();
    const n = c.fixtures.length;
    later(c, 'gerettet_dank', 2, { name: 'Karl Test', age: 60 });
    expect(c.later[0]).toMatchObject({ season: 1, round: 2 });
    expect(laterWeek(c)).toBe(false);
    c.round = 2;
    expect(laterWeek(c)).toBe(true);
    expect(c.week.event.id).toBe('gerettet_dank');
    expect(c.later).toEqual([]);
    c.round = n - 2;
    later(c, 'gerettet_dank', 6, { name: 'Karl Test', age: 60 });
    expect(c.later[0].season).toBe(2);
    expect(c.later[0].round).toBeGreaterThanOrEqual(0);
    expect(c.later[0].round).toBeLessThanOrEqual(n - 2);
    expect(Object.keys(AFTER_EVENTS).filter((id) => rolledEventIds().includes(id))).toEqual([]);
  });
});

describe('Der Gerettete', () => {
  it('kommt wieder und gehört danach zu den guten Seelen; die Spende bezahlt genau den Defibrillator', () => {
    for (const choice of [0, 1, 2]) {
      const c = ready();
      saved(c);
      expect(fire(c)).toBe(true);
      const { name } = c.week.event.ctx;
      const before = { cash: c.cash, mood: c.mood };
      resolveEvent(c, choice);
      expect(elders(c).some((e) => e.name === name && e.kind === 'gerettet')).toBe(true);
      expect(people(c).some((p) => p.name === name)).toBe(true);
      if (choice === 1) {
        expect(c.health.aed).toBe(c.season);
        expect(c.cash - before.cash).toBe(Math.ceil(HEALTH.aed / AFTER.donation) * AFTER.donation - HEALTH.aed);
      } else {
        expect(c.cash).toBe(before.cash);
        expect(c.mood).toBeGreaterThan(before.mood);
      }
    }
    // Hängt schon einer, bleibt die Spende in der Kasse.
    const c = ready();
    c.health.aed = 1;
    saved(c);
    fire(c);
    const cash = c.cash;
    resolveEvent(c, 1);
    const gift = c.cash - cash;
    expect(gift % AFTER.donation).toBe(0);
    expect(gift).toBeGreaterThanOrEqual(AFTER.guests[0] * AFTER.donation);
    expect(gift).toBeLessThanOrEqual(AFTER.guests[1] * AFTER.donation);
  });
});

describe('Der Nachlass', () => {
  it('auf jeden Abschied folgt Post der Familie, bei etwa einem Viertel mit Geld', () => {
    let money = 0;
    const n = 400;
    for (let seed = 1; seed <= n; seed++) {
      const c = { seed, season: 4, round: 3, fixtures: Array(10).fill([]) };
      estate(c, { name: 'Karl Test' });
      expect(c.later).toHaveLength(1);
      if (c.later[0].id !== 'nachlass_geld') continue;
      money++;
      expect(c.later[0].ctx.sum).toBeGreaterThanOrEqual(100);
    }
    expect(money / n).toBeGreaterThan(AFTER.money - 0.07);
    expect(money / n).toBeLessThan(AFTER.money + 0.07);
  });

  it('Erbe: 100 bis 1.000.000 €, je höher, desto seltener', () => {
    const rng = createRng(4711);
    const n = 100000;
    const sums = Array.from({ length: n }, () => estateSum(rng));
    expect(Math.min(...sums)).toBe(100);
    expect(Math.max(...sums)).toBeLessThanOrEqual(1000000);
    expect(Math.max(...sums)).toBeGreaterThan(900000);
    expect(sums.every(Number.isInteger)).toBe(true);
    const over = (x) => sums.filter((s) => s > x).length / n;
    expect(over(1000)).toBeCloseTo(0.4, 1);
    expect(over(10000)).toBeCloseTo(0.1, 2);
    expect(over(100000)).toBeCloseTo(0.01, 2);
    expect(over(500000)).toBeLessThan(over(100000) / 2);
  });

  it('großes Erbe: Trikots und Fest kosten höchstens 1.000 €, der Rest bleibt; es steht in der Zeitung und in der Chronik', () => {
    for (const choice of [0, 1, 2]) {
      const c = ready();
      c.later = [{ id: 'nachlass_geld', ctx: { name: 'Karl Test', female: false, elder: 'platzwart', role: null, sum: 250000 } }];
      fire(c);
      const cash = c.cash;
      const text = resolveEvent(c, choice);
      expect(c.cash - cash).toBe(choice === 2 ? 250000 : 249000);
      expect(/249\.000/.test(text)).toBe(choice !== 2);
      expect(c.pendingNews.at(-1)).toContain('250.000');
    }
  });

  it('jede Entscheidung wirkt gleich auf die Stimmung; Geld für Jugend oder Fest wird ganz ausgegeben, sonst bleibt es in der Kasse', () => {
    for (const id of ['nachlass_geld', 'nachlass_stueck']) {
      const moods = [0, 1, 2].map((choice) => {
        const c = ready();
        farewell(c, { kind: 'elder', name: 'Karl Test', age: 80, elder: 'platzwart' });
        c.later = [{ id, ctx: { name: c.farewell.dead[0].name, female: false, elder: 'platzwart', role: null, sum: 300 } }];
        fire(c);
        const before = { cash: c.cash, mood: c.mood };
        resolveEvent(c, choice);
        expect(c.cash - before.cash).toBe(id === 'nachlass_geld' && choice === 2 ? 300 : 0);
        if (id === 'nachlass_stueck') expect(!!museum(c).memory[0].memento).toBe(choice === 0);
        return Math.round((c.mood - before.mood) * 1000);
      });
      expect(new Set(moods).size).toBe(1);
      expect(moods[0]).toBeGreaterThan(0);
    }
  });

  it('bleibt aus, wenn „Schwere Ereignisse“ abgeschaltet werden', () => {
    const c = ready();
    estate(c, { name: 'Karl Test' });
    setHeavy(c, false);
    expect(fire(c)).toBe(false);
    expect(c.later).toEqual([]);
  });
});

describe('Die Mannschaft nimmt Anteil', () => {
  it('Trauer: Die Stimmung sinkt und kommt nach drei Wochen zurück', () => {
    const c = ready();
    c.farewell = { dead: [], drawn: c.season };
    const before = c.mood;
    farewell(c, { kind: 'elder', name: 'Karl Test', age: 80, elder: 'platzwart' });
    expect(c.mood).toBeCloseTo(before - FAREWELL.mood, 5);
    farewellWeek(c);
    expect(c.mood).toBeCloseTo(before - FAREWELL.mood, 5);
    c.round += FAREWELL.mournWeeks;
    farewellWeek(c);
    expect(c.mood).toBeCloseTo(before, 5);
    farewellWeek(c);
    expect(c.mood).toBeCloseTo(before, 5); // nur einmal
  });

  it('Depression: Der beste Freund fährt vorbei, seine Form leidet mit; nach der Rückkehr will er für andere da sein', () => {
    const c = ready();
    const [s, f] = mates(c);
    setRelation(c, s, f, 'schulfreunde');
    for (const i of mates(c).slice(2)) setRelation(c, s, i, null);
    const form = c.players[f].form ?? 0;
    const ctx = { s };
    c.week.event = { id: 'tief', ctx, members: [s], text: HEALTH_EVENTS.tief.text(c, ctx), options: ['', '', ''], choice: null, result: null };
    resolveEvent(c, 0);
    expect(c.players[f].form).toBeLessThan(form);
    expect(c.week.chat.some((m) => m.from === f && /Mittwoch/.test(m.text))).toBe(true);
    for (let n = 0; n < 60 && c.health.low; n++) {
      if (c.week?.event && c.week.event.choice == null) c.week.event.choice = 0;
      for (const m of c.fixtures[c.round] ?? []) m.result ??= { home: 1, away: 0 };
      if (c.round < c.fixtures.length) finishRound(c);
      else c.season++, (c.round = 0);
      if (!c.week || c.week.breakWeek) startWeek(c);
    }
    expect(c.health.low).toBe(null);
    expect(c.later.some((x) => x.id === 'offenes_ohr' && x.ctx.s === s)).toBe(true);
    fire(c);
    resolveEvent(c, 0);
    expect(c.health.talk).toBe(s);
  });
});

it('alle Texte in beiden Sprachen vollständig', () => {
  for (const lang of ['de', 'en']) {
    setLang(lang);
    for (const [id, def] of Object.entries(AFTER_EVENTS))
      for (let k = 0; k < 3; k++)
        for (const x of [{ elder: 'zaun', female: true }, { elder: null, role: 'platzwart', sum: 640000 }, { elder: null, role: null }]) {
          const c = ready();
          c.later = [{ id, ctx: { sum: 300, ...x, name: 'Karl Test', age: 61, s: mates(c)[0] } }];
          expect(fire(c)).toBe(true);
          // Auch nach einem Sprachwechsel mitten im Ereignis: Text und Antworten in der neuen Sprache.
          c.week.event.text = 'alt';
          const v = eventView(c, c.week.event);
          expect(v.text).not.toBe('alt');
          for (const t of [v.text, ...v.options, resolveEvent(c, k)]) {
            expect(typeof t).toBe('string');
            expect(t).not.toMatch(/undefined|null|NaN|\$\{/);
          }
          expect(def.options).toHaveLength(3);
        }
  }
});
