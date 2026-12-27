// Aufbau über außen (sim/wideout.js WIDE_OUT) und Gegner lesen (sim/readopp.js READ_OPP). Beide nur Großfeld.
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { READ_OPP, keyMan, readState } from '../src/sim/readopp.js';
import { WIDE_OUT, wideMan, wideOn } from '../src/sim/wideout.js';

const before = [WIDE_OUT.on, READ_OPP.on];
afterEach(() => { [WIDE_OUT.on, READ_OPP.on] = before; });
const newMatch = (venue, seed) => createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false });

// Spielt das Spiel und ruft jede volle Sekunde (nur aus dem Spiel heraus) see(m, angreifende Mannschaft) auf.
function play(m, see) {
  let i = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    m.events.length = 0;
    if (++i % 60 === 0 && m.phase === 'play' && m.lastTouchTeam != null) see(m, m.lastTouchTeam);
  }
}

describe('Aufbau über außen', () => {
  // Alle Spieler weit weg stellen, dann Ballführenden, Außenmann und einen Gegner setzen (Koordinaten in Angriffsrichtung).
  const scene = ({ holder, wide, foe }) => {
    const m = newMatch('grossfeld', 7), s = attackDir(m, 0);
    for (const p of m.players) p.pos = { ...p.pos, x: -s * 50, z: 0 };
    const mine = m.players.filter((p) => p.team === 0 && p.role !== 'gk'), o = m.players.find((p) => p.team === 1 && p.role !== 'gk');
    const put = (p, [x, z]) => { p.pos = { ...p.pos, x: x * s, z }; };
    put(mine[0], holder); put(mine[1], wide); put(o, foe);
    return wideMan(m, mine[0]) === mine[1];
  };

  it('findet den freien Mann außen auch 27 m weiter, aber keinen gedeckten, zu weiten oder zugestellten', () => {
    expect(scene({ holder: [-15, 0], wide: [-5, 25], foe: [20, 0] })).toBe(true);
    expect(scene({ holder: [-15, 0], wide: [-5, 25], foe: [-3, 27] })).toBe(false); // gedeckt
    expect(scene({ holder: [-15, 0], wide: [-10, 12.5], foe: [-5, -10] })).toBe(false); // nicht außen
    expect(scene({ holder: [-15, 0], wide: [-10, 12.5 + 7], foe: [-12.5, 9.75] })).toBe(false); // Passweg zu
    expect(scene({ holder: [-15, -30], wide: [-5, 30], foe: [20, 0] })).toBe(false); // zu weit
  });

  it('nur im Aufbau: weiter vorn zählt die Torchance', () => {
    expect(scene({ holder: [20, 0], wide: [25, 25], foe: [0, 0] })).toBe(false);
  });

  it('auf kleineren Plätzen und ausgeschaltet ohne Wirkung', () => {
    WIDE_OUT.on = true;
    expect(wideOn(newMatch('sportplatz', 7))).toBe(false);
    expect(wideOn(newMatch('grossfeld', 7))).toBe(true);
    WIDE_OUT.on = false;
    expect(wideOn(newMatch('grossfeld', 7))).toBe(false);
  });

  it('der Ball ist im Mittelfeld seltener im mittleren Drittel der Breite (echt 29 %, bisher 69 %, damit 59 %)', () => {
    const middle = (on) => {
      WIDE_OUT.on = on;
      let n = 0, mid = 0;
      for (let seed = 61; seed <= 72; seed++) play(newMatch('grossfeld', seed), (m) => {
        const { x, z } = m.ball.pos;
        if (Math.abs(x) > m.pitch.halfLength / 3) return;
        n++;
        if (Math.abs(z) < m.pitch.halfWidth / 3) mid++;
      });
      return mid / n;
    };
    const off = middle(false), on = middle(true);
    expect(on, `mit ${on.toFixed(3)}, ohne ${off.toFixed(3)}`).toBeLessThan(off);
  }, 720000);
});

describe('Gegner lesen', () => {
  it('die Sicherheit wächst mit Zahl und Anteil der Ballaktionen des wichtigsten Mannes', () => {
    const m = newMatch('grossfeld', 8), r = readState(m, 0), sure = (n, top) => (Object.assign(r, { n, by: { a: top, b: 1 } }), keyMan(m, 0).sure);
    expect(sure(6, 5)).toBe(0); // zu wenig gesehen
    expect(sure(40, 5)).toBe(0); // gleichmäßig verteilt
    const steps = [sure(12, 4), sure(20, 7), sure(36, 10), sure(60, 24)];
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    expect(steps.at(-1)).toBe(1);
    expect(keyMan(m, 0).id).toBe('a');
  });

  it('auf kleineren Plätzen und ausgeschaltet merkt sich niemand etwas', () => {
    const run = (venue) => { const m = newMatch(venue, 41); for (let i = 0; i < 3600; i++) stepMatch(m, undefined, 1 / 60); return m.read; };
    READ_OPP.on = true;
    expect(run('sportplatz')).toBeUndefined();
    READ_OPP.on = false;
    expect(run('grossfeld')).toBeUndefined();
  }, 120000);

  it('ein Sonderbewacher (kein Stürmer, kein Torwart) nimmt den wichtigsten Mann auf, sobald die Mannschaft sicher ist', () => {
    READ_OPP.on = true;
    let early = 0, late = 0;
    for (const seed of [42, 43]) play(newMatch('grossfeld', seed), (m, att) => {
      const team = 1 - att, r = m.read?.[team];
      if (!r) return;
      if (r.n < READ_OPP.from) { if (r.who) early++; return; }
      if (!r.who) return;
      late++;
      const p = m.players.find((q) => q.id === r.who);
      expect(p.team).toBe(team);
      expect(['def', 'mid']).toContain(p.role);
    });
    expect(early).toBe(0);
    expect(late).toBeGreaterThan(20);
  }, 240000);
});
