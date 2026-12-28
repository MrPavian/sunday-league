import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { createHands, planShakes, SHAKE } from '../src/render/handshake.js';
import { animatePlayer } from '../src/render/player/animate.js';
import { createPlayerModel } from '../src/render/player/model.js';

// Handschlag nach dem Abpfiff (Roadmap 74 h): Gegner gehen aufeinander zu und geben sich die rechte Hand, das Kreisblatt wartet so lange.
const DT = 1 / 60;
const LONGEST = SHAKE.begin + SHAKE.spread + SHAKE.most + SHAKE.last + SHAKE.rest;
function ended(venue, seed) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, duration: 20 });
  while (m.phase !== 'ended') stepMatch(m, undefined, DT);
  return m;
}
const shown = (m) => new Map(m.players.map((p) => [p.id, { x: p.pos.x, z: p.pos.z, yaw: 0 }]));

describe('Handschlag nach dem Abpfiff', () => {
  it('Gegner treffen sich, schauen sich an, und keiner läuft durch einen anderen', () => {
    for (const [venue, seed] of [['halle', 1], ['sportplatz', 2], ['grossfeld', 3]]) {
      const m = ended(venue, seed), h = createHands(), start = m.players.map((p) => ({ ...p.pos }));
      h.plan(m, shown(m));
      expect(h.until()).toBeGreaterThan(SHAKE.last);
      expect(h.until()).toBeLessThanOrEqual(LONGEST + 1e-9);
      const pairs = new Set();
      for (let t = 0; t < h.until(); t += DT) {
        h.update(m, DT);
        const at = m.players.map((p) => ({ x: p.pos.x, z: p.pos.z, ...h.of(m, p.id, p.pos.x, p.pos.z, 0) }));
        at.forEach((a, i) => at.forEach((b, j) => {
          if (j >= i) return;
          const d = Math.hypot(a.x - b.x, a.z - b.z);
          if (Math.hypot(start[i].x - start[j].x, start[i].z - start[j].z) > SHAKE.room + 0.1) expect(d, `${venue} ${i}/${j}`).toBeGreaterThan(SHAKE.room - 0.15);
          if (!a.shake || !b.shake || Math.abs(d - SHAKE.gap) > 0.01 || m.players[i].team === m.players[j].team) return;
          expect(Math.sin(a.yaw)).toBeCloseTo((b.x - a.x) / d, 1);
          expect(Math.cos(a.yaw)).toBeCloseTo((b.z - a.z) / d, 1);
          pairs.add(`${j}-${i}`);
        }));
      }
      expect(pairs.size, venue).toBeGreaterThan(0);
      expect(m.players.map((p) => ({ ...p.pos }))).toEqual(start); // die Simulation bleibt, wie sie ist
    }
  });

  it('wer zu weit weg steht oder jemandem in den Weg käme, bleibt stehen', () => {
    const men = [{ id: 'a', team: 0, x: 0, z: 0, yaw: 0 }, { id: 'b', team: 1, x: 6, z: 0, yaw: 0 }];
    expect([...planShakes(men).keys()]).toEqual(['a', 'b']);
    expect(planShakes(men, [{ x: 1.2, z: 0 }, { x: 4.8, z: 0 }]).size).toBe(0);
    expect(planShakes([men[0], { ...men[1], x: SHAKE.reach + 1 }]).size).toBe(0);
    expect(planShakes([men[0], { ...men[1], team: 0 }]).size).toBe(0);
  });

  it('die rechten Hände treffen sich', () => {
    const look = ended('halle', 1).players[2].look, v = new THREE.Vector3(), w = new THREE.Vector3();
    const [a, b] = [0, 1].map((i) => {
      const o = createPlayerModel(look, { shirt: 0xcc0000, shorts: 0xffffff, socks: 0xcc0000 }, { textured: false });
      (o.group.position.z = i * SHAKE.gap), (o.group.rotation.y = i * Math.PI);
      return o;
    });
    for (let t = 0; t < 0.7; t += DT) for (const o of [a, b]) animatePlayer(o, { speed: 0, dt: DT, state: 'normal', gesture: 'handschlag' });
    for (const o of [a, b]) o.group.updateMatrixWorld(true);
    a.bones.lowerArmL.localToWorld(v.set(0, -0.25, 0)), b.bones.lowerArmL.localToWorld(w.set(0, -0.25, 0)); // Knochen L ist anatomisch rechts
    expect(v.distanceTo(w)).toBeLessThan(0.15);
    expect(v.y).toBeGreaterThan(0.85);
  });

  it('der Ball rollt nach dem Abpfiff aus, die Simulation merkt nichts davon', () => {
    const m = ended('halle', 1), h = createHands();
    (m.ball.holder = null), Object.assign(m.ball.vel, { x: 5, y: 0, z: 0 });
    const from = m.ball.pos.x, held = JSON.stringify(m.ball);
    let b = m;
    for (let i = 0; i < 900; i++) b = h.roll(m, DT);
    expect(b.ball.pos.x === from).toBe(false);
    expect(Math.hypot(b.ball.vel.x, b.ball.vel.z)).toBe(0);
    expect(JSON.stringify(m.ball)).toBe(held);
    m.phase = 'play';
    expect(h.roll(m, DT)).toBe(m); // im Spiel der echte Ball
  });
});
