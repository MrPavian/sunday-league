// Kulisse verschmelzen (render/merge.js): Einfarbige Teile werden ein Objekt, Farbe und Lage bleiben; Texturen, Leuchtendes und Bewegtes bleiben eigen.
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { emissiveToon, toon, vertexToon } from '../src/render/materials.js';
import { mergeStatic } from '../src/render/merge.js';

const cube = (mat, x, shadow = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); m.position.x = x; m.castShadow = m.receiveShadow = shadow; return m; };

it('alle einfarbigen Teile werden ein Objekt, jede Ecke behält Farbe und Ort', () => {
  const root = new THREE.Group(), colors = [0x8c2f2f, 0x2f4f7f, 0xd8d4c8, 0x8c2f2f];
  colors.forEach((c, i) => root.add(cube(toon(c), i * 5)));
  expect(mergeStatic(root)).toBe(3);
  expect(root.children.length).toBe(1);
  const { geometry, material } = root.children[0], { position, color, normal } = geometry.attributes;
  expect(material).toBe(vertexToon());
  expect([position.count, color.count, normal.count]).toEqual([144, 144, 144]);
  for (let i = 0; i < position.count; i++) {
    const want = new THREE.Color(colors[Math.round(position.getX(i) / 5)]);
    for (const [k, v] of [['x', want.r], ['y', want.g], ['z', want.b]]) expect(color[`get${k.toUpperCase()}`](i)).toBeCloseTo(v, 6);
  }
});

it('weit auseinander liegende Teile bleiben getrennt, damit außerhalb des Bildes nichts gezeichnet wird', () => {
  const root = new THREE.Group(), far = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(50, 0, 0), toon(0x2f4f7f)); // Lage in der Geometrie statt im Objekt
  root.add(cube(toon(0x8c2f2f), 0, false), cube(toon(0x2f4f7f), 8, false), cube(toon(0x8c2f2f), 48, false), far);
  mergeStatic(root);
  expect(root.children.map((m) => m.geometry.attributes.position.count)).toEqual([72, 72]);
});

it('Schattenwurf, Texturen, Leuchten und bewegte Teile bleiben getrennt', () => {
  const root = new THREE.Group(), moving = cube(toon(0x112233), 30), map = new THREE.Texture();
  moving.userData.keep = true;
  root.add(cube(toon(0x445566), 0), cube(toon(0x778899), 3), cube(toon(0x445566), 6, false), cube(toon(0x778899), 9, false), cube(toon(0xffffff, { map }), 12), cube(emissiveToon(0x445566, 0xffffff, 1), 15), moving);
  mergeStatic(root);
  expect(root.children.length).toBe(5); // mit Schatten, ohne Schatten, Textur, Leuchte, bewegt
  expect(root.children).toContain(moving);
});
