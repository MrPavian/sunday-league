// Gegenpressing, Langer Ball auf den Zielspieler, Positionsspiel (ROADMAP 63, sim/newstyles.js).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { NEW_STYLES, laneZ, targetMan } from '../src/sim/newstyles.js';
import { phaseOf } from '../src/sim/phases.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setStyle } from '../src/sim/plan.js';
import { attackDir } from '../src/sim/players.js';
import { styleOn, STYLE_IDS, stylesFor } from '../src/sim/tactics.js';

const NEW = Object.keys(NEW_STYLES.like);
const play = (style, seed, seconds, see, every = 15) => {
  const m = createMatch({ seed, pitch: PITCHES.grossfeld, human: false });
  setStyle(m, 0, style);
  for (let i = 0; i < seconds * 60; i++) {
    stepMatch(m, undefined, 1 / 60);
    if (m.phase === 'play' && i % every === 0) see(m);
  }
  return m;
};
const once = (f) => { const done = {}; return (key) => (done[key] ??= f(key)); }; // jede Spielweise nur einmal spielen, auch über mehrere Tests

// Geschickte Mitspieler 0,5 bis 4,5 s nach dem Ballverlust, im Mittel
const sent = once((style) => {
  let n = 0, sum = 0;
  play(style, 3, 150, (m) => {
    const t = m.time - (m.log?.cur?.start ?? 0);
    if (phaseOf(m, 0) !== 'umschaltenGegen' || t < 0.5 || t > 4.5) return;
    n++;
    sum += m.players.filter((p) => p.team === 0 && p.role !== 'gk' && (m.tactics[p.id]?.cp || m.tactics[p.id]?.trap)).length;
  });
  return sum / n;
});

// Lange Bälle eines Spiels: alle und die auf den Zielspieler
const longBalls = once((seed) => {
  let to = 0, all = 0, last = null;
  play('zielspieler', seed, 200, (m) => {
    const ps = m.pass;
    if (!ps || ps === last || ps.team !== 0 || ps.cross) return;
    last = ps;
    const from = m.players.find((p) => p.id === ps.kicker), man = targetMan(m, 0), goes = m.players.find((p) => p.id === ps.targetId);
    if (man && from && goes && m.ball.vel.y > 1.5 && Math.hypot(goes.pos.x - from.pos.x, goes.pos.z - from.pos.z) > 18) (all++, (to += goes === man ? 1 : 0));
  }, 1);
  return { all, to };
});

describe('Neue Spielweisen', () => {
  const was = NEW_STYLES.on;
  beforeEach(() => void (NEW_STYLES.on = true));
  afterEach(() => void (NEW_STYLES.on = was));

  it('gibt es nur auf dem Großfeld, sonst gilt die nächstliegende alte', () => {
    expect(NEW.every((id) => stylesFor(PITCHES.grossfeld).includes(id))).toBe(true);
    expect(stylesFor(PITCHES.sportplatz).some((id) => NEW.includes(id))).toBe(false);
    expect(styleOn('positionsspiel', PITCHES.rasenplatz)).toBe('kurzpass');
    expect(styleOn('gegenpressing', PITCHES.park)).toBe('pressing');
    NEW_STYLES.on = false;
    expect(stylesFor(PITCHES.grossfeld)).toEqual(STYLE_IDS);
    expect(styleOn('zielspieler', PITCHES.grossfeld)).toBe('ausgewogen');
  });

  it('Gegenpressing: In den ersten Sekunden nach dem Ballverlust gehen mehrere mit drauf', () => {
    expect(sent('gegenpressing')).toBeGreaterThan(2);
  });

  it('Gegenpressing: mehr als doppelt so viele wie bei Ausgewogen', () => {
    expect(sent('gegenpressing')).toBeGreaterThan(sent('ausgewogen') * 2);
  });

  it('Langer Ball: Es gibt lange Bälle', () => {
    expect(longBalls(5).all).toBeGreaterThan(0);
  });

  it('Langer Ball: Der Zielspieler bekommt die langen Bälle', () => {
    const all = longBalls(5).all + longBalls(6).all, to = longBalls(5).to + longBalls(6).to;
    expect(all).toBeGreaterThan(5);
    expect(to / all).toBeGreaterThan(0.4);
  });

  it('Positionsspiel: fünf Mann, fünf Bahnen', () => {
    let n = 0, ok = 0;
    play('positionsspiel', 4, 90, (m) => {
      if (m.lastTouchTeam !== 0 || m.ball.pos.x * attackDir(m, 0) < 0) return;
      const lanes = m.players.filter((p) => p.team === 0).map((p) => laneZ(m, p)).filter((z) => z != null);
      n++;
      if (new Set(lanes).size === 5) ok++;
    });
    expect(n).toBeGreaterThan(20);
    expect(ok / n).toBe(1);
  });

  it('Taktiktafel: ausgeschaltet und auf kleinen Plätzen keine Knöpfe dafür, auf dem Großfeld alle drei', async () => {
    const { createCareer, startWeek } = await import('../src/career/career.js');
    const { moveTo } = await import('../src/career/clubchange.js');
    const { ensureLeagues } = await import('../src/career/pyramid.js');
    const { Clubhouse } = await import('../src/ui/Clubhouse.js');
    const board = (level) => {
      const c = createCareer({ seed: 7 });
      if (level > 1) moveTo(c, ensureLeagues(c)[level][3].id, level);
      startWeek(c);
      const h = new Clubhouse({ addEventListener() {} }, { onChange() {} });
      h.career = c;
      const html = h.tab_tactic();
      return NEW.filter((id) => html.includes(`data-value="${id}"`)).length;
    };
    expect(board(1)).toBe(0);
    expect(board(6)).toBe(3);
    NEW_STYLES.on = false;
    expect(board(6)).toBe(0);
  });
});
