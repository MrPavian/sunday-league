// FIS 2.0 Schritt 6: Wahrnehmung (sim/perception.js) – keine Allwissenheit bei der Passwahl.
import { afterEach, describe, expect, it } from 'vitest';
import { PERCEPTION, perceive, perceptionFor } from '../src/sim/perception.js';

const pl = (id, team, x, z, attrs = {}) => ({ id, team, role: 'mid', state: 'normal', pos: { x, y: 0, z }, vel: { x: 0, y: 0, z: 0 }, facing: { x: 1, z: 0 }, attrs: { vision: 0.5, ...attrs } });

describe('Wahrnehmung', () => {
  afterEach(() => { PERCEPTION.on = false; });
  it('Schalter aus: keine Wahrnehmung, Passwahl sieht alles (bitgleich wie vorher)', () => {
    expect(PERCEPTION.on).toBe(false);
    const p = pl('a', 0, 0, 0);
    expect(perceptionFor({ players: [p], controlledId: null }, p, {}, null)).toBe(null);
  });
  it('hinter dem Rücken ohne Schulterblick unbekannt, vorn gesehen', () => {
    PERCEPTION.on = true;
    const p = pl('a', 0, 0, 0), front = pl('b', 0, 8, 0), back = pl('c', 0, -8, 0);
    const m = { seed: 3, time: 5, players: [p, front, back], controlledId: null, seenHist: [] };
    const v = perceive(m, p);
    expect(v.mates.map((q) => q.id)).toContain('b');
    expect(v.mates.map((q) => q.id)).not.toContain('c');
  });
  it('aus dem Gedächtnis: Stelle vom letzten Schulterblick, nicht die jetzige', () => {
    PERCEPTION.on = true;
    const p = pl('a', 0, 0, 0), back = pl('c', 0, -8, 0);
    const m = { seed: 3, time: 5, players: [p, back], controlledId: null, seenHist: [{ t: 3.5, pos: new Map([['c', { x: -6, z: 2 }]]) }] };
    const ghost = perceive(m, p).mates.find((q) => q.id === 'c');
    expect(ghost).toBeTruthy();
    expect(ghost.pos.x).toBe(-6);
    expect(back.pos.x).toBe(-8); // die Wirklichkeit bleibt unberührt
  });
});
