// FIS 2.0 Schritt 8a: Lücken der Abseitsregel nach IFAB-Regel 11 (offside.js OFFSIDE_LAW, docs/FIS-2.0-09-ABSEITS.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { startSetPiece } from '../src/sim/setpieces.js';
import { OFFSIDE_LAW, checkOffside, judgeKick, offsideVision } from '../src/sim/offside.js';

const keep = { ...OFFSIDE_LAW };
afterEach(() => Object.assign(OFFSIDE_LAW, keep));
const law = (o) => Object.assign(OFFSIDE_LAW, { on: true, shots: false, deflect: false, interfere: false }, o);

// Wie tests/bezirksliga.test.js: letzte Linie von Team 1 bei x ≈ 20, runner klar dahinter (26), Ballführer bei 5.
function scene() {
  const m = createMatch({ seed: 3, pitch: PITCHES.grossfeld, human: false });
  m.phase = 'play';
  m.rng = { ...m.rng, chance: () => false }; // Schiri sieht es
  const s = m.sidesSwapped ? -1 : 1;
  const t0 = m.players.filter((p) => p.team === 0);
  const t1 = m.players.filter((p) => p.team === 1);
  t1.forEach((p, i) => (p.pos = { x: s * (p.role === 'gk' ? 50 : 20 - i * 0.1), z: i - 5 }));
  const kicker = t0.find((p) => p.role === 'mid');
  const runner = t0.find((p) => p.role === 'fwd');
  kicker.pos = { x: s * 5, z: 0 };
  m.ball.pos = { x: s * 5, y: 0.11, z: 0 };
  runner.pos = { x: s * 26, z: 3 };
  const gk = t1.find((p) => p.role === 'gk');
  const def = t1.find((p) => p.role !== 'gk');
  return { m, s, kicker, runner, gk, def };
}
// Ballabgabe durch kicker, dann ein Schritt Prüfung (übernimmt die Stellung).
function kick(m, kicker, kind) {
  m.ball.lastTouch = kicker.id;
  m.ball.lastAction = kind;
  judgeKick(m, kicker, null, kind);
  return checkOffside(m, startSetPiece);
}
function touch(m, p, action) {
  m.ball.lastTouch = p.id;
  m.ball.lastAction = action;
  return checkOffside(m, startSetPiece);
}

describe('Abseits nach IFAB-Regel 11 (OFFSIDE_LAW)', () => {
  it('Standard (Nutzerentscheid 2026-12-04): alle Teile an', () => {
    expect(keep).toMatchObject({ on: true, shots: true, deflect: true, interfere: true });
  });

  it('Direktpass aus der Abseitsstellung wird gepfiffen (mit on)', () => {
    law({});
    const { m, kicker, runner } = scene();
    expect(kick(m, kicker, 'pass')).toBe(false);
    expect(kick(m, runner, 'pass')).toBe(true); // runner spielt den Ball direkt weiter
    expect(m.setPiece).toMatchObject({ type: 'freekick', team: 1 });
  });

  it('shots: Abpraller vom Pfosten nach einem Schuss zu dem, der beim Schuss abseits stand', () => {
    law({});
    let a = scene();
    kick(a.m, a.kicker, 'shoot');
    expect(touch(a.m, a.runner, 'dribble')).toBe(false); // ohne shots: Schuss setzt keine Stellung
    law({ shots: true });
    a = scene();
    kick(a.m, a.kicker, 'shoot');
    expect(touch(a.m, a.runner, 'dribble')).toBe(true);
  });

  it('shots: auch ein Kopfball ist ein Spielen des Balls', () => {
    law({ shots: true });
    const { m, kicker, runner } = scene();
    kick(m, kicker, 'header');
    expect(touch(m, runner, 'dribble')).toBe(true);
  });

  it('deflect: Abfälschen und Parade heben das Abseits nicht auf, bewusstes Spielen schon', () => {
    for (const [deflect, action, want] of [[false, 'block', false], [true, 'block', true], [true, 'save', true], [true, 'dribble', false]]) {
      law({ deflect, shots: true });
      const { m, kicker, runner, def, gk } = scene();
      kick(m, kicker, 'pass');
      touch(m, action === 'save' ? gk : def, action);
      expect(touch(m, runner, 'dribble')).toBe(want);
    }
  });

  it('interfere: Gegner spielt den Ball, der Abseitsstehende greift ihn aus 1 m an', () => {
    for (const interfere of [false, true]) {
      law({ interfere });
      const { m, s, kicker, runner, def } = scene();
      kick(m, kicker, 'pass');
      m.ball.pos = { x: s * 25, y: 0.11, z: 3 };
      def.pos = { x: s * 24.6, z: 3 };
      expect(touch(m, def, 'dribble')).toBe(interfere);
    }
  });

  it('interfere: Tor, während einer im Abseits dem Torwart die Sicht versperrt, zählt nicht', () => {
    for (const interfere of [false, true]) {
      law({ interfere });
      const { m, s, kicker, runner, gk } = scene();
      gk.pos = { x: s * 50, z: 0 };
      runner.pos = { x: s * 40, z: 0.3 }; // auf der Linie Schütze–Torwart
      kick(m, kicker, 'shoot');
      expect(offsideVision(m, 0, startSetPiece)).toBe(interfere);
    }
  });
});
