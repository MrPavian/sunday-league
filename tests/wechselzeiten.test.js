// Wechselzeiten der KI auf dem Großfeld (SUB_LATE, docs/TAKTIK-KERN-29-WECHSEL.md)
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { PRO_SUBS, processSubs, SUB_LATE } from '../src/sim/squad.js';

const now = { ...SUB_LATE };
afterEach(() => Object.assign(SUB_LATE, now));

// Zwei müde Mittelfeldspieler je Mannschaft, alle anderen frisch; share: Anteil der Spielzeit. Der Zufall sagt immer Ja.
function game({ share, tired, pitch = PITCHES.grossfeld }) {
  const m = createMatch({ seed: 3, pitch, human: false });
  m.subRule = PRO_SUBS;
  m.phase = 'play';
  m.time = m.duration * share;
  m.rng = { ...m.rng, next: () => 0.9 };
  for (const p of m.players) p.stamina = 0.9;
  for (const t of [0, 1]) m.players.filter((p) => p.team === t && p.role === 'mid').slice(0, 2).forEach((p) => (p.stamina = tired));
  return m;
}

describe('KI wechselt nach der Pause', () => {
  it('vor der Pause nur, wenn einer völlig platt ist', () => {
    const m = game({ share: 0.4, tired: 0.4 });
    processSubs(m);
    expect(m.subsUsed).toEqual([0, 0]);
    const flat = game({ share: 0.4, tired: 0.15 });
    processSubs(flat);
    expect(Math.min(...flat.subsUsed)).toBeGreaterThan(0);
  });

  it('in der Pause zählt die Kraft vor der Erholung, die Gelegenheit zählt nicht mit', () => {
    const half = () => Object.assign(game({ share: 0.49, tired: 0.4 + 0.25 }), { phase: 'halftime' });
    const m = half();
    processSubs(m);
    expect(Math.min(...m.subsUsed)).toBeGreaterThan(0);
    expect(m.subWindows ?? [0, 0]).toEqual([0, 0]);
    SUB_LATE.pause = 0;
    const before = half();
    processSubs(before);
    expect(before.subsUsed).toEqual([0, 0]);
  });

  it('tauscht zwei Müde in einer Unterbrechung und verbraucht dabei eine Gelegenheit', () => {
    const m = game({ share: 0.6, tired: 0.4 });
    processSubs(m);
    expect(m.subsUsed).toEqual([2, 2]);
    expect(m.subWindows).toEqual([1, 1]);
  });

  it('ohne Schalter und auf kleineren Plätzen bleibt es bei einem Tausch, auch vor der Pause', () => {
    const small = game({ share: 0.4, tired: 0.4, pitch: PITCHES.rasenplatz });
    processSubs(small);
    expect(small.subsUsed).toEqual([1, 1]);
    SUB_LATE.on = false;
    const off = game({ share: 0.4, tired: 0.4 });
    processSubs(off);
    expect(off.subsUsed).toEqual([1, 1]);
  });
});
