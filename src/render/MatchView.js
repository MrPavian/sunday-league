import { GET_UP } from '../sim/tackles.js';
import * as THREE from 'three';
import { ACRO, TRICKS } from '../sim/tricks.js';
import { len } from '../core/math.js';
import { advantageGesture, blockDive, bumpPlan, cardGesture, catchKind, CONSOLE_AT, consolers, dribbleCarry, duelPairs, foeBearing, foulFrame, foulPlace, foulPlan, HOP_T, incidentPose, isAerial, isFumble, kickFoot, LEG_BLOCK, legPref, mateCelebration, moveClocks, oneHandDive, penaltyGoal, punchStyle, refCrowd, refereePose, refereeSignal, setPieceGestures, shotReactions, SIM_STEP, slideDodger, subAtLine, subScene, throwInRun, tiredFace, variation, walkOffStart, walkOffStep, WARMUP_AWAY, WARMUP_HOME, warmupPicks, warmupSpot, warmupStep, warmupTime, whistleTimes, wideStance } from './reactions.js';
import { allPlayers, findAnyPlayer } from '../sim/squad.js';
import { attackDir, clampWallX } from '../sim/players.js';
import { plannedSurface } from '../sim/footwork.js';
import { BallView } from './BallView.js';
import { thighSide } from './player/animate.js';
import { animatePlayer, createPlayerModel, disposeKit, IN_REL_AT, KitAtlas, setKitDirt, setKitWet } from './PlayerModel.js';
import { handReach, inHandZone, KEEPER_CLAIM_Y } from '../sim/actions.js';
import { releasePlan } from '../sim/ai/keeper.js';
import { KEEP, keepOn } from '../sim/keepreal.js';
import { BACKSTEP, bodyYaw, shownSpeed, turnTo } from './player/heading.js';
import { nextKick, planRun, RUNUP, stepRun } from './player/runup.js';
import { startStrike, stepStrike } from './player/strike.js';
import { browHeight, newHeader, planHeader } from './player/header.js';
import { MOTION } from './player/motion.js';
import { dropBall, kickAnimAt, kickPrepAt, KICKS, planRelease } from './player/release.js';
import { LEAD, newLead, newRoom, stepLead, stepRoom } from './player/lead.js';
import { ALERT, SPLIT_T, splitStep } from './player/keeper.js';
import { newSave, planSave } from './player/save.js';
import { DRIVE } from './player/drive.js';
import { kickStyle, runStyle, worn } from './player/style.js';
import { newTackle, planTackle } from './player/tackle.js';
import { assistantsOn, fourthOn } from '../sim/officials.js';
import { screenSpot, varOn } from '../sim/var.js';
import { boardTexture, drawBoard } from './textures.js';
import { Spacing } from './spacing.js';
import { box, group } from './props.js';
import { CARRY, carryStart, carryStep, limpStart, limpUp } from './hurtoff.js';
import { arm, leg, mixPose, snapPose } from './player/poses.js';
import { mergeStatic } from './merge.js';
import { silencePose } from './silence.js';
import { createHands } from './handshake.js';
import { createInterview, INTERVIEW } from './interview.js';
import { createTable, tableToday } from './tvtable.js';
import { disposeTable, tvTable } from './tvset.js';
import { createQuiet } from './quiet.js';
import { createTalk } from './talk.js';
import { ASSIST_KIT, assistantLook, boardSub, boardTime, FOURTH_FIG, FOURTH_KIT, stepAssistant, stepBoardQueue } from './assistants.js';
import { coachHabit, coachTemper, temperCue } from './edge.js';
import { COACH, coachCue, coachIdle, coachKit, coachLook, coachOnTouchline, coachSpots, coachTarget } from './coaches.js';
import { TIGER_LOOK, TIGER_NUMBER, tigerCue, tigerKit, tigerReact, tigerSpot, tigerState, tigerStep, tigerYaw } from './tiger.js';
import { keepAlpha, pixelTexture } from './materials.js';

let flameTex = null;
function flameTexture() {
  if (flameTex) return flameTex;
  const rows = ['...r....', '..rr....', '..rro...', '.rroor..', '.rooyor.', 'rooyyor.', 'rooyyoor', '.ooyyoo.', '..oyyo..', '...oo...'];
  const col = { r: '#c8352f', o: '#e8742a', y: '#ffe14d' };
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 10;
  const ctx = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && ((ctx.fillStyle = col[ch]), ctx.fillRect(x, y, 1, 1))));
  flameTex = new THREE.CanvasTexture(c);
  flameTex.magFilter = THREE.NearestFilter;
  flameTex.minFilter = THREE.NearestFilter;
  flameTex.colorSpace = THREE.SRGBColorSpace;
  return flameTex;
}

// Wie schnell Trikots auf welchem Boden dreckig werden – und in welcher Farbe.
const DIRT = {
  ash: { color: 0x7e4028, rate: 1.2 },
  grass: { color: 0x3e3020, rate: 0.8 },
  parkGrass: { color: 0x40321f, rate: 1 },
  artificial: { color: 0x2a2a2a, rate: 0.5 },
  asphalt: { color: 0x5e5e5a, rate: 0.35 },
  concrete: { color: 0x6e6c66, rate: 0.35 },
  hall: { color: 0x8a8070, rate: 0.08 },
};
import { Effects } from './Effects.js';
import { IncidentView } from './IncidentView.js';
import { WAY_OUT } from '../sim/shelter.js';
import { MASTS } from './lighting.js';
import { SNOW_PLAY, WeatherFx } from './weather.js';

// Wiederverwendete Animations-Optionen (keine Objekte pro Figur und Bild).
const ANIM = {};
const DIVE = { t: 0, side: 1, high: 0, caught: false, rec: null, oneHand: false, block: false };
const FUMBLE_T = 0.55; // Abpraller: so lange klappen die Hände zurück (s, zählt erst nach dem Hechtsprung)
const CATCH_T = 0.5; // Fangen: so lange dauert es, bis der Ball an der Brust liegt (s)
// Linienrichter aus dem Verein (staffFrame): Tempo in m/s, Spielwert.
const STAFF_MOVE = { lines: 4.5 };
const MAST_SHADE = 0.45; // Halbdunkel auf der Hälfte mit dem ausgefallenen Flutlichtmast (Deckkraft, Spielwert)
const HAND = new THREE.Vector3(), ARM_AT = new THREE.Vector3(), BALL_AT = new THREE.Vector3();
const HAND2 = new THREE.Vector3();
const DIVE_REC = 0.8; // Abrollen und Aufstehen nach dem Hechtsprung (s, nur Darstellung)
const riseT = (r) => DIVE_REC + 0.3 * Math.max(0, (r.far ?? 0) - 0.55); // nach weitem Flug (Parade mit Ziel) entsprechend länger (Spielwert)
const IN_CATCH = 1.2; // Einwurf: So viel schneller (m/s) als die Simulation läuft er nach dem Wurf hinterher, Spielwert
const IN_T = 0.42; // Einwurf: Wurf vom Loslassen der Haltung bis zum Durchschwung (s)
const KICK_TAIL = 0.22; // Schuss/Pass: Ausklingen nach dem Durchschwung (s)
// Hackenpass: so lange (s) hält die Figur ihre Richtung, danach dreht sie sich in HEEL_TURN s mit (Spielwerte fürs Aussehen).
const HEEL_HOLD = 0.35;
const HEEL_TURN = 0.25;
const DUEL_ON = 8; // Zweikampf: wie schnell das Anlehnen ein- und ausgeblendet wird (1/s)
const DUEL_OFF = 5;
const DUEL_BURST = 0.45; // Kontakt (Zweikampf gewonnen, Festhalten, Block): so lange der Stoß nachwirkt (s)
const INC_POSE = { gesture: null, cover: 0, lift: 0 };
// Ballannahme (Punkt 27): Ballhöhe (m) bei der Berührung – Oberschenkel ab CTRL_LOW, Brust ab CTRL_CHEST, darüber Kopf;
// CTRL_T Sekunden Bewegung. Mauer: WALL_T Sekunden Sprung. Gewählt, nicht gemessen.
const CTRL_LOW = 0.55;
const CTRL_CHEST = 1.0;
const CTRL_HIGH = 1.6;
const CTRL_T = 0.45;
const WALL_T = 0.6;
// Körper folgt der Simulation (Folgeauftrag 7), je Ebene ein Schalter; nur Darstellung, keine eigene Entscheidung:
//   lean – Vorlage beim Antritt, Rücklage beim Bremsen, Kurvenlage: aus der Geschwindigkeitsänderung der Simulation (p.vel) im
//          Blickrahmen (p.facing). Neigung = leanK · atan(a / g): physikalische Gleichgewichtslage, gedämpft. Geglättet mit leanRate
//          (1/s), unter leanDz (m/s²) keine Neigung – die KI regelt ihr Tempo ständig nach, ohne Totzone wippte der Oberkörper
//          (7er, 3 Spiele: |Vorlage| Mittel 7°, mit Totzone 1°, p90 9°, p99 16°). Alle drei Spielwerte. Antritt (ACCEL nach
//          Tempo), Bremsen und Kurvenlauf (INERTIA) kommen so je Spieler aus der Simulation.
//   misc – Ball verspringt (Ereignis miscontrol): Arme raus, Oberkörper zurück bzw. Fuß zu spät, Blick zum Ball (MISC_T s).
//   foot – flache Annahme (Ereignis touch, Ball unter CTRL_LOW, vorher von einem anderen gespielt): Fuß dem Ball entgegen (FOOT_T s).
export const BODY_SIM = { lean: true, leanK: 0.5, leanRate: 5, leanDz: 2, misc: true, foot: true }; // eingeschaltet (Nutzerentscheid 2026-12-16)
const MISC_T = 0.45;
// Annahme mit der Sohle (MOTION.sole): share – Anteil je Platz: Halle 77 % (Futsal-Nationalmannschaft im Turnier, Yiannaki u. a. 2020,
// https://pmc.ncbi.nlm.nih.gov/articles/PMC7249802), harte Böden draußen Spielwert, Rasen und Asche nie. Nur bis speed m/s Lauftempo und wenn der Ball
// mindestens front m vor ihm ist (Spielwerte).
const SOLE = { share: { halle: 0.77, hinterhof: 0.4, parkplatz: 0.4 }, speed: 2.5, front: 0.1 };
const RECV_T = 0.14, RECV_D = 0.55; // flache Annahme: Vorlauf (Spielwert) und Abstand des Balls bei der Berührung
const FOOT_T = 0.3;
const GRAV = 9.81;
const REF_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal' };
const ASSIST_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: null };
const WARM_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: null };
const WARM_OUT = {};
const WARM_RECHECK = 1; // so oft (s) wird neu gewählt, wer sich aufwärmt
const TIGER_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: null, face: null };
const TIGER_OUT = {};
const COACH_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: null, face: null };
const LEAVE_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: null };

const CUE = { g: null, w: 0, x: 0, z: 0, yaw: 0, s: 1, kind: null, speed: -1 };
// Sturz an der Mauer oder Bande: Wer liegt (Anteil w), braucht bis zur Wand LIE_ROOM m mehr als ein Stehender (halbe Körperlänge),
// sonst fiele er durch sie hindurch. Gemessen im Hinterhof (2026-12-27): 16 cm in der Mauer.
const LIE_ROOM = 0.55;
function keepInWalls(pitch, { pl, fr, plan }) {
  for (const [kx, kz, w] of [['vx', 'vz', plan.fall ? fr.vW : 0], ['ox', 'oz', 0]]) {
    const r = LIE_ROOM * w, sx = Math.sign(pl[kx]) * r, zMax = pitch.halfWidth - 0.3 - r;
    pl[kz] = Math.max(-zMax, Math.min(zMax, pl[kz]));
    pl[kx] = clampWallX(pitch, pl[kx] + sx, pl[kz]) - sx;
  }
}
const FOUL_OUT = { x: 0, z: 0, yaw: 0, act: null, actT: 0, actW: 0, on: false };
const LIE_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'down', gesture: null, acro: 'fallrueck', acroT: 1 }; // Verletzter auf der Trage
const WALK_ANIM = { speed: 0, dt: 0, kickAnim: 0, headAnim: 0, holding: null, state: 'normal', gesture: null, actS: 1 };
const WALK_OUT = {};
const CUE_RUN = 0.8; // Mitspieler am Schiri: so lange (s) dauert der Hin- und der Rückweg
const smoothstep = (a, b, x) => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};

const CELEBRATIONS = ['flugzeug', 'faust', 'tanz', 'rutscher', 'trikot', 'ohr', 'ruecken', 'brust'];

// Jeder Spieler hat "seinen" Jubel – fest an der ID, damit er wiedererkennbar ist.
function celebrationFor(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return CELEBRATIONS[h % CELEBRATIONS.length];
}

// Winkel a nach b auf kürzestem Weg überblenden (t 0 → 1).
const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const stepAngle = (a, b, s) => a + Math.max(-s, Math.min(s, Math.atan2(Math.sin(b - a), Math.cos(b - a)))); // höchstens s weiter

// Überträgt den Simulationszustand auf die 3D-Modelle. Auch Ersatzspieler
// bekommen ein Modell – sichtbar ist nur, wer auf dem Platz steht.
// Neigung aus der Beschleunigung der Simulation (BODY_SIM.lean): vorwärts/seitlich im Blickrahmen, weich geglättet. Ein Sprung im
// Tempo über ACC_JUMP m/s² (Versetzen bei Standards) zählt nicht; außerhalb des normalen Zustands (Grätsche, Sturz) keine Neigung.
const ACC_JUMP = 30;
const deadZone = (a) => Math.sign(a) * Math.max(0, Math.abs(a) - BODY_SIM.leanDz);
export function bodyLean(m, p, yaw, dt, o) {
  const run = m.runup?.v ?? 0, vx = p.vel.x + run * (m.runup?.dx ?? 0), vz = p.vel.z + run * (m.runup?.dz ?? 0); // gezeigtes Tempo, auch im Anlauf (runup.js)
  const pv = m.pvel ?? (m.pvel = { x: vx, z: vz });
  let ax = dt > 0 ? (vx - pv.x) / dt : 0;
  let az = dt > 0 ? (vz - pv.z) / dt : 0;
  pv.x = vx;
  pv.z = vz;
  if (Math.hypot(ax, az) > ACC_JUMP || p.state !== 'normal') ax = az = 0;
  if (m.runup) (ax *= m.runup.out ? 0 : RUNUP.lean), (az *= m.runup.out ? 0 : RUNUP.lean); // nach dem Schuss kein Bremsen: Der Schwung läuft aus
  const sy = Math.sin(yaw);
  const cy = Math.cos(yaw);
  const k = Math.min(1, dt * BODY_SIM.leanRate);
  m.accF = (m.accF ?? 0) + (ax * sy + az * cy - (m.accF ?? 0)) * k;
  m.accS = (m.accS ?? 0) + (ax * cy - az * sy - (m.accS ?? 0)) * k;
  o.lean = BODY_SIM.leanK * Math.atan(deadZone(m.accF) / GRAV);
  o.roll = -BODY_SIM.leanK * Math.atan(deadZone(m.accS) / GRAV);
  // Für drive.js in Feldrichtung geglättet und erst dann gedreht: Bei schnellen Wendungen zeigte die Neigung sonst in die falsche Richtung.
  const q = Math.min(1, dt * DRIVE.rate), A = (m.acc ??= { x: 0, z: 0 });
  (A.x += (ax - A.x) * q), (A.z += (az - A.z) * q);
  const a = Math.hypot(A.x, A.z), g = a > BODY_SIM.leanDz ? (1 - BODY_SIM.leanDz / a) / GRAV : 0;
  (o.ax = (A.x * cy - A.z * sy) * g), (o.az = (A.x * sy + A.z * cy) * g);
  if (MOTION.drive) (o.lean = Math.atan(o.az) * (o.az > 0 ? DRIVE.front : DRIVE.back)), (o.roll = -Math.atan(o.ax) * DRIVE.side);
}

export class MatchView {
  constructor(scene, match) {
    this.scene = scene;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.models = new Map();
    this.talk = createTalk(); // Gesten im laufenden Spiel
    this.quiet = createQuiet();
    this.hands = createHands(); // Handschlag nach dem Abpfiff // zwischen den Szenen
    this.interview = null; // Gespräch vor oder nach dem Spiel (interview.js, tvtable.js): { talk, models, table, phase }
    this.shotState = {}; // letzter Schuss (für die Reaktion danach)
    this.leaving = []; // Ausgewechselte auf dem Weg vom Platz (nur Darstellung)
    // Fouls, Pfiff, Karten (reactions.js): Szenen der Beteiligten, Gesten der anderen, Ausgeschlossene auf dem Weg vom Platz.
    this.shown = new Map(); // zuletzt gezeigte Stelle je Figur { x, z, yaw }: so ist beim Pfiff noch zu sehen, wo wer stand
    this.prevBall = { x: 0, y: 0, z: 0 };
    this.prevTouch = null;
    this.fouls = [];
    this.cues = new Map();
    this.walkers = [];
    this.carried = null; // Verletzter auf der Trage (hurtoff.js)
    this.refCue = null;
    this.refState = { advHold: 0 };
    this.penState = {};
    this.clock = 0; // Spielzeit-Uhr der Darstellung (s): zählt Simulationsschritte, auch in der Pause vor einem Standard
    this.steps = 0;
    // Aufwärmen am Rand: Ersatzspieler hinter der Seitenlinie (reactions.js warmupPicks/warmupStep). ?warmup=0 schaltet es ab (zum Messen).
    this.warm = [];
    this.warmLeft = 0;
    this.warmOut = new Set(); // Ausgewechselte: wärmen sich nicht gleich wieder auf
    this.warmOn = typeof location === 'undefined' || new URLSearchParams(location.search).get('warmup') !== '0';
    this.softGround = !match.pitch.surface.hard;
    // Ein Atlas (Textur + Material) je Team und Trikot: Feldspieler, Torwart. Platz für jeden Spieler des Teams in beiden:
    // Wer die Rolle wechselt (Ersatztorwart als Feldspieler eingewechselt, Feldspieler nach Rot ins Tor), bekommt eine
    // neue Kachel im anderen Trikot (rekit).
    const everyone = allPlayers(match);
    this.atlases = new Map();
    this.atlasFor = (team, keeper) => {
      const key = `${team}|${keeper ? 'gk' : 'field'}`;
      if (!this.atlases.has(key)) {
        const t = match.teams[team];
        const capacity = everyone.filter((q) => q.team === team).length + 1; // eine mehr: Beim Umkleiden steht die neue Figur vor der alten bereit
        this.atlases.set(key, new KitAtlas(keeper ? t.keeperKit : t.kit, { sponsor: t.sponsor ?? null, sleeve: t.sleeve ?? null, capacity, edge: team === 0 ? 'home' : 'away' }));
      }
      return this.atlases.get(key);
    };
    for (const p of everyone) {
      // Rückennummer: Position in der Aufstellung (Torwart die 1); bleibt beim Rollenwechsel.
      const model = this.buildModel(match, p, p.shirtNo ?? (p.role === 'gk' ? 1 : (Number(String(p.id).split('-')[1]) || 0) + 1)); // feste Nummer aus der Karriere (numbers.js), sonst nach Aufstellung
      this.models.set(p.id, model);
      this.root.add(model.group);
    }
    const d = DIRT[match.pitch.surface?.id] ?? DIRT.grass;
    const wet = match.weather === 'rain' ? 2.2 : match.weather === 'snow' ? 1.3 : 1;
    this.dirtRate = d.rate * wet;
    this.dirtColor = wet > 2 && d !== DIRT.ash && d.rate > 0.3 ? 0x3e3020 : d.color;
    this.dirt = new Map();
    this.diving = new Set();
    this.hopSeen = new Set(); // Grätschen, deren Ausweichen schon gezeigt wird (reactions.js slideDodger)
    this.hops = new Map(); // Spieler-ID → Startzeit des Sprungs über die Grätsche
    // ?dirt=0.8 – zum Anschauen gleich verdreckt anfangen.
    const pre = typeof location !== 'undefined' ? Number(new URLSearchParams(location.search).get('dirt')) : 0;
    if (pre > 0) for (const p of allPlayers(match)) this.soil(p.id, pre / Math.max(0.01, this.dirtRate));
    this.makeBlobs();
    if (match.referee) this.buildReferee(match.referee);
    this.buildTiger(match);
    this.buildCoaches(match);
    this.buildAssistants(match);
    this.buildFourth(match);
    this.buildScreen(match);
    // Ausgefallener Flutlichtmast (match.mastOut, ?mast=0 zum Ansehen): Die Hälfte auf der Seite des toten Masts liegt im Halbdunkel –
    // eine dunkle, halbdurchsichtige Fläche knapp über dem Rasen (ein Draw Call, nur in diesem Spiel). Deckkraft Spielwert.
    if (match.mastOut || (typeof location !== 'undefined' && new URLSearchParams(location.search).get('mast') === '0')) this.mastShade(match.pitch);
    // Platzwart und Linienrichter aus dem Verein (props.js makeMatchdayStaff): bewegen sich, siehe staffFrame.
    this.staff = [];
    scene.traverse?.((o) => o.userData?.staff && this.staff.push(o));
    for (const o of this.staff) o.visible = !this.assistants.length; // Assistenten vom Verband: der Linienrichter aus dem Verein hat frei
    this.incidents = new IncidentView(this.root, match);
    // Wetter 2.0: Umgebungszustand, Pfützen, Spuren – Spritzer laufen über den Effekt-Pool.
    this.weather = new WeatherFx(this.root, match);
    this.effects = new Effects(this.root, match, this.weather);
    this.wetLook = -1;
    // Ball 2.0: Modell, Drehung, Schatten, Akzente (BallView.js).
    this.ballView = new BallView(this.root, scene, this.effects);
    this.ball = this.ballView.mesh;
    this.room = newRoom();
    this.roomFor = null; // wer den Ball gerade führt (player/lead.js)
    this.spacing = new Spacing();
    this.ballBlob = (x, z, size, density) => this.blob(null, x, z, size, density);

    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.6, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe14d, side: THREE.DoubleSide }),
    );
    this.marker.rotation.x = -Math.PI / 2;
    this.root.add(this.marker);

    // Pfeil auf dem Boden: in diese Richtung wird angegriffen.
    const tri = new THREE.Shape();
    tri.moveTo(0.55, 0);
    tri.lineTo(-0.15, 0.38);
    tri.lineTo(0.05, 0);
    tri.lineTo(-0.15, -0.38);
    tri.closePath();
    this.arrow = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshBasicMaterial({ color: 0xffe14d, side: THREE.DoubleSide }));
    this.arrow.rotation.x = -Math.PI / 2;
    this.root.add(this.arrow);
    this.time = 0;
  }

  // Schiri ganz in Schwarz, wie es sich gehört – der Ersatzschiri in Straßenkleidung.
  buildReferee(r) {
    if (this.referee) this.root.remove(this.referee.group);
    if (this.referee) disposeKit(this.referee);
    this.referee = createPlayerModel(r.look, r.kit ?? { shirt: 0x1c1c1c, shorts: 0x1c1c1c, socks: 0x1c1c1c }, { edge: 'neutral', referee: true });
    this.referee.style = runStyle(this.referee.hash);
    this.refereeName = r.name;
    this.wetLook = -1; // Nässe auch auf den neuen Schiri
    this.root.add(this.referee.group);
  }

  // Tim „Der Tiger“ (Karriere: match.tiger, src/career/tiger.js): Edelfan hinter der Seitenlinie der Gegenseite, bei der Bank der
  // eigenen Mannschaft. Eigene Figur wie der Schiri (src/render/tiger.js: Ort, Gesten); ?tiger=0 schaltet ihn ab, ?tiger=1 erzwingt ihn.
  buildTiger(match) {
    this.tiger = null;
    this.tigerSt = null;
    this.tigerSpot = null;
    const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('tiger');
    if (q === '0') return;
    if (q === '1' && !match.tiger) match.tiger = { team: match.humanTeam ?? 0, home: true, mood: 0.6, shirt: match.teams[match.humanTeam ?? 0]?.kit?.shirt ?? 0xc0392b };
    const spot = tigerSpot(match);
    if (!spot) return;
    this.tigerSpot = spot;
    this.tiger = createPlayerModel(TIGER_LOOK, tigerKit(match.tiger.shirt), { number: TIGER_NUMBER, edge: 'neutral' });
    this.tiger.mesh.castShadow = false; // Kontaktfleck statt Schattenwurf: spart einen Draw Call und rund 0,45 Tsd. Dreiecke (Budget)
    this.tigerSt = tigerState(((match.seed ?? 1) % 29) * 1.1);
    if (spot.legs === false) for (const n of ['upperLegL', 'upperLegR']) this.tiger.bones[n].scale.setScalar(0.0001); // Fenster: nur der Oberkörper
    this.root.add(this.tiger.group);
  }

  // Trainer an der Seitenlinie (render/coaches.js): zwei Figuren wie Tim, ohne Schattenwurf (Grafik-Budget).
  buildCoaches(match) {
    this.coaches = [];
    const q = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('coaches');
    if (q === '0') return;
    if (q === 'clash') match.coachHeat = 5; // zum Ansehen: hitziges Duell
    const spots = coachSpots(match);
    if (!spots) return;
    for (const spot of spots) {
      const model = createPlayerModel(coachLook(match, spot.team), coachKit(match.teams[spot.team]?.kit?.shirt), { edge: 'neutral' });
      model.mesh.castShadow = false;
      model.group.position.set(spot.x, 0, spot.z);
      this.root.add(model.group);
      this.coaches.push({ model, spot, team: spot.team, temper: coachTemper(match.teams[spot.team]?.name), st: { t: ((match.seed ?? 1) % 17) * 1.3 + spot.team * 5, cue: null, clashT: 0, gone: false } });
    }
  }

  // Zwei Assistenten an der Linie (sim/officials.js, assistants.js): Figuren wie der Schiri, mit Fahne in der Rechten.
  buildAssistants(match) {
    this.assistants = [];
    if (!match.referee || !assistantsOn(match)) return;
    for (const i of [0, 1]) {
      const model = createPlayerModel(assistantLook(match, i), ASSIST_KIT, { edge: 'neutral' });
      model.style = runStyle(model.hash);
      model.mesh.castShadow = false;
      this.root.add(model.group);
      this.assistants.push({ model, st: {} });
    }
  }

  // Vierter Offizieller an der Mittellinie mit Tafel (Wechsel, Nachspielzeit). Die Tafel ist nur beim Zeigen sichtbar.
  buildFourth(match) {
    this.fourth = null;
    if (!match.referee || !fourthOn(match)) return;
    const model = createPlayerModel({ ...assistantLook(match, 2), flag: false }, FOURTH_KIT, { edge: 'neutral' });
    model.mesh.castShadow = false;
    model.group.position.set(0, 0, -match.pitch.halfWidth - FOURTH_FIG.out);
    const map = boardTexture(), geo = new THREE.BoxGeometry(1.15, 0.58, 0.05), board = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map }));
    for (let i = 0; i < 16; i++) geo.attributes.uv.setXY(i, 0.01, 0.02); // die vier schmalen Seiten schwarz
    board.position.set(0, 2.2, 0.28);
    board.visible = false;
    model.group.add(board);
    this.root.add(model.group);
    this.fourth = { model, board, map, shown: null, st: { queue: [], t: 0 } };
  }

  // Videobeweis: Koffer mit Bildschirm neben der Mittellinie, dem Platz zugewandt (sim/var.js). Ohne Schattenwurf (Grafik-Budget).
  buildScreen(match) {
    if (!varOn(match)) return;
    const at = screenSpot(match.pitch), dark = 0x23262b;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), new THREE.MeshBasicMaterial({ color: 0x4f9a4a }));
    screen.position.set(0, 1.23, 0.05);
    const g = group(box(0.72, 0.9, 0.5, dark, 0, 0.45, -0.1), box(0.72, 0.46, 0.08, dark, 0, 1.23, 0), box(0.72, 0.04, 0.22, dark, 0, 1.48, 0.1));
    for (const o of g.children) o.castShadow = false;
    mergeStatic(g);
    g.add(screen);
    g.position.set(at.x, 0, at.z);
    this.root.add(g);
  }

  fourthFrame(match, dt) {
    const f = this.fourth;
    if (!f) return;
    const show = stepBoardQueue(f.st, dt);
    if (show && show !== f.shown) drawBoard(f.map.image, show), (f.map.needsUpdate = true);
    f.shown = show;
    f.board.visible = !!show;
    const p = f.model.group.position;
    f.model.group.rotation.y = show ? 0 : Math.atan2(match.ball.pos.x - p.x, match.ball.pos.z - p.z);
    ASSIST_ANIM.dt = dt;
    ASSIST_ANIM.speed = 0;
    ASSIST_ANIM.gesture = show ? 'tafel' : null;
    animatePlayer(f.model, ASSIST_ANIM);
    this.blob(f.model, p.x, p.z);
  }

  assistantsFrame(match, dt) {
    this.assistants.forEach(({ model, st }, i) => {
      const up = stepAssistant(st, match, i, dt);
      model.group.position.set(st.x, 0, st.z);
      model.group.rotation.y = st.yaw;
      ASSIST_ANIM.dt = dt;
      ASSIST_ANIM.speed = Math.abs(st.v);
      ASSIST_ANIM.gesture = up ? 'fahne' : null;
      animatePlayer(model, ASSIST_ANIM);
      this.blob(model, st.x, st.z);
    });
  }

  // Interview an der Seitenlinie oder Runde am Moderatorentisch: Die Leute vom Medium sind Figuren wie der vierte Offizielle. null = aus oder keiner
  // kann reden. level – Liga (1 … 12), cup – Bundespokal, facts – besonderes Spiel (career/preview.js), before – vor dem Anpfiff statt danach.
  startInterview(match, team, { level = 1, cup = false, facts = null, before = false } = {}) {
    if (!INTERVIEW.on) return null;
    const all = [...this.models.values(), this.referee, this.tiger, this.fourth?.model, ...this.assistants.map((a) => a.model), ...(this.coaches ?? []).map((c) => c.model)];
    const others = [...all.filter((m) => m?.group.visible).map((m) => m.group.position), ...this.staff.filter((o) => o.visible).map((o) => o.position), ...(match.visitors ?? []).map((v) => v.pos), ...(this.crowd?.rim ?? [])];
    const bench = [...this.staff.filter((o) => o.visible).map((o) => o.position), ...(this.crowd?.slots ?? []).filter((s) => Math.abs(s.z + match.pitch.halfWidth) < 3), ...(varOn(match) ? [screenSpot(match.pitch)] : []), ...all.filter((m) => m?.group.visible).map((m) => m.group.position)];
    const round = tableToday(match, level, facts) ? createTable(match, { team, others: bench, level, cup, facts: before ? facts : null }) : null;
    const talk = round ?? (before ? null : createInterview(match, { team, others, level, cup }));
    if (!talk) return null;
    const models = talk.people.map((o) => {
      const model = createPlayerModel({ ...o.look, ...(o.gesture === 'mikro' ? { mic: o.color } : {}) }, o.kit, { edge: 'neutral' });
      model.mesh.castShadow = false;
      this.root.add(model.group);
      return model;
    });
    const table = talk.table ? tvTable(talk.table) : null;
    if (table) this.root.add(table);
    this.interview = { talk, models, table, phase: before ? null : 'ended' };
    return talk;
  }

  // Runde vor dem Spiel zu Ende: Tisch und Leute räumen den Platz.
  endInterview() {
    const v = this.interview;
    if (!v) return;
    this.interview = null;
    for (const o of [...v.models.map((m) => m.group), ...(v.table ? [v.table] : [])]) this.root.remove(o), o.traverse((c) => c.geometry?.dispose());
    for (const m of v.models) disposeKit(m);
    if (v.table) disposeTable(v.table);
  }

  interviewFrame(match, dt) {
    const v = this.interview;
    if (!v) return;
    const on = !v.phase || match.phase === v.phase; // nicht in den besten Szenen
    if (v.table) v.table.visible = on;
    if (on) v.talk.stage(dt);
    v.talk.people.forEach((o, i) => {
      const model = v.models[i];
      model.group.visible = on;
      if (!on) return;
      model.group.position.set(o.x, 0, o.z);
      model.group.rotation.y = o.yaw;
      model.mic = o.mic;
      animatePlayer(model, { speed: 0, dt, state: 'normal', gesture: o.gesture });
      this.blob(model, o.x, o.z);
    });
  }

  coachesFrame(match, dt) {
    const heat = match.coachHeat ?? 0;
    for (const c of this.coaches ?? []) {
      const { model, spot, st } = c;
      if (st.gone && !model.group.visible) continue;
      model.group.visible = coachOnTouchline(match, c.team); // Spielertrainer auf dem Platz: niemand an der Linie
      if (!model.group.visible) continue;
      st.t += dt;
      if (st.cue && (st.cue.time -= dt) <= 0) st.cue = null;
      if (st.clashT > 0) st.clashT -= dt;
      const calm = MOTION.edge && !st.gone && !(st.clashT > 0) ? coachHabit(c.temper, match.teams[c.team]?.name, st.t, heat) : null;
      const tgt = st.gone ? { x: spot.x, z: spot.z + Math.sign(spot.z) * 9 } : coachTarget(spot, c.team, st.clashT > 0); // Rot: vom Platz weg
      if (calm) tgt.x += calm.at;
      const p = model.group.position;
      const dx = tgt.x - p.x;
      const dz = tgt.z - p.z;
      const d = Math.hypot(dx, dz);
      const pace = calm ? COACH.pace : COACH.walk;
      const step = Math.min(d, pace * dt);
      if (d > 1e-3) (p.x += (dx / d) * step), (p.z += (dz / d) * step);
      const moving = d > 0.05;
      if (st.gone && !moving) model.group.visible = false; // Rot: auf die Tribüne
      const other = this.coaches.find((o) => o !== c);
      const look = st.clashT > 0 && other ? other.model.group.position : match.ball.pos;
      model.group.rotation.y = turnTo(model, moving ? Math.atan2(dx, dz) : Math.atan2(look.x - p.x, look.z - p.z), dt);
      COACH_ANIM.dt = dt;
      COACH_ANIM.speed = moving ? pace : 0;
      COACH_ANIM.gesture = moving && !st.cue ? null : st.cue ? st.cue.gesture : calm ? calm.gesture : coachIdle(st.t, heat);
      COACH_ANIM.face = st.cue?.face ?? null;
      animatePlayer(model, COACH_ANIM);
      this.blob(model, p.x, p.z);
    }
  }

  // Tim: Position und Geste (Reaktion auf das Spiel oder Ruhe mit Dose) – nur Darstellung.
  mastShade(pitch) {
    const w = pitch.halfLength + 4;
    const d = pitch.halfWidth * 2 + 8;
    const geo = new THREE.PlaneGeometry(w, d);
    geo.rotateX(-Math.PI / 2);
    // Weicher Übergang zur Mitte hin: Das Licht des anderen Masts reicht noch ein Stück herüber (Verlauf über das letzte Viertel).
    let alphaMap = null;
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 1;
      const g = cv.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 64, 0);
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.72, '#fff');
      grad.addColorStop(1, '#000');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 1);
      alphaMap = new THREE.CanvasTexture(cv);
    }
    const shade = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000008, transparent: true, opacity: MAST_SHADE, depthWrite: false, alphaMap }));
    shade.position.set(-w / 2, 0.03, 0);
    shade.renderOrder = 1;
    shade.userData.keep = true;
    this.root.add(shade);
    this.mastShadeMesh = shade;
  }

  // Linienrichter aus dem Verein läuft auf Höhe des Balls mit (in seiner Hälfte, sonst wartet er an der Mittellinie). Tempo und
  // Wippen sind Spielwerte; reine Darstellung, kein Spielzufall.
  staffFrame(match, dt) {
    for (const o of this.staff) {
      const st = o.userData.staff;
      const p = o.position;
      const target = Math.min(st.to, Math.max(st.from, match.ball.pos.x));
      const speed = STAFF_MOVE.lines;
      const dx = target - p.x;
      const step = Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
      p.x += step;
      const moving = Math.abs(step) > 1e-4;
      st.t = (st.t ?? 0) + (moving ? dt : 0);
      p.y = moving ? 0.03 * Math.abs(Math.sin(st.t * 9)) : 0;
      o.rotation.y = moving ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : 0; // sonst Blick aufs Feld
    }
  }

  tigerFrame(match, dt) {
    const m = this.tiger;
    if (!m) return;
    const away = match.incident?.type === 'gewitter'; // bei Gewitter sucht er Schutz
    m.group.visible = !away;
    if (away) return;
    const o = tigerStep(this.tigerSt, dt, match.tiger.mood, TIGER_OUT);
    const sp = this.tigerSpot;
    m.group.position.set(sp.x, sp.y ?? 0, sp.z);
    m.group.rotation.y = tigerYaw(sp, match.ball.pos);
    TIGER_ANIM.dt = dt;
    TIGER_ANIM.gesture = o.gesture;
    TIGER_ANIM.face = o.face;
    animatePlayer(m, TIGER_ANIM);
    if (sp.legs !== false) this.blob(m, sp.x, sp.z);
  }

  // Einmalige Effekte zu den Ereignissen dieses Schritts (vor dem Leeren der Liste).
  handleEvents(match) {
    this.steps++;
    if (MOTION.strike) for (const e of match.events) if (e.type === 'shot' || e.type === 'pass') this.played = e.playerId;
    for (const e of match.events) if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) this.shotBy = findAnyPlayer(match, e.playerId)?.team ?? null; // für den Auftaktsprung (alert)
    this.effects.handle(match);
    this.ballView.handle(match);
    this.foulFx(match);
    if (this.coaches?.length) {
      const teamOf = (id) => findAnyPlayer(match, id)?.team;
      for (const e of match.events) {
        if (e.type === 'shot' || (e.type === 'header' && e.onGoal)) this.coachShotTeam = teamOf(e.playerId);
        for (const c of this.coaches) {
          const plain = coachCue(c.team, e, teamOf, match.coachHeat ?? 0, this.coachShotTeam ?? null), cue = MOTION.edge ? temperCue(c.temper, plain) : plain;
          if (cue && (!c.st.cue || c.st.cue.prio <= cue.prio)) c.st.cue = cue;
          if (e.type === 'coachclash') c.st.clashT = COACH.clash;
          if (e.type === 'coachcard' && e.team === c.team && e.color === 'red') c.st.gone = true;
        }
        if (e.type === 'goal' || e.type === 'save' || e.type === 'post' || e.type === 'bar') this.coachShotTeam = null;
      }
    }
    if (this.tigerSt) {
      const teamOf = (id) => findAnyPlayer(match, id)?.team;
      for (const e of match.events) tigerReact(this.tigerSt, tigerCue(this.tigerSt, match, e, teamOf));
    }
    // Dreck: Grätschen, Fouls und Stürze hinterlassen Spuren.
    for (const e of match.events) {
      if (e.type === 'added_time') this.fourth?.st.queue.push(boardTime(e.minutes));
      if (e.type === 'sub') {
        this.fourth?.st.queue.push(boardSub(this.models.get(e.outId)?.number ?? '', this.models.get(e.inId)?.number ?? ''));
        // Abklatschen an der Mittellinie, dann trottet der Ausgewechselte raus (beim Anstoß stehen alle schon auf ihren Plätzen).
        const inc = match.players.find((q) => q.id === e.inId);
        this.warmOut.add(e.outId);
        if (this.hurtOff(match, e.outId)) continue;
        if (inc && subAtLine(match, inc) && this.models.has(e.outId)) this.leaving.push({ id: e.outId, x: inc.pos.x, z: inc.pos.z, t: 0, way: WAY_OUT[match.pitch.id] });
        const mi = this.models.get(e.inId);
        if (mi && subAtLine(match, inc)) Object.assign(mi, { reactGesture: 'abklatschen', reactTime: 0.6, gestT: 0 });
      }
      if (e.type === 'injury_off') this.hurtOff(match, e.playerId);
      // Ballannahme mit Brust oder Oberschenkel (Punkt 27): Ballhöhe im Moment der Berührung.
      if (e.type === 'touch') {
        const mt = this.models.get(e.playerId);
        const y = match.ball.pos.y;
        const tp = mt && match.players.find((q) => q.id === e.playerId);
        if (tp && tp.role !== 'gk' && y > CTRL_LOW && y < CTRL_HIGH) mt.ctrl = { kind: y > CTRL_CHEST ? 'brust' : 'schenkel', t: 0, side: thighSide(mt, variation(e.playerId, match.time) < 0.5 ? -1 : 1) };
        else if (BODY_SIM.foot && tp && tp.role !== 'gk' && y <= CTRL_LOW && this.prevTouch !== e.playerId && !(tp.kickAnim > 0)) mt.ctrl = { kind: 'fuss', t: 0, side: kickFoot(tp, match.ball, mt.footPref) };
      }
      if (e.type === 'miscontrol' && BODY_SIM.misc) {
        const mt = this.models.get(e.playerId);
        const tp = mt && match.players.find((q) => q.id === e.playerId);
        if (tp && tp.role !== 'gk') (mt.ctrl = null), (mt.misc = { t: 0, side: kickFoot(tp, match.ball, mt.footPref), under: e.kind === 'unterfuss' });
      }
      if (e.type === 'slide' || e.type === 'scrape') this.soil(e.playerId, 0.12);
      else if (e.type === 'tackle' || e.type === 'poke_won') this.soil(e.playerId, 0.03);
      else if (e.type === 'foul') this.soil(e.victimId, 0.1);
    }
    this.reactions(match);
    if (MOTION.talk) this.talk.feed(match, (p) => this.models.get(p.id)?.hash ?? 0);
    if (MOTION.quiet) this.quiet.feed(match);
    if (MOTION.quiet && match.events.some((e) => e.type === 'end')) this.hands.plan(match, this.shown);
  }

  // Kurze sichtbare Reaktionen auf Kontakte – nur aus Ereignissen, die die Simulation ohnehin
  // meldet (Festhalten, Foul, Ball an den Körper, gewonnener Zweikampf, ausgespielt).
  reactions(match) {
    const find = (id) => (id == null ? null : match.players.find((q) => q.id === id));
    const hitFrom = (victim, from, strength = 1) => {
      const m = victim && this.models.get(victim.id);
      if (!m) return;
      // Seite des Kontakts relativ zur Blickrichtung (Kreuzprodukt): dreht von der Seite weg.
      const dx = from ? from.pos.x - victim.pos.x : 0;
      const dz = from ? from.pos.z - victim.pos.z : 1;
      m.hitInfo ??= { t: 1, side: 1 };
      m.hitInfo.t = 1 - strength; // läuft von (1 − Stärke) bis 1
      m.hitInfo.side = victim.facing.x * dz - victim.facing.z * dx > 0 ? 1 : -1;
    };
    const mood = (id, face, time) => {
      const m = this.models.get(id);
      if (!m) return;
      m.faceHint = face;
      m.faceTime = time;
    };
    const sig = refereeSignal(match, attackDir);
    if (sig) this.refSignal = sig;
    for (const r of shotReactions(this.shotState, match)) {
      const m = this.models.get(r.id);
      if (!m) continue;
      m.reactGesture = r.gesture;
      m.reactTime = r.time;
      m.gestT = 0;
      if (r.face) mood(r.id, r.face, r.time);
    }
    // Torwart: Fangen (je nach Ballhöhe im Moment des Zugreifens), Fausten (beidhändig oder einhändig),
    // Abpraller – nur Darstellung.
    for (const p of match.players) {
      if (p.role !== 'gk') continue;
      const m = this.models.get(p.id);
      if (!m) continue;
      const holds = match.ball.holder === p.id;
      if (holds && !m.held && match.phase === 'play') (m.catchKind = catchKind(match.ball.pos.y)), (m.catchSince = 0);
      m.held = holds;
    }
    for (const e of match.events) {
      if (e.type === 'save') {
        const m = this.models.get(e.playerId);
        const p = find(e.playerId);
        if (m && p && e.punch) {
          const a = m.gkAngle ?? m.group.rotation.y;
          m.punchStyle = punchStyle((match.ball.pos.x - p.pos.x) * Math.cos(a) - (match.ball.pos.z - p.pos.z) * Math.sin(a));
        } else if (m && isFumble(e, match)) m.fumbleLeft = FUMBLE_T;
      }
      if (e.type === 'grab' || e.type === 'foul') {
        hitFrom(find(e.victimId), find(e.playerId), e.type === 'foul' ? 1 : 0.7);
        this.burst(e.playerId, e.victimId);
        this.burst(e.victimId, e.playerId);
      } else if (e.type === 'block' || e.type === 'deflected') {
        const p = find(e.playerId), m = this.models.get(e.playerId), b = match.ball.pos;
        if (m && p && p.role !== 'gk' && b.y < LEG_BLOCK.low) {
          // Flacher Schuss: Bein raus (seitlich/vorn aus Sicht der Figur)
          const a = m.group.rotation.y, dx = b.x - p.pos.x, dz = b.z - p.pos.z;
          m.blockT = 0;
          m.blockX = dx * Math.cos(a) - dz * Math.sin(a);
          m.blockZ = dx * Math.sin(a) + dz * Math.cos(a);
        } else hitFrom(p, null, 0.8);
        if (e.type === 'block') this.burst(e.playerId, match.ball.lastTouch); // gestreift: nur das Bein, kein Stoß
      }
      else if (e.type === 'tackle' || e.type === 'poke_won') {
        // Wer den Ball verloren hat: der nächste Gegner am Zweikampf.
        const p = find(e.playerId);
        if (!p) continue;
        let best = null;
        let bd = 1.4;
        for (const q of match.players) {
          if (q.team === p.team) continue;
          const d = Math.hypot(q.pos.x - p.pos.x, q.pos.z - p.pos.z);
          if (d < bd) (bd = d), (best = q);
        }
        hitFrom(best, p, 0.75);
        if (best) {
          mood(best.id, 'angry', 0.8);
          this.burst(p.id, best.id);
          this.burst(best.id, p.id);
        }
      } else if (e.type === 'beaten') mood(e.playerId, 'surprised', 0.7);
      else if (e.type === 'trick' && !e.ok) mood(e.playerId, 'angry', 0.7);
      else if (e.type === 'post' || e.type === 'bar') {
        const gk = match.players.find((q) => q.role === 'gk' && Math.sign(q.pos.x) === Math.sign(match.ball.pos.x));
        if (gk) mood(gk.id, 'surprised', 0.9);
      }
    }
  }

  // Fouls sichtbar machen (nur Darstellung, reactions.js): aus foul/no_call/advantage/card eine Szene für Gefoulten und Foulenden,
  // Gesten für alle anderen, Weg vom Platz bei Rot. Die Simulation wird nicht berührt; Variation kommt aus den Kennungen.
  foulFx(match) {
    const ref = match.referee;
    for (const e of match.events) {
      if (penaltyGoal(this.penState, e) && e.scorerId) {
        const m = this.models.get(e.scorerId);
        if (m) m.penaltyGoal = true;
      }
    }
    const cards = match.events.filter((e) => e.type === 'card');
    for (const e of match.events) {
      if (e.type === 'advantage') this.refState.advHold = 0.8;
      if (e.type === 'bump') {
        const sh = this.shown.get(e.playerId), plan = sh && !this.fouls.some((f) => f.vId === e.playerId || f.oId === e.playerId) && bumpPlan(e, sh.yaw);
        if (plan) this.fouls.push({ plan, vId: e.playerId, oId: null, t: 0, v0: { x: 0, z: 0, yaw: 0 }, a0: { x: 0, z: 0 }, cur: { x: 0, z: 0, yaw: 0 }, fr: {}, pl: {} });
        continue;
      }
      if (e.type !== 'foul' && e.type !== 'no_call' && e.type !== 'advantage') continue;
      const v = findAnyPlayer(match, e.victimId);
      const o = findAnyPlayer(match, e.playerId);
      const sv = v && this.shown.get(v.id);
      if (!v || !o || !sv || !this.shown.get(o.id)) continue;
      const myCards = cards.filter((c) => c.playerId === o.id);
      const sentOff = myCards.some((c) => c.color !== 'yellow');
      const plan = foulPlan(e, { air: isAerial(this.prevBall, sv), slide: o.state === 'tackle', poke: o.state === 'poke', hurtDown: v.state === 'down' });
      if (sentOff) plan.offAct = null; // der Ausgeschlossene geht gleich – kein Griff mehr
      this.fouls = this.fouls.filter((f) => f.vId !== v.id && f.oId !== o.id);
      this.fouls.push({ plan, vId: v.id, oId: o.id, t: 0, v0: { x: sv.x, z: sv.z, yaw: sv.yaw }, a0: { x: v.pos.x, z: v.pos.z }, cur: { x: 0, z: 0, yaw: 0 }, fr: {}, pl: {} });
      if (e.type !== 'foul') continue;
      // Nach dem Pfiff: Foulender hebt die Hände, der Gefoulte reklamiert, ein, zwei Mitspieler gehen zum Schiri.
      const wt = whistleTimes(plan, v.state === 'down');
      if (!sentOff) this.addCue(o.id, { g: 'unschuld', from: wt.off[0], to: wt.off[1] });
      if (wt.vic) this.addCue(v.id, { g: 'reklamieren', from: wt.vic[0], to: wt.vic[1] });
      if (ref)
        for (const c of refCrowd(match, o.id, v.id, ref, plan.penalty || myCards.length > 0, sentOff)) {
          const p = findAnyPlayer(match, c.id);
          this.addCue(c.id, { g: c.kind === 'protest' ? 'reklamieren' : 'schulter', from: 0.3, to: 2.6, mv: { x0: p.pos.x, z0: p.pos.z, x1: c.x, z1: c.z }, face: { x: ref.pos.x, z: ref.pos.z } });
        }
    }
    for (const e of match.events) {
      if (e.type !== 'card') continue;
      const p = findAnyPlayer(match, e.playerId);
      const sh = p && this.shown.get(p.id);
      this.refCue = { color: e.color, t: 0, x: sh ? sh.x : 0, z: sh ? sh.z : 0 };
      if (e.color === 'yellow' || !sh) continue;
      // Rot (auch Gelb-Rot): Kopf in die Hand, langsam zur Seitenlinie; Mitspieler trösten und schimpfen, die Gegner jubeln.
      const wk = { id: p.id, w: walkOffStart(match.pitch, sh), out: {}, delay: 0 };
      walkOffStep(wk.w, 0, wk.out);
      this.walkers.push(wk);
      for (const c of consolers(match, p)) {
        if (c.kind === 'troesten') this.addCue(c.id, { g: 'troesten', from: 0.8, to: 6, follow: p.id, s: c.s });
        else if (c.kind === 'schimpfen') this.addCue(c.id, { g: 'haende', from: 0.5, to: 3 });
        else this.addCue(c.id, { g: 'jubel', from: 0.6, to: 2.2 });
      }
    }
  }

  // Verletzt ausgewechselt: Er liegt noch – humpelt er von dort zur Linie, oder kommt die Trage? Sonst (Pause, Anstoß): false.
  hurtOff(match, id) {
    const p = findAnyPlayer(match, id), sh = this.shown.get(id);
    if (!sh || p?.state !== 'down' || match.phase !== 'setpiece') return false;
    const c = this.carried ? null : carryStart(p, sh, this.crowd?.rim);
    if (c) (this.carried = { ...c, yaw: sh.yaw }), ((this.crowd.rimMemo ??= {}).carry = this.carried);
    else {
      const w = limpStart(match.pitch, sh);
      this.walkers.push({ id, w, out: walkOffStep(w, 0), delay: 0, hurt: true, yaw: sh.yaw });
    }
    return true;
  }

  // Trage: Er liegt am Boden, bis die Sanitäter da sind, wird aufgeladen und hinausgetragen.
  carryFrame(match, dt) {
    const c = this.carried, m = c && this.models.get(c.id);
    if (!m) return;
    carryStep(c, this.crowd?.rim ?? [], match.pitch, dt);
    const k = c.load * c.load * (3 - 2 * c.load), axis = Math.atan2(c.dx, c.dz), to = Math.cos(c.yaw - axis) > 0 ? axis : axis + Math.PI, lift = CARRY.lift * k;
    this.stretcher ??= this.root.add(group(box(0.5, 0.08, 1.9, 0xc0392b), box(0.32, 0.04, 1.9, 0xd8e0e0, 0, 0.05))) && this.root.children.at(-1);
    this.stretcher.visible = c.load > 0 && !c.done;
    this.stretcher.position.set(c.x, lift, c.z);
    this.stretcher.rotation.y = axis;
    m.group.visible = !c.done;
    m.group.position.set(c.x, lift, c.z);
    m.group.rotation.y = c.yaw + Math.atan2(Math.sin(to - c.yaw), Math.cos(to - c.yaw)) * k;
    LIE_ANIM.dt = dt;
    LIE_ANIM.state = 'down';
    animatePlayer(m, LIE_ANIM);
    if (k > 0) {
      const from = snapPose(m);
      LIE_ANIM.state = 'acro';
      animatePlayer(m, LIE_ANIM);
      leg(m.bones, 'L', -0.05, 0.08, 0.3), leg(m.bones, 'R', -0.65, 1.15, 0.2); // das wunde Bein angewinkelt
      arm(m.bones, 'L', -0.15, 0.2, -0.1), arm(m.bones, 'R', -0.5, 1.2, -0.3);
      mixPose(m, from, k);
    }
    this.blob(m, c.x, c.z);
    if (c.done) (this.carried = null), (this.crowd.rimMemo.carry = null), (m.group.position.y = 0);
  }

  addCue(id, cue) {
    cue.from += this.clock;
    cue.to += this.clock;
    const list = this.cues.get(id) ?? [];
    this.cues.set(id, list.filter((c) => c.to > this.clock).concat(cue));
  }

  // Szenen und Gesten eine Spanne weiterschalten (sdt: Spielzeit seit dem letzten Bild, 0 in der Pause).
  stepFx(match, sdt) {
    this.clock += sdt;
    this.refState.advHold = Math.max(0, this.refState.advHold - sdt);
    for (const f of this.fouls) {
      f.t += sdt;
      const v = findAnyPlayer(match, f.vId);
      // Ohne Pfiff läuft die Simulation weiter: Der Ort der Szene wandert mit ihr.
      f.cur.x = f.v0.x + (f.plan.stopped || !v ? 0 : v.pos.x - f.a0.x);
      f.cur.z = f.v0.z + (f.plan.stopped || !v ? 0 : v.pos.z - f.a0.z);
      f.cur.yaw = f.v0.yaw;
      foulFrame(f.plan, f.t, f.fr);
      foulPlace(f.cur, f.fr, f.pl);
      if (match.pitch.boundary !== 'lines') keepInWalls(match.pitch, f);
    }
    this.fouls = this.fouls.filter((f) => f.t < f.plan.dur + 0.15);
    for (const w of this.walkers) {
      if ((w.delay -= sdt) > 0) continue;
      walkOffStep(w.w, sdt, w.out);
    }
    this.walkers = this.walkers.filter((w) => !w.out.done);
    if (this.refCue && (this.refCue.t += sdt) > 9) this.refCue = null;
  }

  // Wo und wie die Szene die Figur p zeigt: schreibt FOUL_OUT { on, x, z, yaw, act, actT, actW, actS, actVr } (sonst on = false).
  foulOf(p, simX, simZ, simYaw) {
    const o = FOUL_OUT;
    o.on = false;
    for (const f of this.fouls) {
      const isV = f.vId === p.id;
      if (!isV && f.oId !== p.id) continue;
      const { plan, fr, pl, t } = f;
      const T = plan.dur;
      if (!isV && !fr.lay) continue; // Grätsche/Stochern: der Foulende bleibt, wie ihn die Simulation zeigt
      const w = isV ? smoothstep(T - 0.35, T, t) : smoothstep(plan.stopped ? 0.5 : T - 0.4, plan.stopped ? 1.2 : T, t);
      const x = isV ? pl.vx : pl.ox;
      const z = isV ? pl.vz : pl.oz;
      const yaw = isV ? pl.vyaw : pl.oyaw;
      const own = plan.kind === 'bump'; // Zusammenstoß: nur die Haltung, Ort und Drehung aus der Simulation
      o.on = true;
      o.x = own ? simX : x + (simX - x) * w;
      o.z = own ? simZ : z + (simZ - z) * w;
      o.yaw = own ? simYaw : lerpAngle(yaw, simYaw, w);
      o.act = isV ? fr.vAct : fr.oAct;
      o.actT = isV ? fr.vT : fr.oT;
      o.actW = isV ? fr.vW : fr.oW;
      o.actS = plan.s;
      o.actVr = plan.vr;
    }
    return o;
  }

  // Gesten der anderen (Protest am Schiri, Trösten, Jubel): liefert die aktive Geste von p oder null; verschiebt dabei die Stelle
  // nach CUE (x, z, yaw, w = Anteil der Verschiebung 0…1).
  cueOf(p, simX, simZ, simYaw) {
    const list = this.cues.get(p.id);
    const o = CUE;
    o.g = null;
    o.w = 0;
    o.speed = -1;
    if (!list) return o;
    for (const c of list) {
      if (this.clock < c.from || this.clock >= c.to) continue;
      o.g = c.g;
      o.s = c.s ?? 1;
      o.kind = c.g;
      if (c.mv) {
        const e = smoothstep(c.from, c.from + CUE_RUN, this.clock) * (1 - smoothstep(c.to - CUE_RUN, c.to, this.clock));
        o.x = simX + (c.mv.x1 - c.mv.x0) * e;
        o.z = simZ + (c.mv.z1 - c.mv.z0) * e;
        o.yaw = lerpAngle(simYaw, Math.atan2(c.face.x - o.x, c.face.z - o.z), smoothstep(c.from, c.from + 0.4, this.clock));
        o.w = e > 0 ? 1 : 0;
      } else if (c.follow) {
        const wk = this.walkers.find((q) => q.id === c.follow);
        if (!wk || wk.delay > 0) continue;
        const e = smoothstep(c.from, c.from + 1.2, this.clock) * (1 - smoothstep(c.to - 1, c.to, this.clock));
        const a = wk.out.angle ?? 0;
        const wx = wk.w.x;
        const wz = wk.out.z ?? wk.w.z;
        const lx = -CONSOLE_AT.side * o.s; // der Gehende steht rechts (s = 1) bzw. links neben ihm, etwas vor ihm
        const lz = -CONSOLE_AT.behind;
        o.x = simX + (wx + lx * Math.cos(a) + lz * Math.sin(a) - simX) * e;
        o.z = simZ + (wz - lx * Math.sin(a) + lz * Math.cos(a) - simZ) * e;
        o.yaw = lerpAngle(simYaw, a, e);
        o.w = e > 0 ? 1 : 0;
        o.speed = e > 0.5 ? (wk.out.speed ?? 0) : -1;
      }
      break;
    }
    return o;
  }

  // Zweikampf: Schulter rein (reactions.js duelPairs, dazu der Stoß nach Ereignissen). Das Anlehnen blendet
  // weich ein und aus; die Richtung zum Gegner (in der Figur) wird geglättet, damit sie nicht zuckt.
  duelState(m, p, o, match, duels, angle, dt) {
    let want = 0;
    let foe = null;
    let shield = 0;
    let hold = 0;
    let held = 0;
    for (const d of duels) if (d.id === p.id) (want = d.k), (foe = d.foe), (shield = d.shield ? 1 : 0), (hold = d.hold ? 1 : 0), (held = d.held ? 1 : 0);
    const b = m.duelBurst;
    if (b && (b.t -= dt) > 0) {
      want = 1;
      foe ??= b.foe;
    } else m.duelBurst = null;
    const k = m.duelK ?? 0;
    m.duelK = k + (want - k) * Math.min(1, dt * (want > k ? DUEL_ON : DUEL_OFF));
    m.duelPush = b ? Math.max(0, b.t / DUEL_BURST) : Math.max(0, (m.duelPush ?? 0) - dt / DUEL_BURST);
    m.duelShield = (m.duelShield ?? 0) + (shield - (m.duelShield ?? 0)) * Math.min(1, dt * 6);
    m.duelHold = (m.duelHold ?? 0) + (hold - (m.duelHold ?? 0)) * Math.min(1, dt * 6);
    m.duelHeld = (m.duelHeld ?? 0) + (held - (m.duelHeld ?? 0)) * Math.min(1, dt * 6);
    o.duel = 0;
    o.duelPush = 0;
    o.duelAt = null;
    if (foe != null) m.duelFoe = foe;
    const f = m.duelK > 0.01 && m.duelFoe != null ? match.players.find((q) => q.id === m.duelFoe) : null;
    if (!f) return void (m.duelX = m.duelZ = null);
    const dx = f.pos.x - p.pos.x;
    const dz = f.pos.z - p.pos.z;
    const l = Math.hypot(dx, dz) || 1;
    // Richtung in der Figur als Vektor glätten (kein Wrap bei ±180°), dann als Winkel weitergeben.
    const bearing = foeBearing(angle, dx / l, dz / l);
    const c = Math.min(1, dt * 10);
    m.duelX = (m.duelX ?? Math.sin(bearing)) + (Math.sin(bearing) - (m.duelX ?? Math.sin(bearing))) * c;
    m.duelZ = (m.duelZ ?? Math.cos(bearing)) + (Math.cos(bearing) - (m.duelZ ?? Math.cos(bearing))) * c;
    o.duel = m.duelK;
    o.duelDir = Math.atan2(m.duelX, m.duelZ);
    o.duelShield = m.duelShield;
    o.duelPush = m.duelPush;
    o.duelHold = m.duelHold;
    o.duelHeld = m.duelHeld;
    const b2 = MOTION.press ? this.models.get(f.id)?.bones : null;
    o.duelAt = b2 ? b2.upperArmL.getWorldPosition((m.duelAt ??= new THREE.Vector3())).add(b2.upperArmR.getWorldPosition(ARM_AT)).multiplyScalar(0.5) : null; // Mitte zwischen seinen Schultern
    if (o.duelAt) o.duelAt.y -= p.id < f.id ? 0.12 : 0.24; // beide Hände nicht auf derselben Höhe
  }

  // Kontakt im Zweikampf: kurzer Stoß (Schulter rein), auch wenn der Ball danach schon weg ist.
  burst(id, foeId) {
    const m = id != null && this.models.get(id);
    if (m && foeId != null) m.duelBurst = { t: DUEL_BURST, foe: foeId };
  }

  // Kopfball kommt: Der Ball fliegt in Kopfhöhe auf den Spieler zu (aus Ballposition und
  // -tempo vorausberechnet, ohne Einfluss aufs Spiel). 0 → 1 bis zum erwarteten Kontakt;
  // so springt er ab und holt aus, bevor die Simulation den Kopfball meldet.
  headerPrep(p, m, ball, dt) {
    m.headPrep = Math.max(0, (m.headPrep ?? 0) - dt * 3);
    if (p.role === 'gk' || p.state !== 'normal' || ball.holder || ball.pos.y < 1.0) return;
    const vx = ball.vel.x;
    const vz = ball.vel.z;
    const v2 = vx * vx + vz * vz;
    if (v2 < 4) return;
    const rx = p.pos.x - ball.pos.x;
    const rz = p.pos.z - ball.pos.z;
    const t = (rx * vx + rz * vz) / v2; // Zeit bis zum nächsten Punkt
    if (t <= 0 || t > 0.25) return;
    const mx = rx - vx * t;
    const mz = rz - vz * t;
    if (mx * mx + mz * mz > 0.55) return;
    const y = ball.pos.y + ball.vel.y * t - 4.9 * t * t;
    const top = 1.75 * (p.look?.height ?? 1) + 0.35;
    if (y < 1.35 || y > top) return;
    // Kontakt passiert kurz vor der engsten Stelle (Reichweite des Kopfes): dort voll ausgeholt.
    m.headPrep = Math.max(m.headPrep, Math.min(1, 1 - (t - 0.08) / 0.17));
  }

  // Flache Ballannahme (player/motion.js touch): Der Ball rollt auf den Spieler zu (aus Ballposition und -tempo relativ zu ihm
  // vorausberechnet, ohne Einfluss aufs Spiel) – der Fuß geht ihm RECV_T s vorher entgegen, federt nach der Berührung mit ihm zurück und
  // setzt ab. RECV_D: Abstand bei der Berührung, gemessen im Median 0,55 m (446 Annahmen auf drei Plätzen).
  receive(p, m, match, angle, dt) {
    const b = match.ball, r = (m.reach ??= { side: 1, x: 0, z: 0, w: 0 }), c = m.ctrl?.kind === 'fuss' ? m.ctrl : null;
    let want = 0, x = b.pos.x - p.pos.x, z = b.pos.z - p.pos.z;
    if (c) want = 1 - smoothstep(0.3, 1, c.t);
    else if (p.role !== 'gk' && !b.holder && b.pos.y < CTRL_LOW && b.lastTouch !== p.id && !(m.kickPrep > 0) && !(p.kickAnim > 0)) {
      const vx = b.vel.x - p.vel.x, vz = b.vel.z - p.vel.z, v = Math.hypot(vx, vz), near = v > 1 ? -(x * vx + z * vz) / v : -1; // Weg bis zur engsten Stelle
      const miss2 = x * x + z * z - near * near, t = near > 0 && miss2 < 0.2 ? (near - Math.sqrt(Math.max(0, RECV_D * RECV_D - miss2))) / v : 9;
      if (t < RECV_T) (want = 1 - Math.max(0, t) / RECV_T), (x += vx * Math.max(0, t)), (z += vz * Math.max(0, t));
    }
    if (p.state !== 'normal') want = 0;
    const fresh = want > 0 && r.w <= 0;
    if (fresh) r.side = c ? c.side : kickFoot(p, b, m.footPref);
    if (want > 0) (r.x = x * Math.cos(angle) - z * Math.sin(angle)), (r.z = x * Math.sin(angle) + z * Math.cos(angle));
    if (fresh) r.sole = MOTION.sole && !c && r.z > SOLE.front && Math.hypot(p.vel.x, p.vel.z) < SOLE.speed && variation(p.id, match.time) < (SOLE.share[match.pitch.base ?? match.pitch.id] ?? 0);
    r.w += Math.max(-dt / 0.12, Math.min(dt / 0.06, want - r.w));
    if (r.w < 0.001) r.w = 0;
    return r;
  }

  // Ballführen (player/lead.js): sein Ball, flach am Fuß – Lage und Tempo relativ zu ihm, in der Figur.
  leading(p, m, match, angle, dt) {
    const b = match.ball, c = Math.cos(angle), n = Math.sin(angle), x = b.pos.x - p.pos.x, z = b.pos.z - p.pos.z, vx = b.vel.x - p.vel.x, vz = b.vel.z - p.vel.z;
    const own = b.lastTouch === p.id && b.lastAction === 'dribble' && !b.holder && b.pos.y < 0.35 && p.role !== 'gk' && p.state === 'normal' && !(m.reach?.w > 0) && !(m.kickPrep > 0) && !(p.kickAnim > 0) && !m.strike && !m.misc && x * x + z * z < 1.5;
    const speed = Math.hypot(p.vel.x, p.vel.z), room = MOTION.room && own && speed > LEAD.run;
    if (room) this.roomFor = { x: x * c - z * n, z: x * n + z * c, angle };
    if (!own && !m.lead) return null;
    return stepLead((m.lead ??= newLead()), { own, room: room ? this.room : null, cool: p.kickCooldown, x: x * c - z * n, z: x * n + z * c, vx: vx * c - vz * n, vz: vx * n + vz * c, speed, phase: m.phase ?? 0 }, dt);
  }

  // Ausholen: Die Simulation plant Schuss oder Pass (p.pending) und der Spieler ist am Ball –
  // in ~0,14 s bis zum vollen Ausholen, sonst zurück in die Laufbewegung. Nicht, solange er vor einem Rückpass abbremst (takeball.js).
  kickPrep(p, m, ball, dt) {
    const t = p.pending?.type;
    const near = Math.hypot(p.pos.x - ball.pos.x, p.pos.z - ball.pos.z) < 1.4 && ball.pos.y < 0.8;
    if (m.runup?.prep > 0) return void (m.kickPrep = m.runup.prep);
    const on = p.kickAnim <= 0 && (t === 'shoot' || t === 'pass') && !p.pending.turning && near && p.state === 'normal' && ball.holder !== p.id;
    m.kickPrep = on ? Math.min(1, (m.kickPrep ?? 0) + dt / 0.14) : Math.max(0, Math.min(1, m.kickPrep ?? 0) - dt / 0.1);
  }

  // Abspiel (player/strike.js): Gerade gespielt – er holt noch aus, der gezeigte Ball wartet am Fuß. Nicht bei Einwurf, Abwurf, Hacke und nach dem Anlauf.
  strike(p, m, match, x, z, dt) {
    if (this.played === p.id) {
      this.played = null;
      const at = this.ball.getWorldPosition(BALL_AT), foot = m.kickOn ? m.kickSide : p.kickSide ? -p.kickSide : kickFoot(p, { pos: at }, m.footPref), rel = match.keeperRelease;
      const ok = m.clock.kickAnim > 0 && p.kickSurf && p.kickSurf !== 'hacke' && p.state === 'normal' && !(rel?.id === p.id && match.time - rel.time < 0.5) && m.inSince == null && m.runup?.surf === undefined && !p.acro;
      m.strike = ok ? startStrike(p, at, m.kickPrep ?? 0, foot, x, z, m.group.rotation.y) : null;
      if (m.strike) (m.strike.kick = match.ball.lastAction === 'shoot' ? 'shot' : 'pass'), (m.kickSide = foot), (m.kickOn = true), (m.strike.thigh = m.bones[foot > 0 ? 'upperLegR' : 'upperLegL'].rotation.x);
    }
    const S = m.strike;
    if (!S) return;
    stepStrike(S, x, z, dt, match.ball.lastTouch !== p.id || match.phase !== 'play');
    if (p.state !== 'normal' || S.after >= 0.3) m.strike = null;
    else if (!S.out) this.ballView.waitAt(S.bx, S.by, S.bz, S.bvx, S.bvz);
  }

  // Torwart duckt sich weg: harter Ball in Kopfhöhe knapp an ihm vorbei (vorausberechnet).
  keeperDuck(p, m, ball, dt) {
    m.duck = Math.max(0, (m.duck ?? 0) - dt / 0.45);
    if (m.duck > 0 || p.role !== 'gk' || p.state !== 'normal' || p.diveAnim > 0 || ball.holder) return;
    const vx = ball.vel.x;
    const vz = ball.vel.z;
    const v2 = vx * vx + vz * vz;
    if (v2 < 144) return; // unter 12 m/s duckt sich keiner
    const rx = p.pos.x - ball.pos.x;
    const rz = p.pos.z - ball.pos.z;
    const t = (rx * vx + rz * vz) / v2;
    if (t <= 0 || t > 0.18) return;
    const mx = rx - vx * t;
    const mz = rz - vz * t;
    const y = ball.pos.y + ball.vel.y * t - 4.9 * t * t;
    if (mx * mx + mz * mz > 0.36 || y < 1.4 || y > 2.2) return;
    m.duck = 1; // läuft rückwärts von 1 → 0 (Animation nutzt 1 − duck)
  }

  soil(id, amount) {
    if (id == null || this.dirtRate <= 0) return;
    const level = Math.min(1, (this.dirt.get(id) ?? 0) + amount * this.dirtRate);
    this.dirt.set(id, level);
    const m = this.models.get(id);
    if (m) setKitDirt(m, level, this.dirtColor);
  }

  dispose() {
    this.effects.dispose();
    this.weather.dispose();
    this.ballView.dispose();
    this.incidents.dispose();
    this.scene.remove(this.root);
    this.root.traverse((o) => o.geometry?.dispose());
    for (const m of this.models.values()) disposeKit(m);
    if (this.referee) disposeKit(this.referee);
    if (this.tiger) disposeKit(this.tiger);
    for (const c of [...(this.coaches ?? []), ...this.assistants, ...(this.fourth ? [this.fourth] : []), ...(this.interview?.models ?? []).map((model) => ({ model }))]) disposeKit(c.model);
    if (this.interview?.table) disposeTable(this.interview.table);
    this.fourth?.map.dispose();
    this.fourth?.board.material.dispose();
    this.mastShadeMesh?.material.alphaMap?.dispose();
    this.mastShadeMesh?.material.dispose();
    this.blobs.geometry.dispose();
    // Schattenflecken: eigene Maske und eigenes Material je Spielansicht.
    this.blobs.material.alphaMap?.dispose();
    this.blobs.material.dispose();
    this.blobs.dispose();
  }

  // Nasse Spieler und nasser Ball: Trikots malen ihre Nässe in den Atlas (setKitWet: satter, Falten,
  // klebende Stellen), dazu ein leichter Materialfaktor je Team-Atlas. Glanz an Kanten: Post-Shader.
  syncWetLook() {
    const w = Math.round(Math.min(1, this.weather.state.wet) * 20) / 20;
    const snowy = this.weather.state.snow > 0.3;
    if (w === this.wetLook && snowy === this.snowLook) return;
    (this.wetLook = w), (this.snowLook = snowy);
    for (const a of this.atlases.values()) a.material?.color.setScalar(1 - 0.06 * w); // der Rest steckt im Atlas (setKitWet)
    this.referee?.mesh?.material.color.setScalar(1 - 0.12 * w);
    // Ball: nass etwas dunkler, im Schnee farbig (weather.js SNOW_PLAY), sonst etwas heller (hebt sich vom Weiß durch seine Kante ab).
    const snow = snowy && !this.weather.state.heated;
    if (snow && SNOW_PLAY.on) this.ball.material.color.setRGB(...SNOW_PLAY.ball);
    else this.ball.material.color.setScalar(1 - 0.12 * w + (snow ? 0.06 : 0));
  }

  // Kontaktschatten: ein gerasterter Fleck unter jeder Figur, alle in einem Draw Call.
  // Wird mit der Höhe über dem Boden kleiner und blasser.
  makeBlobs() {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const ctx = c.getContext('2d');
    // Weiß malen: three.js liest die Alpha-Maske aus dem Grünkanal (schwarz wäre überall 0).
    ctx.fillStyle = '#fff';
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot((x - 7.5) / 7.5, (y - 7.5) / 7.5);
        // innen voll, außen gedithert – harte Pixel, kein weicher Verlauf
        const a = d < 0.55 ? 1 : d < 1 ? (1 - d) / 0.45 : 0;
        if (a * 16 > bayer[(y % 4) * 4 + (x % 4)]) ctx.fillRect(x, y, 1, 1);
      }
    const tex = pixelTexture(c);
    // Bis Phase 5 waren die Flecken unsichtbar: schwarze Maske (Grünkanal 0) und alphaTest 0,5
    // über einer Deckkraft von 0,3 – beides verwarf jedes Pixel. Die Maske ist 0 oder 1, daher
    // reicht alphaTest 0,1. Dichte je Instanz (Farbe rot = 0…1): gerastert ausgedünnt, so wird der
    // Ballschatten mit der Höhe lichter, ohne weichen Verlauf.
    const mat = keepAlpha(new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: tex, transparent: true, opacity: 0.3, depthWrite: false, alphaTest: 0.1 }));
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDensity;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDensity = instanceColor.r;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDensity;').replace(
        '#include <alphatest_fragment>',
        `#include <alphatest_fragment>
        vec2 bc = mod(floor(gl_FragCoord.xy), 2.0);
        if (vDensity < (bc.x * 2.0 + bc.y * 3.0 - bc.x * bc.y * 4.0 + 0.5) / 4.0) discard;`,
      );
    };
    mat.customProgramCacheKey = () => 'blob';
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const n = (this.models.size + 11) * (MASTS.on ? 5 : 1); // + Ball, Schiri, Tim, zwei Trainer, zwei Assistenten, vierter Offizieller, drei am Moderatorentisch; dazu je vier Mastschatten
    this.blobs = new THREE.InstancedMesh(geo, mat, n);
    this.blobs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    this.blobs.frustumCulled = false;
    this.blobs.renderOrder = -1;
    this.root.add(this.blobs);
    this.blobIndex = 0;
    this.masts = [];
  }

  // model: Figur (Größe aus Sprunghöhe/Bodenlage) oder null mit fester Größe (Ball).
  blob(model, x, z, size = 1, density = 1) {
    const h = model?.lift ?? 0;
    const k = model ? (model.grounded ? 1.35 : Math.max(0.35, 1 - h * 1.4)) : size;
    const m = (this._m ??= new THREE.Matrix4());
    if (model) m.makeScale(0.7 * k, 1, 0.5 * k).setPosition(x, 0.012, z);
    else m.makeScale(k, 1, k).setPosition(x, 0.013, z);
    const i = this.blobIndex++;
    this.blobs.setMatrixAt(i, m);
    this.blobs.instanceColor.setX(i, density);
    if (model) for (const [mx, my, mz] of this.masts) this.mastShadow(x - mx, z - mz, my, x, z, h, model.grounded);
  }

  // Schatten von einem Flutlichtmast: flacher Streifen vom Fuß weg vom Mast, so lang, wie es Höhe und Entfernung der Lampe ergeben.
  mastShadow(dx, dz, high, x, z, lift, lying) {
    const d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, L = Math.min(MASTS.max, ((lying ? 0.5 : MASTS.tall) * d) / high), at = (lift * d) / high + L / 2, w = MASTS.wide;
    this._m.set(ux * L, 0, -uz * w, x + ux * at, 0, 1, 0, 0.011, uz * L, 0, ux * w, z + uz * at, 0, 0, 0, 1);
    const i = this.blobIndex++;
    this.blobs.setMatrixAt(i, this._m);
    this.blobs.instanceColor.setX(i, MASTS.density);
  }

  // Flutlichtmasten des Spielorts (nur abends): lights = Lampenköpfe aus venues/*.js.
  setMasts(L, lights) {
    this.masts = MASTS.on && L.flood ? (lights?.heads ?? []).filter((h) => h[1] >= MASTS.min).slice(0, 4) : [];
  }

  endBlobs() {
    const m = (this._m ??= new THREE.Matrix4());
    m.makeScale(0, 0, 0);
    for (let i = this.blobIndex; i < this.blobs.count; i++) this.blobs.setMatrixAt(i, m);
    this.blobs.instanceMatrix.needsUpdate = true;
    this.blobs.instanceColor.needsUpdate = true;
    this.blobIndex = 0;
  }

  // Einwurf: Anlauf, Ballhalten und Wurf des Werfers (nur Darstellung). Die Simulation hält ihn auf dem
  // Punkt; er wird bis zu THROW_STEPS dahinter gezeigt und läuft an. Nach dem Loslassen läuft der Wurf
  // IN_T Sekunden (m.inSince), der Fortschritt des Anlaufs (m.inU) bleibt dafür erhalten.
  throwInState(m, p, match, tin, dt) {
    const mine = tin && tin.id === p.id ? tin : null;
    const sp = match.setPiece;
    const holds = match.ball.holder === p.id && p.role !== 'gk' && sp?.type === 'throwin' && sp.takerId === p.id;
    if (m.heldIn && !holds && p.kickAnim > 0) (m.inSince = 0), (m.inAt = { x: p.pos.x, z: p.pos.z, a: Math.atan2(p.facing.x, p.facing.z) }); // Ball losgelassen: Wurf beginnt
    m.heldIn = holds;
    if (m.inSince != null && (m.inSince += dt) > IN_T) (m.inSince = null), (m.inU = 0);
    if (mine) (m.inDir = mine.dir), (m.inU = mine.u);
    const prev = m.inOff ?? 0;
    const target = mine ? mine.off : 0;
    // Wirft er früher, als der Anlauf dauert, schiebt er sich schnell an den Punkt (kein Sprung).
    m.inOff = target >= prev ? target : Math.max(target, prev - 6 * dt);
    m.inSpeed = dt > 0 ? Math.min(7, Math.max(0, (prev - m.inOff) / dt)) : 0;
    m.inTurn = mine ? mine.turn : 1;
    m.inPick = sp?.lineup && sp.type === 'throwin' && sp.takerId === p.id && !sp.taken ? sp.lineup.up : m.inSince != null ? m.inPick : 0; // hebt den Ball auf (sim/lineup.js)
    // Die Simulation lässt ihn nach dem Wurf sofort loslaufen: Er bleibt stehen, bis der Wurf zu Ende ist, und holt dann mit IN_CATCH m/s auf.
    const A = m.inAt;
    if (!A) return;
    if (p.state !== 'normal' || Math.hypot(A.x - p.pos.x, A.z - p.pos.z) > 4) return void (m.inAt = null);
    if (m.inSince != null) return void (A.v = 0);
    const dx = A.x - p.pos.x, dz = A.z - p.pos.z, d = Math.hypot(dx, dz), v = Math.hypot(p.vel.x, p.vel.z) + IN_CATCH, step = Math.min(d, v * dt);
    A.v = dt > 0 ? step / dt : 0;
    if (d - step < 0.02) return void (m.inAt = null);
    (A.x -= (dx / d) * step), (A.z -= (dz / d) * step);
  }

  // Der Ball liegt in beiden Händen (Mitte der Hände = Ballmitte), solange der Werfer anläuft und ausholt.
  throwInCarry(m, o) {
    if (!(o.tinRun > 0 && !(o.tinT > IN_REL_AT)) && !(o.pick >= 0.5 && !(o.tinT > 0))) return;
    const bn = m.bones;
    m.group.updateMatrixWorld(true);
    bn.lowerArmL.localToWorld(HAND.set(0, -0.24, 0));
    bn.lowerArmR.localToWorld(HAND2.set(0, -0.24, 0));
    this.ballView.holdAt((HAND.x + HAND2.x) / 2, (HAND.y + HAND2.y) / 2, (HAND.z + HAND2.z) / 2);
  }

  // Parade mit Ziel (player/save.js): Flugbahn vorausrechnen, sichtbaren Ball bis zu den Händen weiterfliegen lassen, danach aufstehen.
  keeperSave(m, p, match, dt) {
    const K = (m.save ??= newSave()), { pitch } = match, goalX = -attackDir(match, p.team) * pitch.halfLength, g = m.group;
    if (match.phase === 'shootout' || (match.phase !== 'play' && !K.on && !K.own)) return null;
    const cross = !!match.pass?.cross && match.pass.team !== p.team, reach = match.phase === 'play' && inHandZone(pitch, p.pos, goalX, 0.2) && !(p.catchCooldown > 0) ? handReach(match, p) : 0;
    const { pos, vel } = match.ball, t = (goalX - pos.x) / vel.x, wide = keepOn(match, 'judge') && Math.abs(pos.z + vel.z * t) > pitch.goalHalfWidth + KEEP.wide; // klar vorbei: Er lässt ihn durch
    const can = (at) => inHandZone(pitch, at, goalX, 0.2) && at.y < (cross ? KEEPER_CLAIM_Y : 2.3) && (cross || (t > 0 && !wide));
    planSave(K, p, match.ball, { pos: g.position, yaw: g.rotation.y, scale: g.scale.x || 1, hipY: m.rest.hips[1], hip: m.bones.hips.position.y, reach, can, dt });
    if (K.ball.on) this.ballView.place(K.ball.x, K.ball.y, K.ball.z, K.ball.hold);
    if (K.done) (m.diveRec = { t: 0, side: K.side, far: K.far, fz: K.hz }), (m.diveHigh = K.high);
    return K;
  }

  // Torwart: Grundstellung, sobald ein Gegner in Schussweite am Ball ist (0…1), und Auftaktsprung beim Schuss (m.split; player/keeper.js).
  alert(m, p, match, goalX, dt) {
    const ball = match.ball, far = Math.hypot(ball.pos.x - goalX, ball.pos.z), near = Math.min(ALERT.near, ALERT.share * match.pitch.halfLength), v = Math.hypot(p.vel.x, p.vel.z);
    if (this.shotBy != null && this.shotBy !== p.team && p.state === 'normal' && v < ALERT.slow && far < near * 1.5) m.splitT = 0;
    if (m.splitT != null && (m.splitT += dt) >= SPLIT_T) m.splitT = null;
    m.split = m.splitT == null ? 0 : splitStep(m.splitT);
    if (m.splitT != null) return 1;
    return match.phase === 'play' && !ball.holder && match.lastTouchTeam !== p.team && far < near ? ALERT.k * (1 - Math.min(1, Math.max(0, v - ALERT.slow))) : 0;
  }

  // Abschlag und Abwurf mit Vorlauf (player/release.js), nicht, solange er noch von einer Parade aufsteht. true: Die Haltung kommt von dort.
  releasing(m, p, o, match, since, lofted, yaw) {
    const holds = match.phase === 'play' && match.ball.holder === p.id && !o.catchKind && !o.save?.own && !o.save?.up && !(m.clock.diveAnim > 0), plan = holds ? releasePlan(match, p) : null, at = m.group.position;
    const gap = plan?.mate ? Math.hypot(plan.mate.pos.x - p.pos.x, plan.mate.pos.z - p.pos.z) : 0;
    const R = (m.release = p.state === 'normal' ? planRelease(m.release, { plan, since, lofted, gap, hash: m.hash, foot: m.footPref > 0 ? 1 : -1 }) : null);
    if (!R) return false;
    o.holding = null;
    o.kick = 'shot';
    o.kickPrep = R.throws || R.t > 0 ? 0 : kickPrepAt(R);
    o.kickAnim = R.throws ? 0 : kickAnimAt(R);
    if (R.throws) o.throwT = 0.44 + R.t / 0.5 < 1 ? Math.max(0.001, 0.44 + R.t / 0.5) : 0;
    else if (R.hand) dropBall(R, R.hand, at.x, at.z, yaw);
    return true;
  }

  // Der gezeigte Ball dazu: erst in der Hand, beim Abschlag dann im freien Fall zum Fuß; ab der Freigabe fliegt er selbst.
  releaseBall(m, match) {
    const R = m.release, b = match.ball.pos;
    if (R.t > 0) return;
    m.group.updateMatrixWorld(true);
    m.bones[`lowerArm${(R.throws ? 1 : KICKS[R.kind].same ? R.foot : -R.foot) > 0 ? 'R' : 'L'}`].localToWorld(HAND.set(0, -0.36, 0));
    if (R.ball) return this.ballView.waitAt(R.bx, R.by, R.bz, 0, 0);
    const w = Math.min(1, (R.t + R.lead) / 0.1); // aus der Haltung vor der Brust in die Hand
    R.hand = { x: HAND.x, y: HAND.y, z: HAND.z };
    this.ballView.waitAt(b.x + (HAND.x - b.x) * w, b.y + (HAND.y - b.y) * w, b.z + (HAND.z - b.z) * w, 0, 0);
  }

  // Der Ball folgt den Händen des Torwarts, solange er fängt, wirft oder den Ball fallen lässt
  // (die Simulation hat ihn da schon an der Brust bzw. losgeschickt).
  keeperCarry(m, o) {
    const bn = m.bones;
    const dived = !!(o.dive && o.dive.caught), S = o.save;
    if (S?.up ? S.hit === 'gefangen' && S.t >= 0 && !S.ball.on : dived && m.diveRec?.far != null) {
      m.group.updateMatrixWorld(true);
      bn.lowerArmL.localToWorld(HAND.set(0, -0.27, 0));
      bn.lowerArmR.localToWorld(HAND2.set(0, -0.27, 0));
      return this.ballView.holdAt((HAND.x + HAND2.x) / 2, (HAND.y + HAND2.y) / 2, (HAND.z + HAND2.z) / 2);
    }
    if (!(o.catchKind || dived || (o.throwT > 0 && o.throwT < 0.44) || (o.drop > 0 && o.drop < 0.5))) return;
    m.group.updateMatrixWorld(true);
    if (o.catchKind || dived) {
      bn.lowerArmL.localToWorld(HAND.set(0, -0.24, 0));
      bn.lowerArmR.localToWorld(HAND2.set(0, -0.24, 0));
      this.ballView.holdAt((HAND.x + HAND2.x) / 2, (HAND.y + HAND2.y) / 2 - 0.2, (HAND.z + HAND2.z) / 2);
    } else if (o.throwT > 0) {
      bn.lowerArmR.localToWorld(HAND.set(0, -0.36, 0.03));
      this.ballView.holdAt(HAND.x, HAND.y, HAND.z);
    } else {
      // Linke Hand hält den Ball vor den Körper, ab 0,15 fällt er zum Fuß, der ihn bei 0,5 trifft.
      bn.lowerArmL.localToWorld(HAND.set(0, -0.36, 0));
      bn.footR.localToWorld(HAND2.set(0, -0.04, 0.2));
      const f = Math.min(1, Math.max(0, (o.drop - 0.15) / 0.35)) ** 2;
      this.ballView.holdAt(HAND.x + (HAND2.x - HAND.x) * f, HAND.y + (HAND2.y + 0.1 - HAND.y) * f, HAND.z + (HAND2.z - HAND.z) * f);
    }
  }

  // Wer sich am Rand aufwärmen soll (alle WARM_RECHECK s neu): Heim WARMUP_HOME, Gast WARMUP_AWAY Bankspieler.
  // Wer schon dabei ist, bleibt (Zustand bleibt erhalten), wer eingewechselt wurde, fällt heraus.
  pickWarmers(match) {
    const next = [];
    const home = match.homeTeam ?? 0;
    for (const team of [home, 1 - home]) {
      if (!warmupTime(match, team)) continue;
      // Auf dem Ascheplatz (knappstes Budget) wärmt sich mit Tim am Rand nur die Heimmannschaft auf.
      const picks = warmupPicks(match, team, team === home ? WARMUP_HOME : this.tiger && match.pitch.id === 'ascheplatz' ? 0 : WARMUP_AWAY, this.warmOut, this.warm.map((w) => w.id));
      picks.forEach((b, lane) => {
        if (!this.models.has(b.id)) return;
        const old = this.warm.find((w) => w.id === b.id);
        if (old && old.lane === lane) return next.push(old);
        const spot = warmupSpot(match, team, lane);
        // Jeder fängt an anderer Stelle im Ablauf an, damit nicht alle dasselbe tun.
        if (spot) next.push({ id: b.id, team, lane, st: { x0: spot.x0, x1: spot.x1, z: spot.z, t: 14 * lane + 23 * team, u: 0.15 + 0.5 * lane } });
      });
    }
    this.warm = next;
  }

  // Aufwärmer zeichnen: laufen, hopsen, dehnen (nur Darstellung, die Simulation kennt sie nur als Bankspieler).
  warmup(match, dt) {
    if (!this.warmOn) return;
    if ((this.warmLeft -= dt) <= 0) (this.warmLeft = WARM_RECHECK), this.pickWarmers(match);
    if (match.incident?.type === 'gewitter' || match.phase === 'ended') return;
    for (const w of this.warm) {
      const m = this.models.get(w.id);
      if (!m || match.players.some((q) => q.id === w.id)) continue; // gerade eingewechselt: bis zur nächsten Wahl nichts zeichnen
      const o = warmupStep(w.st, dt, WARM_OUT);
      m.group.visible = true;
      m.group.position.set(o.x, 0, o.z);
      m.group.rotation.y = o.angle;
      WARM_ANIM.speed = o.speed;
      WARM_ANIM.dt = dt;
      WARM_ANIM.gesture = o.gesture;
      animatePlayer(m, WARM_ANIM);
      this.blob(m, o.x, o.z);
    }
  }

  // Figur eines Spielers im Trikot seiner Rolle: Torwarttrikot nur, wer gerade im Tor steht.
  buildModel(match, p, number) {
    const team = match.teams[p.team];
    const keeper = p.role === 'gk';
    const model = createPlayerModel(p.look, keeper ? team.keeperKit : team.kit, { number, keeper, sponsor: team.sponsor ?? null, sleeve: team.sleeve ?? null, atlas: typeof document !== 'undefined' ? this.atlasFor(p.team, keeper) : null, captain: !!p.captain, mourning: !!match.tribute && p.team === 0 });
    model.number = number;
    model.keeperKit = keeper;
    model.armband = !!p.captain; // Binde wandert bei der Auswechslung (sim/squad.js) – dann neu einkleiden
    model.celebration = celebrationFor(p.id);
    model.footPref = legPref(p); // Bein des starken Fußes, fest je Spieler (sim/habits.js)
    model.style = runStyle(model.hash, p.attrs, p.look?.belly); // eigener Laufstil und Schussstil (player/style.js)
    model.shot = kickStyle(model.hash, p.attrs);
    if (p.hot) {
      // In Form: eine kleine Pixelflamme über dem Kopf.
      model.flame = new THREE.Sprite(keepAlpha(new THREE.SpriteMaterial({ map: flameTexture(), transparent: true, depthWrite: false })));
      model.flame.scale.set(0.32, 0.4, 1);
      model.flame.position.set(0, 2.25, 0);
      model.group.add(model.flame);
    }
    return model;
  }

  // Rolle gewechselt (Einwechslung, Feldspieler ins Tor): neue Figur im passenden Trikot, die alte wird freigegeben.
  rekit(match, p) {
    const old = this.models.get(p.id);
    const model = this.buildModel(match, p, old.number);
    this.root.remove(old.group);
    if (old.flame) old.flame.material.dispose();
    disposeKit(old);
    this.models.set(p.id, model);
    this.root.add(model.group);
    return model;
  }

  // Wann die Figur nicht zum Ball schauen darf (heading.js): 2 – Aktion läuft, 1 – steht an, 0 – frei.
  bodyBusy(m, p, match) {
    const clk = m.clock;
    if (clk.kickAnim > 0 || clk.headAnim > 0 || clk.trickAnim > 0 || p.state !== 'normal' || p.mood || m.inOff > 0.001 || m.runup) return 2;
    return p.pending || m.headPrep > 0 || match.ball.holder === p.id || (match.setPiece?.takerId === p.id && !match.setPiece.taken) || match.incident ? 1 : 0;
  }

  sync(match, dt) {
    this.time += dt;
    const sdt = this.steps * SIM_STEP; // Spielzeit seit dem letzten Bild (0 bei Pause)
    this.steps = 0;
    this.stepFx(match, sdt);
    for (const model of this.models.values()) model.group.visible = false;
    let idx = -1;
    const tin = throwInRun(match), kick = MOTION.runup ? nextKick(match) : null;
    const spGest = setPieceGestures(match); // Ecke: Arm hoch, Einwurf: Mitspieler winken
    const duels = duelPairs(match);
    this.spacing.update(match, dt, sdt);
    this.hands.update(match, dt);
    if (this.prelude) this.prelude.done ? (this.prelude = null) : this.prelude.update(dt);
    for (const p of match.players) {
      idx++;
      let m = this.models.get(p.id);
      if (m.keeperKit !== (p.role === 'gk') || m.armband !== !!p.captain) m = this.rekit(match, p);
      m.group.visible = true;
      const clk = moveClocks(m, p, sdt);
      this.throwInState(m, p, match, tin, dt);
      const gap = this.spacing.of(p.id); // nicht in einem anderen stehen (spacing.js)
      const mine = kick?.id === p.id ? kick : null;
      if (mine && m.runKey !== mine.key) (m.runKey = mine.key), (m.runup = planRun(match, mine.at ? { ...p, ...mine.at } : p, mine, m.hash ?? 0, m.footPref ?? 1, m.group.scale.x || 1)), m.runup && ((m.runup.px = p.pos.x), (m.runup.pz = p.pos.z));
      if (m.runup) m.runup = stepRun(m.runup, p, mine, sdt);
      const rk = mine?.k ?? 1; // geht beim Aufstellen erst an den Anfang des Anlaufs
      const px = (m.inAt ?? p.pos).x + gap.x + (m.runup?.x ?? 0) * rk - (m.inOff > 0.001 ? m.inDir * m.inOff : 0); // Anlauf des Schützen und des Einwerfers: hinter dem Punkt
      const pz = (m.inAt ?? p.pos).z + gap.z + (m.runup?.z ?? 0) * rk;
      if (mine?.at && dt > 0) m.walkV = Math.min(7, Math.hypot(px - m.group.position.x, pz - m.group.position.z) / dt);
      m.group.position.set(px, 0, pz);
      // Torwart: Oberkörper zum Ball, auch wenn er seitlich an der Linie entlang schiebt – nur wenn
      // er den Ball selbst am Fuß hat, sich wirft oder weit läuft, zeigt er in Laufrichtung.
      let angle = m.inAt && m.inSince != null ? m.inAt.a : Math.atan2(p.facing.x, p.facing.z);
      if (p.role === 'gk' && p.state === 'normal' && !(clk.diveAnim > 0) && match.ball.holder !== p.id) {
        const bx = match.ball.pos.x - p.pos.x;
        const bz = match.ball.pos.z - p.pos.z;
        const atFeet = match.ball.lastTouch === p.id && bx * bx + bz * bz < 1.44;
        const running = Math.hypot(p.vel.x, p.vel.z) > 4.5;
        if (!atFeet && !running && bx * bx + bz * bz > 0.04) angle = Math.atan2(bx, bz);
      }
      if (p.role === 'gk') {
        // weich nachdrehen (kürzester Weg), damit er nicht ruckartig umspringt
        const prev = m.gkAngle ?? angle;
        const d = Math.atan2(Math.sin(angle - prev), Math.cos(angle - prev));
        angle = clk.diveAnim > 0 || m.save?.up || m.diveRec?.far != null ? prev : prev + d * Math.min(1, dt * 10);
        m.gkAngle = angle;
      } else if (BACKSTEP.on) angle = bodyYaw(m, p, match, angle, dt, this.bodyBusy(m, p, match));
      // Einwerfer: im Anlauf läuft er längs der Linie, dreht erst am Punkt in die Wurfrichtung.
      if (m.inOff > 0.001) angle = lerpAngle(m.inDir * (Math.PI / 2), angle, m.inTurn);
      if (MOTION.strike) this.strike(p, m, match, px, pz, sdt);
      if (m.strike) m.bodyYaw = angle = m.strike.out ? stepAngle(m.group.rotation.y, angle, BACKSTEP.turn * sdt) : m.strike.yaw;
      else if (m.runup && !m.runup.out) angle = lerpAngle(m.runup.a, angle, Math.max(m.runup.turn, 1 - rk));
      else if (m.runup) m.bodyYaw = angle = stepAngle(m.group.rotation.y, angle, (m.runup.use === 'pass' ? BACKSTEP.quick : BACKSTEP.turn) * sdt); // Die Simulation dreht ihn beim Schuss sofort zum Ziel
      // Hacke: Die Simulation dreht den Blick sofort in die Passrichtung – die Figur spielt nach hinten und dreht sich erst danach.
      if (clk.kickAnim > 0 && !(m.kickSeen > 0) && p.kickSurf === 'hacke') (m.heelYaw = m.group.rotation.y), (m.heelT = 0);
      m.kickSeen = clk.kickAnim;
      const headHit = clk.headAnim > 0 && !(m.lastHeadAnim > 0);
      if (MOTION.head && headHit) (m.heelYaw = m.group.rotation.y), (m.heelT = 0); // Kopfball: ebenso, erst köpfen, dann drehen
      if (m.heelYaw != null) {
        m.heelT += dt;
        if (m.heelT >= HEEL_HOLD + HEEL_TURN) m.heelYaw = null;
        else angle = lerpAngle(m.heelYaw, angle, Math.max(0, (m.heelT - HEEL_HOLD) / HEEL_TURN));
      }
      m.group.rotation.y = angle;
      // Foul-Szene (Sturz, Griff) oder Geste am Schiri/Gehenden verschiebt und dreht die Figur gegenüber der Simulation.
      const fo = this.foulOf(p, px, pz, angle);
      const cu = fo.on ? null : this.cueOf(p, px, pz, angle);
      const still = this.silence ? silencePose(match, p) : null; // Schweigeminute: am Mittelkreis
      const hand = MOTION.quiet && match.phase === 'ended' ? this.hands.of(match, p.id, px, pz, angle) : null; // Abpfiff: geht zum Gegner und gibt ihm die Hand
      const tv = match.phase === 'ended' ? this.interview?.talk.of(p.id) : null; // steht beim Reporter
      const pre = this.prelude?.of(p.id, px, pz, angle, dt); // vor dem Anpfiff: Mannschaftskreis, Seitenwahl, Weg an den Platz
      let ovSpeed = -1;
      if (still) {
        m.group.position.set(still.x, 0, still.z);
        m.group.rotation.y = still.yaw;
        ovSpeed = 0;
      } else if (fo.on || cu.w || tv || hand || pre) {
        const src = tv ?? (fo.on ? fo : cu.w ? cu : hand ?? pre);
        const sh = this.shown.get(p.id);
        m.group.position.x = src.x;
        m.group.position.z = src.z;
        m.group.rotation.y = src.yaw;
        ovSpeed = tv ? 0 : cu && cu.speed >= 0 ? cu.speed : sh && dt > 0 ? Math.min(7, Math.hypot(src.x - sh.x, src.z - sh.z) / dt) : 0;
      }
      if (m.flame) m.flame.scale.y = 0.4 + Math.sin(this.time * 12 + p.pos.x) * 0.04; // flackert
      // Hechtsprung des Torwarts und Rutschen am Boden machen dreckig; Laufen ein wenig.
      if (clk.diveAnim > 0 && !this.diving.has(p.id)) {
        this.diving.add(p.id);
        m.diveHigh = Math.max(0, Math.min(1, (match.ball.pos.y - 0.35) / 1.1)); // flach oder hoch, je nach Ball
        m.diveStart = match.time;
        m.diveBlock = blockDive(match, p);
        m.diveRec = null;
        this.soil(p.id, 0.1);
        this.effects.splash(p.pos.x + p.facing.x * 0.6, p.pos.z + p.facing.z * 0.6, 6, 1.3, 1.2);
      } else if (clk.diveAnim <= 0 && this.diving.has(p.id)) {
        this.diving.delete(p.id);
        if (!m.save?.own) m.diveRec = m.diveBlock ? null : { t: 0, side: m.diveSideView ?? 1 }; // gleich aufstehen statt hochzuschnellen (nach dem Breitmachen steht er schon)
      }
      if (p.state === 'tackle') this.soil(p.id, dt * 0.15);
      else if (len(p.vel.x, p.vel.z) > 5.5) this.soil(p.id, dt * 0.002);
      let celebrate = null;
      if (p.mood === 'scorer' || p.mood === 'celebrate') {
        celebrate = m.celebration === 'rutscher' && !this.softGround ? 'flugzeug' : m.celebration;
        celebrate = mateCelebration(match, p, celebrate);
        if (p.mood === 'scorer' && m.penaltyGoal) celebrate = 'schrei'; // Elfmeter verwandelt
      } else m.penaltyGoal = false;
      this.headerPrep(p, m, match.ball, dt);
      this.kickPrep(p, m, match.ball, dt);
      this.keeperDuck(p, m, match.ball, dt);
      // Kopfball beginnt: wie weit er vorher abgesprungen war, bestimmt die Sprunghöhe danach.
      if (MOTION.head && p.role !== 'gk') planHeader((m.header ??= newHeader()), p, match.ball, { angle, hit: headHit, busy: clk.kickAnim > 0 || !!m.ctrl, stand: browHeight(m), dt: sdt });
      if (headHit) m.headJump = Math.min(1, (m.headPrepPeak ?? 0) * 1.4);
      m.lastHeadAnim = clk.headAnim;
      m.headPrepPeak = Math.max(m.headPrep, (m.headPrepPeak ?? 0) - dt * 3);
      if (m.hitInfo && m.hitInfo.t < 1) m.hitInfo.t = Math.min(1, m.hitInfo.t + dt / 0.35);
      if (m.blockT >= 0) (m.blockT += dt / LEG_BLOCK.T), m.blockT >= 1 && (m.blockT = -1);
      if (m.faceTime > 0) m.faceTime -= dt;
      // Ein wiederverwendetes Optionsobjekt statt 22 neuer pro Bild (animatePlayer liest nur).
      const o = ANIM;
      o.speed = m.inOff > 0.001 ? m.inSpeed : m.inAt ? m.inAt.v : mine?.at && m.runup ? m.walkV ?? 0 : m.runup ? Math.max(m.runup.v, shownSpeed(m, p, dt)) : shownSpeed(m, p, dt);
      if (ovSpeed >= 0 && (fo.on ? fo.act !== 'sturzRueck' : true)) o.speed = Math.max(o.speed, ovSpeed);
      o.act = fo.on ? fo.act : null;
      o.actT = fo.on ? fo.actT : 0;
      o.actW = fo.on ? fo.actW : 1;
      o.actS = fo.on ? fo.actS : cu && cu.g ? cu.s : 1;
      o.actVr = fo.on ? fo.actVr : 0;
      m.carryK = (m.carryK ?? 0) + (dribbleCarry(match, p) - (m.carryK ?? 0)) * Math.min(1, dt * 7);
      o.carry = m.carryK;
      // Sprungbereit (player/motion.js stand): Ball im Spiel und nah, weich ein- und ausgeblendet.
      const bd = match.phase === 'play' && p.role !== 'gk' ? Math.hypot(match.ball.pos.x - p.pos.x, match.ball.pos.z - p.pos.z) : 99;
      o.alert = 0.7 * Math.max(0, Math.min(1, (18 - bd) / 8));
      o.slideT = p.state === 'tackle' ? Math.max(0, Math.min(1, 1 - p.stateTimer / 0.45)) : -1;
      o.dt = dt;
      o.headPrep = m.headPrep;
      o.headJump = m.headJump ?? 0;
      o.hit = m.hitInfo && m.hitInfo.t < 1 ? m.hitInfo : null;
      o.blockT = m.blockT ?? -1;
      o.blockX = m.blockX ?? 0;
      o.blockZ = m.blockZ ?? 0;
      o.duck = m.duck > 0 ? 1 - m.duck : 0;
      o.face = m.faceTime > 0 ? m.faceHint : null;
      m.tired = tiredFace(p, m.tired);
      o.tired = m.tired;
      m.worn = worn(p.stamina); // schwere Beine (player/style.js)
      m.sore = p.injury ? (m.footPref > 0 ? 'L' : 'R') : null; // humpelt auf dem Standbein
      setKitWet(m, this.wetLook);
      // Ausgeholt wird vorher (kickPrep, solange die Simulation den Schuss plant); der Ball fliegt
      // im ersten Schritt los – die Beinbewegung steht dann im Durchschwung: Treffpunkt ≈ Abflug.
      o.kickAnim = clk.kickAnim * 0.53;
      o.kickPrep = m.kickPrep;
      // Schuss oder Pass? Nur zum Anschauen: geplante Aktion bzw. letzter Ballkontakt.
      o.kick = (clk.kickAnim > 0 ? match.ball.lastTouch === p.id && match.ball.lastAction === 'shoot' : p.pending?.type === 'shoot') ? 'shot' : 'pass';
      o.headAnim = clk.headAnim;
      o.holding = match.ball.holder === p.id ? (p.role === 'gk' ? 'chest' : 'overhead') : null;
      // Einwurf: Anlauf (tinRun) und Wurf (tinT) ersetzen die starre Haltung über dem Kopf.
      o.tinRun = 0;
      o.tinT = 0;
      if (m.inSince != null) (o.tinT = Math.max(0.001, m.inSince / IN_T)), (o.tinRun = Math.max(0.001, m.inU ?? 1));
      else if (tin && tin.id === p.id) o.tinRun = Math.max(0.001, tin.u);
      o.pick = o.tinRun > 0 && !(o.tinT > 0) && m.inPick ? 1 : m.inPick ?? 0;
      if (o.tinRun > 0) {
        o.holding = null;
        o.kickAnim = 0;
        o.kickPrep = 0;
      }
      // Torwart: Bereitschaft, wenn der Gegner mit dem Ball vor dem eigenen Tor auftaucht
      // (weich ein- und ausgeblendet), und Abwurf statt Schuss, wenn er aus der Hand wirft.
      o.ready = 0;
      o.throwT = 0;
      o.drop = 0;
      o.wide = 0;
      o.fumble = 0;
      o.catchKind = null;
      o.catchT = 0;
      o.jump = clk.jumpAnim > 0 ? 1 - clk.jumpAnim / 0.5 : 0;
      // Ballannahme läuft (CTRL_T Sekunden), Mauer springt mit dem Freistoß (WALL_T Sekunden).
      if (m.ctrl && (m.ctrl.t += dt / (m.ctrl.kind === 'fuss' ? FOOT_T : CTRL_T)) >= 1) m.ctrl = null;
      o.ctrl = p.state === 'normal' ? m.ctrl : null;
      o.head = MOTION.head ? m.header ?? null : null;
      o.tackle = MOTION.tackle ? planTackle((m.tackle ??= newTackle()), p, match.ball, { at: m.group.position, yaw: m.group.rotation.y, scale: m.group.scale.x, dt: sdt, hip: m.bones.hips.position.y / m.rest.hips[1] }) : null;
      o.save = MOTION.save && p.role === 'gk' ? this.keeperSave(m, p, match, sdt) : null;
      const own = !!o.save?.own || !!o.save?.up; // die geplante Parade ersetzt Hechtsprung und Sprung der Simulation
      if (own) o.jump = 0;
      o.reach = MOTION.touch ? this.receive(p, m, match, angle, dt) : null;
      o.lead = MOTION.lead ? this.leading(p, m, match, angle, sdt) : null;
      if (m.misc && (m.misc.t += dt / MISC_T) >= 1) m.misc = null;
      o.misc = p.state === 'normal' ? m.misc : null;
      o.lean = o.roll = o.ax = o.az = 0;
      if (BODY_SIM.lean) bodyLean(m, p, angle, dt, o);
      const wsp = match.setPiece;
      // Über die Grätsche springen (reactions.js slideDodger): der Grätschende merkt sich den Ausweichenden, der hüpft HOP_T s lang.
      const dodger = slideDodger(p);
      if (dodger != null && !this.hopSeen.has(p.id)) (this.hopSeen.add(p.id), this.hops.set(dodger, match.time));
      else if (p.state !== 'tackle') this.hopSeen.delete(p.id);
      const hopAt = this.hops.get(p.id);
      o.hop = hopAt != null && p.state === 'normal' ? (match.time - hopAt) / HOP_T : 0;
      if (o.hop >= 1 || (hopAt != null && p.state !== 'normal')) (this.hops.delete(p.id), (o.hop = 0));
      o.wallJump = wsp?.type === 'freekick' && wsp.taken && match.wallIds?.includes(p.id) && wsp.takenAt != null ? Math.max(0, (match.time - wsp.takenAt) / WALL_T) : 0;
      o.punch = clk.punchAnim > 0 && !own ? 1 - clk.punchAnim / 0.35 : 0;
      o.punchStyle = m.punchStyle ?? 'beide';
      if (p.role === 'gk') {
        const goalX = -attackDir(match, p.team) * match.pitch.halfLength;
        const threat = match.phase === 'play' && !match.ball.holder && match.lastTouchTeam !== p.team && Math.hypot(match.ball.pos.x - goalX, match.ball.pos.z) < 12 ? 1 : 0;
        const want = MOTION.alert ? Math.max(threat, this.alert(m, p, match, goalX, dt)) : threat;
        m.readyK = (m.readyK ?? 0) + (want - (m.readyK ?? 0)) * Math.min(1, dt * 8);
        // Breitmachen, wenn ein Gegner mit dem Ball allein auf ihn zukommt (weich ein- und ausgeblendet).
        m.wideK = (m.wideK ?? 0) + (wideStance(match, p) - (m.wideK ?? 0)) * Math.min(1, dt * 6);
        // Ganz ausklingen lassen: Ein winziger Rest hielt die Beine sonst steif, er glitt beim Laufen, und beim Abschlag schwang kein Bein.
        if (!want && m.readyK < 0.01) m.readyK = 0;
        if (m.wideK < 0.01) m.wideK = 0;
        const busy = o.jump > 0 || o.punch > 0 || (own && !o.save.up);
        o.ready = busy ? 0 : m.readyK;
        o.wide = busy ? 0 : m.wideK;
        o.split = busy || p.state !== 'normal' || match.ball.holder === p.id ? 0 : m.split ?? 0;
        // Fangen: je nach Ballhöhe Hände vor der Brust, über dem Kopf oder tief; dann Ball an die Brust.
        if (own) m.catchKind = null;
        if (m.catchKind && match.ball.holder === p.id && (m.catchSince += dt) < CATCH_T) {
          o.catchKind = m.catchKind;
          o.catchT = m.catchSince / CATCH_T;
        } else m.catchKind = null;
        // Abpraller zählt erst, wenn der Hechtsprung vorbei ist.
        if (m.fumbleLeft > 0) {
          if (clk.diveAnim <= 0 && clk.jumpAnim <= 0 && !own) m.fumbleLeft -= dt;
          o.fumble = Math.max(0, 1 - m.fumbleLeft / FUMBLE_T);
        }
        // Abwurf (Arm holt aus, wirft) und Abschlag aus der Hand (Ball fallen lassen, Volley): ab dem
        // Loslassen in der Simulation; der Ball bleibt in der Hand, bis sie ihn freigibt.
        const rel = match.keeperRelease;
        const since = rel && rel.id === p.id ? match.time - rel.time : 9;
        if (MOTION.hands && this.releasing(m, p, o, match, since, !!rel?.lofted, angle)) {
          // player/release.js führt
        } else if (since < 0.5 && !rel.lofted) {
          o.throwT = Math.max(0.001, since / 0.5);
          o.kickAnim = 0;
          o.kickPrep = 0;
        } else if (since < 0.3 && rel.lofted) {
          o.drop = Math.max(0.001, since / 0.3);
          o.kick = 'shot';
          o.kickAnim = Math.max(0.001, 0.3 - since);
          o.kickPrep = 0;
        } else if (p.pending?.type === 'pass' && !p.pending.lofted && match.ball.holder === p.id) {
          o.throwT = 0.18; // Ausholen, solange der Wurf geplant ist
          o.kickPrep = 0;
        }
      }
      o.state = p.state;
      o.getUp = p.state === 'recover' && p.recoverFrom ? { from: p.recoverFrom, k: Math.max(0, Math.min(1, p.stateTimer / GET_UP[p.recoverFrom])) } : null;
      o.injured = !!p.injury;
      if (o.save?.up) o.dive = null;
      else if (clk.diveAnim > 0 && !own) {
        DIVE.t = clk.diveAnim;
        DIVE.side = p.diveSide * (Math.sin(m.group.rotation.y) > 0 ? 1 : -1); // zur Blickrichtung passend
        DIVE.high = m.diveHigh ?? 0;
        DIVE.caught = match.ball.holder === p.id;
        DIVE.rec = null;
        DIVE.oneHand = oneHandDive(DIVE.high, DIVE.caught, p.id, m.diveStart ?? 0);
        DIVE.block = !!m.diveBlock;
        DIVE.far = DIVE.fz = undefined;
        m.diveSideView = DIVE.side;
        o.dive = DIVE;
      } else if (m.diveRec && p.state === 'normal' && m.diveRec.t < riseT(m.diveRec)) {
        m.diveRec.t += dt;
        DIVE.side = m.diveRec.side;
        DIVE.high = m.diveHigh ?? 0;
        DIVE.caught = match.ball.holder === p.id;
        DIVE.rec = Math.min(1, m.diveRec.t / riseT(m.diveRec));
        DIVE.oneHand = false;
        DIVE.block = false;
        DIVE.far = m.diveRec.far;
        DIVE.fz = m.diveRec.fz;
        o.dive = DIVE;
      } else {
        m.diveRec = null;
        o.dive = null;
      }
      // Tricks und Akrobatik (Simulation: trick/trickAnim, acro/acroAnim).
      const tk = clk.trickAnim > 0 ? TRICKS[p.trick] : null;
      o.trick = tk ? p.trick : null;
      o.trickT = tk ? 1 - clk.trickAnim / tk.time : 0;
      o.trickSide = p.trickSide ?? 1;
      const ac = p.state === 'acro' ? ACRO[p.acro] : null;
      o.acro = ac ? p.acro : null;
      o.acroT = ac ? 1 - Math.max(0, p.acroAnim) / ac.time : 0;
      o.fooled = p.fooledUntil > match.time ? 1 - (p.fooledUntil - match.time) / (p.fooledFor || 0.8) : 0;
      if (cu && cu.g === 'jubel' && !celebrate) celebrate = 'faust';
      o.celebrate = celebrate;
      o.sad = p.mood === 'sad';
      // Vorfälle (reactions.js incidentPose): Hände über dem Kopf, scheuchen, zeigen, klettern am Zaun …
      const ip = match.incident ? incidentPose(match, p, idx, INC_POSE) : null;
      o.cover = ip ? ip.cover : 0;
      o.gesture = ip ? ip.gesture : null;
      if (!o.gesture && cu && cu.g && cu.g !== 'jubel') o.gesture = cu.g;
      if (!o.gesture && !(m.runup?.v > 0)) o.gesture = spGest.get(p.id) ?? null; // im Anlauf ist der Arm wieder unten
      if (m.runup?.hop) o.hop = m.runup.hop;
      m.group.position.y = ip ? ip.lift : 0;
      if (still) o.gesture = 'stille';
      if (pre) o.gesture = pre.gesture;
      // Nach dem Schuss: Hände an den Kopf, abwinken, Faust des Torwarts (nur Darstellung, aus Ereignissen).
      if (m.reactTime > 0) {
        m.reactTime -= dt;
        if (!o.gesture && !celebrate && match.ball.holder !== p.id) o.gesture = m.reactGesture;
      }
      // Gesten im laufenden Spiel (talk.js); beim Zeigen geht der Arm zum Ziel, seitlich aus Sicht der Figur.
      const say = MOTION.talk && !pre && !o.gesture && !celebrate && !o.sad && !m.runup ? this.talk.of(p.id) : null;
      if (say) (o.gesture = say.g), (m.aim = say.at ? Math.atan2(say.at.pos.x - m.group.position.x, say.at.pos.z - m.group.position.z) - m.group.rotation.y : 0);
      if (MOTION.quiet && !pre && !o.gesture && !celebrate && !o.sad && !m.runup) {
        const g = this.quiet.of(p.id);
        if (hand?.busy) o.gesture = hand.shake ? 'handschlag' : null;
        else if (g === 'jubel') o.celebrate = 'faust';
        else if (g === 'sad') o.sad = true;
        else o.gesture = g;
      }
      if (tv) (o.gesture = tv.gesture), (o.face = tv.face), (o.celebrate = null), (o.sad = false);
      if (o.fumble > 0) o.gesture = null; // erst die Hände zurück, dann erst die Faust
      if (m.strike) (o.kick = m.strike.kick), (o.kickPrep = m.strike.prep), (o.kickAnim = m.strike.out ? (0.3 - m.strike.after) * 0.53 : 0);
      // Schuss und Pass: Schussbein nach der Ballseite (beim Ausholen festgelegt), danach klingt die
      // Bewegung aus, statt in die Laufbewegung zu springen.
      if (o.kickAnim > 0 || o.kickPrep > 0) {
        // Ohne Ausholen: der Fuß, den die Simulation gewählt hat (p.kickSide echt rechts/links, m.kickSide Knochen wie legPref).
        if (!m.kickOn) m.kickSide = o.kickAnim > 0 && p.kickSide ? -p.kickSide : kickFoot(p, match.ball, m.footPref);
        m.kickOn = true;
        // Fläche des Fußes (sim/footwork.js): beim Ausholen die geplante, ab dem Kontakt die gespielte.
        m.kickSurf = o.kickAnim > 0 || m.strike ? p.kickSurf ?? null : p.pending || m.runup?.prep ? plannedSurface(p.pending ?? m.runup.plan, Math.hypot(attackDir(match, p.team) * match.pitch.halfLength - p.pos.x, p.pos.z)) : m.kickSurf;
      } else m.kickOn = false;
      if (o.kickAnim > 0) (m.kickTail = 0), (m.kickWas = true), (m.kickKind = o.kick);
      else if (m.kickWas) (m.kickWas = false), (m.kickTail = 1);
      else if (m.kickTail > 0) m.kickTail = Math.max(0, m.kickTail - dt / KICK_TAIL);
      if (p.state !== 'normal') m.kickTail = 0;
      o.kickTail = m.kickTail ?? 0;
      o.kickFoot = m.kickSide ?? 1;
      o.kickSurf = m.kickSurf ?? null;
      if (o.kickAnim <= 0 && o.kickTail > 0) o.kick = m.kickKind;
      if (m.release && !m.release.throws) (o.kickFoot = m.kickSide = m.release.foot), (o.kickSurf = m.kickSurf = null);
      this.duelState(m, p, o, match, duels, angle, dt);
      animatePlayer(m, o);
      if (m.release) this.releaseBall(m, match);
      else if (p.role === 'gk') this.keeperCarry(m, o);
      else this.throwInCarry(m, o);
      const sh = this.shown.get(p.id);
      if (sh) (sh.x = m.group.position.x), (sh.z = m.group.position.z), (sh.yaw = m.group.rotation.y);
      else this.shown.set(p.id, { x: m.group.position.x, z: m.group.position.z, yaw: m.group.rotation.y });
      this.blob(m, m.group.position.x, m.group.position.z);
    }
    this.warmup(match, dt);
    this.tigerFrame(match, dt);
    this.coachesFrame(match, dt);
    this.assistantsFrame(match, dt);
    this.fourthFrame(match, dt);
    this.interviewFrame(match, dt);
    this.staffFrame(match, dt);
    // Ausgeschlossene: Kopf schütteln, dann langsam zur Seitenlinie (reactions.js walkOffStep).
    for (const w of this.walkers) {
      const m = this.models.get(w.id);
      if (!m) continue;
      m.group.visible = true;
      m.group.position.set(w.out.x, 0, w.out.z);
      m.group.rotation.y = w.out.angle;
      WALK_ANIM.speed = w.out.speed;
      WALK_ANIM.dt = dt;
      WALK_ANIM.gesture = w.hurt ? null : w.out.gesture;
      const up = w.hurt ? limpUp(w.w) : 0;
      if (up) m.group.rotation.y = w.yaw + Math.atan2(Math.sin(w.out.angle - w.yaw), Math.cos(w.out.angle - w.yaw)) * (1 - up);
      WALK_ANIM.getUp = up ? { from: 'down', k: up } : null;
      WALK_ANIM.face = w.hurt ? 'pain' : null;
      m.sore = w.hurt ? 'L' : null;
      animatePlayer(m, WALK_ANIM);
      this.blob(m, w.out.x, w.out.z);
    }
    this.carryFrame(match, dt);
    // Ausgewechselte: abklatschen und vom Platz trotten.
    this.leaving = this.leaving.filter((l) => {
      const m = this.models.get(l.id);
      const sc = subScene(l, dt);
      if (sc.done || !m || match.players.some((q) => q.id === l.id)) return false;
      l.at = sc;
      m.group.visible = true;
      m.group.position.set(sc.x, 0, sc.z);
      m.group.rotation.y = sc.angle;
      LEAVE_ANIM.speed = sc.speed;
      LEAVE_ANIM.dt = dt;
      LEAVE_ANIM.gesture = sc.gesture;
      animatePlayer(m, LEAVE_ANIM);
      this.blob(m, sc.x, sc.z);
      return true;
    });
    const r = match.referee;
    if (r && this.referee && r.name !== this.refereeName) this.buildReferee(r);
    if (r && this.referee) {
      const gap = this.spacing.of('schiri');
      this.referee.group.position.set(r.pos.x + gap.x, 0, r.pos.z + gap.z);
      this.referee.group.rotation.y = Math.atan2(r.facing.x, r.facing.z);
      REF_ANIM.speed = shownSpeed(this.referee, r, dt);
      REF_ANIM.dt = dt;
      // Zeigt an, wohin es geht (Ecke, Abstoß, Elfmeter, Freistoß, Einwurf, nach dem Tor zur Mitte).
      const sg = this.refSignal;
      REF_ANIM.gesture = null;
      if (sg && sg.time > 0) {
        sg.time -= dt;
        const dx = sg.x - r.pos.x;
        const dz = sg.z - r.pos.z;
        if (Math.hypot(dx, dz) > 0.5) {
          this.referee.group.rotation.y = Math.atan2(dx, dz);
          REF_ANIM.gesture = 'zeigen';
        }
      }
      if (sg && sg.time > 0 && sg.kind === 'penalty' && REF_ANIM.gesture) REF_ANIM.gesture = 'punkt'; // Elfmeter: Arm schräg zum Punkt
      REF_ANIM.cover = match.incident?.type === 'gewitter' && REF_ANIM.speed > 1.5 ? 1 : 0;
      REF_ANIM.gesture = refereePose(match) ?? REF_ANIM.gesture;
      // Vorteil (beide Arme nach vorn), Karte (Arm hoch, farbige Karte in der Faust), danach das Notizbuch.
      const adv = advantageGesture(this.refState, match);
      if (adv) REF_ANIM.gesture = adv;
      const rc = this.refCue;
      const cg = rc ? cardGesture(rc.color, rc.t) : null;
      if (cg) {
        REF_ANIM.gesture = cg;
        this.referee.group.rotation.y = Math.atan2(rc.x - r.pos.x, rc.z - r.pos.z);
      }
      if (this.silence) REF_ANIM.gesture = 'stille';
      const pre = this.prelude?.of('schiri', r.pos.x + gap.x, r.pos.z + gap.z, this.referee.group.rotation.y, dt);
      if (pre) {
        this.referee.group.position.set(pre.x, 0, pre.z);
        this.referee.group.rotation.y = pre.yaw;
        (REF_ANIM.speed = pre.speed), (REF_ANIM.gesture = pre.gesture);
      }
      this.referee.group.rotation.y = turnTo(this.referee, this.referee.group.rotation.y, dt);
      animatePlayer(this.referee, REF_ANIM);
      this.blob(this.referee, this.referee.group.position.x, this.referee.group.position.z);
    }
    this.prevTouch = match.ball.lastTouch;
    this.prevBall.x = match.ball.pos.x;
    this.prevBall.y = match.ball.pos.y;
    this.prevBall.z = match.ball.pos.z;
    this.ballView.aside = MOTION.room ? stepRoom(this.room, this.roomFor, this.roomFor?.angle, dt) : null;
    this.roomFor = null;
    this.ballView.sync(this.hands.roll(match, dt), dt, this.ballBlob);
    this.endBlobs();
    this.weather.update(match, dt);
    this.syncWetLook();
    this.shotBy = null;
    this.incidents.sync(match, dt, this.weather.state, [...this.leaving.map((l) => l.at), ...this.walkers.map((w) => w.out)]);
    this.effects.update(match, dt);

    const c = match.players.find((p) => p.id === match.controlledId);
    this.marker.visible = !!c;
    this.arrow.visible = !!c;
    if (!c) return;
    this.marker.position.set(c.pos.x, 0.03, c.pos.z);
    this.marker.scale.setScalar(1 + Math.sin(this.time * 6) * 0.08);
    const s = attackDir(match, c.team);
    this.arrow.position.set(c.pos.x + s * (0.95 + Math.sin(this.time * 5) * 0.08), 0.035, c.pos.z);
    this.arrow.rotation.z = s > 0 ? 0 : Math.PI;
  }
}
