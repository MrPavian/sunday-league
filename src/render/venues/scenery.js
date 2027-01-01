import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vertexToon } from '../materials.js';

// Umgebungen der Gegnerplätze (looks.js): Häuser, Werkhallen, Deich, Schule … hinter den Toren und hinter der Gegengerade. Alle Teile einer
// Seite werden zu einem Mesh mit Farben in den Ecken gebacken: ein Draw Call je Seite, und was nicht im Bild ist, kostet nichts.
// Maße und Farben: Spielwerte (üblicher Augenschein), die Spielfläche und alle Laufwege bleiben frei.
const GREEN = [0x3f6b35, 0x4e7a3a, 0x365c30];
const GLASS = 0x3d5068;
const TRUNK = 0x5a3d26;

function builder() {
  const parts = [];
  const add = (geo, color, x, y, z, ry = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    g.computeVertexNormals();
    const col = new THREE.Color(color);
    const arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) col.toArray(arr, i);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g.deleteAttribute('uv');
    parts.push(g);
  };
  const b = {
    // y = Unterkante
    box: (w, h, d, color, x, z, y = 0, ry = 0) => add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, ry),
    cyl: (r, h, color, x, z, y = 0, n = 8, top = r) => add(new THREE.CylinderGeometry(top, r, h, n), color, x, y + h / 2, z),
    ball: (r, color, x, z, y) => add(new THREE.IcosahedronGeometry(r, 0), color, x, y, z),
    plate: (w, d, color, x, z, y = 0.012) => add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), color, x, y, z),
    // Fläche nach vorn (zur Kamera): Fenster, Türen, Tore
    pane: (w, h, color, x, z, y) => add(new THREE.PlaneGeometry(w, h), color, x, y + h / 2, z + 0.02),
    // Satteldach oder Deich: Dreieck, First längs x (along 'x') oder längs z
    ridge: (w, h, d, color, x, z, y = 0, along = 'x') => {
      const g = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2).translate(0, 0.5, 0).scale(1 / Math.sqrt(3), 1 / 1.5, 1);
      if (along === 'x') g.rotateY(Math.PI / 2);
      g.scale(w, h, d);
      add(g, color, x, y, z);
    },
    tree: (rng, x, z, s = 1, colors = GREEN) => {
      const h = rng.range(2, 3.2) * s;
      b.cyl(0.18 * s, h, TRUNK, x, z, 0, 5);
      b.ball(rng.range(1.4, 2) * s, rng.pick(colors), x, z, h + 0.9 * s);
    },
    fir: (rng, x, z, s = 1) => {
      const h = rng.range(5, 7.5) * s;
      b.cyl(0.16 * s, 1.2, TRUNK, x, z, 0, 5);
      b.cyl(1.5 * s, h, rng.pick([0x2f5230, 0x365c30]), x, z, 0.9, 6, 0.05);
    },
    done: () => {
      const mesh = new THREE.Mesh(mergeGeometries(parts, false), vertexToon());
      for (const g of parts) g.dispose();
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.keep = true; // je Seite ein Mesh: außerhalb des Bildes wird es nicht gezeichnet
      return mesh;
    },
  };
  return b;
}

const WALLS = [0xe8dcc0, 0xf2efe6, 0xb5694a, 0xd9c9a3];
const ROOFS = [0x9a4a38, 0x7a4034, 0x4a4a50];

// Dach nicht steiner als etwa 32°: Darüber legt der Bildschritt keinen Schnee mehr hin (PixelRenderer, up).
function house(b, rng, x, z, { w = 7, d = 5.4, h = 3, wall = rng.pick(WALLS), roof = rng.pick(ROOFS), top = 1.9 } = {}) {
  b.box(w, h, d, wall, x, z);
  b.ridge(w + 0.7, top, d + 0.9, roof, x, z, h);
  b.box(0.5, 1.2, 0.5, 0x6e4a3a, x + w * 0.28, z - 0.6, h + top * 0.5);
  const f = z + d / 2;
  b.pane(1, 2, 0x6b4a2a, x, f, 0);
  for (const dx of [-w * 0.33, w * 0.33]) b.pane(1.1, 1.1, GLASS, x + dx, f, 1.1);
}
const hedge = (b, x, z, w, d = 0.7) => b.box(w, 1, d, 0x3f6436, x, z);

function church(b, x, z) {
  b.box(5.5, 4.4, 9, 0xe8dcc0, x + 1.6, z - 2);
  b.ridge(6.2, 2.8, 9.4, 0x7a4034, x + 1.6, z - 2, 4.4, 'z');
  b.box(3, 9, 3, 0xe8dcc0, x - 2.6, z + 1);
  b.cyl(2.3, 4.2, 0x4a5058, x - 2.6, z + 1, 9, 4, 0.05);
  b.pane(1, 1, 0xf4e9c8, x - 2.6, z + 2.5, 7); // Uhr
  b.pane(1.1, 2.2, 0x6b4a2a, x - 2.6, z + 2.5, 0);
  for (const dx of [0.4, 2.8]) b.pane(0.7, 2, GLASS, x + dx, z + 2.5, 1.4);
}
function hall(b, x, z, wall = 0x8f9aa4) {
  b.box(9, 5, 7, wall, x, z);
  for (let i = 0; i < 3; i++) b.ridge(3, 1.5, 7, 0x5a6068, x - 3 + i * 3, z, 5, 'z');
  b.pane(3, 3.4, 0x5a6068, x - 1.6, z + 3.5, 0);
  for (let y = 0.6; y < 3.2; y += 0.6) b.pane(3, 0.07, 0x3a3a3a, x - 1.6, z + 3.53, y);
  b.pane(2.4, 0.9, GLASS, x + 2.4, z + 3.5, 3);
}
function containers(b, rng, x, z) {
  const c = [0xc0392b, 0x2f6fb5, 0xd07a2a, 0x2e7d3a, 0x9aa0a6];
  for (const [dx, y, dz] of [[-1, 0, 0], [0.4, 2.45, 0.1], [0, 0, 3]]) {
    b.box(6, 2.4, 2.4, rng.pick(c), x + dx, z + dz, y);
    for (let i = -2; i <= 2; i++) b.pane(0.1, 2.1, 0x3a3a3a, x + dx + i * 1.2, z + dz + 1.2, y + 0.15);
  }
}
function chimney(b, x, z) {
  b.cyl(1, 13, 0xb5694a, x, z, 0, 8, 0.7);
  for (const y of [9.6, 11.6]) b.cyl(0.86, 0.9, 0xf2efe6, x, z, y, 8, 0.82);
  b.cyl(1.8, 3.4, 0xb8bcc2, x + 3.6, z + 1.2);
  for (let i = 0; i < 3; i++) b.box(1.2, 0.5, 0.9, 0x8a5a3a, x - 2.6, z + 2.4, i * 0.5);
}
function flats(b, rng, x, z) {
  const floors = rng.int(3, 4), h = floors * 2.7, wall = rng.pick([0xd9c9a3, 0xc9b2a0, 0xb8bcc2, 0xe8dcc0]);
  b.box(8.6, h, 6, wall, x, z);
  b.box(9, 0.3, 6.4, 0x5a6068, x, z, h);
  for (let f = 0; f < floors; f++) {
    for (const dx of [-3.2, -1.2, 3.2]) b.pane(1.1, 1.2, rng.chance(0.2) ? 0xe8d9a0 : GLASS, x + dx, z + 3, f * 2.7 + 0.9);
    if (f) b.box(2, 0.9, 0.9, [0xc8b060, 0x7ea2b8, 0xb5694a][f % 3], x + 1.2, z + 3.4, f * 2.7);
  }
  b.pane(1.2, 2.1, 0x6b4a2a, x + 1.2, z + 3, 0);
}
function garages(b, x, z) {
  b.box(8.6, 2.4, 5, 0xb8b4aa, x, z);
  b.box(8.9, 0.2, 5.3, 0x5a6068, x, z, 2.4);
  for (const [i, c] of [0x6b8a6b, 0x8a5a4a, 0x7ea2b8].entries()) b.pane(2.3, 2, c, x - 2.8 + i * 2.8, z + 2.5, 0);
}
function school(b, x, z) {
  b.box(10.2, 6.4, 6, 0xe4d3a0, x, z);
  b.box(10.4, 0.35, 6.5, 0x8a5a4a, x, z, 6.4);
  for (const y of [1, 4]) {
    b.pane(9.2, 1.5, GLASS, x, z + 3, y);
    for (let i = -2; i <= 2; i++) b.pane(0.16, 1.5, 0xf2efe6, x + i * 1.84, z + 3.03, y);
  }
}
function playground(b, x, z) {
  b.plate(9, 8, 0x6e6f73, x, z);
  b.cyl(0.09, 3.2, 0x9aa0a6, x, z - 2.6, 0, 5);
  b.box(1.5, 1, 0.08, 0xf2efe6, x, z - 2.4, 2.7);
  b.box(0.5, 0.06, 0.45, 0xd07a2a, x, z - 2.1, 2.8);
  for (let i = 0; i < 4; i++) b.box(0.08, 0.7, 0.9, [0xc0392b, 0x2f6fb5, 0x2e7d3a, 0x2a2a2a][i], x - 3.6 + i * 0.6, z + 2.6); // Räder am Ständer
}
function sheep(b, rng, x, z, y) {
  const c = rng.chance(0.15) ? 0x3a3a3a : 0xf2efe6;
  b.box(1.1, 0.65, 0.6, c, x, z, y + 0.35);
  b.box(0.35, 0.35, 0.3, 0x2a2a2a, x + 0.65, z, y + 0.75);
  for (const [dx, dz] of [[-0.35, -0.2], [-0.35, 0.2], [0.35, -0.2], [0.35, 0.2]]) b.box(0.1, 0.4, 0.1, 0x2a2a2a, x + dx, z + dz, y);
}
function hut(b, rng, x, z) {
  house(b, rng, x, z, { w: 3.4, d: 2.8, h: 2, wall: rng.pick([0x7a9a6a, 0x9a5a45, 0x7ea2b8, 0xc8b060]), roof: 0x4a4a50, top: 1 });
  hedge(b, x, z + 3.1, 6.5, 0.5);
  for (let i = 0; i < 9; i++) b.box(0.18, rng.range(0.4, 1), 0.18, rng.pick([0xc0392b, 0xf2d23a, 0xf2efe6, 0xc85a8a, 0x4a7040]), x - 2.8 + i * 0.7, z + 2.3);
}
function headframe(b, x, z) {
  // Fördergerüst der Zeche: Strebengerüst mit zwei Seilscheiben
  for (const dx of [-1.6, 1.6]) for (const dz of [-1.2, 1.2]) b.box(0.35, 11, 0.35, 0x4d5358, x + dx, z + dz);
  for (const y of [3, 6, 9]) b.box(3.5, 0.25, 0.25, 0x4d5358, x, z + 1.2, y);
  b.box(4.2, 0.4, 3.2, 0x4d5358, x, z, 11);
  for (const dx of [-1, 1]) {
    b.box(1.8, 1.8, 0.25, 0x9a4a38, x + dx, z + 0.6, 11.2, 0);
    b.pane(1, 1, 0xa9bccb, x + dx, z + 0.75, 11.6);
  }
  b.box(7, 4.5, 5, 0x8a4a3a, x + 6, z);
  for (const dx of [-2, 0, 2]) b.pane(0.9, 2.2, GLASS, x + 6 + dx, z + 2.5, 1.2);
}

// Ein Stück Umgebung, etwa 9 m breit; i zählt durch (jedes dritte Stück ist etwas anderes).
const TILE = {
  wald: (b, rng, x, z) => {
    for (let i = 0; i < 5; i++) (rng.chance(0.45) ? b.fir : b.tree)(rng, x + rng.range(-4.4, 4.4), z + rng.range(-3.6, 3.6), rng.range(1, 1.35));
  },
  dorf: (b, rng, x, z, i) => {
    if (i % 5 === 2) return church(b, x, z);
    house(b, rng, x, z);
    hedge(b, x, z + 5, 8);
    b.tree(rng, x + 4.4, z + 2.6, 0.8);
  },
  werk: (b, rng, x, z, i) => {
    b.plate(10, 11, 0x7a7c80, x, z + 1);
    [() => hall(b, x, z, rng.pick([0x8f9aa4, 0x9a5a45])), () => containers(b, rng, x, z), () => chimney(b, x, z)][i % 3]();
  },
  schule: (b, rng, x, z, i) => (i % 3 === 2 ? playground(b, x, z) : school(b, x, z)),
  siedlung: (b, rng, x, z, i) => {
    if (i % 3 === 2) garages(b, x, z);
    else flats(b, rng, x, z);
    b.tree(rng, x + 4.8, z + 4, 0.8);
  },
  zeche: (b, rng, x, z, i) => {
    if (i % 4 === 1) return headframe(b, x - 2, z);
    house(b, rng, x, z, { wall: 0x8a4a3a, roof: 0x565659 });
    b.box(7.5, 0.9, 0.2, 0x8a8a84, x, z + 4.6);
  },
  bahn: (b, rng, x, z, i) => {
    if (i % 3 === 1) { // Stellwerk
      b.box(5, 3.2, 4, 0x8a4a3a, x, z);
      b.box(5.8, 2, 4.8, 0xe8dcc0, x, z, 3.2);
      b.pane(5.2, 1.2, GLASS, x, z + 2.4, 3.6);
      b.box(6.6, 0.3, 5.4, 0x4a4a50, x, z, 5.2);
      return;
    }
    b.plate(10, 4, 0x8a8a84, x, z + 0.6); // Abstellgleis mit Prellbock
    for (const o of [-0.7, 0.7]) b.box(10, 0.14, 0.12, 0x4a4a50, x, z + 0.6 + o);
    wagon(b, rng, x + 0.8, z + 0.6, 0.15);
    for (const o of [-0.8, 0.8]) b.box(0.3, 1.3, 0.3, 0xc0392b, x - 4.6, z + 0.6 + o);
    b.box(0.3, 0.4, 2.4, 0xf2efe6, x - 4.6, z + 0.6, 0.9);
  },
  garten: (b, rng, x, z) => {
    hut(b, rng, x - 1, z);
    b.tree(rng, x + 3.2, z - 1, 0.7);
  },
};

// Lange Wälle: Deich mit Schafen (überall), Bahndamm mit Güterwagen (hinten). len längs der Achse.
function dyke(b, rng, x, z, len, along) {
  const X = along === 'x';
  b.ridge(X ? len : 9, 2.6, X ? 9 : len, 0x6d9a4a, x, z, 0, along);
  b.box(X ? len : 1.3, 0.4, X ? 1.3 : len, 0xb8a888, x, z, 2.24); // Weg auf der Krone
  for (let i = 0; i < len / 5; i++) {
    const a = rng.range(-len / 2 + 2, len / 2 - 2), c = rng.range(1.4, 3.6) * (X ? 1 : -Math.sign(x)); // zum Feld hin
    sheep(b, rng, x + (X ? a : c), z + (X ? c : a), 2.6 * (1 - Math.abs(c) / 4.5) - 0.05);
  }
}
function railway(b, rng, x, z, len) {
  b.ridge(len, 2.2, 8, 0x7a7a6a, x, z);
  b.box(len, 0.5, 3, 0x8a8a84, x, z, 1.2);
  for (const o of [-0.7, 0.7]) b.box(len, 0.12, 0.12, 0x4a4a50, x, z + o, 1.7);
  for (let a = -len / 2 + 5; a < len / 2 - 4; a += 9.4) wagon(b, rng, x + a, z, 1.75);
}
function wagon(b, rng, x, z, y) {
  const c = rng.pick([0x8a4a3a, 0x4d5358, 0x5a7a5a, 0xb8895a]);
  b.box(8, 2.3, 2.4, c, x, z, y + 0.7);
  b.pane(2, 1.9, 0x3a3a3a, x, z + 1.2, y + 0.8);
  for (const dx of [-3, -2, 2, 3]) b.box(0.8, 0.8, 0.2, 0x2a2a2a, x + dx, z + 1.05, y);
}
const WALLED = { deich: dyke };

// Vordergrund in Halle und Hinterhof (ROADMAP 72 b): Unten im Bild war bis zu einem Fünftel eine leere Fläche. Schalter on, aus = leer wie vorher.
export const FRONT = { on: false };
// Halle: eingeschobene Tribüne mit Aufgängen, davor Turnmatten und Langbänke. z0 = vorderer Rand des Hallenbodens, hw = halbe Feldbreite, w = Breite.
export const hallFront = (root, w, z0, hw) => scenery(root, (b) => {
  for (let r = 0; r < 4; r++) b.box(w, 0.45, 1.5, r % 2 ? 0x8a6c46 : 0xa07e50, 0, z0 + 0.85 + r * 1.5, -0.12 - r * 0.28);
  for (const x of [-18, -6, 6, 18]) b.box(1.1, 0.05, 6, 0x6b6b6b, x, z0 + 3.1, 0.34);
  for (const x of [-15.5, 12.5]) b.box(3, 0.24, 1.6, 0x2f5f9f, x, hw + 4.6), b.box(3, 0.24, 1.6, 0x3a6fb5, x + 0.15, hw + 4.7, 0.24);
  for (const x of [-9, 2, 9]) for (const dx of [-1.5, 0, 1.5]) dx ? b.box(0.12, 0.3, 0.3, 0x8a6a40, x + dx, hw + 5) : b.box(3.6, 0.08, 0.3, 0xc09060, x, hw + 5, 0.3);
}, false); // ohne Schattenwurf: unter dem Hallenlicht sähe man ihn kaum, spart zwei Zeichenaufrufe
// Hinterhof: Bordstein, Fahrbahn mit Mittelstreifen, geparkte Autos längs am Rand, Pflanzkübel auf dem Gehweg. Farben und Maße wie makeCar (props.js).
export const yardFront = (root, z0) => scenery(root, (b) => {
  b.box(60, 0.12, 0.3, 0x9a978e, 0, z0 + 0.15, -0.04);
  b.box(60, 0.04, 14, 0x4a4b4f, 0, z0 + 7.3, -0.05);
  for (let x = -28; x <= 28; x += 4) b.box(1.8, 0.02, 0.16, 0xcfcbbd, x, z0 + 5.2);
  for (const [x, color] of [[-15.3, 0x6a7d4a], [-9.6, 0x8c2f2f], [1.7, 0x2f4f7f], [12.2, 0xb8962e]]) {
    const z = z0 + 1.6;
    b.box(4.2, 0.62, 1.8, color, x, z, 0.24);
    b.box(2.1, 0.55, 1.62, 0x39444f, x - 0.1, z, 0.86);
    b.box(1.9, 0.06, 1.5, color, x - 0.1, z, 1.39);
    for (const sx of [-1.35, 1.35]) b.box(0.62, 0.5, 1.86, 0x1b1b1b, x + sx, z, 0.02);
  }
  for (const x of [-4.6, 7.2]) b.box(0.9, 0.45, 0.9, 0x8a7a66, x, z0 - 0.7), b.ball(0.6, 0x4e7a3a, x, z0 - 0.7, 0.75);
});

// Rasen- und Ascheplätze: beide Stirnseiten hinter dem Ballfangzaun und die Gegengerade. backZ = Mitte der hinteren Reihe.
// backZ null: hinten steht eine Tribüne davor. out: so viele m weiter außen, hinter den Kurven des Ausbaus (stands.js).
export function surroundings(root, pitch, rng, scene, backZ, out = 0) {
  const x0 = pitch.wallX + 2 + out;
  const zs = [];
  for (let z = -pitch.halfWidth - 3; z <= pitch.halfWidth - 2; z += 10) zs.push(z);
  for (const s of [-1, 1]) {
    const b = builder();
    if (WALLED[scene]) WALLED[scene](b, rng, s * (x0 + 5.5), -2, 2 * pitch.halfWidth + 22, 'z');
    else zs.forEach((z, i) => TILE[scene](b, rng, s * (x0 + 6), z, i + (s > 0 ? 1 : 0)));
    root.add(b.done());
  }
  if (backZ == null) return;
  const len = 2 * pitch.halfLength;
  const n = Math.ceil(len / 24); // hinten in Stücken von 24 m, damit nur gezeichnet wird, was im Bild ist
  for (let k = 0; k < n; k++) {
    const b = builder();
    const w = len / n, xm = -pitch.halfLength + (k + 0.5) * w;
    if (WALLED[scene]) WALLED[scene](b, rng, xm, backZ, w, 'x');
    else if (scene === 'bahn') railway(b, rng, xm, backZ, w);
    else for (let j = 0; j < 2; j++) TILE[scene](b, rng, xm + (j - 0.5) * (w / 2), backZ, k * 2 + j);
    root.add(b.done());
  }
}

// Parks: was an den beiden Enden steht. Die hintere Seite mit Weg, Bänken und Pavillon bleibt (Unterstand beim Gewitter).
const PARK = {
  fluss: (b, rng, s) => {
    if (s < 0) {
      for (let i = 0; i < 5; i++) { // Trauerweiden
        const x = -rng.range(24, 31), z = -14 + i * 5;
        b.cyl(0.25, 2.6, TRUNK, x, z, 0, 5);
        b.ball(2, 0x7a9a4a, x, z, 3.6);
        for (let k = 0; k < 6; k++) b.cyl(0.35, 2.4, 0x6d8f42, x + Math.cos(k) * 1.6, z + Math.sin(k) * 1.6, 0.9, 5, 0.5);
      }
      return;
    }
    b.plate(9, 44, 0x4f7fa0, 28.5, -4);
    b.plate(1, 44, 0xb8a888, 23.6, -4);
    for (let i = 0; i < 26; i++) b.box(0.07, rng.range(0.7, 1.4), 0.07, 0x7a8a4a, rng.range(24.2, 25.2), rng.range(-24, 16));
    b.box(4.2, 0.12, 1.3, 0x8a5a3a, 26, -2, 0.3); // Steg
    for (const dx of [-1.8, 1.8]) b.box(0.14, 0.7, 0.14, 0x6b4a2a, 26 + dx, -1.4);
    b.box(1.1, 0.4, 3, 0xc0392b, 28.9, -2.4, 0.05); // Ruderboot
    b.box(0.8, 0.1, 2.5, 0xe8dcc0, 28.9, -2.4, 0.42);
    for (let i = 0; i < 4; i++) { const z = rng.range(-12, 10); b.box(0.45, 0.2, 0.25, 0xf2efe6, 27 + i, z, 0.05); b.box(0.14, 0.25, 0.14, 0x2e7d3a, 27.2 + i, z, 0.2); }
  },
  spielplatz: (b, rng, s) => {
    if (s < 0) {
      for (let i = 0; i < 4; i++) b.tree(rng, -rng.range(26, 31), -14 + i * 7, 1.1);
      b.box(2.7, 0.1, 1.5, 0x2f6fb5, -24.5, 1, 0.75); // Tischtennisplatte aus Beton
      b.box(0.05, 0.16, 1.6, 0xb8bcc2, -24.5, 1, 0.85);
      for (const dx of [-0.8, 0.8]) b.box(0.25, 0.75, 1, 0x9a9690, -24.5 + dx, 1);
      return;
    }
    b.plate(9, 17, 0xd8c08a, 27, -3); // Sand
    for (const dz of [-9.5, -6]) for (const dx of [-0.6, 0.6]) b.box(0.12, 2.6, 0.12, 0xc0392b, 26 + dx, dz); // Schaukel
    b.box(0.12, 0.12, 3.6, 0xc0392b, 26, -7.75, 2.5);
    for (const dz of [-8.6, -6.9]) { b.box(0.04, 1.9, 0.04, 0x3a3a3a, 26, dz, 0.6); b.box(0.3, 0.07, 0.6, 0x2a2a2a, 26, dz, 0.55); }
    for (const dx of [-0.6, 0.6]) for (const dz of [-0.6, 0.6]) b.box(0.14, 2.9, 0.14, 0x8a5a3a, 27.5 + dx, -1 + dz); // Turm mit Rutsche
    b.box(1.5, 0.12, 1.5, 0x8a5a3a, 27.5, -1, 1.5);
    b.cyl(1.3, 1, 0x2f6fb5, 27.5, -1, 2.9, 4, 0.05);
    for (let i = 0; i < 6; i++) b.box(0.62, 0.12, 0.7, 0xf2d23a, 26.6 - i * 0.55, -1, 1.35 - i * 0.24);
    for (let i = 0; i < 3; i++) b.box(0.9, 0.5 + i * 0.3, 0.9, [0x2e7d3a, 0xf2d23a, 0xc0392b][i], 25 + i, 3.5); // Kletterwürfel
    for (let i = 0; i < 3; i++) b.tree(rng, 31.5, -12 + i * 9, 1.1);
  },
  schlosspark: (b, rng, s) => {
    b.plate(9, 40, 0xc9b896, s * 27.5, -4);
    for (let z = -20; z <= 12; z += 8) {
      hedge(b, s * 24, z, 0.8, 5.5);
      b.cyl(0.8, 2.6, 0x365c30, s * 24, z + 4, 0, 6, 0.05); // geschnittene Kegel
      b.box(3, 0.25, 3, 0x3f6436, s * 28.5, z + 4); // Blumenbeet
      for (let i = 0; i < 6; i++) b.box(0.4, 0.3, 0.4, [0xc0392b, 0xf2d23a, 0xc85a8a][i % 3], s * 28.5 - 1 + (i % 3), z + 3.5 + Math.floor(i / 3), 0.2);
    }
    b.cyl(2.2, 0.6, 0xb8b4aa, s * 27.5, 0, 0, 10); // Brunnen
    b.cyl(1.9, 0.05, 0x4f7fa0, s * 27.5, 0, 0.6, 10);
    b.cyl(0.25, 1.6, 0xb8b4aa, s * 27.5, 0, 0.6, 6);
    b.cyl(0.4, 0.3, 0xb8b4aa, s * 27.5, 0, 2.1, 8, 0.9);
  },
};
export function parkEnds(root, rng, scene) {
  for (const s of [-1, 1]) {
    const b = builder();
    PARK[scene](b, rng, s);
    root.add(b.done());
  }
}

// Freie Zusammenstellung für Höfe und Parkplätze: fill(b) setzt die Teile.
export function scenery(root, fill, shadow = true) {
  const b = builder();
  fill(b);
  const mesh = b.done();
  mesh.castShadow = shadow;
  root.add(mesh);
}
export { flats };
