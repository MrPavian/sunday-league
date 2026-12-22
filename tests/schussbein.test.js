// Schussbein der Figur (render/reactions.js legPref, kickFoot; sim/habits.js footOf): Ein Rechtsfuß schießt in 3D mit dem anatomisch
// rechten Bein, ein Linksfuß mit dem linken. Vorher vertauscht: Der Knochen „R“ der Figur liegt auf ihrer linken Seite.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { kickFoot, legPref } from '../src/render/reactions.js';
import { footOf } from '../src/sim/habits.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1, belly: 0.2, bald: false, beard: false };
const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const named = (foot) => Array.from({ length: 200 }, (_, i) => `Spieler ${i}`).find((name) => footOf({ name }) === foot);

// Seite des schwingenden Beins beim Ballkontakt, anatomisch: 1 rechts, −1 links (rechts = vorn × oben).
function swinging(foot, facing) {
  const p = { name: named(foot), pos: { x: 0, z: 0 }, facing };
  const ball = { pos: { x: facing.x * 0.4, z: facing.z * 0.4 } }; // Ball genau vor ihm
  const m = createPlayerModel(look, kit, { number: 7 });
  m.group.rotation.y = Math.atan2(facing.x, facing.z); // wie MatchView
  for (let i = 0; i < 10; i++) animatePlayer(m, { dt: 1 / 60, speed: 0, kickAnim: 0.1, headAnim: 0, holding: null, state: 'normal', kick: 'shot', kickFoot: kickFoot(p, ball, legPref(p)) });
  m.group.updateMatrixWorld(true);
  const at = (n) => m.bones[n].getWorldPosition(new THREE.Vector3()).sub(m.bones.hips.getWorldPosition(new THREE.Vector3()));
  const fwd = new THREE.Vector3(facing.x, 0, facing.z);
  const right = fwd.clone().cross(new THREE.Vector3(0, 1, 0));
  const kick = at('footL').dot(fwd) > at('footR').dot(fwd) ? at('footL') : at('footR'); // Durchschwung: das Schussbein ist vorn
  return Math.sign(kick.dot(right));
}

describe('Schussbein', () => {
  it('Rechtsfuß schießt mit rechts, Linksfuß mit links – in jede Richtung', () => {
    for (const facing of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0.6, z: -0.8 }]) {
      expect(swinging(1, facing)).toBe(1);
      expect(swinging(-1, facing)).toBe(-1);
    }
  });
});
