// Schuss mit dem Bein blocken (render/player/animate.js legBlockLayer, Auslöser sim/actions.js SHOT_BLOCK): nur Darstellung.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animatePlayer } from '../src/render/player/animate.js';
import { createPlayerModel } from '../src/render/player/model.js';
import { SHOT_BLOCK } from '../src/sim/actions.js';

const KIT = { shirt: 0xd03030, shorts: 0xffffff, socks: 0xd03030, pattern: 'plain' };
const model = () => createPlayerModel({ skin: 0xe0b090, hair: 0x402010 }, KIT, { textured: false });
const BASE = { speed: 0, dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
const feet = (m) => {
  m.group.updateMatrixWorld(true);
  return ['footL', 'footR'].map((n) => m.bones[n].getWorldPosition(new THREE.Vector3()));
};

describe('Bein im Schuss', () => {
  it('der Fuß auf der Ballseite geht bis zum Ball, der andere bleibt stehen', () => {
    for (const [x, z] of [[0.95, 0.15], [-0.95, 0.15], [0.6, 0.7], [-0.6, 0.7], [0.1, 0.9]]) {
      const m = model();
      for (let i = 0; i < 10; i++) animatePlayer(m, { ...BASE, blockT: 0.25, blockX: x, blockZ: z });
      const f = feet(m), near = f.map((v) => Math.hypot(v.x - x, v.z - z));
      const hit = near[0] < near[1] ? 0 : 1;
      expect(near[hit], `Ball ${x}/${z}`).toBeLessThan(0.45); // Fußgelenk; die Spitze reicht 21 cm weiter
      expect(f[1 - hit].y).toBeLessThan(0.12); // Standfuß am Boden (Gelenk 8 cm über der Sohle)
      expect(Math.sign(f[hit].x)).toBe(Math.sign(x));
    }
    expect(SHOT_BLOCK.reach).toBeLessThanOrEqual(1); // weiter reicht das Bein nicht
  });

  it('ohne Block unverändert, danach zurück im Stand', () => {
    const a = model(), b = model();
    animatePlayer(a, BASE);
    animatePlayer(b, { ...BASE, blockT: -1, blockX: 0.9, blockZ: 0 });
    feet(a).forEach((v, i) => expect(v.distanceTo(feet(b)[i])).toBeLessThan(1e-9));
    animatePlayer(b, { ...BASE, blockT: 1, blockX: 0.9, blockZ: 0 });
    feet(a).forEach((v, i) => expect(v.distanceTo(feet(b)[i])).toBeLessThan(0.02));
  });
});
