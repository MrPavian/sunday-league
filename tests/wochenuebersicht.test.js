// Wochenübersicht (ROADMAP Punkt 52): Die Startseite nennt, wer verletzt fehlt und wie lange noch.
import { describe, expect, it } from 'vitest';
import { createCareer, humanClub, playerOf } from '../src/career/career.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const input = { first: 'Erika', last: 'Test', age: 47, relation: 'single', profession: 'Koch', style: 'libero', children: [], mode: 'coachOnly' };
function house(c) {
  const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
  h.career = c;
  return h;
}

describe('Wochenübersicht', () => {
  it('Verletzte stehen mit Dauer auf der Startseite, ohne Verletzte keine Zeile', () => {
    const c = createCareer({ seed: 52, coach: input });
    expect(house(c).nextMatch()).not.toMatch(/Verletzt:|Injured:/);
    const idx = humanClub(c).squad[2];
    c.players[idx] = { ...(c.players[idx] ?? {}), injuryWeeks: 3, injury: { label: 'Zerrung', weeks: 3 } };
    const html = house(c).nextMatch();
    const last = playerOf(c, idx).name.split(' ').at(-1);
    expect(html).toMatch(new RegExp(`(Verletzt|Injured): ${last} \\(Zerrung, (noch 3 Wo\\.|3 more wk)\\)`));
  });
});
