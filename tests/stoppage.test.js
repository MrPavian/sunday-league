import { describe, expect, it } from 'vitest';
import { STOPPAGE, halfSplit } from '../src/sim/stoppage.js';
import { footballMinute } from '../src/sim/minute.js';

// Nachspielzeit (stoppage.js): die zweite Hälfte ist länger, die Anzeige zeigt zur Pause trotzdem 45.
const m = { duration: 1000, pitch: { minutes: 90 } };

describe('Nachspielzeit', () => {
  it('ist eingeschaltet; die Pause kommt vor der Hälfte der Spielzeit', () => {
    expect(STOPPAGE.on).toBe(true);
    expect(halfSplit()).toBeCloseTo((45 + STOPPAGE.h1) / (90 + STOPPAGE.h1 + STOPPAGE.h2), 9);
    expect(halfSplit()).toBeLessThan(0.5);
  });
  it('Minutenanzeige: 45 kurz vor der Pause, 46 danach, 90 am Ende', () => {
    const split = halfSplit() * m.duration;
    expect(footballMinute(m, 0)).toBe(1);
    expect(footballMinute(m, split - 0.01)).toBe(45);
    expect(footballMinute(m, split + 0.01)).toBe(46);
    expect(footballMinute(m, m.duration - 0.01)).toBe(90);
  });
  it('Schalter aus: Pause bei der Hälfte, Minuten wie vorher', () => {
    STOPPAGE.on = false;
    try {
      expect(halfSplit()).toBe(0.5);
      expect(footballMinute(m, 499.9)).toBe(45);
      expect(footballMinute(m, 500.1)).toBe(46);
    } finally { STOPPAGE.on = true; }
  });
});
