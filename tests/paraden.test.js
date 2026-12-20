// Einhändige Parade (ROADMAP 57, render/reactions.js oneHandDive, render/player/keeper.js): nur Darstellung.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animatePlayer, BONES, createPlayerModel } from '../src/render/PlayerModel.js';
import { ONE_HAND, oneHandDive } from '../src/render/reactions.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02, belly: 0.3, bald: false, beard: true };
const kit = { shirt: 0x2f6fb5, shorts: 0x111111, socks: 0x2f6fb5, pattern: 'uni' };
const base = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', speed: 0 };
const pos = (m, bone) => (m.group.updateMatrixWorld(true), m.bones[bone].getWorldPosition(new THREE.Vector3()));

describe('Einhändige Parade', () => {
  it('nur bei hohen Bällen, nie beim Fangen, fest je Sprung, etwa im eingestellten Anteil', () => {
    expect(oneHandDive(0.2, false, 5, 10)).toBe(false);
    expect(oneHandDive(0.9, true, 5, 10)).toBe(false);
    expect(oneHandDive(0.9, false, 5, 10)).toBe(oneHandDive(0.9, false, 5, 10));
    let n = 0;
    for (let i = 0; i < 400; i++) if (oneHandDive(0.9, false, 3, i * 0.7)) n++;
    expect(n / 400).toBeGreaterThan(ONE_HAND.share - 0.1);
    expect(n / 400).toBeLessThan(ONE_HAND.share + 0.1);
  });

  it('im Flug: die untere Hand bleibt am Körper, die obere streckt sich; Knochen endlich', () => {
    const run = (oneHand) => {
      const m = createPlayerModel(look, kit, { keeper: true });
      for (let k = 0; k < 10; k++) animatePlayer(m, { ...base, dive: { t: 0.2, side: 1, high: 0.9, caught: false, rec: null, oneHand } });
      for (const n of BONES) for (const v of [m.bones[n].rotation.x, m.bones[n].rotation.y, m.bones[n].rotation.z]) expect(Number.isFinite(v)).toBe(true);
      const spine = pos(m, 'spine');
      return { low: pos(m, 'lowerArmL').distanceTo(spine), top: pos(m, 'lowerArmR').distanceTo(spine) };
    };
    const two = run(false), one = run(true);
    expect(one.low).toBeLessThan(two.low);
    expect(one.top).toBeGreaterThan(one.low);
  });
});
