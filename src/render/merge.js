import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { vertexToon } from './materials.js';

// Statische Kulisse zusammenfassen: Alle Meshes mit demselben Material (und
// denselben Schatten-Einstellungen) werden zu einem Mesh verschmolzen. Aus
// Hunderten Einzelboxen – Autos, Zaunpfosten, Bäume, Zuschauer – werden so
// eine Handvoll Draw Calls. Jeder Mesh kostet in beiden Szenen-Durchgängen
// (Schatten und Farbe), das spart also doppelt.
// Einfarbige Teile kommen in denselben Mesh, ihre Farbe steckt dann in den Ecken (vertexToon): gleiches Bild, deutlich weniger Draw Calls
// (gemessen 2027-01-01, ANDROID_MEDIUM: Halle 63 → 51, Großfeld 109 → 73, Parkplatz 109 → 45, Dreiecke unverändert).
const plain = (m) => m.isMeshToonMaterial && !m.map && !m.transparent && !m.emissiveMap && m.emissive.getHex() === 0 && m.side === THREE.FrontSide && m.gradientMap === vertexToon().gradientMap;
// Je 40 m Breite ein Mesh: Was außerhalb des Bildes liegt, wird nicht gezeichnet (sonst kostete die große Arena mehr Dreiecke als vorher).
const SPAN = 40;
const at = new THREE.Vector3();
const part = ({ geometry: g, matrixWorld }) => {
  if (!g.boundingSphere) g.computeBoundingSphere();
  return Math.round(at.copy(g.boundingSphere.center).applyMatrix4(matrixWorld).x / SPAN);
};
const painted = (g, color) => {
  if (g.attributes.color) return g;
  const arr = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < arr.length; i += 3) color.toArray(arr, i);
  return g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
};
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible || Array.isArray(o.material) || o.userData.keep) return;
    const key = `${plain(o.material) ? `${vertexToon().uuid}|${part(o)}` : o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o);
  });

  let removed = 0;
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    // Nur Attribute, die alle Teile haben – sonst lässt sich nicht verschmelzen.
    const flat = plain(meshes[0].material);
    const names = flat ? ['position', 'normal', 'color'] : Object.keys(meshes[0].geometry.attributes).filter((n) => meshes.every((m) => m.geometry.attributes[n]));
    const parts = meshes.map((m) => {
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      if (flat) painted(g, m.material.color);
      for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
      g.morphAttributes = {};
      g.clearGroups();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, m.matrixWorld));
      return g;
    });
    const merged = mergeGeometries(parts, false);
    for (const g of parts) g.dispose();
    if (!merged) continue;
    const first = meshes[0];
    const mesh = new THREE.Mesh(merged, flat ? vertexToon() : first.material);
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.name = 'merged';
    for (const m of meshes) {
      m.parent?.remove(m);
      m.geometry.dispose();
    }
    root.add(mesh);
    removed += meshes.length - 1;
  }
  // Leere Gruppen aufräumen.
  const empty = [];
  root.traverse((o) => {
    if (o !== root && o.isGroup && o.children.length === 0) empty.push(o);
  });
  for (const g of empty) g.parent?.remove(g);
  return removed;
}

// Beim Platzwechsel alles freigeben, was nur diese Kulisse benutzt hat:
// Geometrien, Texturen (Schilder, Bodentexturen), Materialien mit Textur und die
// Schattenkarten der Lichter. Die geteilten Toon-Materialien ohne Textur bleiben im Cache.
export function disposeTree(root) {
  root.traverse((o) => {
    if (o.isLight) o.dispose(); // Sonne: Schattenkarte (Farbe + Tiefe) liegt sonst weiter auf der GPU
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (!m.map) continue;
      m.map.dispose();
      m.dispose();
    }
  });
}
