// Rudelbildung bei Platzverweis (ROADMAP 57 Teil 2, render/reactions.js refCrowd): nur Darstellung.
import { describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { refCrowd, RUDEL } from '../src/render/reactions.js';

// Schiri in die Mitte einer gestellten Szene: alle Feldspieler 4–15 m um ihn herum.
function scene() {
  const m = createMatch({ seed: 11, pitch: PITCHES.rasenplatz, human: false, duration: 120, aiCoach: false });
  stepMatch(m, undefined, 1 / 60);
  const ref = { pos: { x: 0, z: 0 } };
  m.players.forEach((p, i) => {
    const a = (i / m.players.length) * Math.PI * 2;
    const r = 4 + (i % 4) * 3.5;
    p.pos.x = Math.cos(a) * r;
    p.pos.z = Math.sin(a) * r;
    p.state = 'normal';
  });
  const off = m.players.find((p) => p.team === 1 && p.role !== 'gk');
  const vic = m.players.find((p) => p.team === 0 && p.role !== 'gk');
  return { m, ref, off, vic };
}

describe('Rudelbildung', () => {
  it('bei Rot kommen mehr Spieler beider Mannschaften als bei Gelb, Wege höchstens 6 m', () => {
    const { m, ref, off, vic } = scene();
    const yellow = refCrowd(m, off.id, vic.id, ref, true);
    const red = refCrowd(m, off.id, vic.id, ref, true, true);
    expect(yellow.length).toBeLessThanOrEqual(2);
    expect(red.filter((c) => c.kind === 'protest').length).toBe(RUDEL.own);
    expect(red.filter((c) => c.kind === 'fordern').length).toBe(RUDEL.foe);
    for (const c of red) {
      const p = m.players.find((q) => q.id === c.id);
      expect(p.role).not.toBe('gk');
      expect([off.id, vic.id]).not.toContain(c.id);
      expect(Math.hypot(c.x - p.pos.x, c.z - p.pos.z)).toBeLessThanOrEqual(6.01);
      expect(Math.hypot(c.x - ref.pos.x, c.z - ref.pos.z)).toBeGreaterThan(1.9);
    }
  });

  it('Schalter aus: wie bisher (zwei beim Protest, einer fordert)', () => {
    const { m, ref, off, vic } = scene();
    RUDEL.on = false;
    try {
      expect(refCrowd(m, off.id, vic.id, ref, true, true)).toEqual(refCrowd(m, off.id, vic.id, ref, true));
    } finally {
      RUDEL.on = true;
    }
  });
});
