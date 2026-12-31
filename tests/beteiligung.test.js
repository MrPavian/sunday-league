// Trainingsbeteiligung (career/turnout.js): wer kommt, wächst schneller; ausgeschaltet ändert sich nichts.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, humanClub, nextSeason, playerOf, startWeek } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { missChance, ranking, talkTo, TURNOUT, turnoutGrowth } from '../src/career/turnout.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const was = TURNOUT.on;
beforeEach(() => void (TURNOUT.on = true));
afterEach(() => void (TURNOUT.on = was));

const weeks = (n, seed = 5) => {
  const c = createCareer({ seed });
  for (let i = 0; i < n; i++) (c.round = i), (c.week = null), startWeek(c);
  return c;
};

describe('Trainingsbeteiligung', () => {
  it('zählt je Woche, wer da war, und je Woche nur einmal', () => {
    const c = weeks(8), all = ranking(c), before = JSON.stringify(all);
    expect(c.turnout.came).toBeLessThanOrEqual(c.turnout.of);
    expect(all.length).toBeGreaterThan(5);
    expect(all[0].share).toBeGreaterThan(all.at(-1).share);
    c.week = null;
    startWeek(c);
    expect(JSON.stringify(ranking(c))).toBe(before);
  });

  it('die Mannschaft wächst insgesamt gleich, die Fleißigen mehr als die anderen', () => {
    const c = weeks(9), all = ranking(c).filter((r) => r.of >= TURNOUT.least), f = all.map((r) => turnoutGrowth(c, r.idx));
    expect(ranking(c)[0].idx).toBe(all[0].idx); // ein Neuer mit „1 von 1“ steht nicht oben
    expect(f[0]).toBeGreaterThan(1);
    expect(f.at(-1)).toBeLessThan(1);
    expect(Math.abs(f.reduce((s, x) => s + x, 0) / f.length - 1)).toBeLessThan(0.03);
  });

  it('ein Gespräch je Woche: danach fehlt er seltener oder ist beleidigt', () => {
    let nods = 0, sulks = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const c = weeks(3, seed), idx = ranking(c).at(-1).idx, before = missChance(c, idx);
      expect(talkTo(c, idx)).toBeTruthy();
      if (c.players[idx].trainTalk > 0) nods++, expect(missChance(c, idx)).toBeLessThan(before);
      else sulks++, expect(c.players[idx].grumpy).toBeGreaterThan(0);
      expect(talkTo(c, ranking(c)[0].idx)).toBeNull();
    }
    expect(nods).toBeGreaterThan(sulks);
    expect(sulks).toBeGreaterThan(0);
  });

  it('Profis kommen immer, dort gibt es keine Liste; eine neue Saison zählt von vorn', () => {
    const pro = createCareer({ seed: 5 });
    moveTo(pro, ensureLeagues(pro)[11][3].id, 11);
    startWeek(pro);
    expect(pro.turnout).toBeUndefined();
    const c = weeks(8);
    c.round = c.fixtures.length;
    c.week = null;
    nextSeason(c);
    expect(Object.values(c.players).some((r) => r.train?.of > 0)).toBe(false);
  });

  it('ausgeschaltet bleibt alles wie vorher', () => {
    const run = (on) => {
      TURNOUT.on = on;
      const c = weeks(8);
      const chat = JSON.stringify(c.week.chat);
      TURNOUT.on = false;
      return { c, chat };
    };
    const off = run(false), on = run(true);
    expect(off.c.turnout).toBeUndefined();
    expect(Object.values(off.c.players).some((r) => r.train)).toBe(false);
    expect(on.chat).toBe(off.chat); // eigener Zufallsstrom
    expect(turnoutGrowth(off.c, humanClub(off.c).squad[0])).toBe(1);
  });

  it('auf der Trainingsseite stehen die Namen und der Knopf', () => {
    const c = weeks(5), h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    const html = h.tab_training(), last = ranking(c).at(-1);
    expect(html).toContain('data-testid="turnout"');
    expect(html).toContain(playerOf(c, last.idx).name);
    expect(html).toContain(`data-action="turnoutTalk" data-value="${last.idx}"`);
    TURNOUT.on = false;
    expect(h.tab_training()).not.toContain('data-testid="turnout"');
  });
});
