// Rohdiamant (career/training.js): Die Grenze steigt mit der Liga, damit weder jeder noch keiner der jungen Probegäste einer ist (Master-Test K2).
import { describe, expect, it } from 'vitest';
import { createCareer, playerOf } from '../src/career/career.js';
import { isRawDiamond, startTraining } from '../src/career/training.js';

describe('Rohdiamant', () => {
  it('nur wer jung ist und für seine Liga heraussticht', () => {
    expect(isRawDiamond({ age: 19, rating: 52 }, 1)).toBe(true);
    expect(isRawDiamond({ age: 22, rating: 90 }, 1)).toBe(false);
    expect(isRawDiamond({ age: 19, rating: 80 }, 6)).toBe(false);
    expect(isRawDiamond({ age: 19, rating: 98 }, 6)).toBe(true);
    // Zu Profivereinen kommen Gäste aus dem Amateurbereich: gleiche Grenze wie in der Oberliga.
    expect(isRawDiamond({ age: 19, rating: 127 }, 12)).toBe(true);
    expect(isRawDiamond({ age: 19, rating: 126 }, 12)).toBe(isRawDiamond({ age: 19, rating: 126 }, 8));
  });

  it('in jeder Liga gibt es unter den jungen Gästen welche, aber es sind die wenigsten', () => {
    for (const level of [1, 4, 8, 12]) {
      let young = 0, diamonds = 0;
      const c = createCareer({ seed: 3 });
      Object.assign(c, { level, strength: 3 });
      for (let w = 0; w < 60; w++) {
        c.seed = 1000 + w * 7919;
        c.cash = 1e6;
        c.week.training = null;
        if (!startTraining(c)) continue;
        for (const t of c.week.training.trialists) {
          const p = playerOf(c, t.idx);
          if (p.age <= 21) {
            young++;
            if (isRawDiamond(p, level)) diamonds++;
          }
        }
      }
      expect(young, `Stufe ${level}`).toBeGreaterThan(30);
      expect(diamonds, `Stufe ${level}`).toBeGreaterThan(0);
      expect(diamonds / young, `Stufe ${level}`).toBeLessThan(0.4);
    }
  });
});
