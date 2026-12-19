// Spielerrat (career/council.js, ROADMAP Punkt 44 Teil B): Anliegen bei angespannter Stimmung, Kapitänsvorschlag.
import { describe, expect, it } from 'vitest';
import { createCareer } from '../src/career/career.js';
import { captainOf, leadership } from '../src/career/captain.js';
import { council, COUNCIL_EVENTS } from '../src/career/council.js';
import { rolledEventIds } from '../src/career/events.js';
import { createRng } from '../src/core/rng.js';

const scene = () => {
  const c = createCareer({ seed: 44 });
  c.round = 3;
  return c;
};

describe('Spielerrat', () => {
  it('der Rat sind die drei Führungsstärksten; beide Ereignisse werden wöchentlich gezogen', () => {
    const c = scene();
    const r = council(c);
    expect(r).toHaveLength(3);
    expect(leadership(c, r[0])).toBeGreaterThanOrEqual(leadership(c, r[2]));
    for (const id of Object.keys(COUNCIL_EVENTS)) expect(rolledEventIds()).toContain(id);
  });

  it('Anliegen nur bei angespannter Stimmung; Zusage hebt sie, Ablehnen meist nicht; einmal je Saison', () => {
    const ev = COUNCIL_EVENTS.rat_anliegen;
    const c = scene();
    c.mood = 0;
    expect(ev.needs(c, createRng(1))).toBe(null);
    c.mood = -0.3;
    const ctx = ev.needs(c, createRng(1));
    expect(ctx.council).toHaveLength(3);
    expect(ev.text(c, ctx)).toMatch(/Spielerrat|players' council/);
    const yes = structuredClone(c);
    ev.options[0].effect(yes, ctx, createRng(2));
    expect(yes.mood).toBeGreaterThan(c.mood);
    expect(ev.needs(yes, createRng(1))).toBe(null);
  });

  it('Kapitänsvorschlag: nur wenn der Rat einen deutlich Führungsstärkeren will; Annehmen macht ihn zum Kapitän', () => {
    const ev = COUNCIL_EVENTS.rat_kapitaen;
    const c = scene();
    const [best] = council(c);
    c.captain = council(c).at(-1); // schwächerer Kapitän
    const ctx = ev.needs(c, createRng(1));
    expect(leadership(c, best)).toBeGreaterThanOrEqual(leadership(c, c.captain) + 0.1); // Startwert 44: 0,40 gegen 0,29
    expect(ctx.pick).toBe(best);
    ev.options[0].effect(c, ctx, createRng(1));
    expect(captainOf(c)).toBe(best);
    expect(ev.needs(c, createRng(1))).toBe(null);
    const same = scene();
    same.captain = best;
    expect(ev.needs(same, createRng(1)), 'Rat will schon den Kapitän').toBe(null);
  });
});
