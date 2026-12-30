// Wiederverwendbare Low-Poly-Requisiten für alle Spielorte.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { emissiveToon, toon, vertexToon } from './materials.js';
import { shadowBias } from './lighting.js';
import { currentQuality } from './quality.js';
import { NET_DEPTH } from '../sim/pitch.js';

export const CAR_COLORS = [0x8c2f2f, 0x2f4f7f, 0xd8d4c8, 0x3b3b3b, 0x6a7d4a, 0xb8962e, 0x7a7f86, 0x4a2f5c];
export const JACKET_COLORS = [0x2b3a55, 0x6b1e1e, 0x2e5d3a, 0x444444, 0xc27a1a];

export function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function cylinder(r, h, color, x = 0, y = 0, z = 0, segments = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, segments), toon(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function ground(width, depth, material, y = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

export function group(...children) {
  const g = new THREE.Group();
  for (const c of children) g.add(c);
  return g;
}

export function makeCar(rng) {
  const g = new THREE.Group();
  const color = rng.pick(CAR_COLORS);
  const long = rng.range(3.9, 4.5);
  g.add(box(1.8, 0.62, long, color, 0, 0.55, 0));
  const cabinLen = long * rng.range(0.45, 0.58);
  const cabinZ = rng.range(-0.3, 0.1);
  g.add(box(1.62, 0.55, cabinLen, 0x39444f, 0, 1.13, cabinZ));
  g.add(box(1.5, 0.06, cabinLen - 0.2, color, 0, 1.42, cabinZ));
  for (const sx of [-0.85, 0.85])
    for (const sz of [-long * 0.32, long * 0.32]) {
      const w = cylinder(0.32, 0.24, 0x1b1b1b, sx, 0.32, sz, 10);
      w.rotation.z = Math.PI / 2;
      g.add(w);
    }
  g.add(box(1.5, 0.12, 0.05, 0xe8e2c0, 0, 0.62, long / 2));
  g.userData.length = long;
  return g;
}

export function makeTree(rng, scale = 1) {
  const g = new THREE.Group();
  const h = rng.range(2.2, 3.4) * scale;
  g.add(cylinder(0.18 * scale, h, 0x5a3d26, 0, h / 2, 0, 6));
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(rng.range(1.4, 2.1) * scale, 0),
    toon(rng.pick([0x3f6b35, 0x4e7a3a, 0x365c30])),
  );
  crown.position.y = h + 0.9 * scale;
  crown.castShadow = true;
  g.add(crown);
  return g;
}

export function makeBush(rng, x, z) {
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(rng.range(0.6, 1.1), 0), toon(rng.pick([0x3f6436, 0x4a7040])));
  b.position.set(x, 0.4, z);
  b.scale.y = 0.7;
  b.castShadow = true;
  return b;
}

export function makeJacketPile(rng) {
  const g = new THREE.Group();
  const n = rng.int(2, 3);
  for (let i = 0; i < n; i++) {
    const j = box(rng.range(0.5, 0.7), 0.1, rng.range(0.35, 0.55), rng.pick(JACKET_COLORS), rng.range(-0.08, 0.08), 0.05 + i * 0.09, rng.range(-0.08, 0.08));
    j.rotation.y = rng.range(-0.6, 0.6);
    g.add(j);
  }
  return g;
}

export function makeBackpack(rng) {
  return group(box(0.34, 0.42, 0.22, rng.pick(JACKET_COLORS), 0, 0.21, 0), cylinder(0.04, 0.26, 0x9fd0e8, 0.3, 0.13, 0.05, 6));
}

export function makeCone(x, z, color = 0xe8742a) {
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), toon(color));
  c.position.set(x, 0.17, z);
  c.castShadow = true;
  return c;
}

export function makeCrates(x, z) {
  const g = new THREE.Group();
  const colors = [0xb03a2e, 0x2e6b30, 0x2c4f8a, 0xc9a227];
  let i = 0;
  for (let col = 0; col < 3; col++) {
    const stack = 2 + ((col * 7) % 3);
    for (let s = 0; s < stack; s++) g.add(box(0.42, 0.3, 0.32, colors[i++ % colors.length], 0, 0.15 + s * 0.3, col * 0.34));
  }
  g.position.set(x, 0, z);
  return g;
}

export function makeLamp(x, z, height = 5.5) {
  const head = box(0.9, 0.18, 0.3, 0x4d5358, x, height, z + 0.35);
  head.material = emissiveToon(0x4d5358, 0xffe2a0, 1.3);
  return group(cylinder(0.08, height, 0x4d5358, x, height / 2, z, 6), head);
}
// Lampenkopf einer Laterne (für Lichthof und Lichtpool, siehe lighting.js).
export const lampHead = (x, z, height = 5.5) => [x, height, z + 0.35];

// Flutlichtmast: Mast plus leuchtender Kopf (zur Spielfeldseite geneigt).
export function makeFloodlight(x, z, height, width = 2.5) {
  const head = box(width, 0.95, 0.3, 0x4d5358, x, height + 0.2, z + 0.3);
  head.rotation.x = -0.4;
  head.material = emissiveToon(0x4d5358, 0xfff4d0, 1.5);
  return group(cylinder(0.16, height, 0x7a7f84, x, height / 2, z, 6), head);
}

export function makeBin(x, z, color) {
  return group(box(0.6, 1.0, 0.7, color, x, 0.5, z), box(0.64, 0.08, 0.74, color, x, 1.04, z));
}

export function makeBench(x, z, rotation = 0) {
  const g = group(
    box(1.8, 0.08, 0.45, 0x7a5a3a, 0, 0.45, 0),
    box(1.8, 0.4, 0.08, 0x7a5a3a, 0, 0.7, -0.2),
    box(0.08, 0.45, 0.4, 0x3d3d3d, -0.8, 0.22, 0),
    box(0.08, 0.45, 0.4, 0x3d3d3d, 0.8, 0.22, 0),
  );
  g.position.set(x, 0, z);
  g.rotation.y = rotation;
  return g;
}

export function makeBike(x, z, color, rotation = 0) {
  const wheel = (wx) => {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 4, 12), toon(0x1f1f1f));
    w.position.set(wx, 0.34, 0);
    w.castShadow = true;
    return w;
  };
  const g = group(wheel(-0.5), wheel(0.5), box(1.0, 0.05, 0.05, color, 0, 0.62, 0), box(0.05, 0.4, 0.05, color, 0.3, 0.8, 0), box(0.3, 0.05, 0.4, 0x1f1f1f, 0.3, 1.0, 0));
  g.position.set(x, 0, z);
  g.rotation.y = rotation;
  return g;
}

// Hund, der am Spielfeldrand sitzt und zuguckt.
export function makeDog(x, z, color = 0x8a6a3a, rotation = 0) {
  const g = group(
    box(0.55, 0.28, 0.22, color, 0, 0.38, 0),
    box(0.2, 0.22, 0.2, color, 0.32, 0.58, 0),
    box(0.08, 0.1, 0.06, 0x2a2a2a, 0.43, 0.56, 0),
    box(0.06, 0.26, 0.06, color, -0.2, 0.13, 0.07),
    box(0.06, 0.26, 0.06, color, -0.2, 0.13, -0.07),
    box(0.06, 0.26, 0.06, color, 0.18, 0.13, 0.07),
    box(0.06, 0.26, 0.06, color, 0.18, 0.13, -0.07),
    box(0.2, 0.05, 0.05, color, -0.35, 0.48, 0),
  );
  g.position.set(x, 0, z);
  g.rotation.y = rotation;
  return g;
}

// Spieltag im Amateurbereich (ROADMAP 11.18 Punkt 13): der Platzwart mit dem Kreidewagen und der Linienrichter aus dem eigenen
// Verein, beide auf der Gegenseite zwischen Seitenlinie und Bande. Kastenfiguren wie der Hund – nur Farben, die die
// Kulisse schon nutzt, kein Zufall (der Rest der Szene bleibt, wie er war). Seit 2026-11-15 bewegt (bakeFigure, unten).
// Auf dem Ascheplatz mit dessen Farben (STAFF_ASH): Mit eigenen Farben waren es 80 statt 76 Draw Calls. Die Dreiecke
// (25,3 Tsd.) liegen über der alten Grenze von 25,0 Tsd.; sie wurde mit dem Nutzer auf 26,0 Tsd. angehoben (2026-11-13).
// Abstand zur Linie 1,7 m: Spieler kommen höchstens 1,2 m über die Seitenlinie (clampPlayer), Tim steht bei 1,55 m.
const STAFF_OUT = 1.7;
// Farben je Spielort: nur solche, die dort schon vorkommen – sonst kostet jede neue Farbe einen Draw Call.
export const STAFF_LAWN = { skin: 0xe8dcc0, dark: 0x2a2a2a, cap: 0x3a3a3a, warden: 0xc9a227, lines: 0xc0392b, metal: 0x8a9096, chalk: 0xd8e0e0, pole: 0xe8dcc0, flag: 0xc9a227 };
export const STAFF_ASH = { skin: 0xd0d0d0, dark: 0x3d3d3d, cap: 0x3d3d3d, warden: 0x2e8b57, lines: 0x7a5a3a, metal: 0x8a9096, chalk: 0xd8e0e0, pole: 0xd0d0d0, flag: 0x2e8b57 };
function boxPerson(jacket, c) {
  return [
    box(0.13, 0.82, 0.16, c.dark, -0.09, 0.41, 0), // Beine
    box(0.13, 0.82, 0.16, c.dark, 0.09, 0.41, 0),
    box(0.42, 0.6, 0.24, jacket, 0, 1.12, 0), // Jacke
    box(0.22, 0.24, 0.22, c.skin, 0, 1.55, 0), // Kopf
    box(0.25, 0.07, 0.25, c.cap, 0, 1.7, 0), // Mütze
  ];
}
// Bewegte Figuren (ROADMAP 11.18 Punkt 13, vom Nutzer gewünscht 2026-11-15): Jede Figur wird zu einem Mesh mit Farben in den Ecken
// gebacken (vertexToon) – so kann sie sich bewegen und kostet je einen Draw Call statt in der Kulisse zu verschmelzen.
// MatchView.staffFrame bewegt sie über userData.staff.
function bakeFigure(g) {
  g.updateMatrixWorld(true);
  const parts = [];
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.toNonIndexed();
    geo.applyMatrix4(o.matrix);
    const col = new THREE.Color(o.material.color);
    const arr = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < geo.attributes.position.count; i++) col.toArray(arr, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    for (const n of Object.keys(geo.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'color') geo.deleteAttribute(n);
    parts.push(geo);
  });
  const mesh = new THREE.Mesh(mergeGeometries(parts, false), vertexToon());
  for (const geo of parts) geo.dispose();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.keep = true; // nicht mit der Kulisse verschmelzen
  const out = new THREE.Group();
  out.add(mesh);
  return out;
}
// Mannschaftsbänke an der sichtbaren Seitenlinie, hinter den Coaching-Zonen (render/coaches.js), zum Feld gedreht. Gleiche Farben wie
// die übrigen Bänke: verschmilzt mit der Kulisse, kein zusätzlicher Draw Call.
export function makeTeamBenches(spots) {
  return group(...spots.map((s) => makeBench(s.x, s.z + Math.sign(s.z) * 1.0, Math.PI)));
}
export function makeMatchdayStaff(pitch, c = STAFF_LAWN) {
  const { halfLength: hl, halfWidth: hw } = pitch;
  const z = -(hw + STAFF_OUT);
  // Der Platzwart mit dem Kreidewagen ist entfernt (vom Nutzer, 2026-11-15: lief während des ganzen Spiels herum).
  // Linienrichter aus dem Verein: Trainingsjacke, die Fahne in der Rechten nach unten.
  const lines = group(
    ...boxPerson(c.lines, c),
    box(0.1, 0.5, 0.1, c.lines, -0.27, 1.12, 0),
    box(0.1, 0.5, 0.1, c.lines, 0.27, 1.12, 0),
    box(0.04, 0.6, 0.04, c.pole, 0.3, 0.72, 0.12), // Fahnenstock
    box(0.03, 0.3, 0.34, c.flag, 0.3, 0.55, 0.3), // Fahne
  );
  const linesFig = bakeFigure(lines);
  linesFig.position.set(hl * 0.7, 0, z);
  linesFig.userData.staff = { kind: 'lines', from: hl * 0.05, to: hl * 0.95, z };
  return group(linesFig);
}

// Echtes Tor mit Pfosten, Latte und Netz: hinten, seitlich und oben durchscheinende Flächen mit Maschen. Vorher Schnüre von 2 cm als
// Einzelboxen – aus der Kameraentfernung schmaler als ein Bildpunkt, auf den Rasenplätzen sah man kein Netz (Nutzerfund 2026-12-30).
// Das Netz ist ein eigenes Mesh je Tor; mit Netzreaktion (Qualitätsstufe netFx) beult es sich beim Tor aus (Ball 2.0, BallView).
// bands (Farbe): Handballtor in der Halle, Pfosten und Latte in zwei Farben gestreift – an den Ecken 28 cm, sonst 20 cm
// (IHF Spielregeln, Erläuterungen zum Tor: https://www2.handball.ee/est/info/rules_ofthe_game_01.08.05.pdf). Vor der weißen
// Bande verschwand ein weißes Tor; so sieht man, wo die Torlinie ist (vom Nutzer gemeldet: Spieler wirkten wie hinter der Bande).
const bandsAlong = (len) => {
  const out = [];
  for (let p = 0, i = 0; p < len - 1e-6; i++) {
    const l = Math.min(i === 0 ? 0.28 : 0.2, len - p);
    out.push([p, p + l, i % 2]);
    p += l;
  }
  return out;
};
export function makeGoalFrame(halfWidth, height, sign, depth = NET_DEPTH, { bands = null } = {}) {
  const g = new THREE.Group();
  const white = 0xf2f2ee;
  const t = 0.12;
  if (bands != null) {
    const col = [bands, white];
    // Pfosten von der Ecke nach unten, Latte von beiden Ecken zur Mitte.
    for (const z of [-halfWidth, halfWidth]) for (const [a, b, c] of bandsAlong(height)) g.add(box(t, b - a, t, col[c], 0, height - (a + b) / 2, z));
    const half = halfWidth + t / 2;
    for (const sz of [-1, 1]) for (const [a, b, c] of bandsAlong(half)) g.add(box(t, t, b - a, col[c], 0, height, sz * (half - (a + b) / 2)));
  } else {
    g.add(box(t, height, t, white, 0, height / 2, -halfWidth));
    g.add(box(t, height, t, white, 0, height / 2, halfWidth));
    g.add(box(t, t, halfWidth * 2 + t, white, 0, height, 0));
  }
  const mesh = new THREE.Mesh(netGeometry(halfWidth, height, sign, depth), netMaterial(sign, depth));
  mesh.renderOrder = 1;
  mesh.userData.keep = true; // nicht mit der Kulisse verschmelzen
  if (currentQuality().netFx > 0) mesh.userData.net = { sign, halfWidth, height, depth };
  g.add(mesh);
  for (const z of [-halfWidth, halfWidth]) g.add(box(depth, 0.04, 0.04, 0xd8d8d0, (sign * depth) / 2, height, z)); // Netzbügel oben
  return g;
}

// Netzflächen eines Tores: Rückseite, Dach und beide Seiten, fein genug unterteilt zum Ausbeulen; uv in Maschen.
const NET_MESH = 0.24; // Maschenweite (m, Spielwert: echt 10–12 cm, das wäre aus der Kameraentfernung feiner als ein Bildpunkt)
function netGeometry(halfWidth, height, sign, depth) {
  const part = (w, h, place) => {
    const geo = new THREE.PlaneGeometry(w, h, Math.ceil(w / 0.5), Math.ceil(h / 0.5));
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / NET_MESH, (uv.getY(i) * h) / NET_MESH);
    return geo.applyMatrix4(place);
  };
  const m = () => new THREE.Matrix4();
  const x = sign * depth;
  const wide = halfWidth * 2;
  return mergeGeometries([
    part(wide, height, m().makeRotationY(Math.PI / 2).setPosition(x, height / 2, 0)),
    part(wide, depth, m().makeRotationY(Math.PI / 2).multiply(m().makeRotationX(Math.PI / 2)).setPosition(x / 2, height, 0)),
    ...[-halfWidth, halfWidth].map((z) => part(depth, height, m().setPosition(x / 2, height / 2, z))),
  ]);
}

// Eine Masche als kleine Textur: helle Schnur am Rand, dazwischen ein Hauch Weiß, damit das Netz auch weit weg als Schleier zu sehen ist.
let netTexture = null;
function netMap() {
  if (netTexture) return netTexture;
  const n = 16;
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) data.set([236, 236, 228, i % n < 3 || i < 3 * n ? 215 : 26], i * 4);
  netTexture = new THREE.DataTexture(data, n, n);
  netTexture.wrapS = netTexture.wrapT = THREE.RepeatWrapping;
  netTexture.colorSpace = THREE.SRGBColorSpace;
  netTexture.magFilter = THREE.LinearFilter;
  netTexture.minFilter = THREE.LinearMipmapLinearFilter;
  netTexture.generateMipmaps = true;
  netTexture.anisotropy = 4;
  netTexture.needsUpdate = true;
  return netTexture;
}

// Netz-Material: Das Netz wird hinten am stärksten und rund um den Einschlagpunkt
// (hit = Höhe, Breite) nach außen gedrückt; amount kommt aus einer gedämpften Feder.
function netMaterial(sign, depth) {
  const mat = toon(0xffffff, { map: netMap() });
  mat.transparent = true;
  mat.depthWrite = false;
  mat.side = THREE.DoubleSide;
  const amount = { value: 0 };
  const hit = { value: new THREE.Vector2(1, 0) };
  mat.userData.amount = amount;
  mat.userData.hit = hit;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNetAmount = amount;
    s.uniforms.uNetHit = hit;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uNetAmount;\nuniform vec2 uNetHit;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float wBack = clamp(abs(position.x) / ${depth.toFixed(2)}, 0.0, 1.0);
        vec2 dh = vec2(position.y - uNetHit.x, position.z - uNetHit.y);
        float fall = exp(-dot(dh * dh, vec2(1.4, 0.7)));
        transformed.x += ${sign.toFixed(1)} * uNetAmount * wBack * fall;`,
      );
  };
  mat.customProgramCacheKey = () => `net${sign}|${depth}`;
  return mat;
}

export function makeFence(x0, z0, x1, z1, height = 2.2, color = 0x6b7076) {
  const g = new THREE.Group();
  const len = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(len / 2.5));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    g.add(cylinder(0.05, height, color, x0 + (x1 - x0) * t, height / 2, z0 + (z1 - z0) * t, 6));
  }
  const angle = Math.atan2(z1 - z0, x1 - x0);
  for (let y = 0.15; y <= height; y += 0.35) {
    const rail = box(len, 0.025, 0.025, 0x9aa0a6, (x0 + x1) / 2, y, (z0 + z1) / 2);
    rail.rotation.y = -angle;
    g.add(rail);
  }
  return g;
}

// Die drei Lichter jedes Spielorts: Himmelslicht, Sonne (mit Schatten) und ein
// Gegenlicht von hinten. Farben, Stärken und Sonnenstand setzt applyLighting aus dem
// Lichtpaket (lighting.js); span = halbe Breite des Schattenausschnitts.
export function addLights(scene, { span = 32 } = {}) {
  scene.background = new THREE.Color(0xa9bccb);
  const hemiLight = new THREE.HemisphereLight(0xdbe8ff, 0x5a5140, 1.4);
  const light = new THREE.DirectionalLight(0xfff0d8, 2.6);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(currentQuality().shadowMap);
  Object.assign(light.shadow.camera, { left: -span, right: span, top: span * 0.8, bottom: -span * 0.8, near: 1, far: 120 });
  light.shadow.camera.updateProjectionMatrix();
  // Gegenlicht von hinten: Spieler heben sich besser vom Boden ab.
  const rim = new THREE.DirectionalLight(0xbcd4ff, 0.57);
  hemiLight.userData.role = 'hemi';
  light.userData.role = 'sun';
  rim.userData.role = 'rim';
  const g = group(hemiLight, light, rim);
  g.userData.scene = scene;
  return g;
}

const SUN_DISTANCE = 45;
// Lichtpaket anwenden: Sonnenstand (Schatten gehen mit), Farben, Stärken, Himmel.
export function applyLighting(root, scene, L) {
  scene.background = new THREE.Color(L.sky);
  const bias = shadowBias(L.sun.elevation);
  root.traverse((o) => {
    const role = o.isLight && o.userData.role;
    if (role === 'hemi') {
      o.color.setHex(L.hemi.sky);
      o.groundColor.setHex(L.hemi.ground);
      o.intensity = L.hemi.intensity;
    } else if (role === 'sun') {
      o.position.set(...L.sun.dir.map((v) => v * SUN_DISTANCE));
      o.color.setHex(L.sun.color);
      o.intensity = L.sun.intensity;
      o.shadow.intensity = L.shadow;
      o.shadow.bias = bias.bias;
      o.shadow.normalBias = bias.normalBias;
    } else if (role === 'rim') {
      // Von hinten, gegenüber der Sonne, etwas flacher.
      const [x, y] = L.sun.dir;
      o.position.set(-x * 30, Math.max(8, y * 20), -30);
      o.color.setHex(L.rim.color);
      o.intensity = L.rim.intensity;
      o.visible = L.rim.intensity > 0;
    }
  });
}

// Platzrand: Eckfahnen an allen vier Ecken, auf der Gegenseite zwei Trainerbänke mit Dach (dort
// verdecken sie kein Spiel), auf der Kameraseite nur Flaches: Sporttaschen, Getränkekisten mit
// Flaschen, ein Ballnetz, Hütchen. Nur Farben, die die Kulisse schon nutzt – mergeStatic legt alles
// zu den vorhandenen Draw Calls (je Material einer).
export function makeSideline(pitch, rng, { benches = true, gear = true, pole = 0xe8dcc0, flag = 0xc9a227 } = {}) {
  const { halfLength: hl, halfWidth: hw } = pitch;
  const g = new THREE.Group();
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      g.add(box(0.06, 1.5, 0.06, pole, sx * hl, 0.75, sz * hw)); // Stange
      g.add(box(0.03, 0.32, 0.46, flag, sx * hl, 1.32, sz * hw - 0.23 * sz)); // Fahne, zum Platz hin
    }
  if (benches) {
    const k = hl / 26;
    for (const side of [-1, 1]) {
      const x = side * 5.5 * k;
      const z = -hw - 1.5;
      // Plexiglas-Haube (hell) auf dunklem Rahmen.
      g.add(
        box(2.6, 2.05, 0.06, 0xd8e0e0, x, 1.025, z - 0.42), // Rückwand
        box(2.7, 0.06, 1.0, 0xd8e0e0, x, 2.08, z - 0.05), // Dach: Wer aufspringt, steht darunter (bench.js)
        box(0.06, 2.05, 0.9, 0xd8e0e0, x - 1.3, 1.025, z - 0.05),
        box(0.06, 2.05, 0.9, 0xd8e0e0, x + 1.3, 1.025, z - 0.05),
        box(2.72, 0.05, 0.05, 0x4a5058, x, 2.12, z + 0.45), // Dachkante
        box(2.4, 0.08, 0.4, 0x8a5a3a, x, 0.45, z - 0.15), // Sitzbank
        box(2.4, 0.42, 0.06, 0x3a3a3a, x, 0.22, z - 0.3),
      );
      // Getränkekiste und Tasche vor der Bank
      g.add(box(0.42, 0.3, 0.3, 0xc0392b, x + 0.8, 0.15, z + 0.55), box(0.6, 0.28, 0.3, 0x2a2a2a, x - 0.7, 0.14, z + 0.55));
    }
  }
  if (!gear) return g;
  // Kameraseite: alles unter einem halben Meter, damit nichts das Spiel an der Linie verdeckt.
  const near = hw + 1.4;
  const spots = [-0.62, -0.35, 0.3, 0.58].map((f) => f * hl + rng.range(-1.5, 1.5));
  spots.forEach((x, i) => {
    if (i % 2 === 0) {
      g.add(box(0.42, 0.3, 0.3, 0xc0392b, x, 0.15, near)); // Getränkekiste
      for (let b = 0; b < 3; b++) g.add(cylinder(0.035, 0.22, 0xd8e0e0, x - 0.12 + b * 0.12, 0.41, near, 4)); // Flaschen
      g.add(box(0.6, 0.28, 0.3, rng.next() < 0.5 ? 0x2a2a2a : 0x4a5058, x + 0.7, 0.14, near + 0.15)); // Sporttasche
    } else {
      g.add(box(0.5, 0.45, 0.5, 0xe8dcc0, x, 0.23, near + 0.1)); // Ballnetz voller Bälle
      for (let c = 0; c < 4; c++) g.add(box(0.14, 0.12, 0.14, 0xc9a227, x + 0.8 + c * 0.35, 0.06, near - 0.1)); // Hütchen
    }
  });
  return g;
}
