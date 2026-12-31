// Verschiedene Plätze für die Gegner (ROADMAP 73): feste Zuordnung je Verein, freie Spielfläche, gleiche Unterstände.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createRng } from '../src/core/rng.js';
import { LEAGUES } from '../src/career/clubs.js';
import { realClubs } from '../src/career/realleagues.js';
import { GROUNDS, groundLook, GRASSES, MOWS, OWN_GROUND, placeText, SCENES, scenesFor, setOwnGround } from '../src/render/venues/looks.js';
import { venueById } from '../src/render/venues/index.js';
import { surroundings } from '../src/render/venues/scenery.js';
import { buildStands, standDepth } from '../src/render/venues/stands.js';

const canvas = () => ({
  width: 0,
  height: 0,
  getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, fillRect() {}, fillText() {}, strokeRect() {}, beginPath() {}, measureText: () => ({ width: 10 }) }),
});
const was = GROUNDS.on;
beforeEach(() => {
  GROUNDS.on = true;
  vi.stubGlobal('document', { createElement: canvas });
});
afterEach(() => {
  GROUNDS.on = was;
  vi.unstubAllGlobals();
});

const build = (id, look) => {
  const venue = venueById(id), root = new THREE.Group(), pitch = { ...venue.pitch, ...(look && { look }) };
  venue.build(root, pitch, createRng(1), new THREE.Scene());
  root.updateMatrixWorld(true);
  return { root, pitch };
};

describe('Plätze der Gegner', () => {
  it('jeder Verein hat fest seinen Platz, der eigene bleibt wie immer', () => {
    const seen = {};
    for (const level of Object.keys(LEAGUES).map(Number))
      for (const c of realClubs(level)) {
        const look = groundLook(c, c.venue, level);
        expect(look, c.id).toEqual(groundLook({ ...c }, c.venue, level));
        expect(SCENES[c.venue]).toContain(look.scene);
        expect(MOWS).toContain(look.mow);
        expect(GRASSES).toContain(look.gras);
        (seen[c.venue] ??= new Set()).add(look.scene);
        if (level >= 8) expect(['dorf', 'deich', 'schule']).not.toContain(look.scene);
      }
    for (const v of ['rasenplatz', 'sportplatz', 'grossfeld']) expect(seen[v].size, v).toBeGreaterThan(2);
    const [c] = LEAGUES[1].clubs;
    expect(groundLook({ ...c, human: true }, c.venue)).toBe(null);
    expect(groundLook(c, 'stadion')).toBe(null);
    expect(groundLook({ ...c, id: `pokal-kreis-${c.id}` }, c.venue)).toEqual(groundLook(c, c.venue)); // im Pokal derselbe Platz
    GROUNDS.on = false;
    expect(groundLook(c, c.venue)).toBe(null);
  });

  it('Döner spielt im Käfig, die Laterne in der Zechensiedlung', () => {
    const at = (id) => { const c = LEAGUES[1].clubs.find((x) => x.id === id); return groundLook(c, c.venue).scene; };
    expect(at('doener')).toBe('kaefig');
    expect(at('laterne')).toBe('zeche');
  });

  // Maße, Tore und Wände bleiben: Nichts von der neuen Umgebung steht auf dem Feld oder im Auslauf dahinter.
  it('jede Lage hat einen Namen für die Vorschau, der eigene Platz keinen', () => {
    const names = [...new Set(Object.values(SCENES).flat())].map((scene) => placeText({ scene }));
    expect(names.filter((n) => n.includes('undefined'))).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
    expect(placeText(null)).toBe('');
  });

  it('die Umgebung lässt das Spielfeld frei', () => {
    const small = Object.entries(SCENES).filter(([v]) => v !== 'grossfeld'); // gleiche Bauweise wie der Sportplatz, nur größer
    for (const [venue, scenes] of small)
      for (const scene of scenes) {
        const { root, pitch } = build(venue, { name: 'SV Test', scene, mow: 'quer', gras: 'satt' });
        const parts = [];
        root.traverse((o) => o.userData.keep && o.geometry?.attributes.color && !o.parent.userData.staff && parts.push(o));
        if (scene !== 'klinker' && scene !== 'platte') expect(parts.length, `${venue} ${scene}`).toBeGreaterThan(0); // diese beiden Höfe haben nur andere Farben und Böden
        const p = new THREE.Vector3();
        for (const m of parts) {
          const at = m.geometry.attributes.position;
          for (let i = 0; i < at.count; i++) {
            p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld);
            const inside = Math.abs(p.x) < pitch.wallX - 0.05 && Math.abs(p.z) < pitch.halfWidth + 1.5;
            expect(inside && !(venue === 'park' && Math.abs(p.x) > pitch.halfLength + 4), `${venue} ${scene} ${p.x.toFixed(1)} ${p.z.toFixed(1)}`).toBe(false);
          }
        }
      }
  }, 60000);

  it('ohne Gegnerplatz bleibt die Kulisse, wie sie war', () => {
    for (const venue of ['hinterhof', 'parkplatz', 'park', 'ascheplatz', 'rasenplatz']) {
      const parts = [];
      build(venue).root.traverse((o) => o.userData.keep && o.geometry?.attributes.color && !o.parent.userData.staff && parts.push(o));
      expect(parts.length, venue).toBe(0);
    }
  });

  it('eigener Platz: Umgebung und Mähmuster wählbar, abwählbar, ab der Oberliga ohne Dorf, Deich und Schule', () => {
    const on = OWN_GROUND.on, club = { id: 'eigen', name: 'SV Test', human: true, venue: 'rasenplatz' };
    OWN_GROUND.on = true;
    expect(groundLook(club, 'rasenplatz', 2)).toBeNull();
    setOwnGround(club, 'rasenplatz', { scene: 'deich' });
    setOwnGround(club, 'rasenplatz', { mow: 'schach' });
    expect(groundLook(club, 'rasenplatz', 2)).toEqual({ name: 'SV Test', scene: 'deich', mow: 'schach', gras: 'satt' });
    expect(groundLook(club, 'sportplatz', 4)).toBeNull();
    setOwnGround(club, 'grossfeld', { scene: 'schule' });
    expect(groundLook(club, 'grossfeld', 6).scene).toBe('schule');
    expect(groundLook(club, 'grossfeld', 8)).toBeNull();
    expect(scenesFor('grossfeld', 8)).toEqual(['wald', 'werk', 'siedlung']);
    OWN_GROUND.on = false;
    expect(groundLook(club, 'rasenplatz', 2)).toBeNull();
    OWN_GROUND.on = on;
    setOwnGround(club, 'rasenplatz', { scene: null });
    expect(club.ground.rasenplatz).toBeUndefined();
  });

  it('ausgebaute Tribünen: die Umgebung steht dahinter, nicht mittendrin', () => {
    const { pitch } = venueById('grossfeld');
    const points = (g) => {
      const out = [], v = new THREE.Vector3();
      g.updateMatrixWorld(true);
      g.traverse((o) => { const a = o.geometry?.attributes.position; if (a && !o.isInstancedMesh) for (let i = 0; i < a.count; i++) out.push(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).clone()); });
      return out.filter((q) => q.y > 0.5 && Math.abs(q.z) < pitch.halfWidth && Math.abs(q.x) > pitch.halfLength + 4).map((q) => Math.abs(q.x));
    };
    for (const stage of ['stadion', 'arena', 'grossarena']) {
      const stands = new THREE.Group();
      buildStands(stands, pitch, stage);
      const curve = points(stands).reduce((a, b) => Math.max(a, b), 0);
      for (const scene of SCENES.grossfeld) {
        const g = new THREE.Group();
        surroundings(g, pitch, createRng(1), scene, null, standDepth(stage));
        expect(points(g).reduce((a, b) => Math.min(a, b), 99), `${stage} ${scene}`).toBeGreaterThan(curve);
      }
    }
  });
});
