import * as THREE from 'three';
import { tr } from '../../core/i18n.js';
import { toon } from '../materials.js';
import { addLights, box, cylinder, ground, group, lampHead, makeBackpack, makeCar, makeCrates, makeDog, makeFence, makeJacketPile, makeLamp, makeTree } from '../props.js';
import { crowdRow, makeSpectator } from '../spectators.js';
import { GEO } from '../../sim/shelter.js';
import { makeAsphaltTexture, makeShutterTexture, makeSignTexture } from '../textures.js';
import { flats, scenery } from './scenery.js';

const LOT_W = 56;
const LOT_D = 40;

// Parkplätze der Gegner (looks.js): Gebäude hinter dem rechten Tor, Schild, Boden. Ohne Eintrag der Getränkemarkt.
const LOTS = {
  supermarkt: { wall: 0xe8e8e4, roof: 0x8f8d86, awning: 0xb03a2e, sign: [tr('FRISCHEMARKT KRAUSE', 'KRAUSE FOOD MARKET'), { bg: '#c0392b', fg: '#ffffff' }] },
  werkhof: { wall: 0x8a4a3a, roof: 0x4a4a50, sign: [tr('SCHLOSSEREI BRANDT · TOR 2', 'BRANDT METALWORKS · GATE 2'), { bg: '#2a2620', fg: '#f2d23a' }], floor: { base: [112, 106, 98], paint: [214, 184, 70] } },
  parkdeck: { wall: 0xb8b4aa, roof: 0x5a6068, sign: [tr('PARKDECK · EBENE 3', 'CAR PARK · LEVEL 3'), { bg: '#2c4f8a', fg: '#ffffff' }], floor: { base: [132, 131, 127], paint: [226, 196, 70] } },
};

// Was links hinter dem Zaun und hinten am Platz steht.
const LOT_SIDE = {
  supermarkt: (b, rng, pitch) => {
    const x = -pitch.wallX - 4;
    for (const dx of [-1.6, 1.6]) for (const dz of [-3, 3]) b.box(0.12, 2.3, 0.12, 0x9aa0a6, x + dx, dz); // Unterstand der Einkaufswagen
    b.box(3.8, 0.12, 6.8, 0xc0392b, x, 0, 2.3);
    for (let i = 0; i < 9; i++) b.box(0.6, 0.5, 0.3, 0xb0b6bb, x - 0.8 + (i % 3) * 0.8, -2 + Math.floor(i / 3) * 1.6, 0.45);
    b.cyl(0.16, 9, 0x9aa0a6, x, -9); // Werbesäule
    const roof = pitch.wallX + 4.4;
    b.box(0.5, 0.5, 34.4, 0xb03a2e, pitch.wallX + 0.05, 0, 5.3); // roter Rand über der Fassade
    for (const z of [-11, -4, 3, 10]) b.box(2.4, 0.35, 1.6, 0xbfd3dc, roof + 1.2, z, 5.45); // Lichtkuppeln
    b.box(1.6, 1.1, 1.6, 0x9aa0a6, roof - 1.6, -7.5, 5.45); // Lüftung
    b.box(1.6, 1.1, 1.6, 0x9aa0a6, roof - 1.6, 6.5, 5.45);
    b.box(4, 2, 0.4, 0xc0392b, x, -9, 7);
    b.pane(3.4, 0.5, 0xffffff, x, -8.8, 7.8);
    b.box(LOT_W, 1, 1, 0x3f6436, 0, -LOT_D / 2 - 1.2);
    for (let i = 0; i < 9; i++) b.tree(rng, -28 + i * 6 + rng.range(-1, 1), -LOT_D / 2 - 5, 1.1);
  },
  werkhof: (b, rng, pitch) => {
    const x = -pitch.wallX - 5;
    b.box(7, 5, 14, 0x9aa0a6, x - 3, -9); // Wellblechhalle mit Tor
    b.ridge(7.4, 1.8, 14.4, 0x5a6068, x - 3, -9, 5, 'z');
    b.pane(3.6, 3.6, 0x5a6068, x - 3, -2, 0);
    for (let i = 0; i < 5; i++) b.cyl(0.42, 0.95, [0x2f6fb5, 0xc0392b, 0xd07a2a][i % 3], x - 1.5 + (i % 3), 1.5 + Math.floor(i / 3) * 1.1);
    for (let i = 0; i < 4; i++) b.box(1.3, 0.14, 1.1, 0x8a5a3a, x, 5, i * 0.18);
    b.plate(12, LOT_D, 0x6c6862, -LOT_W / 2 - 6, 0);
    b.box(6, 2.4, 2.4, 0x2f6fb5, x + 0.6, 10); // Container
    for (let k = -2; k <= 2; k++) b.box(9.5, 6, 7, k % 2 ? 0x8a4a3a : 0x8f9aa4, k * 11, -LOT_D / 2 - 7); // Hallen hinten
    b.cyl(1, 14, 0xb5694a, 7, -LOT_D / 2 - 12, 0, 8, 0.7);
  },
  parkdeck: (b, rng, pitch) => {
    for (const s of [-1, 1]) for (let x = -LOT_W / 2 + 2; x < LOT_W / 2; x += 4) if (s < 0) b.box(3.8, 1.1, 0.3, 0xb8b4aa, x, s * (LOT_D / 2)); // Brüstung, vorn frei für den Blick
    b.box(0.3, 1.1, LOT_D, 0xb8b4aa, -LOT_W / 2, 0);
    b.box(5, 3.4, 5, 0xb8b4aa, -pitch.wallX - 4, -10); // Treppenhaus
    b.box(5.4, 0.3, 5.4, 0x5a6068, -pitch.wallX - 4, -10, 3.4);
    b.pane(1.2, 2.2, 0x2f6fb5, -pitch.wallX - 4, -7.5, 0);
    for (let i = 0; i < 6; i++) flats(b, rng, -27 + i * 10.8, -LOT_D / 2 - 9); // die Stadt dahinter
  },
};

export function buildParkingLot(root, pitch, rng, scene) {
  const place = pitch.look?.scene;
  const lot = LOTS[place] ?? { wall: 0xd9c9a3, roof: 0x6e5a48, sign: [tr('GETRÄNKE HOFFMANN', 'HOFFMANN DRINKS')] };
  root.add(addLights(scene));
  root.add(ground(160, 160, toon(place === 'parkdeck' ? 0x5a5f66 : 0x5d7d3e), -0.02));
  root.add(ground(LOT_W, LOT_D, toon(0xffffff, { map: makeAsphaltTexture(rng, { width: LOT_W, depth: LOT_D, ...lot.floor }) })));

  for (const s of [-1, 1]) {
    root.add(box(LOT_W, 0.14, 0.3, 0xa8a59c, 0, 0.07, s * (LOT_D / 2)));
    root.add(box(0.3, 0.14, LOT_D, 0xa8a59c, s * (LOT_W / 2), 0.07, 0));
  }

  // Randsteine vor den Parkbuchten: genau dort prallt der Ball ab (pitch.halfWidth). Vorher war zwischen den Autos nichts zu sehen, wogegen
  // er stieß (Nutzerfund 2026-12-30). Steine von 1 m, abwechselnd etwas heller; Höhe 12 cm (Spielwert, üblicher Hochbord 10–15 cm).
  for (const side of [-1, 1])
    for (let i = 0, n = Math.round(pitch.wallX * 2), w = (pitch.wallX * 2) / n; i < n; i++)
      root.add(box(w - 0.03, 0.12, 0.15, i % 2 ? 0xc4c1b6 : 0xaeaba1, -pitch.wallX + (i + 0.5) * w, 0.06, side * (pitch.halfWidth + 0.075)));

  // Parkende Autos entlang der Längsseiten: jede Bucht besetzt, Stoßstange knapp hinter dem Randstein
  for (const side of [-1, 1]) {
    for (let x = -17.6; x <= 17.6; x += 3.2) {
      const car = makeCar(rng);
      car.position.set(x + rng.range(-0.15, 0.15), 0, side * (pitch.halfWidth + 0.3 + car.userData.length / 2 + rng.range(0, 0.2)));
      car.rotation.y = (side > 0 ? Math.PI : 0) + rng.range(-0.05, 0.05);
      root.add(car);
    }
  }

  // Getränkemarkt hinter dem rechten Tor
  const bx = pitch.wallX + 4.4;
  root.add(box(8.8, 5.2, 34, lot.wall, bx, 2.6, 0));
  root.add(box(9.2, 0.3, 34.4, lot.roof, bx, 5.3, 0));
  const shutterTex = makeShutterTexture();
  shutterTex.wrapS = shutterTex.wrapT = THREE.RepeatWrapping;
  shutterTex.repeat.set(4, 3);
  const shutter = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2), toon(0xffffff, { map: shutterTex }));
  shutter.rotation.y = -Math.PI / 2;
  shutter.position.set(pitch.wallX - 0.01, 1.6, 0);
  root.add(shutter);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), toon(0xffffff, { map: makeSignTexture(...lot.sign) }));
  sign.rotation.y = -Math.PI / 2;
  sign.position.set(pitch.wallX - 0.02, 4.1, 0);
  root.add(sign);
  for (const z of [-9, 9]) root.add(box(0.1, 1.2, 3.2, 0x7ea2b8, pitch.wallX - 0.02, 2.2, z));
  // Vordach über dem Rolltor (Farbe wie das Dach oder eigene): hier stellen sich alle beim Gewitter unter.
  const L = GEO.lot;
  const awning = lot.awning ?? lot.roof;
  root.add(box(L.depth, 0.12, L.halfWidth * 2, awning, pitch.wallX - L.depth / 2, L.y, 0));
  for (const z of [-1, 1]) root.add(box(0.12, L.y, 0.12, awning, pitch.wallX - L.depth + 0.1, L.y / 2, z * (L.halfWidth - 0.2)));
  root.add(makeCrates(pitch.wallX - 0.5, 4.2));
  root.add(makeCrates(pitch.wallX - 0.5, -6.4));

  // Maschendrahtzaun hinter dem linken Tor
  root.add(makeFence(-pitch.wallX - 0.2, -LOT_D / 2 + 1, -pitch.wallX - 0.2, LOT_D / 2 - 1));

  if (place) scenery(root, (b) => LOT_SIDE[place](b, rng, pitch));
  else {
    // Bäume & Hecke nur hinten und an den Enden – vorne würden sie die Sicht verdecken.
    for (let i = 0; i < 14; i++) {
      const t = makeTree(rng);
      t.position.set(rng.range(-34, -24), 0, rng.range(-22, 22));
      root.add(t);
    }
    for (let i = 0; i < 10; i++) {
      const t = makeTree(rng);
      t.position.set(rng.range(-26, 18), 0, -rng.range(22, 30));
      root.add(t);
    }
    root.add(box(LOT_W - 8, 1.0, 1.0, 0x3f6436, -2, 0.5, -(LOT_D / 2 + 1.2)));
  }
  const lamps = [-14, 0, 14];
  for (const x of lamps) root.add(makeLamp(x, -18.6));

  root.add(cylinder(0.3, 0.9, 0x2f5a3a, -19.3, 0.45, 9.6, 8));
  const cart = group(box(0.55, 0.45, 0.9, 0xb0b6bb, 0, 0.7, 0), box(0.5, 0.05, 0.8, 0x80868c, 0, 0.3, 0));
  cart.position.set(18.9, 0, -9.8);
  cart.rotation.y = 0.4;
  root.add(cart);

  // Jackentore
  for (const s of [-1, 1]) {
    const x = s * pitch.halfLength;
    const a = makeJacketPile(rng);
    a.position.set(x, 0, -pitch.goalHalfWidth);
    root.add(a);
    const b = rng.chance(0.5) ? makeJacketPile(rng) : makeBackpack(rng);
    b.position.set(x, 0, pitch.goalHalfWidth);
    root.add(b);
  }

  // Zwei Kunden mit Einkaufstüten schauen zu, einer mit Hund.
  root.add(makeSpectator(rng, { x: 6, z: -16.2, facing: 0 }));
  root.add(makeSpectator(rng, { x: 7.1, z: -16.4, facing: -0.3 }));
  root.add(makeDog(6.55, -15.8, 0x3a2a1a, -Math.PI / 2));

  // Laternen: Lichthof am Kopf, Lichtpool darunter (reicht bis an die Autos).
  const lights = { heads: lamps.map((x) => lampHead(x, -18.6)), pools: lamps.map((x) => [x, -15.5, 7.5]), field: [pitch.halfLength, pitch.halfWidth] };
  // Kundschaft vom Getränkemarkt bleibt hängen.
  for (const o of crowdRow(101, { x0: -18, x1: 16, z: -16.4, n: 6, dz: 0.3, jitter: 1.5 })) root.add(o);
  return { viewHeight: 12.5, bounds: { x: pitch.wallX + 3, z: 3 }, lights };
}
