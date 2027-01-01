import * as THREE from 'three';
import { mergeStatic } from './merge.js';
import { box, group } from './props.js';
import { makeSignTextureWide } from './textures.js';
import { css } from './player/atlas.js';

// Stehtisch des Senders (tvtable.js): Platte, Front in der Farbe des Senders mit seinem Namen, ein Mikrofon je Platz. Zwei Draw Calls, ohne
// Schattenwurf (Grafik-Budget). t – { x, z, name, color, sign, mics: [x je Platz] }.
const TOP = 0xe4e8ea, DARK = 0x23262b;
const mic = (x, color) => [box(0.1, 0.03, 0.1, DARK, x, 1.04, -0.1), box(0.02, 0.2, 0.02, DARK, x, 1.14, -0.12), box(0.07, 0.08, 0.08, color, x, 1.26, -0.15)];

export function tvTable(t) {
  const g = group(box(2.5, 0.06, 0.52, TOP, 0, 1, 0), box(2.3, 0.86, 0.34, t.color, 0, 0.54, 0), box(2.3, 0.05, 0.36, t.sign, 0, 0.16, 0), box(2.1, 0.1, 0.3, DARK, 0, 0.05, 0), ...t.mics.flatMap((x) => mic(x + 0.16, t.sign)));
  for (const o of g.children) o.castShadow = false;
  mergeStatic(g);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.33), new THREE.MeshBasicMaterial({ map: makeSignTextureWide(t.name, { bg: css(t.color), fg: '#f4f6f6', width: 128 }) }));
  plate.position.set(0, 0.68, 0.18);
  plate.name = 'sender';
  g.add(plate);
  g.position.set(t.x, 0, t.z);
  return g;
}

export function disposeTable(g) {
  const { material } = g.getObjectByName('sender');
  material.map.dispose();
  material.dispose();
}
