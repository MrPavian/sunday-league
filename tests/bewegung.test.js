// Natürlichere Bewegungen (render/player/motion.js, Roadmap 70): jeder Teil einzeln eingeschaltet, nur Darstellung.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { animatePlayer, createPlayerModel } from '../src/render/PlayerModel.js';
import { browHeight, newHeader, planHeader } from '../src/render/player/header.js';
import { shownSpeed, turnTo } from '../src/render/player/heading.js';
import { MOTION } from '../src/render/player/motion.js';
import { newSave, planSave } from '../src/render/player/save.js';
import { newTackle, planTackle } from '../src/render/player/tackle.js';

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
      if (!o.act) for (const s of ['L', 'R']) for (const z of [-0.085, 0.21]) expect(Math.abs(point(m, s, z).y)).toBeLessThan(0.006); // Ferse und Spitze (Grundstellung: linker Fuß 2 cm zu hoch)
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

  // Spieler läuft an, geht nach 60 Bildern in den Zustand state und berührt den Ball nach touch s; danach ist der Ball weg.
  function challenge(state, { speed, x = 0, z = 0, touch = 0, phase = 0, frames, hold = 0.45 }) {
    MOTION.tackle = true;
    const m = createPlayerModel(look, kit), T = newTackle(), ball = { pos: { x: 0, y: 0.11, z: 0 } }, p = { state: 'normal', stateTimer: 0, tackleWon: false }, out = { fall: 0, gap: 9, slip: 0, end: 0, side: null };
    let hip = null, foot = null;
    for (let i = -60 - phase; i < frames; i++) {
      const t = (i + 1) * base.dt;
      if (i === 0) Object.assign(p, { state, stateTimer: hold });
      if (i >= 0) p.stateTimer = hold - t;
      p.tackleWon = i >= 0 && t >= touch;
      m.group.position.z += speed * base.dt;
      Object.assign(ball.pos, { x, z: m.group.position.z + z + speed * Math.max(0, touch - t) + (t > touch + 1e-6 ? 8 * (t - touch) : 0) });
      planTackle(T, p, ball, { at: m.group.position, yaw: 0, scale: 1, dt: base.dt });
      animatePlayer(m, { ...base, speed, state: p.state, tackle: T, kickAnim: state === 'poke' && i >= 0 ? Math.max(0, 0.3 - t) : 0 });
      m.group.updateMatrixWorld(true);
      const h = m.bones.hips.position.y;
      if (i >= 0) {
        out.fall = Math.max(out.fall, Math.abs(h - hip) / base.dt);
        if (Math.abs(t - touch) < 1e-6) {
          out.side = T.side;
          const c = new THREE.Vector3(ball.pos.x, ball.pos.y, ball.pos.z), a = point(m, T.side, 0.21), b = point(m, T.side, -0.085);
          out.gap = new THREE.Line3(a, b).closestPointToPoint(c, true, new THREE.Vector3()).distanceTo(c) - 0.11;
        }
        const stand = point(m, T.side === 'L' ? 'R' : 'L', 0.21); // Spitze: Die Ferse darf sich heben
        if (i > 6 && foot.y < 0.01 && stand.y < 0.01) out.slip += Math.hypot(stand.x - foot.x, stand.z - foot.z);
        foot = stand;
      }
      [hip, out.end] = [h, h];
    }
    return out;
  }

  it('tackle: Bei der Grätsche ist der Fuß auf der Ballseite am Ball, der Körper fällt sichtbar', () => {
    for (const speed of [4, 6.5]) for (const x of [-0.35, 0, 0.35]) for (const z of [0.8, 1]) for (let ph = 0; ph < 5; ph++) {
      const r = challenge('tackle', { speed, x, z, touch: 5 / 60, phase: ph * 5, frames: 26 }), name = `Ball ${x}/${z} m, ${speed} m/s, Schritt ${ph}`;
      expect(r.gap, name).toBeLessThan(0.1);
      expect(r.fall, name).toBeLessThan(4.5); // freier Fall aus dieser Höhe: 3,5 m/s
      expect(r.end, name).toBeLessThan(0.25); // auf dem Rasen, nicht darüber (vorher 0,46 m)
      if (x) expect(r.side, name).toBe(x > 0 ? 'R' : 'L');
    }
  });

  it('tackle: Beim Stochern geht der Fuß an den Ball, der andere bleibt stehen', () => {
    for (const speed of [1.5, 3]) for (const x of [-0.3, 0, 0.3]) for (const z of [0.6, 0.85]) for (let ph = 0; ph < 5; ph++) {
      const r = challenge('poke', { speed, x, z, touch: 5 / 60, phase: ph * 5, frames: 17, hold: 0.28 }), name = `Ball ${x}/${z} m, ${speed} m/s, Schritt ${ph}`;
      expect(r.gap, name).toBeLessThan(0.1);
      expect(r.slip, name).toBeLessThan(0.06); // Summe bis zum Abheben, der Körper legt 25–50 cm zurück
    }
  });

  it('tackle: Wer umgeworfen wird, stürzt sichtbar, statt im nächsten Bild zu liegen', () => {
    for (const speed of [0, 3, 6]) {
      const r = challenge('down', { speed, touch: 9, frames: 60, hold: 1.2 });
      expect(r.fall, `${speed} m/s`).toBeLessThan(7); // vorher 28–38 m/s
      expect(r.end, `${speed} m/s`).toBeLessThan(0.25);
    }
  });

  // Schuss auf den Torwart (x, y = Stelle auf Höhe des Körpers); die Simulation hält den Ball schon 2,5 m vor ihm (Großfeld).
  function parade(x, y, art) {
    const m = createPlayerModel(look, kit), K = newSave(), dt = base.dt, v = 19, T = 0.8, p = { id: 'a', state: 'normal', diveAnim: 0, jumpAnim: 0 };
    const ball = { pos: new THREE.Vector3(x * 0.4, 0.3, v * T + 0.3), vel: { x: (x * 0.6) / T, y: (y - 0.3 + 4.905 * T * T) / T, z: -v }, holder: null, lastAction: 'shoot', lastTouch: 'b' };
    const scale = look.height, hip = new THREE.Vector3(), last = new THREE.Vector3(), shown = new THREE.Vector3(), before = ball.pos.clone(), r = { gap: 9, speed: 0, jump: 0, low: 9, inHead: 0 };
    let rec = null, rise = 1;
    for (let i = -60; i < 190; i++) {
      if (i >= 0 && !ball.holder) (ball.vel.y -= 9.81 * dt), ball.pos.addScaledVector(ball.vel, dt), (ball.pos.y = Math.max(0.11, ball.pos.y));
      if (i >= 0 && !r.held && Math.hypot(ball.pos.x, ball.pos.z) < 2.5) {
        (r.held = i), (p.diveAnim = 0.5);
        if (art === 'gefangen') ball.holder = 'a';
        if (art === 'abgewehrt') (ball.lastAction = 'save'), (ball.lastTouch = 'a'), (ball.vel = { x: Math.sign(x) * 8, y: 2, z: 3 });
      }
      planSave(K, p, ball, { pos: m.group.position, yaw: 0, scale, hipY: m.rest.hips[1], hip: m.bones.hips.position.y, reach: 2.5, can: () => i >= 0, dt });
      if (K.done) (rec = { t: 0, side: K.side, far: K.far, fz: K.hz }), (rise = 0.8 + 0.3 * Math.max(0, K.far - 0.55));
      if (rec && (rec.t += dt) > rise) rec = null;
      step(m, { speed: 0, holding: ball.holder ? 'chest' : null, save: K, dive: rec && { t: 0, side: rec.side, high: K.high, caught: !!ball.holder, rec: rec.t / rise, far: rec.far, fz: rec.fz } });
      p.diveAnim = Math.max(0, p.diveAnim - dt);
      const hands = ['L', 'R'].map((s) => m.bones[`lowerArm${s}`].localToWorld(new THREE.Vector3(0, -0.27, 0)));
      if (K.ball.on) shown.copy(K.ball);
      else if (ball.holder) shown.addVectors(hands[0], hands[1]).multiplyScalar(0.5);
      else shown.copy(ball.pos);
      if (K.up && Math.abs(K.t) < 0.02) r.gap = Math.min(r.gap, ...hands.map((h) => h.distanceTo(new THREE.Vector3(K.X, K.Y, K.Z)) - 0.11)); // bis zur Stelle der Berührung (sie liegt zwischen zwei Bildern)
      if (i > 0) r.jump = Math.max(r.jump, shown.distanceTo(before) / dt);
      before.copy(shown);
      m.bones.hips.getWorldPosition(hip);
      if (i > -30) (r.speed = Math.max(r.speed, hip.distanceTo(last) / dt)), (r.low = Math.min(r.low, hip.y));
      last.copy(hip);
      for (const s of ['L', 'R']) for (let h = 0.05; h <= 0.3; h += 0.05) {
        const c = m.bones.head.worldToLocal(m.bones[`lowerArm${s}`].localToWorld(new THREE.Vector3(0, -h, 0)));
        r.inHead = Math.max(r.inHead, Math.min(0.135 - Math.abs(c.x), c.y, 0.27 - c.y, 0.135 - Math.abs(c.z)));
      }
    }
    return { ...r, end: Math.hypot(hip.x, hip.z), up: hip.y, stand: m.rest.hips[1] * scale };
  }
  const SHOTS = [[-1.5, 0.25, 'gefangen'], [1.7, 1.75, 'abgewehrt'], [0.1, 1.15, 'gefangen'], [0.15, 2.05, 'abgewehrt'], [0.1, 0.2, 'gefangen'], [0.8, 0.9, 'gefangen'], [2.1, 1.2, 'abgewehrt']];

  it('save: Der Torwart ist mit den Händen am Ball, wenn er ihn hält; der sichtbare Ball springt nicht', () => {
    for (const [x, y, art] of SHOTS) {
      const r = parade(x, y, art), name = `${art} bei ${x}/${y} m`;
      expect(r.held, name).toBeGreaterThan(0);
      expect(r.gap, name).toBeLessThan(0.1); // vorher im Spiel 0,6–2,4 m
      expect(r.jump, name).toBeLessThan(30); // m/s, geschossen mit 19–20
      expect(r.inHead, name).toBeLessThan(0.04); // Unterarm nicht durch den Kopf
    }
    expect(parade(-1.6, 0.9, 'vorbei').gap).toBeGreaterThan(0.1); // geschlagen: Er greift daneben
  });

  it('save: Er springt, landet und steht ohne Ruck wieder auf', () => {
    for (const [x, y, art] of SHOTS) {
      const r = parade(x, y, art), name = `${art} bei ${x}/${y} m`;
      expect(r.speed, name).toBeLessThan(9); // Hüfte (m/s); vorher bis 10
      expect(r.low, name).toBeGreaterThan(0.2);
      expect(r.end, name).toBeLessThan(0.05);
      expect(Math.abs(r.up - r.stand), name).toBeLessThan(0.06);
    }
  });

  it('save: Kommt der Ball nicht zu ihm, bleibt die Haltung unverändert', () => {
    const a = createPlayerModel(look, kit), b = createPlayerModel(look, kit), K = newSave(), p = { id: 'a', state: 'normal', diveAnim: 0, jumpAnim: 0 };
    const ball = { pos: { x: 4, y: 0.5, z: 12 }, vel: { x: 0, y: 0, z: -20 }, holder: null, lastAction: 'shoot', lastTouch: 'b' };
    for (let i = 0; i < 60; i++) {
      ball.pos.z -= 20 / 60;
      planSave(K, p, ball, { pos: b.group.position, yaw: 0, scale: look.height, hipY: b.rest.hips[1], hip: b.bones.hips.position.y, reach: 2.5, can: () => true, dt: base.dt });
      step(a, { speed: 0 }), step(b, { speed: 0, save: K });
    }
    const pose = (m) => Object.values(m.bones).flatMap((o) => [...o.position.toArray(), ...o.quaternion.toArray()]);
    expect(pose(b)).toEqual(pose(a));
  });

  // Beschleunigung as/af (rechts, vorn; m/s²) wie im Spiel geglättet, turn = Drehung (rad/s); → Fuß am Boden vor/rechts der Hüfte (m, Mittel),
  // größtes Rutschen des Standfußes (m/s), kleinste Höhe des Schwungbeins in der Mitte des Schwungs (m). act: Taumeln nach einem Rempler.
  function drive({ v, as = 0, af = 0, turn = 0, to = null, act = null }) {
    let fz = 0, fx = 0, n = 0, slip = 0, low = 1;
    for (let ph = 0; ph < 6; ph++) {
      const m = createPlayerModel(look, kit), g = m.group, A = { x: 0, z: 0 };
      let speed = v, last = null, stood = [];
      for (let i = -60 - 3 * ph; i < 42; i++) {
        const go = i >= 0 && !(to != null && (af > 0 ? speed >= to : speed <= to));
        if (go) speed += af / 60;
        A.x += ((go ? as : 0) / 9.81 - A.x) * 0.13;
        A.z += ((go ? af : 0) / 9.81 - A.z) * 0.13;
        if (i >= 0) g.rotation.y += turn / 60;
        g.position.x += (Math.sin(g.rotation.y) * speed) / 60;
        g.position.z += (Math.cos(g.rotation.y) * speed) / 60;
        animatePlayer(m, { ...base, speed, ax: A.x, az: A.z, ...(act && i >= 0 ? { act, actT: i / 60, actW: 1 } : {}) });
        g.updateMatrixWorld(true);
        const now = ['L', 'R'].map((q) => [point(m, q, -0.085), point(m, q, 0.21)]), h = m.bones.hips.getWorldPosition(new THREE.Vector3()), c = Math.cos(g.rotation.y), k = Math.sin(g.rotation.y);
        now.forEach(([a, b], q) => {
          const L = m.fp[q ? 'R' : 'L'], on = L.on && stood[q];
          stood[q] = L.on;
          if (i > 0 && !L.on && !m.fp.idle && L.pr > 4 && L.pr < 5.2) low = Math.min(low, a.y, b.y);
          if (Math.min(a.y, b.y) > 0.02) return;
          const dx = (a.x + b.x) / 2 - h.x, dz = (a.z + b.z) / 2 - h.z;
          if (go && i > 9) (fx += dx * c - dz * k), (fz += dx * k + dz * c), n++;
          const d = last?.[q].map((o, e) => (o.y < 0.012 && now[q][e].y < 0.012 ? o.distanceTo(now[q][e]) : 9));
          if (i > 0 && on && d && Math.min(...d) < 9) slip = Math.max(slip, Math.min(...d) * 60);
        });
        last = now;
      }
    }
    return { fx: fx / n, fz: fz / n, slip, low };
  }

  it('drive: Beim Antritt stehen die Füße hinter dem Körper, beim Bremsen davor, in der Kurve außen', () => {
    MOTION.drive = true;
    const go = drive({ v: 0, af: 6.3, to: 6 }), stop = drive({ v: 6, af: -8.5, to: 0.8 }), bend = drive({ v: 5.5, as: 7, turn: 1.27 });
    expect(go.fz).toBeLessThan(-0.15); // vorher −0,03 m
    expect(stop.fz).toBeGreaterThan(0.1); // vorher −0,07 m
    expect(bend.fx).toBeLessThan(-0.2); // Kurve nach rechts: Füße links
    for (const r of [go, stop, bend]) (expect(r.slip).toBeLessThan(0.5), expect(r.low).toBeGreaterThan(0.01));
  });

  it('drive: Wer im Lauf taumelt, läuft weiter, statt über den Rasen zu gleiten', () => {
    MOTION.drive = true;
    for (const act of ['taumelSeite', 'taumelRueck', 'taumelVorn']) expect(drive({ v: 5, act }).slip, act).toBeLessThan(0.5); // vorher bis 10 m/s
  });

  it('drive: Beim Drehen im Stand hebt der Fuß allmählich ab, das Knie knickt nicht in einem Bild ein', () => {
    const knee = (on) => {
      MOTION.drive = on;
      const m = createPlayerModel(look, kit);
      let last = null, most = 0;
      for (let i = 0; i < 240; i++) {
        if (i > 30) m.group.rotation.y += 1.2 * base.dt;
        step(m, { speed: 0 });
        const now = ['L', 'R'].map((s) => m.bones[`lowerLeg${s}`].rotation.x);
        if (i > 30) most = Math.max(most, ...now.map((x, k) => Math.abs(x - last[k])));
        last = now;
      }
      return (most * 180) / Math.PI;
    };
    expect(knee(false)).toBeGreaterThan(30);
    expect(knee(true)).toBeLessThan(25);
  });

  it('Wer nicht vorankommt, läuft nicht auf der Stelle (Halbzeit, Schiri beim Torjubel); Schiri und Trainer drehen sich allmählich', () => {
    const m = {}, p = { pos: { x: 0, z: 0 }, vel: { x: 5, z: 0 } };
    for (let i = 0; i < 60; i++) (p.pos.x += 5 / 60), expect(shownSpeed(m, p, 1 / 60)).toBe(5);
    let v = 5;
    for (let i = 0; i < 30; i++) v = shownSpeed(m, p, 1 / 60); // bleibt stehen, das Tempo der Simulation nicht
    expect(v).toBe(0);
    for (let i = 0; i < 8; i++) (p.pos.x += 5 / 60), (v = shownSpeed(m, p, 1 / 60));
    expect(v).toBe(5);
    const r = {};
    let yaw = turnTo(r, 0, 1 / 60), most = 0;
    for (let i = 0; i < 60; i++) {
      const next = turnTo(r, 3, 1 / 60);
      most = Math.max(most, Math.abs(next - yaw));
      yaw = next;
    }
    expect(yaw).toBeCloseTo(3, 6);
    expect((most * 60 * 180) / Math.PI).toBeLessThan(500); // °/s
  });

  const UPPER = ['spine', 'head', 'upperArmL', 'lowerArmL', 'upperArmR', 'lowerArmR'];
  // Größter Sprung des Oberkörpers von Bild zu Bild (Grad) beim Beginn und beim Ende.
  function cheer(name, speed) {
    const m = createPlayerModel(look, kit), get = () => UPPER.flatMap((n) => m.bones[n].rotation.toArray().slice(0, 3));
    for (let i = 0; i < 60; i++) step(m, { speed });
    let last = get(), jump = 0, reached = 0;
    for (let i = 0; i < 150; i++) {
      step(m, name === 'sad' ? { speed, sad: i < 90 } : { speed, celebrate: i < 90 ? name : null });
      const now = get();
      jump = Math.max(jump, ...now.map((x, k) => Math.abs(Math.atan2(Math.sin(x - last[k]), Math.cos(x - last[k])))));
      if (i === 89) reached = Math.min(m.bones.upperArmL.rotation.x, m.bones.upperArmR.rotation.x);
      last = now;
    }
    return { jump: (jump * 180) / Math.PI, reached };
  }

  it('joy: Torjubel und Gegentor beginnen und enden ohne Sprung', () => {
    const names = ['flugzeug', 'faust', 'tanz', 'rutscher', 'trikot', 'ohr', 'ruecken', 'brust', 'umarmen', 'hinterher', 'schrei', 'sad'];
    MOTION.joy = false;
    expect(cheer('tanz', 0).jump).toBeGreaterThan(90);
    MOTION.joy = true;
    for (const n of names) for (const v of [0, 4]) expect(cheer(n, v).jump, `${n} ${v}`).toBeLessThan(30);
    expect(cheer('tanz', 0).reached).toBeLessThan(-1.5); // die Arme kommen oben an
  });

  it('joy: Gesten beginnen und enden ohne Sprung, auch mit den Beinen; das Bildschirm-Zeichen läuft rund', () => {
    const ALL = ['spine', 'head', 'upperArmL', 'lowerArmL', 'upperArmR', 'lowerArmR', 'upperLegL', 'lowerLegL', 'upperLegR', 'lowerLegR'];
    const jump = (gesture) => {
      const m = createPlayerModel(look, kit), get = () => ALL.map((n) => m.bones[n].quaternion.clone());
      let last = null, most = 0;
      for (let i = 0; i < 260; i++) {
        step(m, { speed: 0, gesture: i >= 60 && i < 200 ? gesture : null });
        const now = get();
        if (last && i > 40) most = Math.max(most, ...now.map((q, k) => (q.angleTo(last[k]) * 180) / Math.PI));
        last = now;
      }
      return most;
    };
    MOTION.joy = false;
    expect(jump('eckeArm')).toBeGreaterThan(90);
    MOTION.joy = true;
    for (const g of ['finger', 'arme', 'call', 'haende', 'zeigen', 'bildschirm', 'vorteil', 'karteGelb', 'fahne', 'tafel', 'wade', 'klettern', 'schuh', 'dehnenL', 'hopser']) expect(jump(g), g).toBeLessThan(30);
  });

  it('joy: Gehüpft wird aus den Knien und nur im Stand, der Knierutscher steht wieder auf', () => {
    MOTION.joy = true;
    const m = createPlayerModel(look, kit);
    let knee = 0, up = 0, deep = 0;
    for (let i = 0; i < 240; i++) {
      step(m, { speed: 0, celebrate: 'tanz' });
      const low = Math.min(...['L', 'R'].flatMap((s) => [point(m, s, -0.085).y, point(m, s, 0.21).y]));
      if (i > 60) (knee = Math.max(knee, m.bones.lowerLegL.rotation.x)), (up = Math.max(up, low)), (deep = Math.min(deep, low));
    }
    expect(knee).toBeGreaterThan(0.5); // vorher steif
    expect(up).toBeGreaterThan(0.06);
    expect(up).toBeLessThan(0.15);
    expect(deep).toBeGreaterThan(-0.01);
    const r = createPlayerModel(look, kit), hips = [];
    for (let i = 0; i < 60; i++) step(r, { speed: 5.5 });
    for (let i = 0; i < 180; i++) (step(r, { speed: Math.max(0, 5.5 - i / 15), celebrate: 'rutscher' }), hips.push(r.bones.hips.position.y));
    MOTION.joy = false;
    const old = createPlayerModel(look, kit);
    step(old, { speed: 4, celebrate: 'rutscher' });
    expect(Math.min(...hips)).toBeCloseTo(old.bones.hips.position.y, 2); // so tief wie bisher
    expect(hips.at(-1)).toBeGreaterThan(0.8);
    expect(Math.max(...hips.slice(1).map((y, i) => Math.abs(y - hips[i])))).toBeLessThan(0.05);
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
