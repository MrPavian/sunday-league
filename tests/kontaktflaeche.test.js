// Kontaktfläche des Fußes (src/sim/footwork.js, docs/AUDIT-REALISM-2.0.md 4b): Fuß und Fläche folgen aus der Lage, die Drehrichtung
// des Balls aus Fuß und Fläche. Schalter FOOT aus: Drehrichtung wie vorher gewürfelt (bitgleich, scripts/fis-hash.mjs).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { KICK_SURF } from '../src/render/player/poses.js';
import { BALL_RADIUS, createBall, stepBall } from '../src/sim/ball.js';
import { FOOT, footFor, footFx, kickAngle, passSurface, plannedSurface, shotSurface, spinSign, SURF } from '../src/sim/footwork.js';
import { footOf } from '../src/sim/habits.js';
import { PITCHES } from '../src/sim/pitch.js';

const named = (foot) => Array.from({ length: 200 }, (_, i) => `Spieler ${i}`).find((name) => footOf({ name }) === foot);
const player = (foot) => ({ name: named(foot), pos: { x: 0, z: 0 }, facing: { x: 1, z: 0 } }); // Blick +x: rechts ist +z

describe('Kontaktfläche des Fußes', () => {
  it('Schalter aus (Nutzerentscheid zum Einschalten steht aus)', () => {
    expect(FOOT.on).toBe(false);
  });

  it('Wirkung nur mit beiden Schaltern: Innenseite genauer und langsamer als der Vollspann', () => {
    expect(footFx('shot', 'aim', 'innen')).toBe(1);
    Object.assign(FOOT, { on: true, effect: true });
    try {
      expect(footFx('shot', 'aim', 'innen')).toBeLessThan(footFx('shot', 'aim', 'spann'));
      expect(footFx('shot', 'speed', 'innen')).toBeLessThan(footFx('shot', 'speed', 'spann'));
      expect(footFx('pass', 'aim', 'innen')).toBeLessThan(footFx('pass', 'aim', 'spann'));
    } finally {
      Object.assign(FOOT, { on: false, effect: false });
    }
  });

  it('Fuß: der starke, außer der Ball liegt deutlich auf der anderen Seite', () => {
    for (const foot of [1, -1]) {
      const at = (z) => footFor(player(foot), { pos: { x: 0.4, z } });
      expect(at(0)).toBe(foot);
      expect(at(-foot * SURF.other * 0.5)).toBe(foot);
      expect(at(-foot * SURF.other * 1.5)).toBe(-foot);
    }
  });

  it('Winkel: positiv zur Seite des Schussfußes', () => {
    const f = { x: 1, z: 0 };
    expect(kickAngle(f, { x: 0, z: 1 }, 1)).toBeCloseTo(90);
    expect(kickAngle(f, { x: 0, z: 1 }, -1)).toBeCloseTo(-90);
    expect(Math.abs(kickAngle(f, { x: -1, z: 0 }, 1))).toBeCloseTo(180);
  });

  it('Pass: Innenseite als Normalfall, sonst nach Lage', () => {
    const p = { angle: 0, d: 10, v: 11, near: 5 };
    expect(passSurface(p)).toBe('innen');
    expect(passSurface({ ...p, lofted: true })).toBe('innenspann');
    expect(passSurface({ ...p, v: 20 })).toBe('spann');
    expect(passSurface({ ...p, angle: 70 })).toBe('aussen');
    expect(passSurface({ ...p, angle: -70 })).toBe('innen'); // zur anderen Seite geht es mit der Innenseite
    expect(passSurface({ ...p, angle: 170, d: 6, near: 1 })).toBe('hacke');
    expect(passSurface({ ...p, angle: 170, d: 6, near: 5 })).toBe('innen'); // ohne Gegner dreht er sich
  });

  it('Schuss: nah platziert, weit mit Vollspann, im Gewühl mit der Picke', () => {
    const s = { power: 0.9, near: 5 };
    expect(shotSurface({ ...s, d: 10 })).toBe('innen');
    expect(shotSurface({ ...s, d: 17 })).toBe('innenspann');
    expect(shotSurface({ ...s, d: 25 })).toBe('spann');
    expect(shotSurface({ ...s, d: 6, near: 0.8 })).toBe('picke');
    expect(shotSurface({ ...s, d: 22, over: true })).toBe('innenspann');
    expect(shotSurface({ power: 0.65, near: 9, d: 11, placed: true })).toBe('innen');
    expect(plannedSurface({ type: 'pass' })).toBe('innen');
    expect(plannedSurface({ type: 'shoot', power: 0.9 }, 25)).toBe('spann');
  });

  it('Drehsinn: Rechtsfuß mit dem Innenspann biegt den Ball nach links, Linksfuß nach rechts, Außenrist umgekehrt', () => {
    const bend = (spin) => {
      const ball = createBall();
      Object.assign(ball, { spin, spinFresh: true });
      Object.assign(ball.pos, { x: 0, y: BALL_RADIUS, z: 0 });
      Object.assign(ball.vel, { x: 20, y: 6, z: 0 });
      for (let i = 0; i < 60; i++) stepBall(ball, PITCHES.grossfeld, 1 / 60);
      return Math.sign(ball.pos.z); // Flug nach +x: +1 rechts, −1 links
    };
    expect(bend(spinSign(1, 'innenspann') * 45)).toBe(-1);
    expect(bend(spinSign(-1, 'innenspann') * 45)).toBe(1);
    expect(bend(spinSign(1, 'aussen') * 45)).toBe(1);
  });

  it('Figur: Beim Kontakt zeigt die richtige Seite des Fußes nach vorn; kein Schussbein im Boden', () => {
    const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1, belly: 0.2, bald: false, beard: false };
    const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
    const m = createPlayerModel(look, kit, { number: 7 }); // schaut nach +z, Knochen „R“ bei +x
    const pose = (kickSurf, kickFoot, o) => {
      for (let i = 0; i < 25; i++) animatePlayer(m, { dt: 1 / 60, speed: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', kick: 'pass', kickFoot, kickSurf, ...o });
      m.group.updateMatrixWorld(true);
      return m.bones[kickFoot > 0 ? 'footR' : 'footL'];
    };
    for (const foot of [1, -1]) {
      // Welche Seite des Fußes zeigt beim Kontakt nach vorn (+z)? Außenseite: > 0, Innenseite: < 0.
      const outer = (surf) => {
        const b = pose(surf, foot, { kickAnim: 0.16 });
        return b.localToWorld(new THREE.Vector3(foot, 0, 0)).z - b.getWorldPosition(new THREE.Vector3()).z;
      };
      expect(outer('innen')).toBeLessThan(-0.5);
      expect(outer('innenspann')).toBeLessThan(-0.3);
      expect(outer('aussen')).toBeGreaterThan(0.3);
      for (const surf of [...Object.keys(KICK_SURF), 'hacke']) for (const kickAnim of [0.2, 0.16, 0.13, 0.1, 0.06, 0.02]) {
        const b = pose(surf, foot, { kickAnim });
        for (const v of [[0, -0.08, 0.2], [0, -0.08, -0.08]]) expect(b.localToWorld(new THREE.Vector3(...v)).y, `${surf} ${kickAnim}`).toBeGreaterThan(-0.05);
      }
    }
  });
});
