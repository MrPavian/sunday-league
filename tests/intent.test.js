// FIS 2.0 Schritt 5: Spielphasen (sim/intent.js) und Aufgaben mit Dauer (sim/coord.js).
import { describe, expect, it } from 'vitest';
import { INTENT, phaseOf } from '../src/sim/intent.js';
import { assign, holders } from '../src/sim/coord.js';

describe('Spielphasen', () => {
  it('Ballgewinn und Ballverlust gelten win / loss Sekunden, danach Besitz bzw. Gegner', () => {
    const m = { time: 10, lostAt: [8.5, -9] }; // Team 0 hat den Ball vor 1,5 s verloren
    expect(phaseOf(m, 0, 1)).toBe('VERLUST');
    expect(phaseOf(m, 1, 1)).toBe('GEWINN');
    m.time = 8.5 + INTENT.loss + 0.1;
    expect(phaseOf(m, 0, 1)).toBe('GEGNER');
    expect(phaseOf(m, 1, 1)).toBe('BESITZ');
  });
  it('Schalter ist aus (Spiel wie vor Schritt 5)', () => {
    expect(INTENT.on).toBe(false);
  });
});

describe('Aufgaben mit Dauer', () => {
  it('bleibt beim Zuständigen, bis sie abläuft oder er nicht mehr passt', () => {
    const a = { id: 'a', team: 0, state: 'normal' }, b = { id: 'b', team: 0, state: 'normal' };
    const m = { time: 0, players: [a, b] };
    expect(assign(m, 0, 'lane', () => a, { hold: 0.5 })).toBe(a);
    m.time = 0.3;
    expect(assign(m, 0, 'lane', () => b, { hold: 0.5 })).toBe(a); // noch zuständig
    expect(assign(m, 0, 'lane', () => b, { hold: 0.5, valid: () => false })).toBe(b); // passt nicht mehr
    m.time = 1;
    expect(assign(m, 0, 'lane', () => a, { hold: 0.5 })).toBe(a); // abgelaufen, neu vergeben
    expect([...holders(m, 0)]).toEqual(['a']);
  });
});
