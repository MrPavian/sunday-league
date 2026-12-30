// Gegendruck im Zweikampf (render/player/save.js pressArm, Roadmap 74 e): Die Hand auf der Seite des Gegners liegt an ihm. Nur Darstellung.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { duelPairs } from '../src/render/reactions.js';
import { MOTION } from '../src/render/player/motion.js';
import { resetPose } from '../src/render/player/poses.js';
import { pressArm } from '../src/render/player/save.js';

const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { MatchView } = await import('../src/render/MatchView.js');

const DT = 1 / 60, was = MOTION.press;
afterEach(() => (MOTION.press = was));
const start = (seed = 1) => {
  const m = createMatch({ seed, pitch: PITCHES.rasenplatz, human: false, aiCoach: false, level: 8 });
  return { m, view: new MatchView(new THREE.Scene(), m) };
};
const palm = (md, s) => md.bones[`lowerArm${s}`].localToWorld(new THREE.Vector3(0, -0.27, 0));

// Ein Spiel in der Ansicht: Wie oft liegt im Zweikampf eine Hand des Gegners am Ballführenden (Achse Hüfte–Schultern, 0,2 m Umfang)?
function play(on, seed) {
  MOTION.press = on;
  const { m, view } = start(seed), log = [], gaps = [];
  for (let i = 0; i < 40 * 60; i++) {
    stepMatch(m, undefined, DT);
    log.push(m.ball.pos.x, m.ball.pos.z);
    view.handleEvents(m);
    m.events.length = 0;
    view.sync(m, DT);
    const d = duelPairs(m)[0];
    if (!d || d.k < 0.5) continue;
    const a = view.models.get(d.foe), b = view.models.get(d.id);
    a.group.updateMatrixWorld(true);
    b.group.updateMatrixWorld(true);
    const h = b.bones.hips.getWorldPosition(new THREE.Vector3()), t = b.bones.upperArmL.getWorldPosition(new THREE.Vector3()).add(b.bones.upperArmR.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5).sub(h);
    gaps.push(Math.min(...['L', 'R'].map((s) => {
      const p = palm(a, s).sub(h);
      return p.addScaledVector(t, -Math.max(0, Math.min(1, p.dot(t) / t.lengthSq()))).length() - 0.2;
    })));
  }
  return { log, n: gaps.length, share: gaps.filter((g) => g < 0.05).length / gaps.length };
}

describe('Gegendruck im Zweikampf', () => {
  it('die Hand erreicht den Gegner, geht weich hin und weich zurück', () => {
    const { view } = start(), md = [...view.models.values()][0], at = new THREE.Vector3();
    md.group.position.set(3, 0, -2);
    md.group.rotation.y = 0.7;
    for (const s of ['L', 'R']) {
      md.press = undefined;
      md.group.updateMatrixWorld(true);
      md.group.localToWorld(at.set(s === 'R' ? 0.62 : -0.62, 1.05, 0.15));
      const q = md.bones[`upperArm${s}`].quaternion, last = new THREE.Quaternion();
      let jump = 0;
      const frame = (target) => {
        resetPose(md);
        pressArm(md, s, target, target ? 1 : 0, DT);
        jump = Math.max(jump, last.angleTo(q));
        last.copy(q);
      };
      for (let i = 0; i < 30; i++) frame(at);
      md.group.updateMatrixWorld(true);
      expect(Math.abs(palm(md, s).distanceTo(at) - 0.2)).toBeLessThan(0.05);
      for (let i = 0; i < 30; i++) frame(null);
      expect(md.press.w).toBe(0);
      expect(last.angleTo(new THREE.Quaternion())).toBeLessThan(1e-6);
      expect(jump).toBeLessThan(0.35); // höchstens 20° je Bild
    }
  });
  it('ist der Gegner zu weit weg, bleibt der Arm am Körper', () => {
    const { view } = start(), md = [...view.models.values()][0];
    md.group.position.set(0, 0, 0);
    resetPose(md);
    for (let i = 0; i < 10; i++) pressArm(md, 'R', new THREE.Vector3(2, 1, 0), 1, DT);
    expect(md.press.w).toBe(0);
    expect(md.bones.upperArmR.rotation.z).toBe(0);
  });
  // Zwei Spiele zusammen, auf zwei Tests verteilt: Je Spiel schwankt der Unterschied zwischen 5 und 44 Prozentpunkten (6 Spiele).
  const runs = {}, run = (seed) => (runs[seed] ??= [play(false, seed), play(true, seed)]);
  it('das Spiel bleibt gleich', () => {
    const [off, on] = run(2);
    expect(on.log).toEqual(off.log);
  });
  it('im Spiel liegt die Hand des Gegners öfter an, das Spiel bleibt gleich', () => {
    const [off, on] = run(3), both = [run(2), run(3)];
    expect(on.log).toEqual(off.log);
    const n = both.reduce((a, r) => a + r[0].n, 0), share = (i) => both.reduce((a, r) => a + r[i].share * r[i].n, 0) / n;
    expect(n).toBeGreaterThan(50);
    expect(share(1)).toBeGreaterThan(share(0) + 0.15);
  });
});
