// Bildtakt (ROADMAP 72 c, render/pace.js): wie viele Bilder je Sekunde gezeichnet werden.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createPace, PACE } from '../src/render/pace.js';

const SAVED = PACE.on;
beforeEach(() => { PACE.on = true; });
afterEach(() => { PACE.on = SAVED; });
// Zeichnet drei Sekunden lang (nach einer Sekunde Anlauf) auf einem Bildschirm mit hz; cost: so lange dauert ein gezeichnetes Bild (ms).
const drawn = (hz, kind, cost = 0) => {
  const pace = createPace();
  const step = 1000 / hz;
  let n = 0;
  let max = 0;
  let prev = null;
  for (let t = 0; t < 4000; ) {
    const skip = pace.skip(t, kind);
    if (!skip && t >= 1000) {
      n++;
      if (prev !== null) max = Math.max(max, t - prev);
      prev = t;
    }
    t += skip ? step : Math.max(1, Math.ceil(cost / step)) * step;
  }
  return { fps: Math.round(n / 3), max };
};

describe('Bildtakt', () => {
  it('Schalter aus: jedes Bild wird gezeichnet', () => {
    PACE.on = false;
    expect(drawn(120, 'play').fps).toBe(120);
    expect(drawn(60, 'menu').fps).toBe(60);
  });

  it('im Spiel nie unter 60, wo der Bildschirm es kann; 120 Hz zeichnen nur noch jedes zweite Bild', () => {
    expect(drawn(60, 'play').fps).toBe(60);
    expect(drawn(90, 'play').fps).toBe(90);
    expect(drawn(120, 'play').fps).toBe(60);
    expect(drawn(144, 'play').fps).toBe(72);
  });

  it('Menü und offene Tafel: halb so viele Bilder oder weniger, in gleichmäßigem Abstand', () => {
    for (const hz of [60, 90, 120]) {
      const menu = drawn(hz, 'menu');
      expect(menu.fps, `${hz} Hz`).toBe(30);
      expect(menu.max, `${hz} Hz`).toBeLessThan(34);
      expect(drawn(hz, 'still').fps, `${hz} Hz`).toBeLessThanOrEqual(23);
    }
  });

  it('ein langsames Handy wird nicht zusätzlich gebremst, Vorauslaufen gar nicht', () => {
    expect(drawn(60, 'play', 30).fps).toBe(30);
    expect(drawn(60, 'menu', 30).fps).toBeGreaterThanOrEqual(20);
    expect(drawn(120, 'free').fps).toBe(120);
  });
});
