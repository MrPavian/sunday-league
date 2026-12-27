// Trainerbefehl „Über links/rechts“ auf dem Großfeld (sim/sidefocus.js SIDE_FOCUS): führt den Angriff bis ins letzte Drittel, danach normal zum Tor.
import { afterEach, describe, expect, it } from 'vitest';
import { anchor } from '../src/sim/ai.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { attackDir } from '../src/sim/players.js';
import { SIDE_FOCUS, sideShift } from '../src/sim/sidefocus.js';

const before = SIDE_FOCUS.on;
afterEach(() => { SIDE_FOCUS.on = before; });
const newMatch = (venue, seed, order) => {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false });
  if (order) setOrder(m, 0, ...order.split(':'));
  return m;
};

describe('Angriffsseite', () => {
  it('Mitspieler rücken auf dem Großfeld bis zum letzten Drittel auf die Seite, auf kleineren Plätzen und ohne Schalter überall', () => {
    const big = newMatch('grossfeld', 1), small = newMatch('rasenplatz', 1);
    SIDE_FOCUS.on = true;
    expect([-40, 0, 17, 18, 40].map((x) => sideShift(big, x))).toEqual([true, true, true, false, false]);
    expect([-20, 0, 24].map((x) => sideShift(small, x))).toEqual([true, true, true]);
    SIDE_FOCUS.on = false;
    expect(sideShift(big, 40)).toBe(true);
  });

  it('Stürmer rücken im Aufbau mit auf die Seite, im letzten Drittel bleiben sie vor dem Tor', () => {
    const shift = (bx) => { // Verschiebung der Stürmer zur Befehlsseite (m, positiv = nach links)
      const z = (order) => {
        const m = newMatch('grossfeld', 5, order), s = attackDir(m, 0);
        m.ball.pos = { x: bx * s, y: 0, z: 0 };
        const f = m.players.filter((p) => p.team === 0 && p.role === 'fwd');
        return f.reduce((sum, p) => sum + anchor(m, p, true).z * s, 0) / f.length;
      };
      return z(null) - z('side:left');
    };
    SIDE_FOCUS.on = true;
    expect(shift(0)).toBeGreaterThan(5);
    expect(Math.abs(shift(30))).toBeLessThan(0.5);
    SIDE_FOCUS.on = false;
    expect(shift(30)).toBeGreaterThan(5);
  });

  it('lenkt die Angriffe weiter deutlich auf die gewünschte Seite', () => {
    SIDE_FOCUS.on = true;
    const share = (order) => { // Anteil der Eintritte ins letzte Drittel über links
      let left = 0, all = 0;
      for (let seed = 1; seed <= 6; seed++) {
        const m = newMatch('grossfeld', seed, order);
        let last = null;
        while (m.half === 1 && m.phase !== 'ended') {
          stepMatch(m, undefined, 1 / 60);
          m.events.length = 0;
          const s = attackDir(m, 0), x = m.ball.pos.x * s;
          if (m.phase !== 'play' || m.lastTouchTeam !== 0) { last = null; continue; }
          if (last != null && last <= m.pitch.halfLength / 3 && x > m.pitch.halfLength / 3) all++, (left += m.ball.pos.z * s < -m.pitch.halfWidth / 3 ? 1 : 0);
          last = x;
        }
      }
      return left / all;
    };
    expect(share('side:left') - share(null)).toBeGreaterThan(0.15);
  }, 180_000);
});
