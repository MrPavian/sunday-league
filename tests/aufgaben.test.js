// Einzelaufgaben und Standards (ROADMAP 68, sim/tasks.js).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createCareer, humanClub, setTaker } from '../src/career/career.js';
import { moveTo } from '../src/career/clubchange.js';
import { ensureLeagues } from '../src/career/pyramid.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { orderFits, setOrder, styleOf } from '../src/sim/plan.js';
import { startSetPiece } from '../src/sim/setpieces.js';
import { fixedTaker, starOf, TASKS } from '../src/sim/tasks.js';
import { Clubhouse } from '../src/ui/Clubhouse.js';

const game = (venue = 'grossfeld', seed = 7) => {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false });
  while (m.phase !== 'play') stepMatch(m, undefined, 1 / 60);
  return m;
};
const run = (m, s) => {
  for (let i = 0; i < s * 60; i++) stepMatch(m, undefined, 1 / 60);
};

describe('Einzelaufgaben und Standards', () => {
  beforeEach(() => void (TASKS.on = true));
  afterEach(() => void (TASKS.on = false));

  it('ausgeschaltet oder auf kleinen Plätzen gibt es die Vorgaben nicht', () => {
    expect(orderFits(5, 'watch', 'star')).toBe(false);
    expect(orderFits(7, 'corner', 'near')).toBe(true);
    TASKS.on = false;
    expect(orderFits(11, 'watch', 'star')).toBe(false);
    const m = game();
    expect(setOrder(m, 0, 'corner', 'near')).toBe(false);
  });

  it('„Stürmer zustellen“: Einer steht deutlich näher bei ihrem stärksten Stürmer als ohne Vorgabe', () => {
    const near = (told) => {
      const m = game('grossfeld', 11), d = [];
      if (told) expect(setOrder(m, 0, 'watch', 'star')).toBe(true);
      for (let i = 0; i < 90; i++) {
        run(m, 1);
        const star = starOf(m, 1);
        if (m.phase !== 'play' || m.lastTouchTeam !== 1) continue;
        d.push(Math.min(...m.players.filter((p) => p.team === 0 && p.role !== 'gk').map((p) => Math.hypot(p.pos.x - star.pos.x, p.pos.z - star.pos.z))));
      }
      return d.reduce((a, b) => a + b, 0) / d.length;
    };
    expect(near(true)).toBeLessThan(near(false) * 0.8);
  });

  it('einstudierte Ecke: Die meisten Ecken gehen dorthin, wo sie hinsollen', () => {
    for (const [venue, zone] of [['grossfeld', 'short'], ['rasenplatz', 'near']]) {
      const seen = [];
      for (let seed = 1; seed <= 16; seed++) {
        const m = game(venue, seed), s = m.pitch.halfLength;
        setOrder(m, 0, 'corner', zone);
        expect(styleOf(m, 0).corner).toBe(zone);
        startSetPiece(m, { type: 'corner', team: 0, spot: { x: (m.ends?.[0] ?? 1) * s, z: m.pitch.halfWidth } });
        // Der Auftrag entsteht und verschwindet im selben Schritt: mitschreiben, was der Schütze vorhat.
        const taker = m.players.find((p) => p.id === m.setPiece.takerId);
        let plan = taker.pending;
        Object.defineProperty(taker, 'pending', { get: () => plan, set: (v) => (v?.zone && seen.push(v.zone), (plan = v)), configurable: true });
        for (let i = 0; i < 60 * 25 && seen.length < seed; i++) stepMatch(m, undefined, 1 / 60);
      }
      expect(seen.length).toBeGreaterThan(10);
      expect(seen.filter((z) => z === zone).length / seen.length).toBeGreaterThan(0.55);
    }
  });

  it('feste Schützen: nur wer auf dem Platz steht; Freistöße nur in Tornähe', () => {
    const m = game();
    const man = m.players.find((p) => p.team === 0 && p.role === 'def');
    man.poolIndex ??= 4711;
    m.takers = [{ penalty: man.poolIndex, corner: man.poolIndex, freekick: man.poolIndex }, null];
    const goal = Math.sign(m.players.find((p) => p.team === 1 && p.role === 'gk').pos.x) * m.pitch.halfLength;
    expect(fixedTaker(m, 'corner', 0, { x: goal, z: 30 })).toBe(man);
    expect(fixedTaker(m, 'freekick', 0, { x: goal * 0.6, z: 0 })).toBe(man);
    expect(fixedTaker(m, 'freekick', 0, { x: -goal * 0.5, z: 0 })).toBe(null);
    startSetPiece(m, { type: 'penalty', team: 0, spot: { x: goal * 0.79, z: 0 } });
    expect(m.setPiece.takerId).toBe(man.id);
    man.state = 'down';
    expect(fixedTaker(m, 'corner', 0, { x: goal, z: 30 })).toBe(null);
    TASKS.on = false;
    man.state = 'normal';
    expect(fixedTaker(m, 'corner', 0, { x: goal, z: 30 })).toBe(null);
  });

  it('Vereinsheim: Auswahl erscheint ab dem Rasenplatz und wird gemerkt', () => {
    const c = createCareer({ seed: 5 });
    const page = () => {
      const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
      h.career = c;
      return h.tab_tactic();
    };
    expect(page()).not.toContain('data-taker');
    moveTo(c, ensureLeagues(c)[3][3].id, 3);
    const idx = humanClub(c).squad.find((i) => !page().includes('nie') && page().includes(`value="${i}"`));
    setTaker(c, 'corner', idx);
    expect(page()).toContain(`<option value="${idx}" selected>`);
    TASKS.on = false;
    expect(page()).not.toContain('data-taker');
  });
});
