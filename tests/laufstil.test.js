import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { MOTION } from '../src/render/player/motion.js';
import { LIMP, runStyle, worn } from '../src/render/player/style.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1 }, kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const before = { ...MOTION };
afterEach(() => Object.assign(MOTION, before));

// Zwölf ganze Schrittpaare geradeaus: Schritte je s, Anteil am Boden je Bein (%), Rutschen (m/s), Schuh unter dem Rasen (m), höchste Ferse (m), Ellbogen im Mittel.
function run(speed, set = {}) {
  const m = createPlayerModel(look, kit), dt = 1 / 60, down = { L: 0, R: 0 }, last = {}, r = { slip: 0, deep: 0, heel: 0, elbow: 0, poses: [] };
  Object.assign(m, set);
  let p0 = 0, n = 0;
  for (let i = 0; !p0 || m.phase - p0 < 24 * Math.PI; i++) {
    m.group.position.z += speed * dt;
    animatePlayer(m, { dt, speed, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' });
    if (i === 119) p0 = m.phase;
    if (i < 120) continue;
    n++;
    m.group.updateMatrixWorld(true);
    r.elbow -= m.bones.lowerArmL.rotation.x;
    r.poses.push(m.bones.upperLegL.rotation.x, m.bones.spine.rotation.x, m.bones.lowerArmR.rotation.x);
    for (const s of ['L', 'R']) {
      const a = m.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.075, -0.085)), b = m.bones[`foot${s}`].localToWorld(new THREE.Vector3(0, -0.075, 0.21));
      r.deep = Math.max(r.deep, -a.y, -b.y);
      r.heel = Math.max(r.heel, a.y);
      const F = m.fp[s];
      if (F.on) down[s]++;
      if (F.on && last[s]) r.slip = Math.max(r.slip, Math.hypot(F.x - last[s].x, F.z - last[s].z) / dt);
      last[s] = F.on ? { x: F.x, z: F.z } : null;
    }
  }
  return { ...r, elbow: r.elbow / n, f: (m.phase - p0) / Math.PI / (n * dt), L: (100 * down.L) / n, R: (100 * down.R) / n };
}
const hash = (i) => Math.imul(i + 1, 0x9e3779b1) ^ 0x51f15e;
const sd = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };

describe('Laufstile (Roadmap 74 a)', () => {
  it('Ohne Laufstil und bei ausgeschaltetem Teil bleibt die Standardfigur', () => {
    MOTION.style = false;
    const plain = run(4).poses;
    expect(run(4, { style: runStyle(hash(3)), worn: 1, sore: 'L' }).poses).toEqual(plain);
    MOTION.style = true;
    expect(run(4).poses).toEqual(plain);
  });

  it('Fest je Spieler; Schrittfrequenz, Bodenkontakt und Rumpf streuen wie bei echten Läufern', () => {
    expect(runStyle(hash(5))).toEqual(runStyle(hash(5)));
    const all = Array.from({ length: 600 }, (_, i) => runStyle(hash(i)));
    expect(sd(all.map((s) => s.f))).toBeGreaterThan(0.04); // echt 5 %
    expect(sd(all.map((s) => s.f))).toBeLessThan(0.055);
    expect(sd(all.map((s) => s.duty))).toBeGreaterThan(0.06); // echt 7–8 %
    expect(sd(all.map((s) => s.duty))).toBeLessThan(0.085);
    expect((sd(all.map((s) => s.lean)) * 180) / Math.PI).toBeGreaterThan(2.9); // echt 3,6°
    expect((sd(all.map((s) => s.lean)) * 180) / Math.PI).toBeLessThan(4);
  });

  it('Traben wie gemessen: 32–39 % Bodenkontakt, kein Fuß rutscht oder steckt im Rasen, auch bei ausgeprägten Laufstilen', () => {
    MOTION.style = true;
    for (const [v, real] of [[2.5, 37.7], [3.06, 34.7], [3.61, 32.6]]) {
      const a = Array.from({ length: 12 }, (_, i) => run(v, { style: runStyle(hash(i)) }));
      expect(Math.abs(a.reduce((x, r) => x + (r.L + r.R) / 2, 0) / a.length - real), `${v} m/s`).toBeLessThan(2.5);
      for (const r of a) expect(r.slip).toBeLessThan(0.01), expect(r.deep).toBeLessThan(0.01);
    }
  });

  it('Eigenschaften sind zu sehen: Schnelle federn, Schwere bleiben am Boden, Dorfkicker lassen die Arme hängen', () => {
    MOTION.style = true;
    const mean = (a, belly, get) => Array.from({ length: 12 }, (_, i) => get(run(4, { style: runStyle(hash(i), a, belly) }))).reduce((x, y) => x + y, 0) / 12;
    const quick = { pace: 0.95, technique: 0.6 }, slow = { pace: 0.25, technique: 0.6 };
    expect(mean(quick, 0.1, (r) => r.L + r.R)).toBeLessThan(mean(slow, 0.8, (r) => r.L + r.R) - 3);
    expect(mean(quick, 0.2, (r) => r.elbow)).toBeGreaterThan(mean({ pace: 0.5, technique: 0.15 }, 0.2, (r) => r.elbow) + 0.3);
  });

  it('Müde Spieler schleppen, mit Schürfwunde humpelt man kurz auf dem wunden Bein', () => {
    MOTION.style = true;
    expect(worn(1)).toBe(0);
    expect(worn(0.3)).toBeCloseTo(1, 6);
    const style = runStyle(hash(2)), fresh = run(3.5, { style }), tired = run(3.5, { style, worn: 1 }), sore = run(3.5, { style, sore: 'L' });
    expect(tired.heel).toBeLessThan(fresh.heel - 0.05);
    expect(tired.elbow).toBeLessThan(fresh.elbow - 0.2);
    expect(sore.L / sore.R).toBeGreaterThan(LIMP - 0.08);
    expect(sore.L / sore.R).toBeLessThan(LIMP + 0.08);
    expect(sore.slip).toBeLessThan(0.01);
  });
});
