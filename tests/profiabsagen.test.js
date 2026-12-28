import { describe, expect, it } from 'vitest';
import { createCareer, humanClub, nudge, startWeek } from '../src/career/career.js';
import { PRO_NO } from '../src/career/chat.js';

// Ab der 3. Liga ist Fußball der Beruf (Master-Test Teil 5): Absagen sind selten und haben andere Gründe als in der Kreisliga.
const weeks = (level, n = 60) => {
  let no = 0, late = 0, all = 0;
  const texts = [];
  let last;
  for (let i = 0; i < n; i++) {
    const c = createCareer({ seed: 500 + i });
    c.level = level;
    startWeek(c);
    const club = humanClub(c);
    for (const idx of club.squad) {
      all++;
      if (c.week.availability[idx] === 'late') late++;
      if (c.week.availability[idx] !== 'no') continue;
      no++;
      texts.push(c.week.chat.find((m) => m.from === idx)?.text);
    }
    last = c;
  }
  return { share: no / all, late, texts, last };
};

describe('Absagen der Profis', () => {
  it('Profis sagen selten ab, nie wegen Montage oder Umzug, und kommen nicht zu spät', () => {
    const pro = weeks(11, 120);
    expect(pro.share).toBeLessThan(0.04);
    expect(pro.late).toBe(0);
    for (const t of pro.texts) expect(PRO_NO).toContain(t);
  });
  it('In der Freizeitliga bleibt alles beim Alten', () => {
    const am = weeks(1);
    expect(am.share).toBeGreaterThan(0.08);
    expect(am.texts.some((t) => !PRO_NO.includes(t))).toBe(true);
  });
  it('Nachhaken gibt es bei Profis nicht', () => {
    const { last } = weeks(12, 1);
    expect(last.week.nudges).toBe(0);
    expect(humanClub(last).squad.map((idx) => nudge(last, idx)).every((r) => r === null)).toBe(true);
  });
});
