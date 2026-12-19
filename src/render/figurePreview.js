// Vorschau einer Spielerfigur als Bild (Trainer-Editor, ROADMAP Punkt 45): dieselbe Figur wie im Spiel, einmal gezeichnet und als
// Daten-URL zurückgegeben – keine eigene laufende 3D-Szene im Menü. Ein gemeinsamer kleiner Renderer, nur bei Bedarf angelegt.
import * as THREE from 'three';
import { createPlayerModel, disposeKit } from './PlayerModel.js';

let renderer = null;
let failed = false;

export function figurePreviewURL(look, kit, { width = 120, height = 180 } = {}) {
  if (failed || typeof document === 'undefined') return null;
  try {
    renderer ??= new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true });
  } catch {
    failed = true; // kein WebGL: der Editor zeigt dann nur das Porträt
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(1.5, 3, 2.5);
  scene.add(sun);
  const model = createPlayerModel(look, kit, {});
  model.group.rotation.y = -0.35; // leicht schräg, damit man Frisur und Profil sieht
  scene.add(model.group);
  const cam = new THREE.PerspectiveCamera(24, width / height, 0.1, 20);
  cam.position.set(0, 1.05, 5.2);
  cam.lookAt(0, 0.92, 0);
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/png');
  scene.remove(model.group);
  disposeKit(model);
  model.mesh.geometry.dispose();
  return url;
}
