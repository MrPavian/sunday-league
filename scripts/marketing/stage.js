// Bühne: das laufende Spiel (Rasenplatz am Abend) ohne seine eigenen Figuren, dazu das Bild in der inneren Auflösung.
import * as THREE from 'three';
import { patchPixel, posterCamera } from './pipeline.js';

export function stage() {
  const sl = globalThis.__sl;
  if (sl.__stage) sl.scene.remove(sl.__stage);
  const root = (sl.__stage = new THREE.Group());
  sl.scene.add(root);
  for (const c of sl.scene.children) if (c !== root && c === sl.view.root) c.visible = false;
  sl.view.root.visible = false;
  patchPixel(sl.pixel);
  if (!sl.__set) sl.__set = dress(sl.scene.children.find((c) => c.children.length > 40));
  return { ...sl.__set, THREE, sl, root, pixel: sl.pixel, scene: sl.scene, view: sl.view };
}
export function shoot(st, camCfg, { post = {}, sky = null } = {}) {
  const { pixel: px, scene } = st;
  const cam = posterCamera(camCfg, px.width / px.height);
  px.basePost ??= { ...px.postParams };
  px.postParams = { ...px.basePost, fogAmount: 0, ...post };
  px.applyPost();
  px.postMaterial.uniforms.tSky.value = sky ?? (px.__plain ??= plain());
  px.shadowDirty = true;
  px.render(scene, cam);
  const w = px.width, h = px.height, buf = new Uint8Array(w * h * 4);
  px.renderer.readRenderTargetPixels(px.postTarget, 0, 0, w, h, buf);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const img = new ImageData(w, h);
  const lin = px.postTarget.texture.colorSpace !== THREE.SRGBColorSpace;
  for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  st.info = { w, h, lin, cam };
  cv.getContext('2d').putImageData(img, 0, 0);
  return cv;
}
function plain() { const t = new THREE.DataTexture(new Uint8Array([40, 52, 92, 255]), 1, 1); t.needsUpdate = true; return t; }

// Kulisse fürs Bild gestellt: dieselben Bauteile, nur anders angeordnet – das Vereinsheim (mit Bude) dreht die Front zur Kamera,
// die kleine Tribüne macht dafür Platz. Braucht ?nomerge, sonst ist die Kulisse ein einziges Mesh.
function dress(venue) {
  const box = new THREE.Box3(), c = new THREE.Vector3();
  const at = (o) => (box.setFromObject(o).isEmpty() ? null : box.getCenter(c));
  const house = new THREE.Group(), booth = new THREE.Group();
  for (const o of [...venue.children]) {
    if (o.isInstancedMesh) { o.visible = false; continue; } // Zuschauer des Spiels: eigene Menge (cast.js)
    const p = at(o);
    if (!p) continue;
    if (Math.abs(p.x) < 9.6 && p.z < -19.3 && p.z > -26 && box.max.y < 4) o.visible = false; // Tribüne
    else if (p.x > 13.5 && p.x < 26.5 && p.z < -23 && p.z > -30 && box.max.y < 5) house.add(o);
    else if (p.x > 9.6 && p.x < 13.2 && p.z < -24 && p.z > -26.5 && box.max.y < 4) booth.add(o);
    else if (o.children.length === 1 && p.z < -18 && box.max.y < 2) o.visible = false; // Linienrichter
    else if (p.z < -19.5 && p.x < -13 && p.z > -20.5 && box.max.y < 1) o.visible = false; // Hund (steht im Bild vorn)
  }
  for (const [g, x, z] of [[house, -20, 24.5], [booth, -11.5, 25.4]]) {
    for (const o of g.children) { o.position.x += x; o.position.z += z; }
    venue.add(g);
  }
  // Rasen: aus der Ferne sauber gefiltert (Linien ohne Lücken), nah bleibt das Pixelraster.
  const lawn = venue.children.find((o) => o.isMesh && o.material.map && at(o) && box.max.x > 30);
  if (lawn) { const t = lawn.material.map; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 16; t.needsUpdate = true; }
  // Schilder und Banden: Schrift aus der Entfernung lesbar halten
  venue.traverse((o) => { const t = o.isMesh && o !== lawn && o.material.map; if (t && !o.isInstancedMesh) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 16; t.needsUpdate = true; } });
  return { venue, house, booth };
}
