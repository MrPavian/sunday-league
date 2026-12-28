// Fester Standfuß (render/player/stride.js, Audit P0-4): Der Fuß am Boden bleibt liegen, während der Körper darüber hinwegläuft. Vorher
// rutschte er um 100–230 % der Körperstrecke mit und steckte in 11–34 % der Zeit im Rasen (Großfeld, 60 s).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';

const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02 };
const kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
const base = { dt: 1 / 60, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
const SOLE = { heel: [0, -0.075, -0.085], toe: [0, -0.075, 0.21] };

function sole(m, side) {
  m.group.updateMatrixWorld(true);
  const p = (v) => m.bones[`foot${side}`].localToWorld(new THREE.Vector3(...v));
  return { heel: p(SOLE.heel), toe: p(SOLE.toe) };
}

// Läuft frames Bilder mit speed in Richtung dir (0 = vorwärts), liefert Rutschen am Boden und tiefsten Punkt der Sohle.
function walk(speed, dir, frames = 240) {
  const m = createPlayerModel(look, kit);
  let last = null, slip = 0, contact = 0, low = Infinity, planted = 0;
  for (let i = 0; i < frames; i++) {
    m.group.position.x += Math.sin(dir) * speed * base.dt;
    m.group.position.z += Math.cos(dir) * speed * base.dt;
    animatePlayer(m, { ...base, speed });
    const now = { L: sole(m, 'L'), R: sole(m, 'R') };
    for (const s of ['L', 'R']) {
      low = Math.min(low, now[s].heel.y, now[s].toe.y);
      const k = now[s].heel.y < now[s].toe.y - 1e-4 ? 'heel' : 'toe';
      if (!last || now[s][k].y > 0.006 || last[s][k].y > 0.006) continue;
      contact++;
      slip += Math.hypot(now[s][k].x - last[s][k].x, now[s][k].z - last[s][k].z);
    }
    if (now.L.toe.y < 0.006 || now.L.heel.y < 0.006 || now.R.toe.y < 0.006 || now.R.heel.y < 0.006) planted++;
    last = now;
  }
  return { slip: slip / (contact * speed * base.dt), low, planted: planted / frames };
}

describe('Fester Standfuß', () => {
  it('vorwärts, rückwärts, schräg und seitwärts: Der Fuß am Boden rutscht nicht und steckt nicht im Rasen', () => {
    for (const speed of [0.6, 1.5, 3, 5, 7.5]) for (const dir of [0, 0.8, Math.PI / 2, Math.PI]) {
      const w = walk(speed, dir);
      expect(w.slip, `Rutschen bei ${speed} m/s, Richtung ${dir}`).toBeLessThan(0.05);
      expect(w.low, `Sohle bei ${speed} m/s, Richtung ${dir}`).toBeGreaterThan(-0.005);
    }
  });

  it('im Gehen steht immer ein Fuß am Boden, im Sprint gibt es Flugphasen', () => {
    expect(walk(1.4, 0).planted).toBeGreaterThan(0.98);
    const sprint = walk(8, 0).planted;
    expect(sprint).toBeGreaterThan(0.3);
    expect(sprint).toBeLessThan(0.65);
  });

  it('Drehen auf der Stelle: Die Füße bleiben erst stehen und setzen dann mit einem Schritt nach', () => {
    const m = createPlayerModel(look, kit);
    for (let i = 0; i < 30; i++) animatePlayer(m, { ...base, speed: 0 });
    const before = sole(m, 'L').toe;
    m.group.rotation.y = 0.3;
    animatePlayer(m, { ...base, speed: 0 });
    expect(sole(m, 'L').toe.distanceTo(before)).toBeLessThan(0.01);
    m.group.rotation.y = 1.2;
    for (let i = 0; i < 60; i++) animatePlayer(m, { ...base, speed: 0 });
    // Beide Füße zusammen zeigen in die neue Richtung; jeder ist wie im eigenen Stand (motion.js habit) höchstens 0,35 rad nach außen gedreht.
    const [l, r] = ['L', 'R'].map((s) => {
      const f = sole(m, s);
      expect(Math.abs(f.toe.y)).toBeLessThan(0.006);
      return Math.atan2(f.toe.x - f.heel.x, f.toe.z - f.heel.z) - 1.2;
    });
    expect(Math.abs((l + r) / 2)).toBeLessThan(0.05);
    for (const out of [-l, r]) {
      expect(out).toBeGreaterThan(-0.05);
      expect(out).toBeLessThan(0.4);
    }
  });
});
