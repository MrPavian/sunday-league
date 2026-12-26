// Torwart nach echten Schüssen: Stellung, Halten, Zielbereich der Schützen (src/sim/keepreal.js KEEP, docs/TAKTIK-KERN-17-TORWART.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { shotFor } from '../src/sim/ball.js';
import { XG, shotXg } from '../src/sim/chances.js';
import { KEEP, goalChance, keepOn, keeperSpot } from '../src/sim/keepreal.js';

const was = KEEP.on;
afterEach(() => (KEEP.on = was));
const big = PITCHES.grossfeld, HL = big.halfLength, GW = big.goalHalfWidth;

// Schuss mit 20 m/s aus d m zentral, Ziel = Anteil der halben Torbreite, 0,6 m hoch; nur Torwart gegen Ball. Ergebnis: Tore von n.
function goals(ziel, wert, { n = 200, d = 11, v = 20 } = {}) {
  let tore = 0;
  for (let i = 0; i < n; i++) {
    const m = createMatch({ seed: 7000 + i, pitch: big, human: false, aiCoach: false });
    m.phase = 'play';
    m.time = 20;
    const s = attackDir(m, 0), gk = m.players.find((p) => p.team === 1 && p.role === 'gk'), sh = m.players.find((p) => p.team === 0 && p.role === 'fwd');
    gk.attrs = { ...gk.attrs, keeping: wert };
    m.players = [gk, sh, m.players.find((p) => p.team === 0 && p.role === 'gk')];
    const x = s * (HL - d), D = Math.hypot(d, ziel * GW);
    gk.pos = { x: s * (HL - 1.5), y: 0, z: 0 };
    Object.assign(sh, { pos: { x: x - s * 0.4, y: 0, z: 0 }, pending: null, decideTimer: 9, kickCooldown: 9 });
    Object.assign(m.ball, { pos: { x, y: 0.11, z: 0 }, vel: { x: (s * d * v) / D, y: shotFor(D, v, (0.5 * v) / D + (4.905 * D) / v), z: (ziel * GW * v) / D }, lastAction: 'shoot', lastTouch: sh.id, holder: null, spin: null, flutter: null });
    Object.assign(m, { pass: null, shotTime: 20, shotFrom: { x: sh.pos.x, z: 0 }, shotKeeper: { x: gk.pos.x, z: 0, t: 20 } });
    for (let k = 0; k < 120 && !m.score[0] && m.phase === 'play' && m.ball.holder !== gk.id && m.ball.lastAction !== 'save'; k++) {
      sh.decideTimer = 9;
      stepMatch(m, undefined, 1 / 60);
      m.events.length = 0;
    }
    tore += m.score[0];
  }
  return tore;
}

describe('Torwart nach echten Schüssen', () => {
  it('Schalter an (Nutzerentscheid 2026-12-26)', () => {
    expect(was).toBe(true);
  });

  it('gilt nur auf dem Großfeld', () => {
    KEEP.on = true;
    expect(keepOn({ pitch: big }, 'judge')).toBe(true);
    for (const id of ['parkplatz', 'rasenplatz', 'sportplatz']) expect(keepOn({ pitch: PITCHES[id] }, 'judge'), id).toBe(false);
  });

  it('steht vor der Linie, leicht zur kurzen Ecke und nie neben dem Tor', () => {
    const mid = keeperSpot(big, { x: HL - 16, z: 0 });
    expect(mid.out).toBeCloseTo(2, 5);
    expect(mid.z).toBeCloseTo(0, 5);
    for (const [dx, z] of [[12, 8], [20, 14], [8, -6], [3, 20], [0.5, -25]]) {
      const q = keeperSpot(big, { x: HL - dx, z }), off = q.z - (z * q.out) / dx; // Abstand zur Linie Ball–Tormitte
      expect(Math.abs(q.z), `${dx}/${z}`).toBeLessThanOrEqual(GW);
      if (dx >= 8) expect(off * Math.sign(z), `${dx}/${z}`).toBeGreaterThan(0), expect(Math.abs(off), `${dx}/${z}`).toBeLessThan(0.5);
    }
  });

  it('Chance steigt mit dem Abstand zur Schussbahn, sinkt mit der Entfernung und dem Torwartwert', () => {
    const c = ({ z = 1, d = 14, keeping = 0.6, high = 0.5, action = 'shoot' } = {}) =>
      goalChance({ pitch: big, time: 5.4, shotTime: 5, ball: { lastAction: action }, shotFrom: { x: HL - d, z: 0 }, shotKeeper: { x: HL - 2, z: 0, t: 5 } }, { attrs: { keeping } }, { goalX: HL, lineZ: z, lineY: high, edge: 0 });
    expect(c({ z: 0 })).toBeLessThan(c({ z: 1.5 }));
    expect(c({ z: 1.5 })).toBeLessThan(c({ z: 3 }));
    expect(c({ d: 24 })).toBeLessThan(c({ d: 10 }));
    expect(c({ keeping: 0.9 })).toBeLessThan(c({ keeping: 0.4 }));
    expect(c({ high: 2.2 })).toBeGreaterThan(c());
    expect(c({ action: 'header' })).toBeLessThan(c());
    expect(c({ z: GW + 1 })).toBe(-1); // klar vorbei: durchlassen statt parieren
  });

  // Je 200 gleiche Schüsse aus 11 m, Standardfehler höchstens 3,5 Punkte.
  it('hält Schüsse auf den Mann fast immer, Schüsse in die Ecke selten; gute Torhüter halten mehr', () => {
    KEEP.on = true;
    const mitte = goals(0, 0.6), ecke = goals(0.85, 0.6);
    expect(mitte).toBeLessThan(50);
    expect(ecke).toBeGreaterThan(130);
    expect(goals(0.5, 0.95)).toBeLessThan(goals(0.5, 0.3) - 14);
  }, 240_000);
});

describe('Chancenwert mit diesem Torwart (chances.js XG.big)', () => {
  it('nur für Anzeige und Auswertung: nah klar mehr als weit, die Schusswahl der Spieler rechnet unverändert', () => {
    const m = createMatch({ seed: 5, pitch: big, human: false, aiCoach: false });
    const s = attackDir(m, 0), p = m.players.find((q) => q.team === 0 && q.role === 'fwd');
    m.players = [p, m.players.find((q) => q.team === 1 && q.role === 'gk')];
    m.players[1].pos = { x: s * (HL - 2), y: 0, z: 0 };
    const at = (d, o) => ((p.pos = { x: s * (HL - d), y: 0, z: 0 }), shotXg(m, p, o));
    KEEP.on = true;
    const ai = at(14), near = at(14, { show: true }), far = at(26, { show: true });
    expect(near).toBeGreaterThan(0.18); // gemessen 11–16,5 m: 24 % Tore je Schuss (mit Gegnern in der Bahn)
    expect(far).toBeLessThan(0.06); // gemessen ab 22 m: 1,5 %
    expect(at(14, { show: true, penalty: true })).toBe(XG.penalty);
    KEEP.on = false;
    expect(at(14)).toBe(ai);
    expect(at(14, { show: true })).toBe(ai);
  });
});
