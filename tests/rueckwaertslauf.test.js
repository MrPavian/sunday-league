// Rückwärtslauf und Seitschritt (render/player/heading.js): Wer langsam läuft, schaut zum Ball; nur Darstellung.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { BACKSTEP, bodyYaw } from '../src/render/player/heading.js';

const dt = 1 / 60, was = BACKSTEP.on;
const diff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
beforeEach(() => (BACKSTEP.on = true));
afterEach(() => (BACKSTEP.on = was));

// Verteidiger bei x = 0 läuft mit v nach −x (Blick der Simulation dorthin), Gegner hat den Ball bei x = 12.
const scene = (v, over = {}) => ({ p: { id: 'v', team: 0, pos: { x: 0, z: 0 }, vel: { x: -v, z: 0 } }, match: { lastTouchTeam: 1, ball: { pos: { x: 12, y: 0, z: 0 }, lastTouch: 'g', ...over } } });
const AWAY = -Math.PI / 2, BALL = Math.PI / 2;
const run = (m, s, n, busy = 0) => { let y; for (let i = 0; i < n; i++) y = bodyYaw(m, s.p, s.match, AWAY, dt, busy); return y; };

describe('Blick zum Ball im langsamen Lauf', () => {
  it('langsam zurück: Körper zum Ball (rückwärts); schnell: in Laufrichtung', () => {
    expect(diff(run({}, scene(1.8), 90), BALL)).toBeLessThan(0.05);
    expect(run({}, scene(6), 90)).toBe(AWAY);
  });

  it('dreht sich um, sobald er schnell wird – ohne Sprung und ohne Hin und Her an der Grenze', () => {
    const m = {}, s = scene(1.8);
    run(m, s, 90);
    s.p.vel.x = -(BACKSTEP.foe + BACKSTEP.gap / 2); // zwischen den beiden Grenzen: bleibt beim Ball
    expect(diff(run(m, s, 90), BALL)).toBeLessThan(0.05);
    s.p.vel.x = -6;
    let last = m.bodyYaw, big = 0;
    for (let i = 0; i < 120; i++) {
      const y = run(m, s, 1);
      big = Math.max(big, diff(y, last));
      last = y;
    }
    expect(last).toBe(AWAY);
    expect(big).toBeLessThanOrEqual(BACKSTEP.turn * dt + 1e-9);
  });

  it('am eigenen Ball und bei Ballaktionen gilt die Drehung der Simulation', () => {
    expect(run({}, scene(1.5, { lastTouch: 'v', pos: { x: 1, y: 0, z: 0 } }), 90)).toBe(AWAY);
    const m = {};
    run(m, scene(1.5), 90);
    expect(run(m, scene(1.5), 1, 2)).toBe(AWAY);
  });
});

describe('Schritte rückwärts und seitwärts', () => {
  const look = { skin: 0xe0b090, hair: 0x3a2a1a, height: 1.02 }, kit = { shirt: 0xc0392b, shorts: 0xffffff, socks: 0xc0392b, pattern: 'uni' };
  const SOLE = { heel: [0, -0.075, -0.085], toe: [0, -0.075, 0.21] };
  // Läuft 4 s mit speed in Richtung dir (0 = vorwärts): Rutschen am Boden, tiefster Punkt der Sohle, kleinster Seitabstand linker/rechter Fuß.
  function walk(speed, dir) {
    const m = createPlayerModel(look, kit), side = Math.sign(m.rest.upperLegL[0]);
    let last = null, slip = 0, n = 0, low = Infinity, apart = Infinity;
    for (let i = 0; i < 240; i++) {
      m.group.position.x += Math.sin(dir) * speed * dt;
      m.group.position.z += Math.cos(dir) * speed * dt;
      animatePlayer(m, { dt, speed, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' });
      m.group.updateMatrixWorld(true);
      const now = {};
      for (const s of ['L', 'R']) for (const k of ['heel', 'toe']) now[s + k] = m.bones[`foot${s}`].localToWorld(new THREE.Vector3(...SOLE[k]));
      for (const s of ['L', 'R']) {
        low = Math.min(low, now[`${s}heel`].y, now[`${s}toe`].y);
        const k = s + (now[`${s}heel`].y < now[`${s}toe`].y - 1e-4 ? 'heel' : 'toe');
        if (last && now[k].y < 0.006 && last[k].y < 0.006) (slip += Math.hypot(now[k].x - last[k].x, now[k].z - last[k].z)), n++;
      }
      if (i > 60) apart = Math.min(apart, side * (now.Ltoe.x - now.Rtoe.x));
      last = now;
    }
    return { slip: slip / (n * speed * dt), low, apart };
  }

  it('der Fuß am Boden rutscht nicht und steckt nicht im Rasen', () => {
    for (const speed of [0.6, 1.5, 3, 4.5]) for (const dir of [Math.PI / 2, 2.2, Math.PI, -2.2, -Math.PI / 2]) {
      const w = walk(speed, dir);
      expect(w.slip, `Rutschen bei ${speed} m/s, Richtung ${dir}`).toBeLessThan(0.05);
      expect(w.low, `Sohle bei ${speed} m/s, Richtung ${dir}`).toBeGreaterThan(-0.005);
    }
  });

  it('Seitschritt: die Füße kreuzen nicht', () => {
    for (const speed of [1, 1.5, 2.2]) for (const dir of [Math.PI / 2, -Math.PI / 2, 2.4, -2.4]) expect(walk(speed, dir).apart, `${speed} m/s, Richtung ${dir}`).toBeGreaterThan(0);
  });
});
