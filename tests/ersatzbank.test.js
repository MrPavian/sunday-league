// Spielbericht: höchstens neun Auswechselspieler ab der 3. Liga (career/benchsize.js, DFL-Spielordnung und DFB-Durchführungsbestimmungen § 30).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BENCH_LIMIT, reportBench } from '../src/career/benchsize.js';
import { createCareer, currentLineup, humanClub, humanFixture, playerOf, prepareMatch, startWeek } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const was = BENCH_LIMIT.on;
beforeEach(() => void (BENCH_LIMIT.on = true));
afterEach(() => void (BENCH_LIMIT.on = was));

function at(level) {
  const c = createCareer({ seed: 5 });
  moveTo(c, ensureLeagues(c)[level][3].id, level);
  startWeek(c);
  for (const idx of humanClub(c).squad) (c.week.availability[idx] = 'yes'), (c.players[idx].injuryWeeks = 0);
  return c;
}

describe('Ersatzbank', () => {
  it('ab der 3. Liga sitzen höchstens neun auf der Bank, bei beiden Mannschaften', () => {
    const c = at(12);
    expect(currentLineup(c).bench.length).toBeGreaterThan(BENCH_LIMIT.size);
    const { match } = prepareMatch(c, humanFixture(c));
    for (const t of [0, 1]) expect(match.bench[t].length).toBeLessThanOrEqual(BENCH_LIMIT.size);
    BENCH_LIMIT.on = false;
    expect(Math.max(...prepareMatch(c, humanFixture(c)).match.bench.map((b) => b.length))).toBeGreaterThan(BENCH_LIMIT.size);
  });

  it('dabei sind ein Torwart und die Stärksten', () => {
    const c = at(12), { bench } = currentLineup(c), named = reportBench(c, bench), out = bench.filter((i) => !named.includes(i));
    expect(named).toHaveLength(BENCH_LIMIT.size);
    if (bench.some((i) => playerOf(c, i).position === 'gk')) expect(named.some((i) => playerOf(c, i).position === 'gk')).toBe(true);
    const field = named.filter((i) => playerOf(c, i).position !== 'gk').map((i) => playerOf(c, i).rating);
    for (const i of out) expect(playerOf(c, i).rating * 0.8).toBeLessThanOrEqual(Math.min(...field));
  });

  it('bis zur Regionalliga gibt es keine Grenze', () => {
    const c = at(9), { bench } = currentLineup(c);
    expect(reportBench(c, bench)).toBe(bench);
  });

  it('die Aufstellung sagt, wer nicht dabei ist', () => {
    const c = at(12), h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
    h.career = c;
    const html = h.tab_lineup();
    expect(html).toContain('nur 9 Ersatzspieler');
    expect(html).toContain('nicht dabei');
    BENCH_LIMIT.on = false;
    expect(h.tab_lineup()).not.toContain('nicht dabei');
  });
});
