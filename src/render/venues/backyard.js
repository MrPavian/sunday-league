import * as THREE from 'three';
import { LAMPS } from '../lighting.js';
import { emissiveToon, toon } from '../materials.js';
import { addLights, box, ground, makeBike, makeBin, makeBush } from '../props.js';
import { makeConcreteTexture, makeShutterTexture } from '../textures.js';
import { GEO, WAY_OUT } from '../../sim/shelter.js';
import { TIGER_WINDOW } from '../tiger.js';
import { flats, FRONT, scenery, yardFront } from './scenery.js';

// Hinterhof zwischen Mietshäusern: Garagentor auf der einen Seite, ein mit
// Kreide an die Hauswand gemaltes Tor auf der anderen.
const BOX_DEPTH = 1.6; // Kreide-Torraum vor den Wandtoren (m)

// Höfe der Gegner (looks.js): Fassade, Gesims, Garagen, Hauswand links, Mauer vorn. Ohne Eintrag das Mietshaus.
const YARDS = {
  klinker: { wall: 0x9a5a45, ledge: 0x4a4a50, garage: 0x8a7a66, left: 0x9a5a45, front: 0x8a8a84 },
  platte: { wall: 0xb8bcc2, ledge: 0x5a6068, garage: 0xb8b4aa, left: 0xc8ccd0, front: 0x9d9a92, balcony: [0xd07a2a, 0x2f6fb5] },
  kaefig: { wall: 0xe4d3a0, ledge: 0xc0392b, front: 0x2f6fb5 },
};

// Stirnseiten des Käfigs: Bande, darüber Gitter an Stahlpfosten; dahinter Wiese, Bäume und die Häuser der Siedlung.
function cageEnds(b, rng, pitch, depth, zc) {
  for (const s of [-1, 1]) {
    const x = s * (pitch.wallX + 0.08), gw = pitch.goalHalfWidth, w = depth / 2 - gw;
    for (const sz of [-1, 1]) b.box(0.14, 1.05, w, 0x2f6fb5, x, zc + sz * (gw + w / 2));
    b.box(0.1, pitch.goalHeight, gw * 2, 0x3a4a44, x + s * 0.5, 0); // Fangnetz im Tor
    for (let z = zc - depth / 2; z <= zc + depth / 2 + 0.01; z += depth / 6) b.box(0.12, 3.6, 0.12, 0x9aa0a6, x, z);
    for (let y = 1.4; y < 3.7; y += 0.4) b.box(0.05, 0.05, depth, 0x9aa0a6, x, zc, y);
    b.plate(16, 30, 0x5d7a42, s * (pitch.wallX + 8.6), -2);
    for (let i = 0; i < 4; i++) b.tree(rng, s * (pitch.wallX + rng.range(2.6, 4.4)), -5 + i * 4, 0.9);
    flats(b, rng, s * (pitch.wallX + 10), -3.5);
    b.box(1.8, 0.08, 0.5, 0x8a5a3a, s * (pitch.wallX + 5.6), 4.5, 0.45); // Bank
    for (const dx of [-0.7, 0.7]) b.box(0.1, 0.45, 0.4, 0x3a3a3a, s * (pitch.wallX + 5.6) + dx, 4.5);
  }
}

export function buildBackyard(root, pitch, rng, scene) {
  const place = pitch.look?.scene;
  const c = YARDS[place] ?? { wall: 0xcdb89a, ledge: 0x8a7a66, garage: 0x9d9a92, left: 0xd6c8b0, front: 0x9a5a45 };
  const cage = place === 'kaefig'; // Fußballkäfig am Sportheim: Bande mit Gitter statt Garage und Hauswand, Stahltore
  root.add(addLights(scene, { span: 24 }));
  const W = 32;
  const D = 22;
  root.add(ground(W, D, toon(0xffffff, { map: makeConcreteTexture(rng, { width: W, depth: D, scene: place, pitch }) })));
  root.add(ground(120, 120, toon(0x6b6a66), -0.02));

  const hw = pitch.halfWidth;
  const wx = pitch.wallX;
  // Stirnwände enden an der Vordermauer, sonst stehen sie vor der Kamera.
  const endDepth = hw * 2 + 1.1;
  const endZ = -0.35;

  // Mietshaus hinten mit Fenstern, Balkonen und Oma am Fenster.
  const facadeZ = -hw - 0.35;
  root.add(box(W + 4, 11, 0.7, c.wall, 0, 5.5, facadeZ));
  root.add(box(W + 4, 0.4, 1.0, c.ledge, 0, 11.1, facadeZ));
  const floors = [2.6, 5.4, 8.2];
  const B = GEO.backyard;
  let omaPlaced = false;
  for (const y of floors) {
    for (let x = -14; x <= 14; x += 2.8) {
      const lit = rng.chance(0.15);
      // Im Erdgeschoss ist unterm Vordach der Hauseingang statt der Fenster (der Zufall oben bleibt gleich).
      if (y === floors[0] && x > B.roofX0 && x < B.roofX1) continue;
      const win = box(1.0, 1.3, 0.1, lit ? 0xe8d9a0 : 0x3d5068, x, y, facadeZ + 0.36);
      if (lit) win.material = emissiveToon(0xe8d9a0, 0xffd890, 0.9); // abends erleuchtet
      root.add(win);
      root.add(box(1.2, 0.1, 0.18, 0xe6e0d4, x, y - 0.72, facadeZ + 0.4));
      if (!omaPlaced && y === floors[1] && x > 2) {
        // Oma Gisela lehnt auf dem Kissen und guckt zu.
        root.add(box(0.9, 0.18, 0.3, 0xb04a4a, x, y - 0.5, facadeZ + 0.5));
        root.add(box(0.26, 0.28, 0.24, 0xf1d0b5, x, y - 0.22, facadeZ + 0.5));
        root.add(box(0.3, 0.12, 0.28, 0xe8e8e8, x, y - 0.03, facadeZ + 0.48));
        root.add(box(0.5, 0.3, 0.22, 0x6b4f8c, x, y - 0.5, facadeZ + 0.62));
        omaPlaced = true;
      }
    }
  }
  // Kissen auf der Fensterbank der beiden Erdgeschossfenster, aus denen Tim „Der Tiger“ zuschaut (render/tiger.js TIGER_WINDOW): Er lehnt
  // sich davor hinaus, das Kissen verdeckt, wo der Oberkörper ohne Beine endet.
  for (const x of [-TIGER_WINDOW.x, TIGER_WINDOW.x]) {
    const depth = TIGER_WINDOW.out + 0.3;
    root.add(box(1.1, 0.24, depth, 0x5a7896, x, TIGER_WINDOW.y + 0.82, -hw + depth / 2)); // blaugrau, hebt sich vom Vereinstrikot ab
  }
  // Hauseingang: graue Tür, darüber ein Vordach auf zwei Stützen – hierher flüchten alle beim Gewitter.
  root.add(box(B.doorW, B.doorH, 0.12, 0x6b6f73, B.doorX, B.doorH / 2, facadeZ + 0.36));
  root.add(box(B.roofX1 - B.roofX0, 0.12, B.roofDepth, c.ledge, (B.roofX0 + B.roofX1) / 2, B.roofY, -hw + B.roofDepth / 2));
  for (const x of [B.roofX0 + 0.1, B.roofX1 - 0.1]) root.add(box(0.1, B.roofY - 0.06, 0.1, 0x7a7a7a, x, (B.roofY - 0.06) / 2, -hw + B.roofDepth - 0.1));
  for (const x of [-8.4, 5.6]) {
    root.add(box(2.4, 0.15, 1.1, 0x9a948a, x, 4.6, facadeZ + 0.9));
    root.add(box(2.4, 0.8, 0.06, c.balcony?.[x > 0 ? 1 : 0] ?? 0x6b6f73, x, 5.05, facadeZ + 1.42));
  }
  // Wäscheleine
  if (!cage) {
    root.add(box(0.06, 3.3, 0.06, 0x7a7a7a, -7, 1.65, -hw + 0.4));
    root.add(box(0.06, 3.3, 0.06, 0x7a7a7a, 3, 1.65, -hw + 0.4));
    root.add(box(10, 0.02, 0.02, 0xdddddd, -2, 3.2, -hw + 0.4));
    const laundry = [0xf2f2f2, 0xc8352f, 0x2f6fb5, 0xe0b020, 0xf2f2f2, 0x5a8a4a];
    for (let i = 0; i < 6; i++) {
      const w = rng.range(0.4, 0.7);
      root.add(box(w, rng.range(0.5, 0.8), 0.02, laundry[i], -6.2 + i * 1.5, 2.8, -hw + 0.4));
    }
  }

  // Garagenzeile rechts – das mittlere Tor ist das Tor.
  if (cage) scenery(root, (b) => cageEnds(b, rng, pitch, endDepth, endZ));
  else root.add(box(1.2, 2.8, endDepth, c.garage, wx + 0.6, 1.4, endZ), box(1.6, 0.2, endDepth, 0x6e6a64, wx + 0.6, 2.9, endZ));
  const shutterTex = makeShutterTexture();
  shutterTex.wrapS = shutterTex.wrapT = THREE.RepeatWrapping;
  shutterTex.repeat.set(2, 3);
  if (!cage) for (const [z, color] of [[0, 0xffffff], [-3.4, 0x6b8a6b], [3.4, 0x8a5a4a]]) {
    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(pitch.goalHalfWidth * 2, pitch.goalHeight),
      toon(color, { map: z === 0 ? shutterTex : null }),
    );
    door.rotation.y = -Math.PI / 2;
    door.position.set(wx - 0.01, pitch.goalHeight / 2, z);
    root.add(door);
  }

  // Die Tore liegen auf den Stirnwänden – von der Seitenkamera sieht man die Wand nur als Kante.
  // Deshalb: Torrahmen, der aus der Wand ragt, und ein Kreide-Torraum auf dem Boden davor.
  const gw = pitch.goalHalfWidth;
  const gh = pitch.goalHeight;
  const frame = 0xcfcac0; // heller Beton – hebt sich vom Pflaster ab
  for (const sz of [-1, 1]) root.add(box(0.45, gh + 0.25, 0.3, frame, wx - 0.22, (gh + 0.25) / 2, sz * (gw + 0.15)));
  root.add(box(0.45, 0.22, gw * 2 + 0.44, frame, wx - 0.22, gh + 0.14, 0));
  root.add(box(0.5, 0.12, gw * 2 + 0.6, 0x6e6a64, wx - 0.3, 0.06, 0)); // Bordstein vor der Garage
  const chalkLine = 0xeeeae0;
  for (const sx of [-1, 1]) {
    const line = sx * (wx - 0.02);
    const front = sx * (wx - BOX_DEPTH);
    // Mindestens ein Bildpixel breit (bei ~16 px pro Meter): 0,16 m.
    root.add(box(0.16, 0.012, gw * 2 + 1.2, chalkLine, front, 0.006, 0)); // vordere Linie
    for (const sz of [-1, 1]) root.add(box(Math.abs(line - front), 0.012, 0.16, chalkLine, (line + front) / 2, 0.006, sz * (gw + 0.6)));
    root.add(box(0.16, 0.012, gw * 2, chalkLine, sx * (wx - 0.1), 0.006, 0)); // Torlinie
    root.add(box(Math.abs(line - front) - 0.2, 0.008, gw * 2 + 1.0, 0xb9b6ae, (line + front) / 2, 0.004, 0)); // abgewetzter Torraum
  }

  // Hauswand links mit Kreidetor.
  if (!cage) root.add(box(1.2, 3.2, endDepth, c.left, -wx - 0.6, 1.6, endZ));
  const chalk = 0xf4f2ea;
  for (const s of [-1, 1]) root.add(box(0.02, pitch.goalHeight, 0.08, chalk, -wx + 0.01, pitch.goalHeight / 2, s * pitch.goalHalfWidth));
  root.add(box(0.02, 0.08, pitch.goalHalfWidth * 2 + 0.08, chalk, -wx + 0.01, pitch.goalHeight, 0));
  // Pfosten zum Anfassen: zwei alte Holzlatten, an die Wand gedübelt – damit man das Tor auch von der Seite sieht.
  for (const sz of [-1, 1]) root.add(box(0.3, pitch.goalHeight + 0.1, 0.2, 0xe8e2d2, -wx + 0.15, (pitch.goalHeight + 0.1) / 2, sz * (pitch.goalHalfWidth + 0.1)));
  root.add(box(0.3, 0.2, pitch.goalHalfWidth * 2 + 0.4, 0xe8e2d2, -wx + 0.15, pitch.goalHeight + 0.1, 0));
  // Schild "Ballspielen verboten"
  if (!cage) root.add(box(0.02, 0.9, 0.6, 0xa0a0a0, -wx + 0.01, 1.6, -4.5), box(0.03, 0.5, 0.5, 0xc0392b, -wx + 0.02, 1.7, -4.5));

  // Vorne nur eine niedrige Mauer, damit man drüber gucken kann. In der Lücke sitzt die Pforte (WAY_OUT, Türblatt: IncidentView).
  const gate = WAY_OUT.hinterhof;
  for (const [x0, x1] of [[-W / 2, gate.doorX - gate.doorW / 2], [gate.doorX + gate.doorW / 2, W / 2]]) {
    root.add(box(x1 - x0, 0.9, 0.35, c.front, (x0 + x1) / 2, 0.45, hw + gate.line));
    root.add(box(x1 - x0, 0.1, 0.45, 0x8a8a84, (x0 + x1) / 2, 0.95, hw + gate.line));
  }
  for (const [x, c] of [[-9, 0x2f5f9f], [-8.2, 0xe0c030], [-7.4, 0x6b4a2a], [-6.6, 0x4a4a4a]]) root.add(makeBin(x, hw + 1.2, c));
  root.add(makeBike(4, hw + 1.1, 0xc0392b, 0.1));
  root.add(makeBike(5.2, hw + 1.2, 0x2f6fb5, -0.1));
  for (let i = 0; i < 4; i++) {
    const x = rng.range(-14, 14), off = x - gate.x;
    root.add(makeBush(rng, Math.abs(off) < 1.6 ? gate.x + (off < 0 ? -1.6 : 1.6) : x, hw + 2.2)); // nicht vor der Pforte
  }

  if (FRONT.on) yardFront(root, D / 2); // die Straße vor dem Hof

  // Kein Flutlicht: abends leuchten nur die Fenster, der Hof bleibt gedämpft.
  // Mit dem neuen Abendlicht (LAMPS) hängt eine Hoflampe am Vordach des Hauseingangs: warmer Lichtkreis auf dem Hof, zum Rand hin kühler;
  // die Straße davor bekommt zwei Laternen (sie stehen unterhalb des Bildes, zu sehen ist nur ihr Licht).
  const lamp = LAMPS.on ? [B.roofX1 - 0.4, B.roofY + 0.2, -hw + B.roofDepth - 0.1] : null;
  if (lamp) {
    const head = box(0.5, 0.16, 0.2, 0x4d5358, ...lamp);
    head.material = emissiveToon(0x4d5358, 0xffe2a0, 1.3);
    root.add(head);
  }
  return { viewHeight: 11, bounds: { x: wx + 3.5, z: 1.5 }, lights: { heads: lamp ? [lamp] : [], pools: lamp ? [[lamp[0], lamp[2] + 1.5, 10.5], ...(FRONT.on ? [[-7, D / 2 + 3, 9], [8, D / 2 + 3, 9]] : [])] : [], field: [wx, hw] } };
}
