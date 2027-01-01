// Zuschauer 2.0: eine günstige, lebendige Menge statt einzelner Spielerfiguren.
//
// Jeder Zuschauer ist eine Instanz: Körper (Beine, Rumpf, Schal, Kopf, Haare, Mütze)
// in einem InstancedMesh, beide Arme in einem zweiten. Ein gemeinsames Toon-Material,
// ein Atlas von 64 × 64 Pixeln: Je Zuschauer ein 4 × 4-Feld mit seinen Farben (Haut,
// Haare, Oberteil, Hose, Schal, Mütze …). Sitzen und Stehen stecken in derselben
// Geometrie – der Vertex-Shader blendet die passenden Beine ein. Damit kostet die ganze
// Crowd 2 Draw Calls plus 1 für den Schatten, egal wie viele Leute da stehen.
//
// Bewegung: Die Pose entsteht auf der CPU in 10–12 Takten pro Sekunde und nur für die
// gerade aktiven Zuschauer (Budget je Qualitätsstufe); alle anderen stehen still. Auf
// Spielereignisse (Tor, Schuss, Parade, Foul, Karte, Abpfiff) reagiert die Menge
// zeitversetzt und je nach Anhängerschaft.
import * as THREE from 'three';
import { generatePlayer } from '../sim/generator.js';
import { createRng } from '../core/rng.js';
import { pixelTexture, toon } from './materials.js';
import { currentQuality } from './quality.js';
import { DECAL_CODE } from './weather.js';
import { crowdCues, variation } from './reactions.js';
import { BENCH_TOP } from './bench.js';
import { crewsOf } from '../sim/benchcrew.js';
import { coachKit, coachLook, coachOnTouchline } from './coaches.js';
import { AS_CROWD, around, benchCue, coachHabit, coachTemper, WAVE, waveTime } from './edge.js';
import { MOTION } from './player/motion.js';
import { rimKit, rimLook, rimThere, stepRim } from './rim.js';
import { findAnyPlayer } from '../sim/squad.js';
import { minute90 } from '../sim/minute.js';

const ATLAS = 64;
const CELL = 4;
const PER_ROW = ATLAS / CELL;
export const MAX_TILES = 64; // Zuschauer-Paletten; die Felder dahinter gehören dem Betreuerstab auf der Bank (bench.js)
// Farbfeld eines Zuschauers (x, y im 4 × 4-Feld).
const TEX = { skin: [0, 0], hair: [1, 0], top: [2, 0], trim: [3, 0], bottom: [0, 1], shoes: [1, 1], scarf: [2, 1], hat: [3, 1], eye: [0, 2] };
const SIT_DROP = 0.42; // so viel tiefer sitzt der Oberkörper
const SEAT = 0.38; // Sitzfläche über den Fußsohlen (Unterkante der Oberschenkel)
const EDGE = 0.24; // Hüfte so weit hinter der Stufenkante: Die Unterschenkel hängen davor
const STEP_OUT = 0.37; // beim Aufstehen so weit nach vorn, auf die Stufe davor
const SIT_CODE = 4; // iSit: 0 = steht, sonst SIT_CODE + Drehung des Oberkörpers (die Beine bleiben vorn)
const SCARF_CODE = 10; // iSit: steht und hält den Schal hoch (Teil 3 der Geometrie)
const WALK_CODE = -2; // iSit unter 0: geht, WALK_CODE + Schrittwinkel der Beine (rad)

const TOPS = [0x5a6b7d, 0x8c3b3b, 0x3f5e45, 0xc9b27a, 0x2f2f3a, 0x9a6b4f, 0x6b4f8c, 0xd8d0c0, 0x2c4f7a, 0x7a7f86, 0xb5562e, 0x4a4a4a];
const WARM_TOPS = [0xe8e4d8, 0xd9c35a, 0x7fb0d8, 0xe07a5a, 0x9ac27a, 0xf2f2f2];
const BOTTOMS = [0x3b4d6b, 0x2a2a2a, 0x5a5048, 0x6b6b6b, 0x3a4a3a];
const MEDICS = ['arzt', 'physio', 'masseur'];
const MEDIC_TOP = 0x5f6f82;
const HATS = [0x2a2a2a, 0x8c3b3b, 0x2c4f7a, 0x5a5a5a, 0xc9b27a];

// Zuschauer-Platz: ein unsichtbarer Platzhalter, den buildCrowd einsammelt.
// Verbraucht die Zufallszahlen wie früher – der Rest des Spielorts bleibt unverändert.
// depth/rise (nur sitzend): Tiefe der Stufe – gesessen wird an ihrer Vorderkante – und wie tief der Boden davor liegt, auf dem man
// beim Aufspringen steht. Ohne beides sitzt man mitten auf der Fläche und steht dort auf. skew (≥ 1): Blick schräg zur Stufe, 1/cos des
// Winkels – bis zur Kante ist es entsprechend weiter (Kurven).
export function spectatorSlot(rng, { x, z, y = 0, facing = 0, sitting = false, depth = 0, rise = 0, skew = 1 } = {}) {
  const person = generatePlayer(rng, { role: 'fan' });
  const top = rng.pick(TOPS);
  const bottom = rng.pick(BOTTOMS);
  rng.pick(BOTTOMS); // früher: Stutzenfarbe
  const g = new THREE.Group();
  // Sitzend: y ist die Sitzfläche, die Oberschenkel liegen darauf.
  g.userData.crowdSlot = { x, y: sitting ? y - SEAT : y, z, facing, sitting, fwd: depth ? (depth / 2) * skew - EDGE : 0, out: STEP_OUT * skew, rise, look: person.look, top, bottom };
  return g;
}

// Weitere Plätze auf einer Tribüne oder am Zaun – mit eigenem Zufall, damit der
// Spielort sonst genauso aussieht wie vorher.
export function crowdRow(seed, { x0, x1, z, y = 0, n, sitting = false, facing = 0, jitter = 0.25, dz = 0, depth = 0, rise = 0, skew = 1 }) {
  const rng = createRng(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n + rng.range(-jitter, jitter);
    out.push(spectatorSlot(rng, { x, z: z + rng.range(-dz, dz), y, facing: facing + rng.range(-0.25, 0.25), sitting, depth, rise, skew }));
  }
  return out;
}

const hash = (a, b = 0) => {
  let h = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 2246822519);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

// --- Geometrie ------------------------------------------------------------------------
// Teile: part 0 = immer, 1 = nur stehend, 2 = nur sitzend, 3 = Schal über dem Kopf, 4 = Unterschenkel der schlanken Figur, die beim Stehen
// frei sind und den Schal zeigen (so kostet er in der vollen Hütte kein Dreieck). UV zeigt auf ein Texel des
// ersten Farbfelds; der Shader verschiebt je Instanz auf ihr eigenes Feld.
function texUV(name) {
  const [cx, cy] = TEX[name];
  return [(cx + 0.5) / ATLAS, 1 - (cy + 0.5) / ATLAS];
}
// hide: Seiten, die in einem anderen Teil stecken, am Boden liegen oder nur von unten zu sehen wären (r l o u v h = rechts, links, oben, unten, vorn, hinten) – sie
// kosten nur Dreiecke, rund ein Drittel je Person.
const SIDES = 'rlouvh'; // Reihenfolge der Seiten in BoxGeometry
function assemble(parts) {
  const pos = [];
  const nor = [];
  const uv = [];
  const part = [];
  for (const [w, h, d, x, y, z, tex, p = 0, hide = '', taper = 1] of parts) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    if (taper !== 1) {
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) if (a.getY(i) < 0) a.setX(i, a.getX(i) * taper);
      g.computeVertexNormals();
    }
    g.translate(x, y, z);
    const t = texUV(tex);
    for (let i = 0; i < g.attributes.position.count; i++) {
      if (hide.includes(SIDES[Math.floor(i / 6)])) continue;
      pos.push(...g.attributes.position.array.subarray(i * 3, i * 3 + 3));
      nor.push(...g.attributes.normal.array.subarray(i * 3, i * 3 + 3));
      uv.push(...t);
      part.push(p);
    }
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return geo;
}

// Schlanke Variante für die vollen Ränge (Stadion, Tribünenplatz): flache Teile statt Quader – 16 statt rund 200 Dreiecke
// je Person, sonst würde eine volle Hütte das Dreiecksbudget sprengen. Gleiche Maße, Palette und Haltungen wie oben.
function assemblePlanes(parts) {
  const pos = [];
  const nor = [];
  const uv = [];
  const part = [];
  for (const [w, h, x, y, tex, p = 0, z = 0, lying = false] of parts) {
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
    if (lying) g.rotateX(-Math.PI / 2);
    g.translate(x, y, z);
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    const t = texUV(tex);
    for (let i = 0; i < g.attributes.position.count; i++) {
      uv.push(...t);
      part.push(p);
    }
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return geo;
}
// Rumpf, Kopf, Haare (immer), Beine stehend, Oberschenkel (liegend) und Unterschenkel sitzend – 6 Flächen; Arm: eine Fläche.
// Ohne Oberschenkel hingen die Unterschenkel von schräg vorn gesehen seitlich verschoben unter dem Rumpf.
const SHIN = { w: 0.3, h: 0.5, y: 0.27 };
const bodyGeometryLite = () => assemblePlanes([[0.4, 0.52, 0, 1.18, 'top'], [0.24, 0.26, 0, 1.62, 'skin'], [0.26, 0.1, 0, 1.78, 'hair'], [0.26, 0.78, 0, 0.45, 'bottom', 1], [0.3, 0.36, 0, 0.52, 'bottom', 2, 0.16, true], [SHIN.w, SHIN.h, 0, SHIN.y, 'bottom', 4, 0.34]]);
const armGeometryLite = () => assemblePlanes([[0.11, 0.46, 0, -0.22, 'top']]);

// Körper: Füße bei y = 0, Blick nach +z. Maße wie ein Spieler von der Stange – bewusst schlicht.
// scarves: mit dem Schal zum Hochhalten – das tun nur Zuschauer, nicht die Leute am Spielfeldrand.
function bodyGeometry(scarves = true) {
  return assemble([
    // stehend: Beine und Schuhe
    [0.13, 0.78, 0.14, -0.08, 0.45, 0, 'bottom', 1, 'ou'], [0.13, 0.78, 0.14, 0.08, 0.45, 0, 'bottom', 1, 'ou'],
    [0.14, 0.07, 0.2, -0.08, 0.035, 0.03, 'shoes', 1, 'u'], [0.14, 0.07, 0.2, 0.08, 0.035, 0.03, 'shoes', 1, 'u'],
    // sitzend: Oberschenkel nach vorn, Unterschenkel runter
    [0.13, 0.14, 0.475, -0.08, 0.45, 0.1875, 'bottom', 2, 'hu'], [0.13, 0.14, 0.475, 0.08, 0.45, 0.1875, 'bottom', 2, 'hu'],
    [0.12, 0.42, 0.13, -0.08, 0.23, 0.36, 'bottom', 2, 'ou'], [0.12, 0.42, 0.13, 0.08, 0.23, 0.36, 'bottom', 2, 'ou'],
    [0.13, 0.07, 0.19, -0.08, 0.035, 0.4, 'shoes', 2, 'u'], [0.13, 0.07, 0.19, 0.08, 0.035, 0.4, 'shoes', 2, 'u'],
    // immer: Hüfte, Rumpf (oben breiter), Reißverschluss/Kapuzenkante, Schal, Kopf, Haare, Mütze, Augen
    [0.32, 0.14, 0.2, 0, 0.86, 0, 'bottom', 0, 'ou'],
    [0.44, 0.52, 0.25, 0, 1.18, 0, 'top', 0, 'u', 0.84],
    [0.05, 0.4, 0.02, 0, 1.16, 0.13, 'trim', 0, 'rlouh'],
    [0.28, 0.08, 0.27, 0, 1.45, 0, 'scarf', 0, 'u'],
    [0.24, 0.26, 0.24, 0, 1.62, 0, 'skin', 0, 'ou'],
    [0.26, 0.07, 0.26, 0, 1.765, 0, 'hair', 0, 'ou'], [0.26, 0.14, 0.05, 0, 1.68, -0.115, 'hair', 0, 'ouv'],
    [0.27, 0.07, 0.27, 0, 1.815, -0.005, 'hat', 0, 'u'],
    [0.04, 0.04, 0.01, -0.055, 1.64, 0.121, 'eye', 0, 'rlouh'], [0.04, 0.04, 0.01, 0.055, 1.64, 0.121, 'eye', 0, 'rlouh'],
    ...(MOTION.edge && scarves ? [[0.8, 0.13, 0.03, 0, 1.92, 0.06, 'scarf', 3, 'rlou']] : []),
  ]);
}
// Arm: Drehpunkt an der Schulter, hängt nach unten.
function armGeometry() {
  return assemble([[0.11, 0.46, 0.12, 0, -0.22, 0, 'top', 0, 'u'], [0.09, 0.09, 0.1, 0, -0.49, 0, 'skin', 0, 'o']]);
}

// Ein Material für alles: Toon mit Atlas; der Shader verschiebt die UV je Instanz und
// blendet stehende/sitzende Beine ein. Dieselbe Änderung am Tiefenmaterial (Schatten).
function patch(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute vec2 iTile;\nattribute float iSit;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float scarfUp = step(9.0, iSit);
      float sits = step(1.0, iSit) * (1.0 - scarfUp);
      if (aPart > 3.5 && scarfUp > 0.5) transformed = vec3(transformed.x * ${(0.8 / SHIN.w).toFixed(3)}, 1.92 + (transformed.y - ${SHIN.y.toFixed(3)}) * ${(0.13 / SHIN.h).toFixed(3)}, 0.06);
      float keep = aPart < 0.5 ? 1.0 : (aPart < 1.5 ? 1.0 - sits : (aPart < 2.5 ? sits : (aPart < 3.5 ? scarfUp : max(sits, scarfUp))));
      if (iSit < 0.0 && aPart > 0.5 && aPart < 1.5) {
        float swing = (iSit - (${WALK_CODE.toFixed(1)})) * sign(position.x);
        transformed.yz = vec2(0.84 + cos(swing) * (transformed.y - 0.84) - sin(swing) * transformed.z, sin(swing) * (transformed.y - 0.84) + cos(swing) * transformed.z);
      }
      transformed *= keep;
      if (aPart < 0.5) transformed.y -= ${SIT_DROP.toFixed(2)} * sits;
      if (sits > 0.5 && aPart > 1.5) {
        float back = iSit - ${SIT_CODE.toFixed(1)};
        transformed.xz = vec2(cos(back) * transformed.x - sin(back) * transformed.z, sin(back) * transformed.x + cos(back) * transformed.z);
      }`)
    .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv += iTile;\nif (aPart > 3.5 && iSit > 9.0) vMapUv.x += ${((TEX.scarf[0] - TEX.bottom[0]) / ATLAS).toFixed(5)};\n#endif`);
}

// --- Aufbau ---------------------------------------------------------------------------
// Sammelt alle Platzhalter unter root ein und baut daraus die Menge.
// Volle Hütte: Stadion und Tribünenplatz des überregionalen Pokals zeigen mehr als MAX_TILES Leute (schlanke Figuren,
// siehe oben). Die Menge bleibt eine instanzierte Gruppe (2 Draw Calls, Betreuer und Leute am Rand eine zweite); Leute ab MAX_TILES teilen sich die Farbpaletten der ersten.
export const CROWD_CAP = { stadion: 1100, grossfeld_tribuene: 520 };
// seats: Plätze des Betreuerstabs (bench.js). Er zählt nicht als Zuschauer und ist immer da.
export function buildCrowd(root, venueId = '', cap = undefined, seats = []) {
  const slots = [];
  root.traverse((o) => o.userData.crowdSlot && slots.push(o));
  for (const o of slots) o.parent.remove(o);
  // Bude (lawn.js): Wo man sich anstellt, und der Rauch über dem Grill.
  let booth = null;
  root.traverse((o) => {
    if (o.userData.boothSpot) booth = { ...o.userData.boothSpot, smoke: booth?.smoke ?? null };
    if (o.userData.boothSmoke) booth = { ...(booth ?? {}), smoke: o };
  });
  const seed = [...venueId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  // Wer einem früheren Platz zu nahe kommt, fällt weg (Tribünenreihen über alten Plätzen).
  const kept = [];
  for (const o of slots) {
    const s = o.userData.crowdSlot;
    if (kept.some((k) => Math.hypot(k.x - s.x, k.z - s.z) < 0.5 && Math.abs(k.y - s.y) < 0.3)) continue;
    kept.push(s);
  }
  const lite = cap != null || venueId in CROWD_CAP; // volle Hütte: schlanke Figuren
  const crowd = new Crowd(root, kept.slice(0, cap ?? CROWD_CAP[venueId] ?? MAX_TILES).map((s, i) => ({ ...s, i, seed })), venueId, lite, seats.map((s, i) => ({ ...crewSlot(s), i: 5000 + i, seed })));
  if (booth?.x != null) crowd.setBooth(booth);
  return crowd;
}

// Platz am Rand: Sitzende mit den Sohlen fast am Boden, beim Aufspringen stehen sie vor der Bank auf dem Rasen.
const crewSlot = (s) => ({ ...s, y: s.sitting ? BENCH_TOP - 0.03 - SEAT : 0, fwd: 0, out: STEP_OUT, rise: s.sitting ? BENCH_TOP - 0.03 : 0 });
// Aussehen ohne eigene Vorgabe: fest aus Name oder Aufgabe.
const crewLook = (match, team, p) => coachLook({ seed: [...(p.name ?? `${match.seed ?? 1}${p.role}`)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) }, team);

// Gang zur Bude: hin (Schritttempo), anstehen, mit Bier oder Wurst zurück.
export const BOOTH_WALK = 1.3; // m/s
export const BOOTH_WAIT = 4; // s an der Theke
export const BOOTH_MAX = 2; // höchstens so viele gleichzeitig unterwegs
export const boothTrip = (dist) => 2 * (dist / BOOTH_WALK) + BOOTH_WAIT;

// rise: bei einer Chance aufstehen und die Arme recken; shift: Gewicht von einem Bein aufs andere;
// follow: dem Ball mit dem Kopf folgen.
const TYPE = { idle: 0, clap: 1, cheer: 2, wave: 3, lean: 4, point: 5, head: 6, look: 7, booth: 8, rise: 9, shift: 10, follow: 11, sad: 12, scarf: 13, ola: 14, folded: 15, protest: 16, photo: 17, film: 18, mic: 19, talk: 20, hand: 21, help: 22, carry: 23 };
const RIM_ACT = { wacht: TYPE.folded, film: TYPE.film, foto: TYPE.photo, spricht: TYPE.mic, redet: TYPE.talk, reicht: TYPE.hand, hilft: TYPE.help, traegt: TYPE.carry }; // rim.js act
const STRIDE = 0.55; // Ausschlag der Beine beim Gehen (rad), Spielwert
const KIND = { clap: TYPE.clap, cheer: TYPE.cheer, lean: TYPE.lean, head: TYPE.head, point: TYPE.point, rise: TYPE.rise };
const YAW_MAX = 0.8; // so weit dreht sich ein Zuschauer zum Ball (Bogenmaß)
const SCARF = { start: 0.6, win: 0.5, time: 7 }; // Schals hoch: Anteil der Schalträger zum Anpfiff und nach dem Sieg, Dauer (s); Spielwerte
const SAD = { goal: 0.6, end: 0.6 }; // so viele Anhänger lassen nach dem Gegentor und der Niederlage den Kopf hängen; Spielwerte
const OLA = WAVE.width / WAVE.speed; // so lange steht jeder in der Welle (s)
const PACE = 1.1; // Trainer geht auf und ab (m/s)
const EDGE_ON = 1; // weiter dreht sich eine schlanke (flache) Figur nicht von der Kamera weg (rad), sonst sähe man nur ihre Kante
const YAW_EASE = 0.3; // Anteil der Restdrehung je Takt
// Blickrichtung einer schlanken Figur, die unterwegs ist: nie quer zur Kamera (wie EDGE_ON, etwas früher).
const AWAY = 0.7, offEdge = (f) => (Math.abs(Math.sin(f)) <= Math.sin(AWAY) ? f : Math.sign(Math.sin(f)) * (Math.cos(f) >= 0 ? AWAY : Math.PI - AWAY));

export class Crowd {
  constructor(root, slots, venueId, lite = venueId in CROWD_CAP, crew = []) {
    this.venueId = venueId;
    this.indoor = venueId === 'halle';
    // Reihenfolge nach festem Zufallsrang: Bei wenig Publikum bleiben die ersten stehen.
    // Davor der Betreuerstab (crew): Er bleibt immer stehen.
    this.slots = [...crew, ...slots.map((s) => ({ ...s, rank: hash(s.seed, s.i) })).sort((a, b) => a.rank - b.rank)];
    const n = this.slots.length;
    this.n = n;
    this.crew = crew.length;
    this.stay = 1; // Anteil, der nach der Pause noch da ist (Preisprotest)
    this.cueState = {}; // letzter Schuss für die Reaktionen (reactions.js crowdCues)
    this.stats = { people: n - this.crew, shown: 0, active: 0, calls: 0 };
    if (!n) return;

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = ATLAS;
    this.ctx = this.canvas.getContext('2d');
    this.texture = pixelTexture(this.canvas);
    this.material = toon(0xffffff, { map: this.texture });
    this.material.onBeforeCompile = patch;
    this.material.customProgramCacheKey = () => 'crowd';
    // Kennung im Alphakanal (wie Boden-Decals): Wetter wirkt global über Licht und Dunst,
    // aber Schneedecke und Nässeglanz des Post-Shaders bleiben von den Leuten fern.
    this.material.blending = THREE.NoBlending;
    this.material.opacity = DECAL_CODE;
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = patch;
    depth.customProgramCacheKey = () => 'crowd-depth';

    this.lite = lite;
    if (lite) this.material.side = THREE.DoubleSide; // flache Teile: auch von hinten sichtbar (Ränge gegenüber der Kamera)
    this.tile = new Float32Array(n * 2);
    this.armTile = new Float32Array(n * 4);
    this.sit = new Float32Array(n);
    this.armSit = new Float32Array(n * 2); // bleibt 0: Arme senkt die CPU beim Sitzen ab
    this.bodyAt = new Float32Array(n * 16);
    this.armsAt = new Float32Array(n * 32);
    // Eine Gruppe zeigt die Figuren von a bis b aus den gemeinsamen Listen oben (Körper und Arme, 2 Draw Calls).
    const group = (a, b, flat) => {
      const part = (geometry, k, tile, sit, at) => {
        const cut = (list, size) => new THREE.InstancedBufferAttribute(list.subarray(a * k * size, b * k * size), size);
        geometry.setAttribute('iTile', cut(tile, 2));
        geometry.setAttribute('iSit', cut(sit, 1));
        const m = new THREE.InstancedMesh(geometry, this.material, 0);
        m.instanceMatrix = cut(at, 16).setUsage(THREE.DynamicDrawUsage);
        m.count = (b - a) * k;
        m.frustumCulled = false;
        m.userData.crowd = true;
        m.userData.people = k > 1 ? 0 : b - a;
        m.castShadow = false; // Schatten der Arme sähe man nicht – spart einen Durchgang
        root.add(m);
        return m;
      };
      const body = part(flat ? bodyGeometryLite() : bodyGeometry(!lite), 1, this.tile, this.sit, this.bodyAt);
      const arms = part(flat ? armGeometryLite() : armGeometry(), 2, this.armTile, this.armSit, this.armsAt);
      body.customDepthMaterial = depth;
      return { body, arms };
    };
    // Volle Hütte: Betreuer und Leute am Spielfeldrand sind nah und laufen quer zur Kamera. Als flache Figuren wären sie dann nur ein
    // Strich, deshalb haben sie eine eigene Gruppe mit richtigen Körpern.
    this.near = lite && this.crew ? group(0, this.crew, false) : null;
    this.from = this.near ? this.crew : 0;
    Object.assign(this, group(this.from, n, lite));
    this.body.castShadow = !lite; // die volle Hütte wirft keine Einzelschatten (Dreiecksbudget)
    this.stats.calls = this.near ? 4 : 2;

    // Zustand je Zuschauer (Typed Arrays, keine Objekte pro Bild).
    this.type = new Uint8Array(n);
    this.until = new Float32Array(n);
    this.delay = new Float32Array(n);
    this.phase = new Float32Array(n);
    this.speed = new Float32Array(n);
    this.fan = new Int8Array(n); // 0 Heim, 1 Gast, -1 neutral
    this.scale = new Float32Array(n);
    this.yaw = new Float32Array(n); // Kopf-/Körperdrehung zum Ball, weich nachgeführt
    this.dirty = new Uint8Array(n);
    this.scarf = new Uint8Array(n); // trägt einen Vereinsschal
    this.pace = new Float32Array(this.crew); // Trainer am Rand: so weit steht er gerade seitlich (m)
    this.calm = new Float32Array(this.crew); // … und so lange gilt seine letzte Bewegung aus der Ruhe
    this.active = new Uint8Array(n);
    this.rim = this.slots.slice(0, this.crew).filter((s) => s.rim); // Leute am Spielfeldrand (rim.js), hinter dem Betreuerstab
    this.rimAt = this.rim.length ? this.slots.indexOf(this.rim[0]) : 0;
    this.slots.forEach((s, i) => {
      const r = hash(s.seed, s.i + 101);
      // Anhänger: links eher Heim, rechts gemischt – eine grobe Fankurve, kein Stadion.
      const home = s.x < 0 ? 0.7 : 0.45;
      const j = i - this.crew;
      this.fan[i] = j >= MAX_TILES ? this.fan[this.crew + (j % MAX_TILES)] : r < home ? 0 : r < home + 0.3 ? 1 : -1; // wer eine Palette teilt, trägt dieselben Vereinsfarben
      this.phase[i] = hash(s.seed, s.i + 7) * 6.28;
      this.speed[i] = 0.8 + hash(s.seed, s.i + 13) * 0.5;
      this.scale[i] = s.look?.height ?? 1;
      const t = j < 0 ? MAX_TILES + i : j % MAX_TILES;
      const tx = ((t % PER_ROW) * CELL) / ATLAS;
      const ty = -(Math.floor(t / PER_ROW) * CELL) / ATLAS;
      this.tile.set([tx, ty], i * 2);
      this.armTile.set([tx, ty, tx, ty], i * 4);
      this.dirty[i] = 1;
    });
    this.time = 0;
    this.acc = 0;
    this.m = new THREE.Matrix4();
    this.m2 = new THREE.Matrix4();
    this.q = new THREE.Quaternion();
    this.e = new THREE.Euler();
    this.v = new THREE.Vector3();
    this.s = new THREE.Vector3();
    this.paint({ home: 0xc0392b, away: 0x2c4f8a, weather: null });
    this.setShown(n - this.crew);
    for (let i = 0; i < n; i++) this.pose(i);
    this.commit();
  }

  // Farben malen: Haut/Haare aus dem Generator, Kleidung nach Wetter, Schal/Mütze nach Verein.
  paint({ home, away, weather }) {
    const ctx = this.ctx;
    const cold = !this.indoor && (weather === 'snow' || weather === 'frost' || weather === 'rain' || weather === 'fog');
    const hot = !this.indoor && weather === 'hitze';
    this.slots.forEach((s, i) => {
      const j = i - this.crew;
      if (j >= MAX_TILES) return;
      const r = (k) => hash(s.seed, s.i * 17 + k);
      const t = j < 0 ? MAX_TILES + i : j;
      const ox = (t % PER_ROW) * CELL;
      const oy = Math.floor(t / PER_ROW) * CELL;
      const look = s.look ?? {};
      const hair = look.bald ? look.skin : look.hair;
      const kit = j < 0 && !s.rim ? coachKit((this.fan[i] === 0 ? home : away) ?? undefined) : null; // Betreuer: Trainingsanzug in der Trikotfarbe
      const job = s.rim ? rimKit(s.rim, home ?? undefined) : null;
      const medic = MEDICS.includes(s.person?.role); // dunkle Jacke, Kragen und Reißverschluss in der Vereinsfarbe
      const top = kit ? (medic ? MEDIC_TOP : kit.shirt) : hot ? WARM_TOPS[Math.floor(r(1) * WARM_TOPS.length)] : s.top ?? 0;
      const fan = this.fan[i];
      const club = fan === 0 ? home : fan === 1 ? away : null;
      // Schal nur bei Fans (und nicht bei Hitze), sonst verschwindet er im Oberteil.
      const scarf = kit ? kit.shirt : club != null && !hot && r(2) < 0.7 ? club : top;
      if (!kit) this.scarf[i] = scarf !== top ? 1 : 0;
      const hatOn = cold ? r(3) < 0.55 : !this.indoor && r(3) < 0.12;
      const hat = hatOn ? (club != null && r(4) < 0.4 ? club : HATS[Math.floor(r(5) * HATS.length)]) : hair;
      const trim = kit ? (medic ? kit.shirt : kit.shorts) : cold && r(6) < 0.5 ? 0x1c1c1c : top; // Jacke mit Reißverschluss
      const put = ([x, y], hex) => {
        ctx.fillStyle = `#${hex.toString(16).padStart(6, '0')}`;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      };
      put(TEX.skin, look.skin ?? 0xe0b090);
      put(TEX.hair, hair ?? 0x3a2a1a);
      put(TEX.top, job?.top ?? top);
      put(TEX.trim, job?.trim ?? trim);
      put(TEX.bottom, (job ?? s).bottom ?? kit?.shorts);
      put(TEX.shoes, 0x2a2a2a);
      put(TEX.scarf, job?.scarf ?? scarf);
      put(TEX.hat, (job ? job.hat ?? hair : hat) ?? 0x3a2a1a);
      put(TEX.eye, 0x1a1716);
    });
    for (let i = this.crew + MAX_TILES; i < this.n; i++) this.scarf[i] = this.scarf[this.crew + ((i - this.crew) % MAX_TILES)];
    this.texture.needsUpdate = true;
  }

  // Spielbeginn: Besucherzahl, Vereinsfarben, Wetter. Nur Darstellung.
  setMatch(match) {
    if (!this.n) return;
    this.match = match;
    this.left = false;
    this.home = match.homeTeam ?? 0;
    this.seatCrew(match);
    this.paint({ home: match.teams[this.home].kit.shirt, away: match.teams[1 - this.home].kit.shirt, weather: match.weather ?? ((match.pitch?.heat ?? 1) > 1 ? 'hitze' : null) });
    const q = currentQuality();
    this.budget = q.crowdActive ?? 0.3;
    this.hz = q.crowdHz ?? 12;
    // Auf Handys (volle Figuren) ersetzen die Leute am Spielfeldrand ebenso viele Zuschauer: gleich viele Dreiecke wie vorher.
    const swap = !this.lite && (q.spectators ?? 1) < 1 ? this.rim.length : 0;
    const guests = Math.round(Math.min(this.n - this.crew, Math.max(2, match.crowd ?? this.n)) * (q.spectators ?? 1));
    this.setShown(swap ? Math.max(2, guests - swap) : guests);
    this.type.fill(TYPE.idle);
    this.until.fill(0);
    this.delay.fill(0);
    this.dirty.fill(1);
    this.wave = null;
    this.waved = false;
    if (MOTION.edge) this.react((i) => i >= this.crew && this.scarf[i], TYPE.scarf, this.lite ? SCARF.start : SCARF.start / 4, SCARF.time); // auf dem Dorfplatz nur einzelne
  }

  // Betreuerstab: Jeder bekommt der Reihe nach einen Platz (sim/benchcrew.js), leere Plätze bleiben unsichtbar.
  seatCrew(match) {
    const crews = crewsOf(match).map((l) => [...l]);
    for (let i = 0; i < this.crew; i++) {
      const s = this.slots[i];
      const p = s.rim ? rimThere(s, match) && { role: s.rim, look: rimLook(s.rim, coachLook({ seed: match.seed }, i)) } : s.coach ? { role: 'trainer', look: coachLook(match, s.team) } : crews[s.team]?.shift();
      s.at = null; // unterwegs (rim.js)
      s.person = p || null;
      s.look = p ? p.look ?? crewLook(match, s.team, p) : null;
      this.scale[i] = p ? s.look.height ?? 1 : 0;
      this.fan[i] = s.rim ? -1 : s.team === this.home ? 0 : 1;
    }
  }

  // Der Spielertrainer steht nur draußen, solange er nicht mitspielt (coaches.js).
  coachesOut() {
    for (let i = 0; i < this.crew; i++) {
      const s = this.slots[i];
      if (!s.coach || !this.match?.playerCoach) continue;
      const sc = coachOnTouchline(this.match, s.team) ? s.look.height ?? 1 : 0;
      if (sc !== this.scale[i]) (this.scale[i] = sc), (this.dirty[i] = 1);
    }
  }

  setBooth(booth) {
    this.booth = booth;
    this.tripStart = new Float32Array(this.n);
    this.nextTrip = 3; // erste Runde kurz nach Anpfiff
    this.trips = 0;
  }

  // Wo steht/geht Zuschauer i auf dem Weg zur Bude? null, wenn er nicht unterwegs ist.
  boothPose(i, t) {
    const b = this.booth;
    if (!b || this.type[i] !== TYPE.booth || this.until[i] <= t) return null;
    const s = this.slots[i];
    // Jeder stellt sich etwas versetzt an, damit zwei nicht ineinander stehen.
    const qx = b.x + (hash(s.seed, s.i + 41) - 0.5) * 1.6;
    const qz = b.z + hash(s.seed, s.i + 43) * 0.5;
    const d = Math.hypot(qx - s.x, qz - s.z);
    const walk = d / BOOTH_WALK;
    const u = t - this.tripStart[i];
    let x;
    let z;
    let facing;
    let phase;
    if (u < walk) {
      const k = u / walk;
      x = s.x + (qx - s.x) * k;
      z = s.z + (qz - s.z) * k;
      facing = Math.atan2(qx - s.x, qz - s.z);
      phase = 'hin';
    } else if (u < walk + BOOTH_WAIT) {
      x = qx;
      z = qz;
      facing = Math.PI; // zur Theke (Bude steht hinter ihm, Richtung -z)
      phase = 'warten';
    } else {
      const k = Math.min(1, (u - walk - BOOTH_WAIT) / walk);
      x = qx + (s.x - qx) * k;
      z = qz + (s.z - qz) * k;
      facing = Math.atan2(s.x - qx, s.z - qz);
      phase = 'zurueck';
    }
    return { x, z, facing, phase, u };
  }

  // Ab und zu macht sich einer der Stehenden auf den Weg zur Bude (nie mehr als BOOTH_MAX).
  startTrips(t) {
    if (!this.booth || t < this.nextTrip) return;
    this.nextTrip = t + 5 + hash(this.trips, 77) * 9;
    let going = 0;
    for (let i = 0; i < this.shown; i++) if (this.type[i] === TYPE.booth && this.until[i] > t) going++;
    if (going >= BOOTH_MAX) return;
    const stand = [];
    for (let i = this.crew; i < this.shown; i++) if (!this.slots[i].sitting && !this.slots[i].vendor && this.until[i] <= t) stand.push(i);
    if (!stand.length) return;
    const i = stand[Math.floor(hash(this.trips, 91) * stand.length)];
    this.trips++;
    const s = this.slots[i];
    const d = Math.hypot(this.booth.x - s.x, this.booth.z - s.z);
    this.type[i] = TYPE.booth;
    this.delay[i] = 0;
    this.tripStart[i] = t;
    this.until[i] = t + boothTrip(d + 0.8);
  }

  setShown(k) {
    this.shown = this.crew + Math.max(0, Math.min(this.n - this.crew, k)); // k: Zuschauer, der Betreuerstab kommt dazu
    this.body.count = this.shown - this.from;
    this.arms.count = this.body.count * 2;
    this.stats.shown = this.shown - this.crew;
  }

  // Reaktion für einen Anteil der Zuschauer, zeitversetzt von der Mitte nach außen.
  react(filter, type, share, dur) {
    for (let i = 0; i < this.shown; i++) {
      if (this.slots[i].rim || !filter(i) || hash(this.slots[i].seed, i + this.time * 997) > share) continue; // Wer am Rand arbeitet, jubelt nicht mit
      if (this.type[i] === TYPE.booth && this.until[i] > this.time) continue; // läuft gerade zur Bude
      this.type[i] = type;
      this.delay[i] = Math.abs(this.slots[i].x) * 0.035 + hash(i, this.time * 31) * 0.25; // Welle, leicht chaotisch
      this.until[i] = this.time + this.delay[i] + dur * (0.7 + hash(i, 5) * 0.6);
      this.phase[i] = hash(i, 9) * 6.28;
    }
  }

  // Die Bank springt auf, reklamiert, sinkt zusammen (edge.js benchCue).
  benchReact(match, e) {
    const teamOf = (id) => findAnyPlayer(match, id)?.team;
    if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) this.shotTeam = teamOf(e.playerId);
    for (const team of [0, 1]) {
      const c = benchCue(team, e, teamOf, match.coachHeat ?? 0, this.shotTeam ?? null);
      if (c) this.react((i) => i < this.crew && this.slots[i].team === team && this.slots[i].person, TYPE[c.kind], c.share, c.dur);
    }
  }

  handleEvents(match) {
    if (!this.n) return;
    const edge = MOTION.edge, fans = (i) => !edge || i >= this.crew;
    for (const e of match.events) {
      if (edge && this.crew) this.benchReact(match, e);
      if (e.type === 'goal' || e.type === 'end') this.wave = null;
      if (e.type === 'end') {
        const [a, b] = match.score;
        const win = a === b ? -1 : (a > b ? 0 : 1) === this.home ? 0 : 1;
        if (win < 0) this.react(() => true, TYPE.clap, 0.5, 4);
        else {
          this.react((i) => this.fan[i] === win, TYPE.cheer, edge ? 1 : 0.85, 5);
          this.react((i) => this.fan[i] !== win, TYPE.clap, 0.25, 3);
          if (edge) this.react((i) => fans(i) && this.fan[i] === 1 - win, TYPE.sad, SAD.end, 8);
          if (edge) this.react((i) => fans(i) && this.fan[i] === win && this.scarf[i], TYPE.scarf, SCARF.win, 8);
        }
        continue;
      }
      for (const c of crowdCues(this.cueState, match, e)) {
        // Anhänger einer Mannschaft: fan 0 = Heim, 1 = Gast (je nach homeTeam), -1 neutral.
        const side = typeof c.who === 'number' ? (c.who === this.home ? 0 : 1) : c.who === 'neutral' ? -1 : null;
        const sad = edge && e.type === 'goal' && c.kind === 'head'; // Gegentor: Hände an den Kopf, dann sinken die Schultern
        const rise = c.kind === 'rise'; // Chance: die Bank springt mit auf
        this.react((i) => (fans(i) || rise) && (side === null || this.fan[i] === side), sad ? TYPE.sad : KIND[c.kind], sad ? SAD.goal : c.share, sad ? 7 : c.dur);
      }
    }
  }

  // Im Takt von 10–12 Hz: Umgebungsbewegung verteilen und die aktiven Posen setzen.
  update(dt) {
    if (!this.n) return;
    this.time += dt;
    this.acc += dt;
    if (this.rim.length && this.match) this.rimMove(dt);
    if (this.stay < 1 && !this.left && this.match?.half === 2 && this.match.phase !== 'halftime') this.setShown(Math.round((this.shown - this.crew) * this.stay)), (this.left = true); // Preisprotest: Sie gehen in der Pause
    const step = 1 / (this.hz ?? 12);
    if (this.acc < step) return;
    this.acc = 0;
    const t = this.time;
    this.startTrips(t);
    this.coachesOut();
    if (MOTION.edge) this.coachesMove(t), this.waveStep(t);
    const smoke = this.booth?.smoke;
    if (smoke) smoke.children.forEach((c, k) => {
      const f = (t * 0.35 + k / smoke.children.length) % 1;
      c.position.set(Math.sin(f * 6 + k) * 0.12, f * 1.8, 0);
      c.scale.setScalar(0.6 + f * 1.4);
      c.visible = f < 0.9;
    });
    // Umgebung: ab und zu klatscht jemand, winkt, lehnt sich vor oder schaut sich um –
    // nie mehr als das Budget gleichzeitig.
    let busy = 0;
    for (let i = 0; i < this.shown; i++) if (this.until[i] > t) busy++;
    const cap = Math.floor(this.shown * (this.budget ?? 0.3));
    for (let k = 0; k < 2 && busy < cap; k++) {
      const i = Math.floor(hash(Math.floor(t * 3), k * 7919) * this.shown);
      if (this.until[i] > t || this.slots[i].rim) continue;
      const r = hash(i, Math.floor(t));
      // Meist wippt jemand von einem Bein aufs andere oder schaut dem Ball nach; seltener klatscht, winkt oder lehnt einer.
      this.type[i] = r < 0.3 ? TYPE.follow : r < 0.55 ? TYPE.shift : r < 0.7 ? TYPE.look : r < 0.82 ? TYPE.clap : r < 0.92 ? TYPE.lean : TYPE.wave;
      this.delay[i] = 0;
      this.until[i] = t + 1.2 + r * 2.5 + (this.type[i] === TYPE.shift || this.type[i] === TYPE.follow ? 2 : 0);
      busy++;
    }
    let active = 0;
    for (let i = 0; i < this.shown; i++) {
      const on = this.until[i] > t;
      if (!on && !this.dirty[i]) continue; // Stillstehende nicht anfassen
      if (!on && this.type[i] !== TYPE.idle) this.type[i] = TYPE.idle;
      this.pose(i);
      this.dirty[i] = on || Math.abs(this.yaw[i]) > 0.01 ? 1 : 0; // nach dem Ende, bis die Drehung zurück ist, einmal in die Ruhepose
      if (on) active++;
    }
    this.stats.active = active;
    this.commit();
  }

  // Leute am Spielfeldrand (rim.js): Wer läuft, wird in jedem Bild gesetzt (sonst ruckelt er im Takt der Menge), alle anderen mit ihr.
  rimMove(dt) {
    const t = this.time, memo = (this.rimMemo ??= {});
    let moved = false;
    this.rim.forEach((s, k) => {
      const i = this.rimAt + k;
      if (!this.scale[i]) return;
      const st = (s.st ??= {}), was = s.at, away = stepRim(this.rim, k, st, this.match, dt, memo);
      s.at = away ? { x: st.x, z: st.z, facing: st.facing, phase: st.run ? 'lauf' : 'da', u: (s.way = (s.way ?? 0) + (st.run > 1 ? dt * 4.6 : st.run ? dt * 1.7 : 0)) } : null;
      (this.type[i] = RIM_ACT[st.act] ?? TYPE.follow), (this.delay[i] = 0), (this.until[i] = t + 0.4);
      if (away || was) this.pose(i), (moved = true);
    });
    if (!moved) return;
    // nur die Leute vorn im Puffer neu hochladen, nicht die ganze Menge
    const g = this.near ?? this;
    g.body.instanceMatrix.addUpdateRange(this.rimAt * 16, this.rim.length * 16);
    g.arms.instanceMatrix.addUpdateRange(this.rimAt * 32, this.rim.length * 32);
    g.body.geometry.attributes.iSit.addUpdateRange(this.rimAt, this.rim.length);
    this.touch(g);
  }

  // Trainer auf den großen Plätzen (dort Teil der Menge): tut, was sein Typ tut, und geht in seiner Zone auf und ab.
  coachesMove(t) {
    for (let i = 0; i < this.crew; i++) {
      const s = this.slots[i];
      if (!s.coach || !this.match || !this.scale[i]) continue;
      const name = this.match.teams[s.team]?.name, h = coachHabit(coachTemper(name), name, t, this.match.coachHeat ?? 0);
      const to = (Math.sign(-s.x) * (h.at + 1)) / 2, d = to - this.pace[i], step = Math.min(Math.abs(d), PACE / (this.hz ?? 12)); // nur von der Bank weg, höchstens 1 m
      this.pace[i] += Math.sign(d) * step;
      if (this.until[i] > t && this.until[i] !== this.calm[i]) continue; // reagiert gerade auf das Spiel
      (this.type[i] = h.gesture ? TYPE[AS_CROWD[h.gesture]] ?? TYPE.follow : TYPE.follow), (this.delay[i] = 0), (this.until[i] = this.calm[i] = t + 0.4);
    }
  }

  // Welle (edge.js WAVE): läuft um den Platz; wen sie erreicht, der springt auf und reißt die Arme hoch.
  waveStep(t) {
    const m = this.match;
    if (!this.lite || !m) return;
    if (!this.wave) {
      if (this.waved || !m.score || !waveTime(m, minute90(m), (m.crowd ?? this.n) / Math.max(1, this.n - this.crew))) return;
      this.waved = true;
      const hx = Math.max(...this.slots.map((s) => Math.abs(s.x))), hz = Math.max(...this.slots.map((s) => Math.abs(s.z))), way = 4 * (hx + hz), back = variation('wellenlauf', m.seed ?? 1) < 0.5;
      const list = this.slots.map((s, i) => ({ i, at: around(s.x, s.z, hx, hz) })).filter((o) => o.i >= this.crew && o.i < this.shown && hash(this.slots[o.i].seed, o.i + 311) < WAVE.share).map((o) => ({ i: o.i, at: back ? way - o.at : o.at })).sort((a, b) => a.at - b.at);
      this.wave = { list, k: 0, from: t, end: way * WAVE.laps };
    }
    const w = this.wave, front = (t - w.from) * WAVE.speed;
    for (; w.k < w.list.length && w.list[w.k].at <= front; w.k++) {
      const i = w.list[w.k].i;
      if (this.type[i] === TYPE.booth && this.until[i] > t) continue;
      (this.type[i] = TYPE.ola), (this.delay[i] = 0), (this.phase[i] = t), (this.until[i] = t + OLA);
    }
    if (w.k >= w.list.length) this.wave = null;
  }

  commit() {
    for (const g of this.near ? [this.near, this] : [this]) {
      for (const a of [g.body.instanceMatrix, g.arms.instanceMatrix, g.body.geometry.attributes.iSit]) a.clearUpdateRanges(); // alles hochladen
      this.touch(g);
    }
  }

  touch({ body, arms }) {
    body.instanceMatrix.needsUpdate = true;
    arms.instanceMatrix.needsUpdate = true;
    body.geometry.attributes.iSit.needsUpdate = true;
  }

  // Pose eines Zuschauers aus Typ und Zeit: Körpermatrix plus zwei Arme.
  pose(i) {
    const s = this.slots[i];
    const flat = this.lite && i >= this.from;
    const t = this.time - this.delay[i];
    const running = this.until[i] > this.time && t > 0;
    const type = running ? this.type[i] : TYPE.idle;
    const w = (t * this.speed[i] + this.phase[i]);
    let bob = 0;
    let lean = 0;
    let turn = 0;
    let roll = 0;
    let sway = 0;
    let watch = false; // dem Ball folgen
    // Arme: vor (negativ) / seitlich (außen positiv)
    let lx = 0.05;
    let lz = 0.03;
    let rx = 0.05;
    let rz = 0.03;
    let sit = s.sitting ? 1 : 0;
    if (type === TYPE.clap) {
      const c = Math.abs(Math.sin(w * 7));
      lx = rx = -1.15;
      lz = rz = -0.15 + 0.4 * c;
    } else if (type === TYPE.cheer) {
      sit = 0; // Sitzende springen beim Tor auf
      bob = 0.13 * Math.abs(Math.sin(w * 6)); // springt
      lx = rx = -2.75 + 0.2 * Math.sin(w * 6);
      lz = rz = 0.35;
      lean = -0.08;
    } else if (type === TYPE.wave) {
      rx = -2.6;
      rz = 0.35 + 0.35 * Math.sin(w * 5);
    } else if (type === TYPE.lean) {
      lean = 0.2;
      lx = rx = -0.35;
    } else if (type === TYPE.point) {
      rx = -1.5;
      rz = 0.1;
      lean = 0.08;
    } else if (type === TYPE.head) {
      lx = rx = -2.4;
      lz = rz = 0.75;
      lean = 0.05;
    } else if (type === TYPE.look) {
      turn = 0.35 * Math.sin(w * 0.8);
    } else if (type === TYPE.rise) {
      sit = 0; // steht auf, beugt sich vor, Arme hoch (Hände halb über dem Kopf)
      lean = 0.12;
      bob = 0.02 * Math.abs(Math.sin(w * 5));
      lx = rx = -2.2 + 0.15 * Math.sin(w * 5);
      lz = rz = 0.25;
      watch = true;
    } else if (type === TYPE.shift) {
      // Gewicht verlagern: Becken pendelt langsam zur Seite, Oberkörper neigt sich gegen.
      roll = 0.05 * Math.sin(w * 0.9);
      sway = 0.035 * Math.sin(w * 0.9);
      bob = -0.008 * Math.abs(Math.sin(w * 0.9));
      watch = true;
    } else if (type === TYPE.follow) {
      watch = true;
    }
    if (type === TYPE.lean) watch = true;
    let high = false; // Schal über dem Kopf
    if (type === TYPE.sad) {
      // Enttäuschung: erst die Hände an den Kopf, dann sinken Schultern und Arme, der Blick geht nach unten.
      const k = Math.max(0, Math.min(1, (t - 1.8) / 0.8));
      lx = rx = -2.4 + (sit ? 1.75 : 2.2) * k;
      lz = rz = 0.75 - 0.72 * k;
      lean = 0.05 + (sit ? 0.33 : 0.2) * k;
    } else if (type === TYPE.scarf) {
      sit = 0;
      high = true;
      lx = rx = -2.95;
      lz = rz = 0.22;
      roll = 0.07 * Math.sin(this.time * 2.4); // alle im selben Takt
      watch = true;
    } else if (type === TYPE.ola) {
      const k = Math.sin(Math.PI * Math.max(0, Math.min(1, (this.time - this.phase[i]) / OLA)));
      if (k > 0.3) sit = 0;
      lx = rx = -2.85 * k;
      lz = rz = 0.2 * k;
    } else if (type === TYPE.folded) {
      lx = rx = -0.85;
      lz = rz = -0.6;
      watch = true;
    } else if (type === TYPE.protest) {
      // Reklamieren: Arme seitlich ausgebreitet, schlagen auf und ab.
      sit = 0;
      lx = rx = -1.0 + 0.35 * Math.sin(w * 7);
      lz = rz = 0.7;
      lean = 0.08;
      watch = true;
    }
    if (type === TYPE.photo || type === TYPE.film) {
      // Kamera vor dem Gesicht (Foto) oder am Griff des Stativs.
      lx = rx = type === TYPE.photo ? -1.55 : -1.15;
      lz = rz = -0.3;
      lean = 0.06;
      watch = type === TYPE.film;
    } else if (type === TYPE.mic) {
      rx = -2.1; // Mikrofon am Mund, die andere Hand redet mit
      rz = -0.45;
      lx = -0.7 + 0.3 * Math.sin(w * 2.3);
    } else if (type === TYPE.talk) {
      lx = rx = -0.75; // Hände auf dem Tisch, ab und zu zeigt eine aufs Feld
      if (Math.sin(w * 0.7) > 0.8) rx = -1.35;
      watch = true;
    } else if (type === TYPE.hand) {
      lx = rx = -1.35; // reicht den Ball an
      lz = rz = -0.12;
      lean = 0.12;
    } else if (type === TYPE.help) {
      lx = rx = -0.95 + 0.12 * Math.sin(w * 4);
      lean = 0.3; // hockt beim Verletzten
    }
    const trip = s.at ?? (type === TYPE.booth ? this.boothPose(i, this.time) : null);
    let stride = 0;
    if (s.at) sit = type === TYPE.help ? 1 : 0;
    if (trip) {
      if (trip.phase !== 'warten' && trip.phase !== 'da') {
        // Gehen: Beine und Arme schwingen gegengleich, leichtes Wippen.
        const g = Math.sin(trip.u * 7);
        if (!flat) stride = STRIDE * g; // die schlanke Figur hat nur eine Fläche für beide Beine
        lx = 0.45 * g;
        rx = -0.45 * g;
        if (type === TYPE.carry) (lx = rx = -0.4), (lz = rz = -0.1); // beide Hände an der Trage
        bob = 0.03 * Math.abs(g);
      }
      // Zurück mit Becher oder Wurst in der rechten Hand, Unterarm vor dem Bauch.
      if (trip.phase === 'zurueck') {
        rx = -1.1;
        rz = -0.1;
      }
      if (trip.phase === 'warten') {
        lx = -0.3 + 0.1 * Math.sin(trip.u * 3); // stützt sich auf die Theke
        rx = trip.u % 2 > 1.4 ? -1.2 : -0.3; // zeigt aufs Angebot
      }
    }
    // Ruhe: kaum sichtbares Atmen/Wippen (nur solange jemand aktiv ist, sonst still).
    if (running) bob += 0.012 * Math.sin(w * 2.2);
    // Drehung zum Ball (Winkel relativ zur Blickrichtung des Platzes, begrenzt), weich nachgeführt und wieder zurück.
    let want = 0;
    const ball = this.match?.ball;
    if (watch && ball && !s.at) {
      const d = Math.atan2(ball.pos.x - s.x, ball.pos.z - s.z) - s.facing;
      want = Math.max(-YAW_MAX, Math.min(YAW_MAX, Math.atan2(Math.sin(d), Math.cos(d))));
      if (flat && Math.abs(s.facing) < 1.2) want = Math.max(-EDGE_ON - s.facing, Math.min(EDGE_ON - s.facing, want));
    }
    this.yaw[i] += (want - this.yaw[i]) * YAW_EASE;
    turn += this.yaw[i];
    const drop = sit ? SIT_DROP : 0;
    const sc = this.scale[i];
    this.sit[i] = sit ? SIT_CODE + turn : high ? SCARF_CODE : stride ? WALK_CODE + stride : 0;
    // Sitzende an der Stufenkante; aufgesprungen stehen sie auf dem Boden davor (ohne rise: auf ihrer eigenen Fläche).
    const fwd = trip || !s.sitting ? 0 : (s.fwd ?? 0) + (!sit && s.rise ? s.out : 0);
    const up = s.sitting && !sit ? SEAT - (s.rise ?? 0) : 0;
    // Körper
    this.e.set(lean, (trip ? (flat ? offEdge(trip.facing) : trip.facing) : s.facing) + turn, roll, 'YXZ');
    this.q.setFromEuler(this.e);
    this.v.set((trip ? trip.x : s.x + (s.coach ? this.pace[i] : 0)) + sway + Math.sin(s.facing) * fwd, (trip ? 0 : s.y + up) + bob, (trip ? trip.z : s.z) + Math.cos(s.facing) * fwd);
    this.s.set(sc, sc, sc);
    this.m.compose(this.v, this.q, this.s);
    this.m.toArray(this.bodyAt, i * 16);
    // Arme an der Schulter (Körpermatrix × Schulter × Armdrehung)
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1;
      this.e.set(k ? rx : lx, 0, side * (k ? rz : lz), 'XYZ');
      this.q.setFromEuler(this.e);
      this.v.set(side * 0.245, 1.4 - drop, 0);
      this.s.set(1, 1, 1);
      this.m2.compose(this.v, this.q, this.s).premultiply(this.m);
      this.m2.toArray(this.armsAt, (i * 2 + k) * 16);
    }
  }
}
