import * as THREE from 'three';
import { box } from './props.js';

// Ausrüstung der Leute am Spielfeldrand (rim.js): Kameras auf Stativen, Hocker der Fotografen, Bank und Trage der Sanitäter, Tisch der
// Kommentatoren. Nur Quader in Farben, die es auf den Plätzen schon gibt – verschmilzt mit der Kulisse, kein zusätzlicher Draw Call.
const DARK = 0x2a2a2a, FRAME = 0x3a3a3a, WOOD = 0x8a5a3a, RED = 0xc0392b, LIGHT = 0xd8e0e0;

const GEAR = {
  kamera: () => [box(0.07, 1.3, 0.07, FRAME, 0, 0.65, 0.5), box(0.5, 0.05, 0.05, FRAME, 0, 0.1, 0.5), box(0.05, 0.05, 0.5, FRAME, 0, 0.1, 0.5), box(0.22, 0.26, 0.5, DARK, 0, 1.45, 0.52), box(0.15, 0.15, 0.2, FRAME, 0, 1.45, 0.86)],
  foto: () => [box(0.36, 0.44, 0.34, FRAME, 0, 0.22, -0.02), box(0.03, 1, 0.03, FRAME, 0, 0.5, 0.52), box(0.17, 0.14, 0.42, DARK, 0, 1.07, 0.5)],
  kommentar: () => [box(0.4, 0.45, 0.38, FRAME, 0, 0.23, -0.05), box(0.8, 0.06, 0.55, WOOD, 0, 0.78, 0.5), box(0.8, 0.76, 0.05, FRAME, 0, 0.38, 0.76), box(0.42, 0.26, 0.04, DARK, 0.1, 0.95, 0.66)],
  sani: (first) => [box(0.7, 0.07, 0.38, WOOD, 0, 0.45, 0), box(0.06, 0.42, 0.34, FRAME, 0, 0.21, 0), ...(first ? [box(1.9, 0.08, 0.5, RED, -1.6, 0.06, 0.05), box(1.9, 0.04, 0.32, LIGHT, -1.6, 0.11, 0.05), box(0.44, 0.3, 0.26, RED, -0.62, 0.15, 0.3), box(0.2, 0.06, 0.02, LIGHT, -0.62, 0.17, 0.44), box(0.06, 0.2, 0.02, LIGHT, -0.62, 0.17, 0.44)] : [])],
};

export function rimGear(spots) {
  const g = new THREE.Group(), had = new Set();
  for (const s of spots) {
    if (!GEAR[s.rim]) continue;
    const side = `${s.rim}${Math.sign(s.x)}`;
    const set = new THREE.Group();
    set.add(...GEAR[s.rim](!had.has(side)));
    had.add(side);
    set.position.set(s.x, 0, s.z);
    set.rotation.y = s.facing;
    g.add(set);
  }
  return g;
}
