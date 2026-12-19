// Ersatzkapitän (career/captain.js, ROADMAP Punkt 44 Teil A): fest bestimmbar; trägt die Binde, wenn der Kapitän fehlt oder
// ausgewechselt wird.
import { describe, expect, it } from 'vitest';
import { createCareer, currentFixtures, humanClub, prepareMatch } from '../src/career/career.js';
import { armbandFor, captainOf, setVice, viceOf } from '../src/career/captain.js';
import { substitute } from '../src/sim/squad.js';

describe('Ersatzkapitän', () => {
  it('ohne Wahl der Zweite nach Führungsstärke, fest bestimmbar, nie der Kapitän selbst', () => {
    const c = createCareer({ seed: 44 });
    const cap = captainOf(c);
    const auto = viceOf(c);
    expect(auto).not.toBe(cap);
    const pick = humanClub(c).squad.find((i) => i !== cap && i !== auto);
    expect(setVice(c, pick)).toBe(true);
    expect(viceOf(c)).toBe(pick);
    expect(setVice(c, cap)).toBe(false);
    expect(c.pendingNews.some((t) => /Ersatzkapitän|vice-captain/.test(t))).toBe(true);
  });

  it('fehlt der Kapitän, trägt der Ersatzkapitän die Binde', () => {
    const c = createCareer({ seed: 44 });
    const cap = captainOf(c);
    const pick = humanClub(c).squad.find((i) => i !== cap && i !== viceOf(c));
    setVice(c, pick);
    const lineup = humanClub(c).squad.filter((i) => i !== cap).slice(0, 7);
    if (!lineup.includes(pick)) lineup[0] = pick;
    expect(armbandFor(c, humanClub(c), lineup)).toBe(pick);
  });

  it('im Spiel: Wird der Kapitän ausgewechselt, geht die Binde an den Ersatzkapitän auf dem Platz', () => {
    const c = createCareer({ seed: 44 });
    const f = currentFixtures(c).find((x) => x.home === humanClub(c).id || x.away === humanClub(c).id);
    const m = prepareMatch(c, f, { duration: 240 }).match;
    for (const t of [0, 1]) {
      const cap = m.players.find((p) => p.team === t && p.captain);
      const inc = m.bench[t][0];
      if (!cap || !inc) continue;
      for (const p of m.players) delete p.vice;
      const vice = m.players.find((p) => p.team === t && p !== cap && p.role !== 'gk');
      vice.vice = true;
      substitute(m, cap, inc);
      const now = m.players.filter((p) => p.team === t && p.captain);
      expect(now).toHaveLength(1);
      expect(cap.captain).toBeUndefined();
      expect(now[0]).toBe(vice);
    }
  });

  it('sitzt der Kapitän auf der Bank, trägt der Ersatzkapitän die Binde von Anfang an', () => {
    const c = createCareer({ seed: 44 });
    const f = currentFixtures(c).find((x) => x.home === humanClub(c).id || x.away === humanClub(c).id);
    const m = prepareMatch(c, f, { duration: 240 }).match;
    const t = m.teams.findIndex((x) => x.name === humanClub(c).name);
    expect(m.bench[t].some((p) => p.poolIndex === captainOf(c))).toBe(true); // Startwert 44: Kapitän auf der Bank
    expect(m.players.find((p) => p.team === t && p.captain).poolIndex).toBe(viceOf(c));
  });
});
