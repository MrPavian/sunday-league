// Darstellung: Niemand steht im anderen (render/spacing.js, Nutzerwunsch 2026-12-27: Clipping komplett prüfen).
import { describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { startSetPiece } from '../src/sim/setpieces.js';
import { GAP, Spacing } from '../src/render/spacing.js';
import { PITCHES } from '../src/sim/pitch.js';
import { aufgestellt } from './aufgestellt.js';

const DT = 1 / 60;

describe('Abstand der Figuren', () => {
  it('Ecke auf der Asche: Verteidiger stehen nicht ineinander, ohne Ruck beim Anpfiff', () => {
    const m = createMatch({ seed: 5, pitch: PITCHES.ascheplatz, human: false, duration: 240 });
    for (let i = 0; i < 1200 && (m.phase !== 'play' || m.time < 5); i++) stepMatch(m, undefined, DT);
    startSetPiece(m, { type: 'corner', team: 0, spot: { x: m.pitch.halfLength, z: m.pitch.halfWidth } });
    const s = new Spacing(), shown = new Map();
    aufgestellt(m, () => (stepMatch(m, undefined, DT), s.update(m, DT, DT)));
    const raw = Math.min(...pairs(m, () => ({ x: 0, z: 0 })));
    expect(raw).toBeLessThan(0.3); // so steht es in der Simulation
    let worst = 0;
    for (let i = 0; i < 180; i++) {
      stepMatch(m, undefined, DT);
      s.update(m, DT, DT);
      for (const p of m.players) {
        const o = s.of(p.id), x = p.pos.x + o.x, z = p.pos.z + o.z, last = shown.get(p.id);
        if (last && i > 1) worst = Math.max(worst, Math.hypot(x - last.x, z - last.z) / DT);
        shown.set(p.id, { x, z });
      }
      if (i === 50) expect(Math.min(...pairs(m, (p) => s.of(p.id)))).toBeGreaterThan(GAP - 0.08);
    }
    expect(worst).toBeLessThan(11); // m/s: niemand springt (schnellster Lauf rund 9)
  });

  it('der Schiri weicht, der Ballhalter nicht', () => {
    const a = { id: 'a', role: 'mid', state: 'normal', pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 } };
    const m = { pitch: PITCHES.grossfeld, players: [a], referee: { pos: { x: 0.2, z: 0 }, vel: { x: 0, z: 0 } }, ball: { holder: 'a' }, setPiece: null };
    const s = new Spacing();
    for (let i = 0; i < 120; i++) s.update(m, DT, DT);
    expect(s.of('a').x).toBe(0);
    expect(m.referee.pos.x + s.of('schiri').x).toBeCloseTo(GAP, 2);
  });
});

function pairs(m, off) {
  const out = [];
  m.players.forEach((a, i) => m.players.slice(i + 1).forEach((b) => {
    const p = off(a), q = off(b);
    out.push(Math.hypot(a.pos.x + p.x - b.pos.x - q.x, a.pos.z + p.z - b.pos.z - q.z));
  }));
  return out;
}
