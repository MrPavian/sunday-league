// Kein Körperteil steckt im Boden (render/player/ground.js, Nutzerwunsch 2026-12-27: Clipping komplett prüfen).
import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1, belly: 0.3, bald: false, beard: false };
const kit = { shirt: 0x2a8a3a, shorts: 0x1c1c1c, socks: 0x2a8a3a, pattern: 'uni' };
const DT = 1 / 60;
const POINTS = [['hips', 0, 0, 0], ['spine', 0, 0.22, 0], ['head', 0, 0.13, 0], ['lowerLegL', 0, 0, 0], ['lowerLegR', 0, 0, 0], ['lowerArmL', 0, 0, 0], ['lowerArmR', 0, 0, 0], ['lowerArmL', 0, -0.27, 0], ['lowerArmR', 0, -0.27, 0], ['footL', 0, -0.08, 0.21], ['footR', 0, -0.08, 0.21], ['footL', 0, -0.08, -0.09], ['footR', 0, -0.08, -0.09]];
const steps = (s, f) => Array.from({ length: Math.round(s / DT) }, (_, i) => f(i * DT, (i * DT) / s));
const dive = (o) => [...steps(0.5, (t) => ({ dive: { t: 0.5 - t, side: 1, ...o } })), ...steps(0.8, (t, u) => ({ dive: { t: 0, side: 1, ...o, rec: u } }))];
const MOVES = {
  'Grätsche und Aufstehen': [...steps(0.3, () => ({ speed: 6 })), ...steps(0.6, (t, u) => ({ state: 'tackle', slideT: u })), ...steps(0.6, (t, u) => ({ getUp: { from: 'tackle', k: 1 - u } }))],
  'gefoult und Aufstehen': [...steps(0.4, () => ({ state: 'down' })), ...steps(0.7, (t, u) => ({ getUp: { from: 'down', k: 1 - u } }))],
  'Hechtsprung tief': dive({ high: 0 }),
  'Hechtsprung hoch': dive({ high: 1 }),
  'Hechtsprung mit Ball': dive({ high: 0.5, caught: true }),
  Lauf: steps(3, (t) => ({ speed: 3 * t })),
};

describe('Kein Körperteil im Boden', () => {
  for (const [name, frames] of Object.entries(MOVES)) it(`${name}: nichts unter dem Rasen, kein Ruck`, () => {
    const m = createPlayerModel(look, kit, { keeper: name.startsWith('Hecht') }), v = new Vector3(), last = new Map();
    let low = 0, jerk = 0;
    frames.forEach((f, i) => {
      animatePlayer(m, { speed: 0, dt: DT, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', ...f });
      m.group.updateMatrixWorld(true);
      for (const [b, x, y, z] of POINTS) low = Math.min(low, m.bones[b].localToWorld(v.set(x, y, z)).y);
      for (const b of ['upperLegL', 'lowerLegL', 'footL', 'upperLegR', 'lowerLegR', 'footR']) {
        // Beine ohne den Lauf selbst (dessen Schritte sind gerastert) und den schnellen Wechsel vom Lauf in die Grätsche.
        if (last.has(b) && !f.speed && !(f.state === 'tackle' && f.slideT < 0.25)) jerk = Math.max(jerk, m.bones[b].quaternion.angleTo(last.get(b)));
        last.set(b, m.bones[b].quaternion.clone());
      }
    });
    expect(low).toBeGreaterThan(-0.03); // gemessen vorher bis −0,57 m (Schuhspitze beim Aufstehen)
    if (name !== 'Lauf') expect(jerk).toBeLessThan(0.4); // je Bild (rad); gemessen höchstens 0,29
  });
});
