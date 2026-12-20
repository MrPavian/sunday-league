// Am Trikot halten ohne Foul (ROADMAP 57, render/reactions.js duelHold, animate.js duelLayer): nur Darstellung.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animatePlayer, BONES, createPlayerModel } from '../src/render/PlayerModel.js';
import { HOLD, duelHold } from '../src/render/reactions.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02, belly: 0.3, bald: false, beard: false };
const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const base = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', speed: 4 };
const carrier = { id: 1, pos: { x: 0, z: 0 }, vel: { x: 5, z: 0 } };

describe('Am Trikot halten', () => {
  it('nur von neben oder hinter dem Läufer, nie von vorn oder im Stand; etwa im eingestellten Anteil', () => {
    const front = { id: 2, pos: { x: 1, z: 0 } };
    expect([...Array(50)].some((_, i) => duelHold(carrier, front, i * HOLD.window))).toBe(false);
    expect([...Array(50)].some((_, i) => duelHold({ ...carrier, vel: { x: 0, z: 0 } }, { id: 2, pos: { x: -1, z: 0 } }, i * HOLD.window))).toBe(false);
    let n = 0;
    for (let i = 0; i < 400; i++) if (duelHold(carrier, { id: 2, pos: { x: -0.5, z: 0.8 } }, i * HOLD.window)) n++;
    expect(n / 400).toBeGreaterThan(HOLD.share - 0.1);
    expect(n / 400).toBeLessThan(HOLD.share + 0.1);
    expect(duelHold(carrier, { id: 2, pos: { x: -0.5, z: 0.8 } }, 3)).toBe(duelHold(carrier, { id: 2, pos: { x: -0.5, z: 0.8 } }, 3.5)); // fest im Zeitfenster
  });

  it('Pose: der Haltende streckt den Arm zum Gegner, der Gehaltene schlägt ihn nach hinten; Knochen endlich', () => {
    const run = (o) => {
      const m = createPlayerModel(look, kit);
      for (let k = 0; k < 20; k++) animatePlayer(m, { ...base, duel: 1, duelDir: 1.2, ...o });
      for (const n of BONES) for (const v of [m.bones[n].rotation.x, m.bones[n].rotation.y, m.bones[n].rotation.z]) expect(Number.isFinite(v)).toBe(true);
      return m.bones.upperArmR.rotation.x;
    };
    const plain = run({});
    expect(run({ duelHold: 1 })).toBeLessThan(plain - 0.2); // weiter nach vorn
    expect(run({ duelHeld: 1 })).toBeGreaterThan(plain + 0.5); // nach hinten
  });
});
