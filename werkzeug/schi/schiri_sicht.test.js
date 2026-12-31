// Schiedsrichter: Stellungsspiel und Sicht (sim/refview.js REF_VIEW, Audit P2-12).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { refereeSees } from '../src/sim/referee.js';
import { REF_VIEW, sideView, sightBlocked } from '../src/sim/refview.js';

const before = REF_VIEW.on;
afterEach(() => { REF_VIEW.on = before; });
const newMatch = (venue, seed) => createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false });

describe('Schiri: Sicht', () => {
  // Schiri am Mittelpunkt, Zweikampf 12 m vor ihm, dazu ein dritter Spieler; alle anderen weit weg.
  const scene = ({ along = false, third = null } = {}) => {
    const m = newMatch('grossfeld', 3);
    for (const p of m.players) p.pos = { ...p.pos, x: -50, z: 30 };
    const off = m.players.find((p) => p.team === 0 && p.role !== 'gk'), vic = m.players.find((p) => p.team === 1 && p.role !== 'gk');
    m.referee.pos = { x: 0, z: 0 };
    m.referee.trait = 'souveraen';
    off.pos = { ...off.pos, x: along ? 11.5 : 12, z: along ? 0 : -0.5 };
    vic.pos = { ...vic.pos, x: along ? 12.5 : 12, z: along ? 0 : 0.5 };
    if (third) Object.assign(m.players.find((p) => p !== off && p !== vic && p.role !== 'gk').pos, third);
    return { m, off, vic };
  };
  const chance = (o) => { // Sichtchance, die der Schiri würfelt
    const { m, off, vic } = scene(o);
    let c = null;
    m.rng.chance = (p) => ((c = p), true);
    refereeSees(m, off, vic);
    return c;
  };

  it('ein Spieler in der Sichtlinie verdeckt das Foul, einer daneben nicht', () => {
    REF_VIEW.on = true;
    expect(sightBlocked(scene({ third: { x: 6, z: 0.2 } }).m, { x: 0, z: 0 }, { x: 12, z: 0 })).toBe(true);
    expect(chance({ third: { x: 6, z: 0.2 } })).toBeLessThan(chance() * 0.6);
    expect(chance({ third: { x: 6, z: 2 } })).toBe(chance());
  });

  it('quer zum Zweikampf sieht er besser als längs', () => {
    expect(sideView({ x: 0, z: 0 }, { x: 12, z: -0.5 }, { x: 12, z: 0.5 })).toBe(1);
    expect(sideView({ x: 0, z: 0 }, { x: 11.5, z: 0 }, { x: 12.5, z: 0 })).toBeCloseTo(0, 5);
    REF_VIEW.on = true;
    expect(chance({ along: true })).toBeLessThan(chance());
  });

  it('ohne Schalter zählen weder Sichtlinie noch Blickwinkel', () => {
    REF_VIEW.on = false;
    expect(chance({ third: { x: 6, z: 0.2 } })).toBe(chance());
    expect(chance({ along: true })).toBeCloseTo(chance(), 1);
  });
});

describe('Schiri: Stellungsspiel', () => {
  // Drei erste Halbzeiten: gelaufene Meter und Anteil der Spielzeit über 5 m/s
  const run = (on) => {
    REF_VIEW.on = on;
    let way = 0, fast = 0, n = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const m = newMatch('grossfeld', seed);
      while (m.half === 1 && m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        m.events.length = 0;
        if (m.phase !== 'play') continue;
        const v = Math.hypot(m.referee.vel.x, m.referee.vel.z);
        way += v / 60;
        fast += v > 5 ? 1 : 0;
        n++;
      }
    }
    return { way, fast: fast / n };
  };

  it('läuft weniger und hetzt seltener als der alte Schiri', () => {
    const old = run(false), now = run(true);
    expect(now.way).toBeLessThan(old.way * 0.9);
    expect(now.fast).toBeLessThan(old.fast * 0.75);
  }, 180_000);
});
