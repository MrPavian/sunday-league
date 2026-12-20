// Einhändige Parade (ROADMAP 57, render/reactions.js oneHandDive, render/player/keeper.js): nur Darstellung.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animatePlayer, BONES, createPlayerModel } from '../src/render/PlayerModel.js';
import { BLOCK_DIVE, blockDive, ONE_HAND, oneHandDive } from '../src/render/reactions.js';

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

describe('Breitmachen im Eins-gegen-eins', () => {
  const scene = (ballY, carrierD, keeperD) => ({
    ball: { pos: { x: keeperD, y: ballY, z: 0 } },
    players: [{ team: 0, role: 'gk', state: 'normal', pos: { x: 0, z: 0 } }, { team: 1, role: 'fwd', state: 'normal', pos: { x: keeperD + carrierD, z: 0 } }],
  });
  it('nur flacher Ball am Fuß eines Gegners direkt vor dem Torwart', () => {
    const gk = scene(0.1, 0.5, 1.5).players[0];
    expect(blockDive(scene(0.1, 0.5, 1.5), gk)).toBe(true);
    expect(blockDive(scene(0.9, 0.5, 1.5), gk)).toBe(false); // hoher Ball
    expect(blockDive(scene(0.1, BLOCK_DIVE.carrier + 0.5, 1.5), gk)).toBe(false); // kein Gegner am Ball
    expect(blockDive(scene(0.1, 0.5, BLOCK_DIVE.near + 1), gk)).toBe(false); // zu weit weg
  });

  it('Pose: tiefer als im Stand, Beine gespreizt, am Ende wieder oben; Knochen endlich', () => {
    const m = createPlayerModel(look, kit, { keeper: true });
    animatePlayer(m, { ...base });
    const stand = m.bones.hips.position.y;
    for (let k = 0; k < 5; k++) animatePlayer(m, { ...base, dive: { t: 0.3, side: 1, high: 0, caught: false, rec: null, block: true } });
    for (const n of BONES) for (const v of [m.bones[n].rotation.x, m.bones[n].rotation.y, m.bones[n].rotation.z]) expect(Number.isFinite(v)).toBe(true);
    expect(m.bones.hips.position.y).toBeLessThan(stand - 0.2);
    expect(Math.sign(m.bones.upperLegL.rotation.z)).toBe(-Math.sign(m.bones.upperLegR.rotation.z));
    animatePlayer(m, { ...base, dive: { t: 0, side: 1, high: 0, caught: false, rec: null, block: true } });
    expect(m.bones.hips.position.y).toBeCloseTo(stand, 2);
  });
});
