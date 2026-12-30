import * as THREE from 'three';
import { SPRINKLER_SPOTS } from '../sim/incidents.js';
import { keepAlpha, toon } from './materials.js';
import { currentQuality } from './quality.js';
import { boardDoorPeople, boardDoorTarget, visitorLift } from './reactions.js';
import { buildBoardDoor } from './venues/hall.js';
import { WAY_OUT } from '../sim/shelter.js';
import { animatePlayer, createPlayerModel, disposeKit } from './PlayerModel.js';
import { shownSpeed, turnTo } from './player/heading.js';

// Volle Wetterdichte; die Qualitätsstufe (quality.js: weather) nimmt davon einen Anteil.
const RAIN_DROPS = 700;
const FLAKES = 500;
const LEAVES = 220;

// Kleiner Pixelhund: Rumpf, Kopf mit Schlappohren, vier Beine, Wedelschwanz.
function createDog() {
  const fur = toon(0x8a5a32);
  const dark = toon(0x3b2616);
  const group = new THREE.Group();
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  box(0.22, 0.2, 0.55, fur, 0, 0.32, 0);
  const head = box(0.2, 0.2, 0.22, fur, 0, 0.46, 0.34);
  box(0.12, 0.08, 0.1, dark, 0, 0.42, 0.48);
  box(0.04, 0.12, 0.06, dark, -0.1, 0.46, 0.3);
  box(0.04, 0.12, 0.06, dark, 0.1, 0.46, 0.3);
  const legs = [];
  for (const [x, z] of [[-0.08, 0.2], [0.08, 0.2], [-0.08, -0.2], [0.08, -0.2]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.24, z);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), fur);
    leg.position.y = -0.12;
    pivot.add(leg);
    group.add(pivot);
    legs.push(pivot);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.4, -0.27);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.2), dark);
  t.position.z = -0.1;
  t.rotation.x = 0.6;
  tail.add(t);
  group.add(tail);
  return { group, legs, tail, head };
}

// Taube: grauer Rumpf, Kopf mit grünlich schillerndem Hals, Schnabel, zwei Flügel zum Schlagen.
function createPigeon() {
  const grey = toon(0x8c919c);
  const dark = toon(0x5a5f6a);
  const neck = toon(0x4f7a6a);
  const beak = toon(0xd9b06a);
  const group = new THREE.Group();
  const box = (w, h, d, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  box(0.14, 0.13, 0.24, grey, 0, 0.13, 0);
  box(0.1, 0.03, 0.1, dark, 0, 0.12, -0.16); // Schwanz
  const head = new THREE.Group();
  head.position.set(0, 0.2, 0.1);
  box(0.09, 0.08, 0.08, neck, 0, 0, 0, head);
  box(0.08, 0.07, 0.08, grey, 0, 0.06, 0.02, head);
  box(0.03, 0.02, 0.05, beak, 0, 0.05, 0.08, head);
  group.add(head);
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.07, 0.17, 0);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.16), dark);
    w.position.x = sx * 0.1;
    pivot.add(w);
    group.add(pivot);
    wings.push({ pivot, sx });
  }
  for (const sx of [-0.035, 0.035]) box(0.02, 0.07, 0.02, toon(0xc8606a), sx, 0.035, 0.02);
  group.scale.setScalar(1.25); // aus der Spielkamera sonst kaum zu sehen
  return { group, head, wings };
}

// Krähe (Rabenkrähe): ganz schwarz, kräftiger schwarzer Schnabel, breite Flügel. Echte Maße 45–49 cm Länge, 93–104 cm
// Spannweite (NABU-Vogelporträt Rabenkrähe); hier im selben Maßstab wie die Taube (× 1,25, sonst aus der Kamera kaum zu sehen).
function createCrow() {
  const black = toon(0x1c1d22);
  const sheen = toon(0x2c3040); // bläulicher Glanz auf den Flügeln
  const beak = toon(0x111111);
  const group = new THREE.Group();
  const box = (w, h, d, mat, x, y, z, parent = group) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  box(0.16, 0.15, 0.27, black, 0, 0.17, 0);
  box(0.12, 0.03, 0.15, black, 0, 0.16, -0.2); // Schwanz
  const head = new THREE.Group();
  head.position.set(0, 0.26, 0.13);
  box(0.11, 0.1, 0.11, black, 0, 0, 0, head);
  box(0.04, 0.04, 0.08, beak, 0, -0.005, 0.09, head);
  for (const sx of [-0.05, 0.05]) box(0.012, 0.02, 0.02, toon(0x8a6a2a), sx, 0.02, 0.04, head); // Augen
  group.add(head);
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.08, 0.22, 0);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.2), sheen);
    w.position.x = sx * 0.21;
    pivot.add(w);
    group.add(pivot);
    wings.push({ pivot, sx });
  }
  for (const sx of [-0.04, 0.04]) box(0.02, 0.1, 0.02, black, sx, 0.05, 0.02);
  group.scale.setScalar(1.25);
  return { group, head, wings };
}

// Hund, Taube, Krähe, Besucher (Polizei, Autobesitzer, Herrchen), Regen und Rasensprenger.
export class IncidentView {
  constructor(root, match) {
    this.root = root;
    this.time = 0;
    this.visitors = new Map();
    this.dog = null;
    this.pigeon = null;
    this.crow = null;
    const { pitch } = match;
    this.area = { x: pitch.halfLength + 6, z: pitch.halfWidth + 6 };

    const share = currentQuality().weather;
    const drops = Math.round(RAIN_DROPS * share);
    this.leafCount = Math.round(LEAVES * share);
    // Regen in drei Tiefenebenen: vorne (zur Kamera, +z) längere, hellere Striche, hinten
    // kürzere, blassere. Am Boden wird jeder Tropfen kurz zum waagrechten Spritzer.
    const pos = new Float32Array(drops * 6);
    const col = new Float32Array(drops * 6);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // depthWrite aus: Wetterpartikel sollen keine Silhouetten-Kanten bekommen (dunkle Ränder).
    this.rain = new THREE.LineSegments(geo, keepAlpha(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false })));
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.drops = Array.from({ length: drops }, (_, i) => {
      const layer = i % 3; // 0 vorne, 1 Mitte, 2 hinten
      const zr = ((i * 104729) % 1000) / 1000;
      return { x: ((i * 7919) % 1000) / 1000, z: layer === 0 ? 0.55 + zr * 0.45 : layer === 2 ? zr * 0.5 : zr, y: ((i * 1301) % 1000) / 100, len: [0.5, 0.38, 0.26][layer] };
    });
    const shade = [[0.72, 0.8, 0.9], [0.62, 0.71, 0.82], [0.52, 0.6, 0.7]];
    this.drops.forEach((_, i) => {
      const c = shade[i % 3];
      col.set(c, i * 6);
      col.set(c, i * 6 + 3);
    });
    root.add(this.rain);

    // Schneeflocken und Herbstlaub: fallende Punkte, vorne größer (aSize), Laub bunt und
    // taumelnd (die Größe wechselt, als drehe sich das Blatt).
    this.flakes = Array.from({ length: Math.round(FLAKES * share) }, (_, i) => ({ x: ((i * 7919) % 1000) / 1000, z: ((i * 3571) % 1000) / 1000, y: ((i * 911) % 1000) / 100, p: (i % 17) / 17 }));
    const mk = (size, colors) => {
      const n = this.flakes.length;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      const sizes = new Float32Array(n);
      this.flakes.forEach((f, i) => (sizes[i] = f.z > 0.6 ? 1.5 : f.z < 0.3 ? 1 : 1.25));
      g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      const c = new Float32Array(n * 3);
      const tmp = new THREE.Color();
      for (let i = 0; i < n; i++) c.set(tmp.setHex(colors[i % colors.length]).toArray(), i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const mat = keepAlpha(new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));
      mat.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSize;').replace('gl_PointSize = size;', 'gl_PointSize = floor(size * aSize + 0.5);');
      };
      mat.customProgramCacheKey = () => 'flake';
      const pts = new THREE.Points(g, mat);
      pts.frustumCulled = false;
      pts.visible = false;
      root.add(pts);
      return pts;
    };
    this.snow = mk(2, [0xffffff, 0xf2f6fc, 0xe6eef8]);
    this.leaves = mk(3, [0xd9822b, 0xc2562a, 0xe8b33a, 0x9a5f2a, 0xcf6f24]);
    this.wind = { x: 0, z: 0 };

    // Vier Sprenger am Rand, jeder mit einer sich drehenden Wasserfontäne.
    this.sprinklers = new THREE.Group();
    this.sprinklers.visible = false;
    this.jets = [];
    const water = keepAlpha(new THREE.PointsMaterial({ color: 0xcfe8ff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.85 }));
    for (const [sx, sz] of SPRINKLER_SPOTS) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
      const pts = new THREE.Points(g, water);
      pts.position.set(sx * pitch.halfLength, 0, sz * pitch.halfWidth);
      pts.frustumCulled = false;
      this.sprinklers.add(pts);
      this.jets.push(pts);
    }
    root.add(this.sprinklers);

    // Bandentür der Halle, Pforte im Hinterhof (sim/shelter.js WAY_OUT): meist geschlossen, schwingt auf, solange jemand durchgeht (boardDoorTarget).
    this.door = null;
    this.doorOpen = 0;
    if (WAY_OUT[pitch.id]?.leaf) {
      this.door = buildBoardDoor(pitch);
      this.door.setOpen(0);
      root.add(this.door.group);
    }
  }

  // env: Umgebungszustand aus weather.js (Wind, Regenstärke); ohne: windstill.
  // leaving: Orte der Ausgewechselten und Ausgeschlossenen auf dem Weg nach draußen (MatchView).
  sync(match, dt, env = null, leaving = []) {
    this.time += dt;
    this.wind.x = env?.windX ?? 0;
    this.wind.z = env?.windZ ?? 0;
    this.rainRate = env ? Math.max(0.5, env.rain) : 0.8;
    this.syncDog(match.dog, dt);
    this.syncPigeon(match.pigeon);
    this.syncCrow(match.crow);
    this.syncVisitors(match.visitors ?? [], dt);
    this.syncRain(match.weather === 'rain', dt);
    this.syncFlakes(this.snow, match.weather === 'snow', dt, 1.1, 0.4);
    this.syncFlakes(this.leaves, match.weather === 'leaves', dt, 0.8, 1.2);
    this.syncSprinklers(!!match.sprinklers);
    this.syncDoor(match, dt, leaving);
  }

  // Tür weich auf- und zuschwingen (Glättung hier, Ziel aus der reinen Funktion in reactions.js).
  syncDoor(match, dt, leaving) {
    if (!this.door) return;
    const people = match.pitch.id === 'halle' ? boardDoorPeople(match) : []; // im Hof kommen Besucher nicht durch die Pforte
    const target = boardDoorTarget(people.concat(leaving), match.pitch.halfWidth, WAY_OUT[match.pitch.id]);
    const k = 1 - Math.exp(-dt * 7);
    this.doorOpen += (target - this.doorOpen) * k;
    if (Math.abs(target - this.doorOpen) < 0.002) this.doorOpen = target;
    this.door.setOpen(this.doorOpen);
  }

  syncDog(dog, dt) {
    if (!dog) {
      if (this.dog) this.dog.group.visible = false;
      return;
    }
    this.dog ??= createDog();
    if (!this.dog.group.parent) this.root.add(this.dog.group);
    const d = this.dog;
    d.group.visible = true;
    d.group.position.set(dog.pos.x, 0, dog.pos.z);
    d.group.rotation.y = Math.atan2(dog.facing.x, dog.facing.z);
    const run = this.time * 18;
    d.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(run + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.8 : 0)) * 0.7));
    d.tail.rotation.y = Math.sin(this.time * 22) * 0.6;
    d.head.position.y = 0.46 + Math.abs(Math.sin(run)) * 0.02;
    // Haken: Der Körper neigt sich in die Kurve; mit dem Ball im Maul schüttelt er den Kopf.
    d.group.rotation.z = Math.max(-0.5, Math.min(0.5, -(dog.turn ?? 0) * 9));
    d.head.rotation.y = dog.hasBall ? Math.sin(this.time * 26) * 0.55 : 0;
  }

  syncPigeon(pg) {
    if (!pg) {
      if (this.pigeon) this.pigeon.group.visible = false;
      return;
    }
    this.pigeon ??= createPigeon();
    if (!this.pigeon.group.parent) this.root.add(this.pigeon.group);
    const v = this.pigeon;
    v.group.visible = true;
    v.group.position.set(pg.pos.x, pg.y, pg.pos.z);
    v.group.rotation.y = Math.atan2(pg.facing.x, pg.facing.z);
    // Fliegen: Flügel schlagen; am Boden angelegt, der Kopf nickt beim Picken.
    const beat = pg.flap ? Math.sin(this.time * 26) * 1.1 : 0;
    for (const w of v.wings) w.pivot.rotation.z = w.sx * (pg.flap ? 0.3 + beat : -0.1);
    // Auf der Latte sitzt sie still und dreht den Kopf hin und her.
    const perched = pg.state === 'latte';
    const peck = pg.flap || perched ? 0 : Math.max(0, Math.sin(this.time * 7));
    v.head.rotation.x = peck * 0.9;
    v.head.rotation.y = perched ? Math.sin(this.time * 1.3) * 0.7 : 0;
    v.head.position.z = 0.1 + peck * 0.03;
  }

  syncCrow(cr) {
    if (!cr) {
      if (this.crow) this.crow.group.visible = false;
      return;
    }
    this.crow ??= createCrow();
    if (!this.crow.group.parent) this.root.add(this.crow.group);
    const v = this.crow;
    v.group.visible = true;
    v.group.position.set(cr.pos.x, cr.y, cr.pos.z);
    v.group.rotation.y = Math.atan2(cr.facing.x, cr.facing.z);
    // Sturzflug: Flügel halb angelegt, Kopf voran; sonst langsamer, kräftiger Schlag als bei der Taube.
    const dive = cr.state === 'sturz';
    const beat = cr.flap ? Math.sin(this.time * 17) * 0.9 : 0;
    for (const w of v.wings) w.pivot.rotation.z = w.sx * (dive ? -0.5 : cr.flap ? 0.2 + beat : -0.15);
    v.group.rotation.x = dive ? 0.5 : 0;
    // Am Boden: hackt mit dem Kopf in Richtung der Spieler.
    const peck = cr.state === 'hocken' ? Math.max(0, Math.sin(this.time * 9)) : 0;
    v.head.rotation.x = peck * 0.7;
  }

  // Besucher (Polizei, Hundebesitzer …) haben eigenen Trikot-Atlas und eigenes Skelett –
  // beides liegt auf der GPU und wird mit der Spielansicht freigegeben.
  dispose() {
    for (const model of this.visitors.values()) disposeKit(model);
    this.visitors.clear();
  }

  syncVisitors(list, dt) {
    const seen = new Set();
    for (const v of list) {
      seen.add(v.id);
      let model = this.visitors.get(v.id);
      if (!model) {
        model = createPlayerModel(v.look, v.kit);
        this.visitors.set(v.id, model);
        this.root.add(model.group);
      }
      model.group.visible = true;
      model.group.position.set(v.pos.x, visitorLift(v), v.pos.z); // Fan: Höhe beim Sprung über die Bande
      if (v.facing) model.group.rotation.y = turnTo(model, Math.atan2(v.facing.x, v.facing.z), dt);
      animatePlayer(model, { speed: v.vel ? shownSpeed(model, v, dt) : 0, dt, // am Ziel steht er still, auch wenn das letzte Tempo noch gemerkt ist
        kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: v.gesture ?? null });
    }
    for (const [id, model] of this.visitors) if (!seen.has(id)) model.group.visible = false;
  }

  syncRain(on, dt) {
    this.rain.visible = on;
    if (!on) return;
    const a = this.rain.geometry.attributes.position;
    const { x: ax, z: az } = this.area;
    // Leichte Schräge durch den Wind (↓ bis ↘), nie waagrecht.
    const slant = Math.max(-0.35, Math.min(0.35, 0.1 * Math.sign(this.wind.x || 1) + this.wind.x * 0.07));
    const fall = 14 * (0.85 + 0.2 * this.rainRate);
    // Bei schwachem Regen fällt nur ein Teil der Tropfen (Gewitter: alle).
    const active = Math.round(this.drops.length * (0.55 + 0.45 * this.rainRate));
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (i >= active) {
        a.setXYZ(i * 2, 0, -50, 0);
        a.setXYZ(i * 2 + 1, 0, -50, 0);
        continue;
      }
      d.y -= dt * fall;
      if (d.y < -0.7) d.y += 10.7;
      const x = (d.x * 2 - 1) * ax + Math.max(0, d.y) * slant;
      const z = (d.z * 2 - 1) * az;
      if (d.y < 0) {
        // Aufprall: ein paar Pixel breiter Spritzer am Boden, der kurz aufgeht.
        const w = 0.05 + (-d.y / 0.7) * 0.1;
        a.setXYZ(i * 2, x - w, 0.03, z);
        a.setXYZ(i * 2 + 1, x + w, 0.03 + w * 0.3, z);
      } else {
        a.setXYZ(i * 2, x, d.y, z);
        a.setXYZ(i * 2 + 1, x + slant * d.len, d.y + d.len, z);
      }
    }
    a.needsUpdate = true;
  }

  // Fallende Punkte: Schnee rieselt und treibt mit dem Wind, Laub trudelt stärker.
  syncFlakes(pts, on, dt, fall, sway) {
    pts.visible = on;
    if (!on) return;
    const leaves = pts === this.leaves;
    const a = pts.geometry.attributes.position;
    const size = pts.geometry.attributes.aSize;
    const { x: ax, z: az } = this.area;
    const n = leaves ? Math.min(this.leafCount, this.flakes.length) : this.flakes.length;
    const drift = this.wind.x * (leaves ? 0.9 : 0.35);
    for (let i = 0; i < this.flakes.length; i++) {
      const d = this.flakes[i];
      if (i >= n) {
        a.setXYZ(i, 0, -50, 0);
        continue;
      }
      d.y -= dt * fall * (0.6 + d.p);
      if (d.y < 0) d.y += leaves ? 7 : 10;
      d.x += (drift * dt) / (2 * ax);
      d.x -= Math.floor(d.x); // am Rand wieder herein
      const x = (d.x * 2 - 1) * ax + Math.sin(this.time * (0.8 + d.p) + i) * sway;
      a.setXYZ(i, x, d.y, (d.z * 2 - 1) * az + Math.cos(this.time * 0.7 + i) * sway * 0.5);
      if (leaves) size.setX(i, (d.z > 0.6 ? 1.35 : 1) * (Math.abs(Math.sin(this.time * (2 + d.p * 3) + i)) < 0.3 ? 0.67 : 1));
    }
    a.needsUpdate = true;
    if (leaves) size.needsUpdate = true;
  }

  syncSprinklers(on) {
    this.sprinklers.visible = on;
    if (!on) return;
    this.jets.forEach((jet, j) => {
      const a = jet.geometry.attributes.position;
      const angle = this.time * 1.6 + j * 1.7;
      for (let i = 0; i < 90; i++) {
        const t = ((i / 90 + this.time * 0.9) % 1) * 1.2;
        const spread = (i % 5) * 0.08;
        const r = t * 7;
        a.setXYZ(i, Math.cos(angle + spread) * r, 0.3 + t * 3.2 - t * t * 2.6, Math.sin(angle + spread) * r);
      }
      a.needsUpdate = true;
    });
  }
}
