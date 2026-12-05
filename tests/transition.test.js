// FIS 2.0 Schritt 13: Umschalten nach Ballgewinn (src/sim/transition.js TRANSITION, docs/FIS-2.0-18-UMSCHALTEN.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { TRANSITION, transitionOf, transitionSecure } from '../src/sim/transition.js';
import { supportSpot } from '../src/sim/ai/support.js';

const keep = { ...TRANSITION };
afterEach(() => Object.assign(TRANSITION, keep));

// Team 0 hat den Ball eben gewonnen (vor 1 s) bei x = 0. open: alle Gegner stehen vor dem Ball (ungeordnet), sonst dahinter.
function scene(open) {
  const m = createMatch({ seed: 8, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  m.time = 20;
  const s = attackDir(m, 0);
  const carrier = m.players.find((p) => p.team === 0 && p.role !== 'gk');
  m.ball.pos = { x: 0, y: 0.11, z: 0 };
  carrier.pos = { x: -0.5 * s, y: 0, z: 0 };
  m.players.filter((p) => p.team === 1 && p.role !== 'gk').forEach((p, i) => (p.pos = { x: (open ? -6 : 6) * s, y: 0, z: -6 + 4 * i }));
  m.ball.lastTouch = carrier.id;
  m.lastTouchTeam = 0;
  m.lostAt = [-9, 19];
  return { m, s, carrier };
}

describe('Umschalten nach Ballgewinn (TRANSITION)', () => {
  it('Schalter ist aus', () => {
    expect(keep.on).toBe(false);
  });
  it('ohne Schalter keine Lage', () => {
    const { m } = scene(true);
    expect(transitionOf(m, 0)).toBeNull();
  });
  it('Lage: frischer Gewinn – Gegner ungeordnet oder geordnet; nach win s vorbei', () => {
    TRANSITION.on = true;
    expect(transitionOf(scene(true).m, 0)).toBe('open');
    expect(transitionOf(scene(false).m, 0)).toBe('closed');
    const { m } = scene(true);
    m.time = 19 + TRANSITION.win + 0.1;
    expect(transitionOf(m, 0)).toBeNull();
    expect(transitionOf(scene(true).m, 1)).toBeNull(); // der Verlierer hat keine Umschaltlage nach Gewinn
  });
  it('secure nur gegen geordneten Gegner und bedrängt', () => {
    TRANSITION.on = true;
    const a = scene(false);
    expect(transitionSecure(a.m, a.carrier)).toBe(false); // niemand näher als 2,2 m
    a.m.players.find((p) => p.team === 1 && p.role !== 'gk').pos = { x: a.carrier.pos.x + a.s * 1.5, y: 0, z: 0 };
    a.m.transition = null;
    expect(transitionSecure(a.m, a.carrier)).toBe(true);
    const b = scene(true);
    b.m.players.find((p) => p.team === 1 && p.role !== 'gk').pos = { x: b.carrier.pos.x + b.s * 1.5, y: 0, z: 0 };
    expect(transitionSecure(b.m, b.carrier)).toBe(false); // ungeordnet: Konter statt sichern
  });
  it('runs: gegen ungeordneten Gegner läuft ein Mitspieler sofort in die Tiefe (Sprint-Lauf)', () => {
    TRANSITION.on = true;
    const { m, s, carrier } = scene(true);
    const mate = m.players.find((p) => p.team === 0 && p.role === 'fwd' && p !== carrier);
    mate.pos = { x: -3 * s, y: 0, z: 5 };
    const spot = supportSpot(m, mate, 1 / 60);
    expect(spot.box).toBe(true);
    expect(spot.x * s).toBeGreaterThan(mate.pos.x * s + 1);
  });
});
