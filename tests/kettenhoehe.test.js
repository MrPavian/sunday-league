import { describe, expect, it } from 'vitest';
import { LINE_LEVEL, lineShift } from '../src/sim/linelevel.js';
import { LINE_SEEN } from '../src/sim/ai/team.js';

// Kettenhöhe je Pressingbefehl (linelevel.js LINE_LEVEL, Folgeauftrag 5), eingeschaltet (Nutzerentscheid 2026-12-14).
// Mannschaft 0 greift nach +x an; u = Anteil der halben Länge (−1 eigenes Tor, +1 gegnerisches Tor).
const scene = (press, ballX) => ({ orders: [{ press }, {}], pitch: { halfLength: 52.5 }, ball: { pos: { x: ballX, z: 0 } } });

describe('Kettenhöhe', () => {
  it('Angreifer sehen das Herausrücken der Kette verzögert (LINE_SEEN)', () => {
    expect(LINE_SEEN.on).toBe(true);
    expect(LINE_SEEN.react).toBeGreaterThan(0);
  });
  it('ist eingeschaltet, Stufen hoch > mittel > tief', () => {
    expect(LINE_LEVEL.on).toBe(true);
    expect(LINE_LEVEL.high).toBeGreaterThan(LINE_LEVEL.mid);
    expect(LINE_LEVEL.mid).toBeGreaterThan(LINE_LEVEL.low);
  });
  it('schiebt bei hoch/mittel nach vorn, bei tief nach hinten, ohne Befehl gar nicht', () => {
    const defU = -0.6;
    const hi = lineShift(scene('hoch', 30), 0, defU), mid = lineShift(scene('mittel', 30), 0, defU);
    expect(hi).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(0);
    expect(lineShift(scene('tief', 30), 0, -0.3)).toBeLessThan(0);
    expect(lineShift(scene(null, 30), 0, defU)).toBe(0);
  });
  it('rückt nie näher als gap Meter an den Ball heran', () => {
    const m = scene('hoch', -20); // Ball in der eigenen Hälfte
    const defU = -0.8;
    const top = defU + lineShift(m, 0, defU);
    expect(top * 52.5).toBeLessThanOrEqual(-20 - LINE_LEVEL.gap + 1e-9);
  });
});
