// FIS 2.0 Schritt 8e: Grunddruck nach Stil und Zone (ai/team.js PRESS_BASE, docs/FIS-2.0-13-GRUNDDRUCK.md).
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { setOrder, setStyle } from '../src/sim/plan.js';
import { PRESS_BASE, pressEngage } from '../src/sim/ai/team.js';
import { outfieldIntent } from '../src/sim/ai/decide.js';

const keep = { ...PRESS_BASE };
afterEach(() => Object.assign(PRESS_BASE, keep));

// Team 1 führt den Ball bei x (Anteil der halben Länge aus Sicht von Team 0), der Jäger von Team 0 steht 6 m torseitig davor.
function scene(adv) {
  const m = createMatch({ seed: 6, pitch: PITCHES.rasenplatz, human: false });
  m.phase = 'play';
  m.controlledId = null;
  const s = attackDir(m, 0), hl = m.pitch.halfLength;
  const carrier = m.players.find((p) => p.team === 1 && p.role !== 'gk');
  const chaser = m.players.find((p) => p.team === 0 && p.role !== 'gk');
  m.ball.pos = { x: s * adv * hl, y: 0.11, z: 0 };
  m.ball.vel = { x: 0, y: 0, z: 0 };
  carrier.pos = { x: m.ball.pos.x + s * 0.5, y: 0, z: 0 };
  chaser.pos = { x: m.ball.pos.x - s * 6, y: 0, z: 0 };
  chaser.facing = { x: s, z: 0 };
  m.ball.lastTouch = carrier.id;
  m.ball.lastAction = 'dribble';
  m.lastTouchTeam = 1;
  m.chasers = [chaser.id, null];
  return { m, s, chaser };
}

describe('Grunddruck nach Stil und Zone (PRESS_BASE)', () => {
  it('Schalter ist aus', () => {
    expect(keep).toMatchObject({ on: false, flight: false });
  });
  it('Pressingzone: ohne Pressing nur in der eigenen Hälfte, mittleres bis zum letzten Drittel, hohes überall', () => {
    const { m } = scene(0.2); // Ball in der gegnerischen Hälfte, vor deren letztem Drittel
    const hl = m.pitch.halfLength, s = attackDir(m, 0);
    setStyle(m, 0, 'ausgewogen');
    expect(pressEngage(m, 0)).toBe(false);
    m.ball.pos.x = -s * 0.2 * hl; // eigene Hälfte
    expect(pressEngage(m, 0)).toBe(true);
    m.ball.pos.x = s * 0.2 * hl;
    setOrder(m, 0, 'press', 'mittel');
    expect(pressEngage(m, 0)).toBe(true);
    m.ball.pos.x = s * 0.5 * hl; // letztes Drittel des Gegners
    expect(pressEngage(m, 0)).toBe(false);
    setOrder(m, 0, 'press', 'hoch');
    expect(pressEngage(m, 0)).toBe(true);
    setOrder(m, 0, 'press', null);
    setStyle(m, 0, 'pressing');
    expect(pressEngage(m, 0)).toBe(true);
  });
  it('Jäger außerhalb der Zone stellt (läuft zum Punkt hold Meter vor dem Ball), sonst läuft er auf den Ball', () => {
    for (const on of [false, true]) {
      PRESS_BASE.on = on;
      const { m, s, chaser } = scene(0.5);
      setStyle(m, 0, 'ausgewogen');
      const before = chaser.pos.x;
      const it = outfieldIntent(m, chaser, 1 / 60);
      expect(it.move.x * s).toBeGreaterThan(0); // nach vorn, Richtung Ball
      if (on) {
        // Haltepunkt liegt 3 m vor dem Ball: noch 3 m zu laufen, kein Sprint.
        expect(it.sprint).toBe(false);
        chaser.pos.x = m.ball.pos.x - s * PRESS_BASE.hold;
        expect(outfieldIntent(m, chaser, 1 / 60).move).toEqual({ x: 0, z: 0 });
      } else expect(it.sprint).toBe(true);
      chaser.pos.x = before;
    }
  });
});
