// Aufstieg als Lernweg (career/pitchlesson.js, ROADMAP 75 e): Mit der Spielerzahl ändert sich die Taktiktafel, der Co-Trainer sagt, was wegfällt und dazukommt.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, humanClub, nextSeason, startWeek, table } from '../src/career/career.js';
import { PITCH_LESSON, pitchLesson } from '../src/career/pitchlesson.js';
import { SMALL_ORDERS } from '../src/sim/plan.js';
import { STYLE_SITES } from '../src/sim/tactics.js';

const switches = [PITCH_LESSON, SMALL_ORDERS, STYLE_SITES], was = switches.map((s) => s.on);
beforeEach(() => switches.forEach((s) => (s.on = true)));
afterEach(() => switches.forEach((s, i) => (s.on = was[i])));
const SMALL = ['Über die Bande', 'Draufhalten', 'Mann gegen Mann', 'Torwart spielt mit'];

describe('Erklärung beim Wechsel der Spielerzahl', () => {
  it('nennt, was wegfällt und was dazukommt, in beide Richtungen', () => {
    const c = { staff: { cotrainer: 3 } };
    const up = pitchLesson(c, 1, 2), down = pitchLesson(c, 2, 1), big = pitchLesson(c, 4, 5);
    expect(up).toMatch(/^Co-Trainer: .*7 gegen 7/);
    const [gone, added] = up.split('Neu auf der Tafel');
    for (const s of SMALL) expect([gone.includes(s), down.split('Neu auf der Tafel')[1].includes(s)], s).toEqual([true, true]);
    expect(added).toContain('Flügelspiel');
    expect(big).toContain('11 gegen 11');
    expect(big).toContain('Nach außen lenken');
    expect(big).toContain('gibt es Abseits');
    expect(up).not.toContain('Abseits');
    expect(pitchLesson({}, 1, 2)).toMatch(/^Taktiktafel: /);
  });

  it('gleiche Spielerzahl oder ausgeschaltet: keine Nachricht', () => {
    expect([pitchLesson({}, 2, 3), pitchLesson({}, 5, 6)]).toEqual([null, null]);
    PITCH_LESSON.on = false;
    expect(pitchLesson({}, 1, 2)).toBe(null);
  });

  it('steht nach dem Aufstieg in der Gruppe', () => {
    const c = createCareer({ seed: 5 });
    startWeek(c);
    const me = humanClub(c).id;
    for (const round of c.fixtures) for (const f of round) f.result = f.home === me ? { home: 3, away: 0 } : f.away === me ? { home: 0, away: 3 } : { home: 1, away: 1 };
    c.round = c.fixtures.length;
    expect(table(c)[0].club.id).toBe(me);
    nextSeason(c);
    expect(c.level).toBe(2);
    expect(c.week.chat.filter((m) => /7 gegen 7, das System/.test(m.text)).length).toBe(1);
  });
});
