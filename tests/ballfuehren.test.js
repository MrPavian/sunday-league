// Ballführen (render/player/lead.js, Roadmap 74 d): Das schwingende Bein geht zur Berührung an den Ball, auf dem ruhenden Ball steht die Sohle. Nur Darstellung.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { PITCHES } from '../src/sim/pitch.js';
import { BALL_VISUAL_RADIUS } from '../src/render/BallModel.js';
import { MOTION } from '../src/render/player/motion.js';
import { LEAD, leadFoot, newLead, newRoom, nextTouch, ROOM, roomAt, stepLead, stepRoom } from '../src/render/player/lead.js';

const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 256 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 256) : el()), apply: () => el(), set: () => true });
globalThis.document ??= { createElement: () => el(), createElementNS: () => el(), documentElement: {}, addEventListener() {} };
globalThis.window ??= { addEventListener() {} };
globalThis.localStorage ??= { getItem: () => null, setItem() {} };
const { MatchView } = await import('../src/render/MatchView.js');

const DT = 1 / 60, was = MOTION.lead;
afterEach(() => (MOTION.lead = was));

// Ein Spiel in der Ansicht: je Führberührung der kleinste Abstand Schuh–gezeichneter Ball in ±4 Bildern.
function play(on) {
  MOTION.lead = on;
  const m = createMatch({ seed: 1, pitch: PITCHES.grossfeld, human: false, aiCoach: false, level: 8 }), view = new MatchView(new THREE.Scene(), m), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
  const near = [], log = [], hist = [];
  let prev = null;
  const gap = (md, s) => {
    const foot = md.bones[`foot${s}`];
    foot.localToWorld(A.set(0, -0.035, -0.085));
    foot.localToWorld(B.set(0, -0.035, 0.21)).sub(A);
    return A.addScaledVector(B, Math.max(0, Math.min(1, P.clone().sub(A).dot(B) / B.lengthSq()))).distanceTo(P) - BALL_VISUAL_RADIUS - 0.05;
  };
  view.handleEvents(m);
  m.events.length = 0;
  for (let i = 0; i < 30 * 60; i++) {
    stepMatch(m, undefined, DT);
    log.push(m.ball.pos.x, m.ball.pos.z);
    view.handleEvents(m);
    const id = m.events.find((e) => e.type === 'touch')?.playerId, played = m.events.some((e) => e.type === 'pass' || e.type === 'shot');
    m.events.length = 0;
    view.sync(m, DT);
    view.ball.getWorldPosition(P);
    const md = view.models.get(m.ball.lastTouch);
    md?.group.updateMatrixWorld(true);
    hist.push(md ? { id: m.ball.lastTouch, g: Math.min(gap(md, 'L'), gap(md, 'R')) } : null);
    if (id != null && id === prev && m.players.find((p) => p.id === id).role !== 'gk') near.push({ i, id });
    if (played) prev = null;
    if (id != null) prev = id;
  }
  const best = near.map((c) => Math.min(...hist.slice(Math.max(0, c.i - 4), c.i + 5).filter((h) => h?.id === c.id).map((h) => h.g)));
  return { log, n: best.length, share: best.filter((g) => g < 0.05).length / best.length };
}

describe('Ballführen', () => {
  it('kennt die nächste Berührung: Sperrzeit, sonst sobald der Ball nah genug ist', () => {
    expect(nextTouch(0.2, 0, 0.4, 0, 0)).toBe(0.2);
    expect(nextTouch(0, 0, 1.6, 0, -2)).toBeCloseTo((1.6 - LEAD.near) / 2, 5);
    expect(nextTouch(0, 0, 1.6, 0, 1)).toBe(Infinity); // läuft ihm davon
  });

  it('das Bein in der zweiten Schwunghälfte ist zur Berührung ganz am Ball und beim Aufsetzen wieder frei', () => {
    const R = newLead(), rate = Math.PI * 2.8; // 2,8 Schritte/s
    let phase = Math.PI, cool = 0.25, hits = 0;
    for (let i = 0; phase < 2 * Math.PI - 0.01; i++) {
      stepLead(R, { own: true, cool, x: -0.1, z: 0.5, vx: 0, vz: 0.3, speed: 4, phase }, DT);
      expect(R.side).toBe(-1); // Phase π … 2π: das linke Bein schwingt vor
      if (cool === 0) hits++, expect(R.w).toBeGreaterThan(0.95);
      (phase += rate * DT), (cool = cool === 0 ? 0.26 : Math.max(0, Math.round((cool - DT) * 1e6) / 1e6)); // nach der Berührung neue Sperrzeit (sim/actions.js)
    }
    expect(hits).toBe(1);
    expect(R.w).toBeLessThan(0.35);
    stepLead(R, { own: true, cool: 0.3, x: 0.1, z: 0.5, vx: 0, vz: 0.3, speed: 4, phase: 2 * Math.PI + 0.05 }, DT);
    expect(R.side).toBe(1);
    expect(R.w).toBe(0);
  });

  it('nicht sein Ball: das Bein bleibt im Lauf', () => {
    const R = newLead();
    for (let i = 0; i < 60; i++) expect(stepLead(R, { own: false, cool: 0, x: 0, z: 0.4, vx: 0, vz: 0, speed: 4, phase: i * 0.15 }, DT).w).toBe(0);
  });

  it('ruhender Ball: Sohle darauf, rollt er weg, ist der Fuß sofort wieder frei', () => {
    const R = newLead(), calm = { own: true, cool: 0, x: 0.1, z: 0.3, vx: 0, vz: 0, speed: 0, phase: 0 };
    for (let t = 0; t < LEAD.sole.wait + LEAD.sole.on + 0.05; t += DT) stepLead(R, calm, DT);
    expect(R).toMatchObject({ sole: true, side: 1, w: 1 });
    for (let t = 0; t < LEAD.sole.off + 0.02; t += DT) stepLead(R, { ...calm, vz: 3, z: 0.6 }, DT);
    expect(R).toMatchObject({ sole: false, w: 0 });
  });

  it('der Knöchel steht hinter dem Ball, die Spitze berührt ihn; der Fuß dreht sich nur begrenzt', () => {
    for (const x of [-0.5, -0.1, 0, 0.1, 0.5]) {
      const A = leadFoot({ x, z: 0.5 }, 0.1, 1);
      expect(Math.hypot(x - A.x, 0.5 - A.z)).toBeCloseTo((0.21 + BALL_VISUAL_RADIUS) * 0.97, 5);
      expect(A.yaw).toBeGreaterThan(-0.46);
      expect(A.yaw).toBeLessThan(0.71);
    }
  });

  const runs = {}, run = (on) => (runs[on] ??= play(on));
  it('im Spiel ist der Fuß bei der Berührung am Ball', () => {
    expect(run(true).n).toBeGreaterThan(30);
    expect(run(true).share).toBeGreaterThan(0.85);
  });
  it('öfter als ohne Schalter, und die Simulation bleibt gleich', () => {
    expect(run(false).log).toEqual(run(true).log);
    expect(run(true).share).toBeGreaterThan(run(false).share + 0.1);
  });
});

describe('Platz für die Beine', () => {
  // Der Ball rollt mit v m/s an der Figur entlang (Blick angle); gezeigte Lage in der Figur je Bild.
  const roll = (x, z0, v, angle = 0) => {
    const o = newRoom(), path = [];
    for (let i = 0, z = z0; i < 90; i++, z += v * DT) {
      stepRoom(o, { x, z }, angle, DT);
      const c = Math.cos(angle), n = Math.sin(angle);
      path.push({ x: x + o.x * c - o.z * n, z: z + o.x * n + o.z * c });
    }
    return path;
  };
  const inLegs = (p) => Math.abs(p.x) < ROOM.wide - 0.02 && p.z > -0.25 && p.z < 0.3;

  it('von hinten rollt er neben den Beinen vorbei, von vorn bleibt er vor den Füßen', () => {
    for (const angle of [0, 1.2, -2.8]) {
      const behind = roll(0.05, -0.6, 1, angle), ahead = roll(0.05, 0.9, -0.6, angle).slice(0, 80);
      expect(behind.filter(inLegs)).toEqual([]);
      expect(Math.max(...behind.map((p) => p.x))).toBeCloseTo(ROOM.wide, 2);
      expect(ahead.filter(inLegs)).toEqual([]);
      expect(Math.min(...ahead.map((p) => p.z))).toBeGreaterThan(ROOM.front - 0.03);
    }
  });

  it('springt nicht: höchstens das Tempo zum Ausweichen dazu, danach zurück auf den echten Ball', () => {
    const p = roll(-0.1, -0.6, 1.2);
    for (let i = 1; i < p.length; i++) expect(Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)).toBeLessThan((ROOM.rate + 1.2) * DT + 1e-6);
    expect(p.at(-1).x).toBeCloseTo(-0.1, 5);
    const o = Object.assign(newRoom(), { x: 0.3, z: 0.1, way: 1 });
    for (let i = 0; i < 20; i++) stepRoom(o, null, 0, DT); // niemand führt ihn mehr
    expect([o.way, o.x, o.z]).toEqual([0, 0, 0]);
    expect(roomAt(newRoom(), 0.5, 0)).toMatchObject({ x: 0, z: 0 });
  });
});
