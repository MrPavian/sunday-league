// Natürlichere Bewegungen (render/player/motion.js, Roadmap 70): jeder Teil einzeln eingeschaltet, nur Darstellung.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { browHeight, newHeader, planHeader } from '../src/render/player/header.js';
import { MOTION } from '../src/render/player/motion.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02 };
const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const base = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
const point = (m, side, z) => m.bones[`foot${side}`].localToWorld(new THREE.Vector3(0, -0.075, z));
const step = (m, o) => {
  m.group.position.z += o.speed * base.dt;
  animatePlayer(m, { ...base, ...o });
  m.group.updateMatrixWorld(true);
};
const was = { ...MOTION };
afterEach(() => Object.assign(MOTION, was));

// Mittlere Hüfthöhe je Fünftel der Standphase des linken Fußes.
function bounce(speed) {
  const m = createPlayerModel(look, kit), bins = Array.from({ length: 5 }, () => []);
  let run = [];
  for (let i = 0; i < 900; i++) {
    step(m, { speed });
    if (Math.min(point(m, 'L', -0.085).y, point(m, 'L', 0.21).y) < 0.006) run.push(m.bones.hips.position.y);
    else {
      if (i > 120) run.forEach((y, k) => bins[Math.floor((k / run.length) * 5)].push(y));
      run = [];
    }
  }
  return bins.map((b) => b.reduce((s, y) => s + y, 0) / b.length);
}

describe('Natürlichere Bewegungen', () => {
  it('run: im Lauf ist der Körper in der Mitte der Standphase am tiefsten, im Gehen am höchsten', () => {
    MOTION.run = true;
    for (const speed of [3.5, 5, 7]) {
      const b = bounce(speed);
      expect(b[2], `${speed} m/s`).toBeLessThan(b[0] - 0.01);
      expect(b[2], `${speed} m/s`).toBeLessThan(b[4] - 0.01);
    }
    const w = bounce(1.4);
    expect(w[2]).toBeGreaterThan(w[0] + 0.01);
    expect(w[2]).toBeGreaterThan(w[4] + 0.01);
  });

  it('run: Der Ellbogen ist im Lauf gebeugt und bewegt sich, im Gehen hängt der Arm fast gestreckt', () => {
    MOTION.run = true;
    const elbow = (speed) => {
      const m = createPlayerModel(look, kit), a = [];
      for (let i = 0; i < 200; i++) (step(m, { speed }), i > 60 && a.push(-m.bones.lowerArmL.rotation.x));
      return [Math.min(...a), Math.max(...a)];
    };
    const [lo, hi] = elbow(4);
    expect(lo).toBeGreaterThan(1);
    expect(hi - lo).toBeGreaterThan(0.4);
    expect(elbow(1.3)[1]).toBeLessThan(0.5);
  });

  it('kick: Der Standfuß bleibt beim Schuss liegen, während der Körper darüber hinwegläuft', () => {
    const slide = (on) => {
      MOTION.kick = on;
      let sum = 0;
      for (const kick of ['shot', 'pass']) for (const foot of [1, -1]) for (let ph = 0; ph < 6; ph++) {
        const m = createPlayerModel(look, kit), side = foot > 0 ? 'L' : 'R';
        for (let i = 0; i < 60 + ph * 4; i++) step(m, { speed: 3.5 });
        for (let i = 1; i <= 8; i++) step(m, { speed: 3.5, kick, kickFoot: foot, kickPrep: i / 8 });
        let last = point(m, side, 0.21);
        for (let i = 0; i < 8; i++) {
          step(m, { speed: 3.5, kick, kickFoot: foot, kickAnim: 0.159 * (1 - i / 18) + 0.001 });
          const now = point(m, side, 0.21);
          sum += Math.hypot(now.x - last.x, now.z - last.z);
          last = now;
        }
      }
      return sum / 24;
    };
    expect(slide(false)).toBeGreaterThan(0.4); // so weit rutschte er bisher mit
    expect(slide(true)).toBeLessThan(0.05);
  });

  it('stand: jede Figur steht etwas anders, aber immer gleich; bei Fouls und Paraden gilt die Grundstellung', () => {
    MOTION.stand = true;
    const pose = (number, o = {}) => {
      const m = createPlayerModel(look, kit, { number });
      for (let i = 0; i < 240; i++) step(m, { speed: 0, ...o });
      const f = ['L', 'R'].map((s) => point(m, s, 0));
      if (!o.act) for (const p of f) expect(Math.abs(p.y)).toBeLessThan(0.01); // Grundstellung: linker Fuß 2 cm zu hoch
      return [f[0].x, f[0].z, f[1].x, f[1].z, m.bones.upperArmL.rotation.x, m.bones.upperArmR.rotation.x].map((x) => +x.toFixed(4));
    };
    const all = [1, 2, 3, 4, 5, 6].map((n) => pose(n));
    expect(new Set(all.map(String)).size).toBe(6);
    expect(pose(3)).toEqual(all[2]);
    const calm = [1, 2].map((n) => pose(n, { act: 'festhalten' }).slice(0, 4));
    expect(calm[0]).toEqual(calm[1]);
  });

  it('stand: Die Hand mit Fahne oder Dose bleibt unten, die freie darf an die Hüfte', () => {
    MOTION.stand = true;
    const hands = (prop) => {
      const hip = { L: 0, R: 0 };
      for (let number = 1; number <= 40; number++) {
        const m = createPlayerModel({ ...look, ...prop }, kit, { number });
        for (let i = 0; i < 240; i++) step(m, { speed: 0 });
        for (const s of ['L', 'R']) if (Math.abs(m.bones[`upperArm${s}`].rotation.y) > 0.5) hip[s]++;
      }
      return hip;
    };
    const free = hands({}), flag = hands({ flag: true }), can = hands({ can: true });
    expect(Math.min(free.L, free.R)).toBeGreaterThan(0);
    expect(flag.R).toBe(0);
    expect(flag.L).toBeGreaterThan(0);
    expect(can.L).toBe(0);
    expect(can.R).toBeGreaterThan(0);
  });

  // Weg, den der jeweils ruhigste Fuß am Boden mitrutscht (m), über zwölf Phasen des Laufs gemittelt.
  const slide = (speed, sec, o) => {
    let sum = 0;
    for (let ph = 0; ph < 12; ph++) {
      const m = createPlayerModel(look, kit);
      for (let i = 0; i < 60 + ph * 3; i++) step(m, { speed });
      let last = null;
      for (let i = 0; i < sec * 60; i++) {
        step(m, { speed, ...o(i / 60) });
        const now = ['L', 'R'].flatMap((s) => [point(m, s, -0.085), point(m, s, 0.21)]);
        const d = last ? now.flatMap((p, k) => (p.y < 0.02 && last[k].y < 0.02 ? [Math.hypot(p.x - last[k].x, p.z - last[k].z)] : [])) : [];
        if (d.length) sum += Math.min(...d);
        last = now;
      }
    }
    return sum / 12;
  };
  it('touch: Zweikampf, Rempler und Kurvenlage schieben die Füße nicht mehr über den Boden', () => {
    const cases = [(t) => ({ duel: 1, duelDir: 1.57, duelPush: 0.5 }), (t) => ({ hit: { t: t / 0.35, side: 1 } }), () => ({ roll: 0.25 })];
    const run = (on) => ((MOTION.touch = on), cases.map((o) => slide(2.5, 0.35, o)));
    const before = run(false), now = run(true);
    expect(before[0]).toBeGreaterThan(0.1);
    for (const x of now) expect(x).toBeLessThan(0.02);
  });

  it('touch: Bei der flachen Annahme ist die Innenseite des Fußes am Ball, das andere Bein trägt', () => {
    MOTION.touch = true;
    for (const speed of [0, 1.7, 2.5]) for (const side of [1, -1]) for (let ph = 0; ph < 6; ph++) {
      const m = createPlayerModel(look, kit), s = side > 0 ? 'R' : 'L', other = side > 0 ? 'L' : 'R', ball = { x: 0.15 * side, z: 0.48 };
      for (let i = 0; i < 60 + ph * 5; i++) step(m, { speed });
      for (let i = 1; i <= 9; i++) step(m, { speed, reach: { side, ...ball, w: i / 9 } });
      const mid = m.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.03, 0.07)).sub(m.group.position);
      const gap = Math.hypot(mid.x - ball.x, mid.z - ball.z) - 0.11 - 0.05; // Ballradius, halbe Fußbreite
      expect(Math.abs(gap), `${speed} m/s`).toBeLessThan(0.05);
      expect(Math.min(point(m, other, -0.085).y, point(m, other, 0.21).y), `${speed} m/s Standbein`).toBeLessThan(0.02);
      expect(Math.min(point(m, s, -0.085).y, point(m, s, 0.21).y)).toBeGreaterThan(0.02);
    }
  });

  it('head: Beim Kopfball trifft die Stirn den Ball, gesprungen wird nur so hoch wie nötig', () => {
    MOTION.touch = MOTION.head = true;
    // Ball fliegt auf den Spieler zu und ist bei der Berührung y m hoch und x m neben der Laufrichtung (0,7 m Reichweite der Simulation).
    const play = (y, speed, x) => {
      const m = createPlayerModel(look, kit), H = newHeader(), p = { pos: { x: 0, z: 0 }, vel: { x: 0, z: speed }, state: 'normal', kickCooldown: 0, look }, top = { hip: 0, jerk: 0 };
      const dt = 1 / 60, vel = { x: 0, y: 0, z: -8 }, touch = { x, y, z: Math.sqrt(0.49 - x * x) };
      let hip = null, v = 0, gap = 9;
      for (let i = -60; i <= 40; i++) {
        const t = i * dt;
        p.pos.z = speed * t;
        const ball = { pos: { x: touch.x, y: touch.y + vel.y * t - 4.905 * t * t, z: touch.z + vel.z * t }, vel: { ...vel, y: vel.y - 9.81 * t }, holder: null };
        if (i > 0) ball.pos.z = 50; // weggeköpft
        planHeader(H, p, ball, { angle: 0, hit: i === 0, busy: false, stand: browHeight(m), dt });
        m.group.position.set(0, 0, p.pos.z);
        animatePlayer(m, { ...base, speed, head: H });
        m.group.updateMatrixWorld(true);
        const h = m.bones.hips.position.y, now = hip == null ? 0 : (h - hip) / dt;
        if (i > -58) top.jerk = Math.max(top.jerk, Math.abs(now - v));
        [hip, v] = [h, now];
        top.hip = Math.max(top.hip, h - m.rest.hips[1]);
        if (i === 0) gap = m.bones.head.localToWorld(new THREE.Vector3(0, 0.17, 0.12)).distanceTo(new THREE.Vector3(ball.pos.x, ball.pos.y, ball.pos.z)) - 0.11;
      }
      expect(Math.abs(hip - m.rest.hips[1]), 'am Ende wieder im Lauf').toBeLessThan(0.1);
      return { gap, ...top };
    };
    for (const speed of [0, 2.5, 5]) for (const x of [0, 0.35, -0.5]) for (const y of [1.45, 1.7, 2]) {
      const r = play(y, speed, x), name = `Ball ${y} m hoch, ${x} m seitlich, ${speed} m/s`;
      expect(r.gap, name).toBeLessThan(0.1);
      expect(r.jerk, name).toBeLessThan(4); // Absprung höchstens mit der Geschwindigkeit, die der Sprung braucht
      if (y < 1.5) expect(r.hip, name).toBeLessThan(0.05);
      if (y === 2) expect(r.hip, name).toBeGreaterThan(0.2);
    }
  });

  it('smooth: Die Laufbewegung hält keine Pose mehr fest', () => {
    const held = (on) => {
      MOTION.smooth = on;
      const m = createPlayerModel(look, kit);
      let last = 9, n = 0;
      for (let i = 0; i < 120; i++) {
        step(m, { speed: 3 });
        if (Math.abs(m.bones.upperArmL.rotation.x - last) < 1e-4) n++;
        last = m.bones.upperArmL.rotation.x;
      }
      return n / 120;
    };
    expect(held(false)).toBeGreaterThan(0.6);
    expect(held(true)).toBeLessThan(0.1);
  });
});
