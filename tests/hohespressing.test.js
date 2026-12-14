import { describe, expect, it } from 'vitest';
import { HIPRESS, highPress } from '../src/sim/hipress.js';
import { ANTICIPATE } from '../src/sim/ai/support.js';

// Hohes Pressing wirksam (hipress.js HIPRESS, support.js ANTICIPATE.pass, Folgeauftrag 5), eingeschaltet (Nutzerentscheid 2026-12-14).
// Mannschaft 0 greift nach +x an; der Gegner baut tief in seiner Hälfte (+x) auf.
const pl = (id, team, role, x, z) => ({ id, team, role, state: 'normal', pos: { x, z } });
const scene = () => {
  const ours = [pl(1, 0, 'fwd', 20, 0), pl(2, 0, 'mid', 15, -8), pl(3, 0, 'mid', 15, 8), pl(4, 0, 'def', -10, 0)];
  const opp = [pl(10, 1, 'gk', 38, 0), pl(11, 1, 'def', 30, -10), pl(12, 1, 'def', 30, 10), pl(13, 1, 'mid', 22, 0)];
  return { ball: { pos: { x: 32, z: -9 }, lastTouch: 11 }, pitch: { halfLength: 40, halfWidth: 25 }, players: [...ours, ...opp], tactics: {}, setPiece: null, controlledId: null };
};

describe('Hohes Pressing', () => {
  it('ist eingeschaltet', () => {
    expect(HIPRESS.on && HIPRESS.gk && HIPRESS.shadow).toBe(true);
    expect(ANTICIPATE.pass).toBe(true);
  });
  it('stellt im Aufbau des Gegners die kurzen Anspielstationen zu, nur bei hohem Pressing', () => {
    const m = scene();
    expect(highPress(m, 0, { pressZone: 'mid' }, new Set(), null)).toBe(0);
    const k = highPress(m, 0, { pressZone: 'high' }, new Set(), null);
    expect(k).toBeGreaterThan(0);
    for (const [id, t] of Object.entries(m.tactics)) {
      expect(t.type).toBe('mark');
      expect(m.players.find((p) => p.id === +id).role).not.toBe('def'); // nur Stürmer und Mittelfeld
    }
    // Je Zuteilung genau ein Auftrag.
    expect(Object.keys(m.tactics).length).toBe(k);
  });
  it('wirkt nicht, wenn der Ball außerhalb des Verteidigungsdrittels des Gegners ist', () => {
    const m = scene();
    m.ball.pos = { x: 5, z: 0 };
    expect(highPress(m, 0, { pressZone: 'high' }, new Set(), null)).toBe(0);
  });
});
