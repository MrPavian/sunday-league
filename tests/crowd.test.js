import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { generatePlayer } from '../src/sim/generator.js';
import { buildCrowd, crowdRow, MAX_TILES, spectatorSlot } from '../src/render/crowd.js';
import { setCurrentQuality } from '../src/render/quality.js';

// Minimaler Canvas-Ersatz: Die Crowd malt ihren Atlas, im Test reicht ein Stub.
beforeAll(() => {
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, set fillStyle(v) {} }) }) };
});

const TYPES = { idle: 0, clap: 1, cheer: 2, lean: 4, head: 6, rise: 9, shift: 10, follow: 11 };
function venue(n = 30) {
  const root = new THREE.Group();
  const rng = createRng(5);
  for (let i = 0; i < n; i++) root.add(spectatorSlot(rng, { x: -12 + i * 0.8, z: -14, sitting: i % 3 === 0, y: i % 3 === 0 ? 0.5 : 0 }));
  return root;
}
const match = (crowd = 100) => ({ crowd, homeTeam: 0, teams: [{ kit: { shirt: 0xc0392b } }, { kit: { shirt: 0x2c4f8a } }], weather: null, pitch: {}, events: [], score: [0, 0] });

describe('Zuschauer 2.0', () => {
  it('verbraucht den Zufall wie früher – der Spielort bleibt unverändert', () => {
    const a = createRng(9);
    spectatorSlot(a, { x: 0, z: 0 });
    const b = createRng(9);
    generatePlayer(b, { role: 'fan' });
    b.next();
    b.next();
    b.next();
    expect(a.next()).toBe(b.next());
  });

  it('eine Menge = zwei InstancedMeshes, ein Material, keine Einzelobjekte', () => {
    const root = venue();
    const c = buildCrowd(root, 'rasenplatz');
    const meshes = root.children.filter((o) => o.isInstancedMesh);
    expect(meshes.length).toBe(2);
    expect(new Set(meshes.map((m) => m.material)).size).toBe(1);
    expect(root.children.filter((o) => o.userData.crowdSlot).length).toBe(0);
    expect(c.n).toBe(30);
  });

  it('Besucherzahl und Qualität bestimmen, wie viele zu sehen sind', () => {
    setCurrentQuality('PC_HIGH');
    const c = buildCrowd(venue(), 'rasenplatz');
    c.setMatch(match(12));
    expect(c.shown).toBe(12);
    c.setMatch(match(500));
    expect(c.shown).toBe(30);
    setCurrentQuality('ANDROID_LOW');
    c.setMatch(match(500));
    expect(c.shown).toBeLessThan(30);
    setCurrentQuality('PC_HIGH');
  });

  it('Preisprotest: nach der Pause fehlt ein Teil der Zuschauer, beim nächsten Spiel sind wieder alle da', () => {
    const c = buildCrowd(venue(), 'rasenplatz');
    c.stay = 0.9;
    const m = { ...match(500), half: 1, phase: 'play' };
    c.setMatch(m);
    c.update(0.1);
    expect(c.shown).toBe(30);
    m.half = 2;
    m.phase = 'halftime';
    c.update(0.1);
    expect(c.shown).toBe(30);
    m.phase = 'play';
    for (let i = 0; i < 5; i++) c.update(0.1);
    expect(c.shown).toBe(27);
    c.setMatch({ ...match(500), half: 1, phase: 'play' });
    expect(c.shown).toBe(30);
  });

  it('dieselben Plätze sehen immer gleich aus (deterministisch)', () => {
    const a = buildCrowd(venue(), 'park');
    const b = buildCrowd(venue(), 'park');
    expect(Array.from(a.tile)).toEqual(Array.from(b.tile));
    expect(Array.from(a.fan)).toEqual(Array.from(b.fan));
    expect(Array.from(a.body.instanceMatrix.array)).toEqual(Array.from(b.body.instanceMatrix.array));
  });

  it('bewegt nie mehr als das Budget, und nie alle gleichzeitig', () => {
    const c = buildCrowd(venue(40), 'rasenplatz');
    c.setMatch(match(100));
    let max = 0;
    for (let k = 0; k < 600; k++) {
      c.update(1 / 60);
      max = Math.max(max, c.stats.active);
    }
    expect(max).toBeGreaterThan(0);
    expect(max).toBeLessThanOrEqual(Math.floor(c.shown * c.budget) + 2);
  });

  it('volle Hütte: Betreuer und Leute am Rand haben richtige Körper, auch quer zur Kamera; dahinter bleiben alle flach', () => {
    const seats = [{ x: -3, z: -32, facing: 0, sitting: true, team: 0 }, { x: 4, z: -32, facing: 0, rim: 'sani' }];
    const c = buildCrowd(venue(40), 'stadion', undefined, seats);
    const tris = (m) => m.geometry.attributes.position.count / 3, spot = (m, i) => { const M = new THREE.Matrix4(); m.getMatrixAt(i, M); return new THREE.Vector3().setFromMatrixPosition(M); };
    expect([c.near.body.count, c.near.arms.count, c.stats.calls]).toEqual([2, 4, 4]);
    expect(tris(c.near.body)).toBeGreaterThan(tris(c.body) * 10);
    c.setMatch(match(10));
    expect([c.near.body.count, c.body.count, c.arms.count]).toEqual([2, 10, 20]); // wenig Publikum: die Leute am Rand bleiben
    expect(spot(c.near.body, 1).x).toBeCloseTo(4, 1);
    expect(spot(c.body, 0).x).toBeCloseTo(c.slots[2].x, 1); // der erste Zuschauer, nicht noch einmal der Betreuer
    Object.assign(c.slots[1], { at: { x: 4, z: -28, facing: Math.PI / 2, phase: 'lauf', u: 1 } });
    c.pose(1);
    const M = new THREE.Matrix4(), nose = new THREE.Vector3(); c.near.body.getMatrixAt(1, M);
    expect(nose.set(0, 0, 1).transformDirection(M).x).toBeGreaterThan(0.95); // schaut dahin, wohin er läuft
    expect(c.sit[1]).toBeLessThan(0); // und bewegt die Beine
  });

  it('volle Hütte (Stadion): mehr als MAX_TILES Leute, schlanke Figuren, weiter zwei Meshes; Heim und Gast gemischt; Tor-Jubel wirkt', () => {
    const root = new THREE.Group();
    const rng = createRng(5);
    for (let i = 0; i < 700; i++) root.add(spectatorSlot(rng, { x: -50 + (i % 100) * 1.0, z: -40 - Math.floor(i / 100) * 1.2, sitting: true, y: 0.5 + Math.floor(i / 100) * 0.5 }));
    const c = buildCrowd(root, 'stadion');
    expect(c.n).toBeGreaterThan(MAX_TILES * 5);
    expect(root.children.filter((o) => o.isInstancedMesh)).toHaveLength(2);
    expect(c.stats.calls).toBe(2);
    const tris = (m) => m.geometry.attributes.position.count / 3;
    expect(tris(c.body) + 2 * tris(c.arms)).toBeLessThanOrEqual(16); // statt rund 260 Dreiecke je Person
    const full = buildCrowd(venue(40), 'rasenplatz');
    expect(tris(full.body)).toBeGreaterThan(tris(c.body) * 10);
    const m = match(3000);
    c.setMatch(m);
    expect(c.shown).toBe(c.n);
    const fans = [...c.fan].slice(0, c.shown);
    expect(fans.filter((f) => f === 0).length).toBeGreaterThan(c.n * 0.2);
    expect(fans.filter((f) => f === 1).length).toBeGreaterThan(c.n * 0.15);
    m.events.push({ type: 'goal', team: 0, ownGoal: false });
    c.handleEvents(m);
    const cheering = fans.filter((f, i) => f === 0 && c.type[i] === TYPES.cheer).length;
    expect(cheering).toBeGreaterThan(fans.filter((f) => f === 0).length * 0.7);
  });

  it('Tor: die Fans des Torschützen jubeln, zeitversetzt; ohne Eingriff ins Spiel', () => {
    const c = buildCrowd(venue(40), 'rasenplatz');
    const m = match(100);
    c.setMatch(m);
    m.events.push({ type: 'goal', team: 0, ownGoal: false });
    const before = JSON.stringify(m);
    c.handleEvents(m);
    expect(JSON.stringify(m)).toBe(before);
    const home = [...c.fan].map((f, i) => [f, i]).filter(([f, i]) => f === 0 && i < c.shown);
    const cheering = home.filter(([, i]) => c.type[i] === TYPES.cheer);
    expect(cheering.length).toBeGreaterThan(home.length * 0.7);
    const delays = new Set(cheering.map(([, i]) => c.delay[i].toFixed(2)));
    expect(delays.size).toBeGreaterThan(3); // nicht alle gleichzeitig
    c.update(0.5);
    expect(c.stats.active).toBeGreaterThan(0);
  });

  it('Chance: die Fans des Schützen stehen auf (auch Sitzende), die anderen nicht; folgen dem Ball und kommen zurück', () => {
    const c = buildCrowd(venue(40), 'rasenplatz');
    const m = match(100);
    const shooter = { id: 'a', team: 1, pos: { x: 22, z: 0 } }; // Gast greift nach -x an (attackDir), Tor bei -26
    shooter.pos.x = -22;
    m.players = [shooter];
    m.time = 5;
    m.pitch = { halfLength: 26, halfWidth: 17 };
    m.ball = { pos: { x: -20, z: 8 } };
    c.setMatch(m);
    m.events = [{ type: 'shot', playerId: 'a' }];
    c.handleEvents(m);
    const guests = [...c.fan].map((f, i) => [f, i]).filter(([f, i]) => f === 1 && i < c.shown);
    const rising = guests.filter(([, i]) => c.type[i] === TYPES.rise);
    expect(rising.length).toBeGreaterThan(0);
    expect([...c.fan].some((f, i) => f === 0 && i < c.shown && c.type[i] === TYPES.rise)).toBe(false);
    // Aufstehen: Sitzende stehen in der Pose (iSit = 0), Dreh zum Ball.
    c.time += 0.5;
    const i = rising[0][1];
    c.until[i] = c.time + 5;
    c.delay[i] = 0;
    for (let k = 0; k < 20; k++) c.pose(i);
    expect(c.sit[i]).toBe(0);
    const s = c.slots[i];
    const want = Math.max(-0.8, Math.min(0.8, Math.atan2(m.ball.pos.x - s.x, m.ball.pos.z - s.z) - s.facing));
    expect(c.yaw[i]).toBeCloseTo(Math.atan2(Math.sin(want), Math.cos(want)), 2);
    // Danach (kein Typ mehr) dreht er zurück.
    c.until[i] = 0;
    c.type[i] = TYPES.idle;
    for (let k = 0; k < 40; k++) c.pose(i);
    expect(Math.abs(c.yaw[i])).toBeLessThan(0.01);
  });

  it('Tribüne: Unterschenkel hängen vor der Stufe, auch beim Drehen zum Ball; aufgesprungen stehen sie auf der Stufe davor', () => {
    for (const [id, depth, rise, facing] of [['rasenplatz', 1.2, 0.4, 0], ['halle', 0.8, 0.45, 0], ['stadion', 1.2, 0.3, Math.PI]]) {
      const root = new THREE.Group();
      root.add(spectatorSlot(createRng(3), { x: 0, z: -20, y: 1, sitting: true, facing, depth, rise }));
      const c = buildCrowd(root, id);
      const at = (o) => { c.body.getMatrixAt(0, o); return new THREE.Vector3().setFromMatrixPosition(o); };
      const out = Math.cos(facing); // Richtung zum Feld
      // Ecken der sitzenden Beine unterhalb der Sitzfläche (Teil 2), Drehung der Beine wie im Shader zurückgenommen.
      const { position: pos, aPart } = c.body.geometry.attributes;
      const legs = () => {
        const m = new THREE.Matrix4(), v = new THREE.Vector3(), res = [], back = c.sit[0] - 4;
        c.body.getMatrixAt(0, m);
        for (let k = 0; k < pos.count; k++) {
          if (aPart.getX(k) !== 2 || pos.getY(k) > 0.37) continue;
          const [x, z] = [pos.getX(k), pos.getZ(k)];
          v.set(Math.cos(back) * x - Math.sin(back) * z, pos.getY(k), Math.sin(back) * x + Math.cos(back) * z).applyMatrix4(m);
          res.push((v.z + 20) * out);
        }
        return Math.min(...res);
      };
      const m = match(1);
      m.ball = { pos: { x: 40, z: -20 + 10 * out } };
      c.setMatch(m);
      expect(legs(), `${id} ruhig`).toBeGreaterThanOrEqual(depth / 2);
      Object.assign(c, { time: 1 });
      [c.until[0], c.delay[0], c.type[0]] = [99, 0, TYPES.follow];
      for (let k = 0; k < 30; k++) c.pose(0);
      expect(Math.abs(c.yaw[0])).toBeGreaterThan(0.7);
      expect(legs(), `${id} gedreht`).toBeGreaterThanOrEqual(depth / 2);
      c.type[0] = TYPES.rise;
      c.pose(0);
      const p = at(new THREE.Matrix4());
      expect(c.sit[0]).toBe(0);
      expect(p.y, `${id} steht auf der Stufe davor`).toBeCloseTo(1 - rise, 1);
      expect((p.z + 20) * out).toBeGreaterThan(depth / 2 + 0.07);
    }
  });

  it('Kurve: schräg zum Feld sitzen sie an der feldseitigen Kante, schlanke Figuren drehen sich nie bis auf die Kante', () => {
    const root = new THREE.Group(), facing = -Math.PI / 4; // rechte Kurve: Feld links (−x)
    root.add(spectatorSlot(createRng(3), { x: 60, z: 0, y: 1, sitting: true, facing, depth: 1.2, rise: 0.5, skew: Math.SQRT2 }));
    const c = buildCrowd(root, 'stadion'), M = new THREE.Matrix4(), v = new THREE.Vector3();
    const { position: pos, aPart } = c.body.geometry.attributes;
    c.body.getMatrixAt(0, M);
    for (let k = 0; k < pos.count; k++) {
      if (aPart.getX(k) !== 2 || pos.getY(k) > 0.37 || pos.getX(k) !== 0) continue;
      expect(v.fromBufferAttribute(pos, k).applyMatrix4(M).x).toBeLessThan(60 - 0.6); // vor der Stufe
    }
    const m = match(1);
    m.ball = { pos: { x: -40, z: -5 } };
    c.setMatch(m);
    Object.assign(c, { time: 1 });
    [c.until[0], c.delay[0], c.type[0]] = [99, 0, TYPES.follow];
    for (let k = 0; k < 30; k++) c.pose(0);
    expect(Math.abs(facing + c.yaw[0])).toBeLessThan(1.01); // rad von der Kamera weg
  });

  it('Umgebung: einige wippen von Bein zu Bein, andere folgen dem Ball – nur im Budget', () => {
    const c = buildCrowd(venue(40), 'rasenplatz');
    const m = match(100);
    m.ball = { pos: { x: 5, z: 0 } };
    c.setMatch(m);
    const seen = new Set();
    for (let k = 0; k < 60 * 60; k++) {
      c.update(1 / 60);
      for (let i = 0; i < c.shown; i++) if (c.until[i] > c.time) seen.add(c.type[i]);
      expect(c.stats.active).toBeLessThanOrEqual(Math.floor(c.shown * c.budget) + 2);
    }
    expect(seen.has(TYPES.shift)).toBe(true);
    expect(seen.has(TYPES.follow)).toBe(true);
  });

  it('Reihen am Zaun verändern den Spielort-Zufall nicht und passen in den Atlas', () => {
    expect(crowdRow(1, { x0: -5, x1: 5, z: 0, n: 8 }).length).toBe(8);
    const root = new THREE.Group();
    for (const o of crowdRow(2, { x0: -40, x1: 40, z: 0, n: 90 })) root.add(o);
    expect(buildCrowd(root, 'halle').n).toBeLessThanOrEqual(MAX_TILES);
  });
});

describe('Bratwurst- und Bierbude', () => {
  const withBooth = () => {
    const root = venue(30);
    const spot = new THREE.Object3D();
    spot.userData.boothSpot = { x: 4, z: -18 };
    root.add(spot);
    const v = spectatorSlot(createRng(8), { x: 4.2, z: -19.5 });
    v.userData.crowdSlot.vendor = true;
    root.add(v);
    return root;
  };
  it('Zuschauer gehen hin, stehen an, kommen zurück – höchstens zwei gleichzeitig, nie Sitzende oder der Wirt', () => {
    const c = buildCrowd(withBooth(), 'sportplatz');
    c.setMatch(match(100));
    const v = new THREE.Vector3();
    const walkers = new Set();
    let atCounter = 0;
    let maxGoing = 0;
    for (let k = 0; k < 60 * 120; k++) {
      c.update(1 / 60);
      let going = 0;
      for (let i = 0; i < c.shown; i++) {
        const p = c.boothPose(i, c.time);
        if (!p) continue;
        going++;
        walkers.add(i);
        expect(c.slots[i].sitting).toBe(false);
        expect(c.slots[i].vendor).toBeFalsy();
        if (p.phase === 'warten' && Math.hypot(p.x - 4, p.z + 18) < 1.3) atCounter++;
      }
      maxGoing = Math.max(maxGoing, going);
    }
    expect(walkers.size).toBeGreaterThanOrEqual(3); // in zwei Minuten mehrere Gänge
    expect(atCounter).toBeGreaterThan(0);
    expect(maxGoing).toBeLessThanOrEqual(2);
    // Wer fertig ist, steht wieder genau auf seinem Platz.
    for (const i of walkers) {
      if (c.boothPose(i, c.time)) continue;
      const m = new THREE.Matrix4();
      c.body.getMatrixAt(i, m);
      v.setFromMatrixPosition(m);
      expect(Math.hypot(v.x - c.slots[i].x, v.z - c.slots[i].z)).toBeLessThan(0.01);
    }
  });

  it('ein Tor reißt niemanden vom Weg zur Bude zurück auf den Platz', () => {
    const c = buildCrowd(withBooth(), 'sportplatz');
    const m = match(100);
    c.setMatch(m);
    let i = -1;
    for (let k = 0; k < 60 * 30 && i < 0; k++) {
      c.update(1 / 60);
      for (let j = 0; j < c.shown; j++) if (c.boothPose(j, c.time)) i = j;
    }
    expect(i).toBeGreaterThanOrEqual(0);
    m.events = [{ type: 'goal', team: 0 }];
    c.handleEvents(m);
    expect(c.boothPose(i, c.time)).not.toBeNull();
  });
});
