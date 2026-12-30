import { describe, expect, it } from 'vitest';
import { BALL_RADIUS, createBall, stepBall } from '../src/sim/ball.js';
import { NET_DEPTH, PITCHES } from '../src/sim/pitch.js';
import { makeGoalFrame } from '../src/render/props.js';

// Nutzerfund 2026-12-30: Auf den Rasenplätzen sah man kein Netz, und der Ball flog durchs Tor hindurch bis zum Zaun.
const FRAMES = Object.values(PITCHES).filter((p) => p.goalType === 'frame' && p.boundary === 'lines');

function fly(pitch, side, { y, z, v }) {
  const ball = createBall();
  Object.assign(ball.pos, { x: side * (pitch.halfLength - 1), y, z });
  Object.assign(ball.vel, v);
  const events = [];
  let far = 0;
  for (let i = 0; i < 180; i++) {
    const e = stepBall(ball, pitch, 1 / 60);
    if (e) events.push(e.type);
    far = Math.max(far, Math.abs(ball.pos.x) - pitch.halfLength);
  }
  return { ball, events, far };
}

describe('Tornetz', () => {
  it('gilt für alle Plätze mit richtigen Toren und Auslinie', () => {
    expect(FRAMES.map((p) => p.id).sort()).toEqual(['ascheplatz', 'grossfeld', 'rasenplatz', 'sportplatz']);
  });

  it('der Ball bleibt im Tor: hinten, seitlich und oben, bei jedem Tempo', () => {
    for (const pitch of FRAMES)
      for (const side of [-1, 1])
        for (const speed of [8, 20, 34])
          for (const [y, z, vy, vz] of [[0.3, 0, 0, 0], [1, pitch.goalHalfWidth - 0.5, 0, 6], [1.2, 0, 4, -3]]) {
            const { ball, events, far } = fly(pitch, side, { y, z, v: { x: side * speed, y: vy, z: vz } });
            if (!events.includes('goal')) continue; // langsam und hoch: über die Latte oder ans Gestänge
            expect(far).toBeLessThanOrEqual(NET_DEPTH - BALL_RADIUS + 1e-9);
            expect(Math.abs(ball.pos.z)).toBeLessThanOrEqual(pitch.goalHalfWidth);
            expect(ball.pos.y).toBeLessThan(0.3); // heruntergefallen
          }
  });

  it('drüber und daneben hält das Netz nicht', () => {
    for (const pitch of FRAMES) {
      for (const at of [{ y: pitch.goalHeight + 0.8, z: 0 }, { y: 0.4, z: pitch.goalHalfWidth + 1 }]) {
        const { events, far } = fly(pitch, 1, { ...at, v: { x: 20, y: 0, z: 0 } });
        expect(events).not.toContain('goal');
        expect(far).toBeGreaterThan(NET_DEPTH);
      }
    }
  });

  it('jedes richtige Tor hat ein Netz, das so tief ist wie der Ballfang', () => {
    const goal = makeGoalFrame(3.66, 2.44, 1);
    const net = goal.children.find((o) => o.material.transparent);
    net.geometry.computeBoundingBox();
    expect(net.geometry.boundingBox.max.x).toBeCloseTo(NET_DEPTH);
    expect(net.geometry.boundingBox.max.y).toBeCloseTo(2.44);
    expect(net.geometry.boundingBox.max.z).toBeCloseTo(3.66);
  });
});
