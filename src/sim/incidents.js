// Seltene Vorfälle während des Spiels: Hund auf dem Platz, Ball über den Zaun,
// Autoalarm, Polizei wegen Lärm, Gewitter, Rasensprenger, Schiri verletzt, Taube, Krähe.
// Die Uhr steht, solange ein Vorfall läuft. Alles deterministisch über einen
// eigenen Zufallsstrom, damit Spiele ohne Vorfall unverändert bleiben.
import { sideMap } from '../core/sidemap.js';
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { clamp, dist2d, hypot, norm, rotate } from '../core/math.js';
import { SKIN_TONES } from '../data/names.js';
import { personName } from '../data/origins.js';
import { attackDir, clampToPitch } from './players.js';
import { GEO, blockedBy, crossesObstacle, freePoint, freeStep, pathClear, planRoute, planShelter, shelterFor, walkObstacles } from './shelter.js';
import { startSetPiece } from './setpieces.js';
import { stateMove } from './tackles.js';

export const INCIDENT_CHANCE = 0.4;

export const VENUE_INCIDENTS = {
  hinterhof: ['zaun', 'polizei', 'gewitter', 'taube', 'kraehe'],
  parkplatz: ['autoalarm', 'polizei', 'zaun', 'gewitter', 'taube', 'kraehe'],
  park: ['hund', 'zaun', 'gewitter', 'taube', 'kraehe'],
  ascheplatz: ['hund', 'zaun', 'gewitter', 'taube', 'kraehe'],
  rasenplatz: ['sprenger', 'ersatzschiri', 'hund', 'gewitter', 'zaun', 'taube', 'kraehe'],
  sportplatz: ['sprenger', 'ersatzschiri', 'hund', 'gewitter', 'zaun', 'taube', 'kraehe'],
  grossfeld: ['sprenger', 'ersatzschiri', 'hund', 'gewitter', 'zaun', 'taube', 'kraehe'],
  halle: ['ersatzschiri', 'fan'], // drinnen kein Wetter, keine Polizei, keine Taube oder Krähe: dafür ein betrunkener Fan über der Bande
};

// Kurzbericht fürs Kreisblatt ({min} = Spielminute).
const REPORTS = {
  hund: tr('In der {min}. Minute holte sich ein Hund den Ball und drehte eine Ehrenrunde.', 'In minute {min} a dog grabbed the ball and did a lap of honour.'),
  zaun: tr('In der {min}. Minute landete der Ball beim Nachbarn.', 'In minute {min} the ball ended up in the neighbour\'s garden.'),
  zaun_weg: tr('In der {min}. Minute flog der Ball zum Nachbarn – der rückte ihn nicht mehr raus.', 'In minute {min} the ball flew into the neighbour\'s garden – and he kept it.'),
  autoalarm: tr('Nach einem Treffer ans Auto heulte in der {min}. Minute die Alarmanlage.', 'In minute {min} a shot hit a car and the alarm went off.'),
  polizei: tr('In der {min}. Minute schaute wegen Lärmbeschwerde die Polizei vorbei.', 'In minute {min} the police dropped by after a noise complaint.'),
  gewitter: tr('Ab der {min}. Minute ging ein Gewitter nieder, danach ging es auf nassem Boden weiter.', 'From minute {min} a thunderstorm broke; play went on on a wet pitch.'),
  sprenger: tr('In der {min}. Minute sprang die Beregnungsanlage an.', 'In minute {min} the sprinklers came on.'),
  ersatzschiri: tr('Der Schiri musste in der {min}. Minute verletzt raus, ein Zuschauer pfiff zu Ende.', 'The referee went off injured in minute {min}; a spectator finished the game.'),
  fan_kiss: tr('In der {min}. Minute sprang ein angetrunkener Fan über die Bande und wollte den Torwart küssen. Der Ordner führte ihn hinaus.', 'In minute {min} a tipsy fan jumped the boards to kiss the goalkeeper. A steward led him out.'),
  fan_ball: tr('In der {min}. Minute sprang ein angetrunkener Fan über die Bande und klaute den Ball. Der Ordner führte ihn hinaus.', 'In minute {min} a tipsy fan jumped the boards and stole the ball. A steward led him out.'),
  taube: tr('In der {min}. Minute landete eine Taube neben dem Ball und ließ sich nur ungern verscheuchen.', 'In minute {min} a pigeon landed next to the ball and was in no hurry to be shooed away.'),
  kraehe: tr('In der {min}. Minute ging eine Krähe im Sturzflug auf die Spieler los. Erst beide Mannschaften zusammen konnten sie vertreiben.', 'In minute {min} a crow dive-bombed the players. It took both teams together to drive it off.'),
};

const DURATION = { hund: 8, zaun: 9, autoalarm: 6, polizei: 9, gewitter: 8, sprenger: 5, ersatzschiri: 6, taube: 6, fan: 7, kraehe: 8 };
// Beim Gewitter wird gesprintet (vorher 3,5 m/s – sah nach Spaziergang aus); Sprinttempo der Spieler liegt bei 7.
const STORM_RUN = 7.2;
const REF_RUN = 7.6; // der Schiri ist zuerst unterm Vordach
const SPRINKLER_REACH = 8.5; // so nah an einem Sprenger wird man nass und rennt weg
export const SPRINKLER_SPOTS = [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]; // Anteile von Länge und Breite
// Zaun: Klettern (Sekunden hoch, oben, runter) und Zaunhöhe – die Darstellung (reactions.js) liest dieselben Zeiten.
export const CLIMB = { up: 1.3, top: 1.5, down: 1.0, height: 1.5 };
// Fan über die Hallenbande (0,9 m): Zeit bis zum Sprung, hoch, oben, runter, Bandenhöhe – reactions.js liest dieselben Werte.
export const FAN_CLIMB = { wait: 0.9, up: 0.55, top: 0.3, down: 0.5, height: 0.9 };
const FAN_RUN = 4.4; // betrunken: langsamer als die Spieler (Sprint 5,4), schlägt Haken
const FAN_CARRY = 4.0; // mit dem Ball
const FAN_ESCORT = 2.4; // wird abgeführt
const CHASE_RUN = 5.4;
const STEWARD_RUN = 5.0;
const CATCH = 1.0; // so nah muss einer sein, um ihn zu packen
const FAN_KISS = 2.6; // so lange hängt er am Torwart, wenn ihn keiner packt
const FAN_GIVE_UP = 18; // spätestens dann ist er außer Puste
const REF_LIMP = 2.2; // der Schiri mit Zerrung
const FAN_LOOK = { skin: SKIN_TONES[1], hair: 0x5a3a22, bald: false, beard: true, belly: 0.9, height: 1 };
const FAN_KIT = { shirt: 0x9a2a2a, shorts: 0x34425a, socks: 0x222222, trousers: true }; // Vereinstrikot über dem Bauch, Jeans
const STEWARD_KIT = { shirt: 0xe8c21a, shorts: 0x222a3a, socks: 0x222222, trousers: true }; // gelbe Warnweste
const STEWARD_LOOK = { skin: SKIN_TONES[0], hair: 0x2a1d14, bald: false, beard: false, belly: 0.5, height: 1.02 };
// Krähe: Angriffe meist im Sturzflug auf den höchsten Punkt des Kopfes, selten und fast immer Scheinangriffe zum Schutz
// von Nest oder Jungen (NABU, zitiert bei web.de: https://web.de/magazine/wissen/natur-umwelt/gefaehrlich-kraehen-30703214;
// Deutsche Wildtier Stiftung). Tempo, Höhen und Zahl der Angriffe sind Spielwerte.
const CROW = { dive: 11, head: 1.9, up: 4.2, hop: 1.3, attacks: 3, shoo: 1.4, chase: 4.6, sight: 14 };
const DOG_LUNGE = 2.2; // so nah am Hund hechten Spieler nach dem Ball im Maul
const OWNER_LOOK = { skin: SKIN_TONES[1], hair: 0x5a3a22, bald: false, beard: false, belly: 0.5, height: 1 };
const OWNER_KIT = { shirt: 0x4a6a3a, shorts: 0x34425a, socks: 0x222222 }; // grüne Regenjacke
export const INCIDENT_TYPES = Object.keys(DURATION);
// Polizeiuniform nach deutschem Vorbild: Jacke/Hemd in mittlerem Polizeiblau, dunkelblaue Hose, dunkle Schuhe,
// dazu die Schirmmütze (look.hat = 'polizei', siehe PlayerModel). Heller als der schwarze Schiri, damit man sie nicht verwechselt.
// Quellen: Landespolizei Sachsen, Uniform seit 2009 (blaue Jacke, blaue Hose, helles Hemd):
//   https://sachsen.museum-digital.de/pdf/object/9756.pdf?lang=de
// Bundestagspolizei/Bundespolizei (Blau in mehreren Tönen, Hemd, Jacke, Mütze):
//   https://www.bundestag.de/dokumente/textarchiv/2018/kw41-bundestagspolizei-572666
export const POLICE_KIT = { shirt: 0x4469b0, shorts: 0x1f3566, socks: 0x111111, trousers: true }; // lange dunkelblaue Hose
export const POLICE_HAT = 'polizei';
const CIVIL_KIT = { shirt: 0x8a4b2a, shorts: 0x34425a, socks: 0x222222 };
export const COACH_LOOK = { skin: SKIN_TONES[0], hair: 0x3a2a1a, bald: false, beard: true, belly: 0.6, height: 1 };
export const STAND_IN_KIT = { shirt: 0x8c8c86, shorts: 0x34425a, socks: 0x222222, trousers: true }; // graue Kapuzenjacke, Jeans

// Wo der Trainer des eigenen Teams am Rand steht (ohne Außenraum, bei Hauswänden knapp innerhalb der Linie).
export function coachSpot(m) {
  const t = m.humanTeam ?? 0;
  const { pitch } = m;
  return { x: -attackDir(m, t) * pitch.halfLength * 0.3, z: -(pitch.boundary === 'walls' ? pitch.halfWidth - 1.2 : pitch.halfWidth + 1.3) };
}

// Der Spieler stürzt: bäuchlings hin (state 'down'), rutscht noch ein Stück in Richtung dir und steht dann
// auf – die Zustände laufen über stateMove wie nach einem Foul.
function tumble(p, dir, speed, lie = 0.7) {
  p.state = 'down';
  p.stateTimer = lie;
  p.recoverFrom = null;
  p.facing = { x: dir.x, z: dir.z };
  p.vel.x = dir.x * speed;
  p.vel.z = dir.z * speed;
  p.pending = null;
}

// Gewitter nach Jahreszeit und Wetter (Gewicht in der Auslosung, sonst 1). DWD-Auswertung 1961–2022 (Hamburg, Frankfurt,
// Stuttgart, Potsdam; wetterdienst.de, „Gewittersaison in den Startlöchern“): Hauptsaison Mai bis August mit 3–7
// Gewittertagen im Monat, im September etwa wieder auf April-Niveau, Oktober bis März selten (mehr als eins im Monat ist die
// Ausnahme). Die Gewichte sind daraus abgeleitete Spielwerte; Hitze begünstigt Wärmegewitter, bei Schnee, Frost und Nebel
// gibt es keins (vom Nutzer gemeldet, 2026-10-23: kam auch bei Sonne im Winter ganz plötzlich).
const STORM_MONTH = { 5: 1, 6: 1, 7: 1, 8: 1, 4: 0.3, 9: 0.3 };
const STORM_WEATHER = { hitze: 1.6, sonne: 1, regen: 1, wind: 0.6, nebel: 0, frost: 0, schnee: 0 };
const stormWeight = (pitch) => (pitch.weatherId == null ? 1 : (STORM_MONTH[pitch.month] ?? 0.1) * (STORM_WEATHER[pitch.weatherId] ?? 1));
// Vorwarnung vor dem Gewitter (Anteil der Spielzeit vor dem Ausbruch): erst Grollen in der Ferne, dann setzt Regen ein.
export const STORM_WARN = { rumble: 0.12, rain: 0.05 };

// Beim Anpfiff: gibt es heute einen Vorfall, und wann frühestens?
export function planIncident(m, seed) {
  const rng = createRng(((seed * 2654435761) ^ 0x5bd1e995) >>> 0);
  m.incidentRng = rng;
  m.incidents = [];
  if (!rng.chance(INCIDENT_CHANCE)) return null;
  let list = VENUE_INCIDENTS[m.pitch.base ?? m.pitch.id] ?? ['gewitter'];
  if (!m.referee) list = list.filter((t) => t !== 'ersatzschiri');
  // Gewichtet ziehen – mit einer Zufallszahl wie rng.pick (ohne Wetterangaben alle Gewichte 1: dasselbe Ergebnis wie vorher).
  const w = list.map((t) => (t === 'gewitter' ? stormWeight(m.pitch) : 1));
  let r = rng.next() * w.reduce((a, b) => a + b, 0);
  let type = list[list.length - 1];
  for (let i = 0; i < list.length; i++) if ((r -= w[i]) < 0) {
    type = list[i];
    break;
  }
  if (w.every((x) => x === 0)) return null;
  const at = rng.range(0.12, 0.85) * m.duration;
  // Das Gewitter zieht auf (STORM_WARN): nicht vor der Vorwarnung ausbrechen lassen.
  return type === 'gewitter' ? { type, at: Math.max(at, (STORM_WARN.rumble + 0.02) * m.duration), warned: 0 } : { type, at };
}

// Gewitter zieht auf: Grollen in der Ferne, dann die ersten Tropfen (Regen in der Darstellung) – das Unwetter selbst folgt
// in beginIncident. Ohne Zufall, der Zufallsstrom der Vorfälle bleibt gleich.
function stormWarning(m, plan) {
  if (plan.warned < 1 && m.time >= plan.at - STORM_WARN.rumble * m.duration) {
    plan.warned = 1;
    m.events.push({ type: 'rumble' }, { type: 'incident', kind: 'gewitter', stage: 'warn', text: tr('In der Ferne grollt es. Über den Dächern wird der Himmel schwarz.', 'Thunder rumbles in the distance. The sky over the rooftops is turning black.') });
  }
  if (plan.warned < 2 && m.time >= plan.at - STORM_WARN.rain * m.duration) {
    plan.warned = 2;
    if (!m.weather) m.weather = 'rain';
    m.events.push({ type: 'rumble' }, { type: 'incident', kind: 'gewitter', stage: 'warn', text: tr('Die ersten dicken Tropfen. Das Grollen kommt näher.', 'The first fat raindrops. The rumbling is getting closer.') });
  }
}

const lastTeam = (m) => m.lastTouchTeam ?? 0;
const look = (rng, extra = {}) => ({ skin: rng.pick(SKIN_TONES), hair: rng.pick([0x2a1d14, 0x5a3a22, 0x9a9a9a]), bald: rng.chance(0.3), beard: rng.chance(0.3), belly: rng.range(0.2, 0.8), height: rng.range(0.95, 1.05), ...extra });

// Läuft in jeder Spiel-Sekunde: löst zeitgesteuerte Vorfälle aus.
export function checkIncident(m, dt) {
  stepLeftovers(m, dt);
  const plan = m.incidentPlan;
  if (plan?.type === 'gewitter') stormWarning(m, plan);
  if (!plan || m.time < plan.at || m.phase !== 'play') return false;
  if (plan.type === 'zaun') {
    // Ohne Aus (Hinterhof, Parkplatz): hoher Ball an die Mauer.
    const b = m.ball;
    if (m.pitch.boundary !== 'walls' || b.pos.y < 1.2 || Math.abs(b.pos.x) < m.pitch.halfLength - 1) return false;
    beginIncident(m, 'zaun', { side: Math.sign(b.pos.x) });
    return true;
  }
  if (plan.type === 'autoalarm') return false; // wartet auf einen Treffer ans Auto
  if (plan.type === 'fan' && !shelterFor(m.pitch).climb) {
    m.incidentPlan = null; // Testschalter auf einem Platz ohne Bande: kein Fan
    return false;
  }
  if (plan.type === 'taube') return stepPerch(m);
  beginIncident(m, plan.type);
  return true;
}

// Wo die Taube sitzt: auf der Latte, am Hinterhof auf dem Sturz der Garage, sonst auf dem Rucksack am Pfosten.
function perchSpot(pitch, side) {
  const gh = pitch.goalHeight;
  if (pitch.goalType === 'frame') return { x: side * pitch.halfLength, z: 0, y: gh + 0.06 };
  if (pitch.id === 'hinterhof') return { x: side * (pitch.wallX - 0.2), z: 0, y: gh + 0.22 };
  return { x: side * pitch.halfLength, z: pitch.goalHalfWidth, y: 0.4 };
}

// Taube, erste Hälfte: Sie fliegt auf die Latte (das Spiel läuft weiter), flattert beim nächsten Schuss aufs
// Tor auf und kreist, bis der Ball ruhig liegt – dann beginnt der Vorfall und sie landet daneben.
// Ohne Zufall (Bewegung aus der Zeit), der Zufallsstrom der Vorfälle bleibt gleich.
function stepPerch(m) {
  const { ball, pitch } = m;
  let pg = m.pigeon;
  if (!pg) {
    const side = ball.pos.x >= 0 ? 1 : -1;
    const land = perchSpot(pitch, side);
    const from = { x: land.x - side * 10, z: land.z + 7 };
    m.pigeon = { pos: from, y: land.y + 5, land, side, facing: norm(-from.x + land.x, land.z - from.z), state: 'anflug', t: 0, flap: 1, d0: hypot(10, 7), dy: 5, shot: m.shotTime ?? null };
    return false;
  }
  if (pg.state === 'latte') {
    const shot = m.shotTime !== pg.shot && ball.vel.x * pg.side > 6;
    pg.shot = m.shotTime;
    if (shot || pg.t > 40) {
      pg.state = 'auf';
      pg.t = 0;
      m.events.push({ type: 'coo' });
    }
  } else if (pg.state === 'wartet' && m.phase === 'play' && (pg.t > 9 || (pg.t > 1.5 && !ball.holder && ball.pos.y < 0.6 && hypot(ball.vel.x, ball.vel.z) < 1.2))) {
    beginIncident(m, 'taube');
    return true;
  }
  return false;
}

// Nach Aus oder Auto-Treffer (Standard ist schon angesetzt).
export function incidentOnBall(m, ev) {
  const plan = m.incidentPlan;
  if (!plan || m.time < plan.at) return;
  const r = m.incidentRng;
  if (plan.type === 'autoalarm' && ev.type === 'car' && r.chance(0.6)) beginIncident(m, 'autoalarm', { x: ev.x, z: ev.z });
  else if (plan.type === 'zaun' && ev.type === 'out' && ev.flying && r.chance(0.6)) beginIncident(m, 'zaun', { side: Math.sign(ev.x) });
}

function beginIncident(m, type, info = {}) {
  const r = m.incidentRng;
  m.incidentPlan = null;
  const inc = { type, timer: DURATION[type], t: 0, info, resume: m.phase === 'setpiece' ? { phaseTimer: m.phaseTimer } : null, time: m.time };
  m.incident = inc;
  m.phase = 'incident';
  m.visitors = [];
  const { pitch, ball } = m;
  let text;
  if (type === 'hund') {
    const side = r.chance(0.5) ? 1 : -1;
    ball.holder = null;
    ball.pos.y = 0.11;
    ball.vel.x = ball.vel.y = ball.vel.z = 0;
    m.dog = { pos: { x: clamp(ball.pos.x + side * 8, -pitch.halfLength, pitch.halfLength), z: pitch.halfWidth + 3 }, facing: { x: -side, z: -1 }, speed: 0, hasBall: false, leaving: false, target: null, retarget: 0 };
    // Herrchen rennt hinterher und ruft (feste Figur, damit der Zufallsstrom gleich bleibt).
    // Er startet dort, wo der Weg zum Hund frei ist (am Ascheplatz steht das Geländer dazwischen: dann auf der Platzseite).
    const obsH = walkObstacles(pitch);
    const ox = m.dog.pos.x + side * 3;
    const oz = [4, 3.5, 3, 2.5, 2].map((d) => pitch.halfWidth + d).find((z) => !blockedBy(obsH, { x: ox, z }) && pathClear(obsH, { x: ox, z }, m.dog.pos)) ?? pitch.halfWidth + 4;
    m.visitors.push({ id: 'herrchen', look: OWNER_LOOK, kit: OWNER_KIT, pos: { x: ox, z: oz }, target: { ...m.dog.pos }, speed: 4.2, follow: 'dog', gesture: 'call' });
    text = r.pick(tr(['Ein Hund! Er schnappt sich den Ball …', 'Hund auf dem Platz! „BELLO! HIER!"', 'Ein Dackel stürmt aufs Feld und will mitspielen.'], ['A dog! He grabs the ball …', 'Dog on the pitch! "REX! HERE, BOY!"', 'A dachshund storms the pitch and wants to join in.']));
  } else if (type === 'zaun') {
    const lost = r.chance(0.5);
    inc.lost = lost;
    m.ballHidden = true;
    // Einer klettert rüber (der Nächste), zwei stehen mit den Händen am Zaun, der Rest geht langsam hin.
    const fence = { x: info.side * Math.min(pitch.wallX - 0.5, pitch.halfLength + 4), z: clamp(ball.pos.z, -pitch.halfWidth + 1, pitch.halfWidth - 1) };
    // Der Kletterer und die zwei Helfer brauchen am Zaun freien Platz (nicht in Kisten, Jackenhaufen …): sonst ein Stück weiter.
    const obs = walkObstacles(pitch);
    const z0 = fence.z;
    for (const dz of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8]) {
      const z = clamp(z0 + dz, -pitch.halfWidth + 1, pitch.halfWidth - 1);
      const spots = [-0.45, -0.5].flatMap((dx) => [0, 1.1, -1.1].map((oz) => ({ x: fence.x + info.side * dx, z: z + oz })));
      if (spots.every((q) => !obs.some((rc) => q.x > rc.x0 - 0.45 && q.x < rc.x1 + 0.45 && q.z > rc.z0 - 0.45 && q.z < rc.z1 + 0.45))) {
        fence.z = z;
        break;
      }
    }
    const near = m.players.filter((p) => p.role !== 'gk').sort((a, b) => dist2d(a.pos, fence) - dist2d(b.pos, fence));
    inc.fence = fence;
    inc.climber = { id: near[0]?.id ?? null, ct: -1, done: !near[0] };
    inc.helpers = near.slice(1, 3).map((p) => p.id);
    text = lost ? tr('Ball über den Zaun. Der Nachbar: „Den kriegt ihr nicht wieder!"', 'Ball over the fence. The neighbour: "You\'re not getting that back!"') : tr('Ball über den Zaun! Einer klettert rüber …', 'Ball over the fence! Someone climbs over …');
  } else if (type === 'autoalarm') {
    const z = Math.sign(info.z || 1) * (pitch.halfWidth + 6);
    m.visitors.push({ id: 'besitzer', look: look(r), kit: CIVIL_KIT, pos: { x: clamp(info.x ?? 0, -pitch.halfLength, pitch.halfLength) + 6, z }, target: freePoint(walkObstacles(pitch), { x: info.x ?? 0, z: Math.sign(info.z || 1) * (pitch.halfWidth + 1.2) }) ?? { x: clamp(info.x ?? 0, -pitch.halfLength, pitch.halfLength) + 6, z }, speed: 3.2 }); // am Auto, nicht im Auto
    text = tr('Autoalarm! Der Besitzer kommt aus dem Getränkemarkt gerannt.', 'Car alarm! The owner comes running out of the drinks market.');
  } else if (type === 'polizei') {
    const x0 = -pitch.wallX + 1;
    // Sie gehen zum Trainer am Rand und reden mit ihm: der eine droht mit dem Finger, der andere verschränkt
    // die Arme, der Trainer zuckt mit den Schultern (sobald sie bei ihm sind).
    const spot = coachSpot(m);
    const coach = m.teams?.[m.humanTeam ?? 0]?.kit;
    m.visitors.push({ id: 'trainer', look: COACH_LOOK, kit: { shirt: coach?.shirt ?? 0x2a3a52, shorts: 0x1f2a44, socks: coach?.socks ?? 0x222222, trousers: true }, pos: { ...spot }, target: { ...spot }, speed: 1.5, reactNear: true });
    // Im Hinterhof ist die Haustür der einzige Zugang (Wände ringsum); sonst kommen sie am Rand herein. Weg und Abgang: derselbe Punkt.
    const door = pitch.id === 'hinterhof' ? { x: GEO.backyard.doorX, z: -pitch.halfWidth + 0.45 } : null;
    const side = (inc.side = Math.sign((door?.x ?? x0) - spot.x) || -1); // sie bleiben auf der Seite stehen, von der sie kommen, und gehen nicht durch ihn hindurch
    for (const [i, dx, dz] of [[0, 1.2 * side, 0.5], [1, 2.5 * side, 1.4]]) m.visitors.push({ id: `polizei${i}`, look: { ...look(r, { bald: false, beard: false }), hat: POLICE_HAT }, kit: POLICE_KIT, pos: door ? { x: door.x + (i ? 0.45 : -0.45), z: door.z } : { x: x0, z: spot.z + 1.2 * (i ? 1 : -1) * 0.6 }, target: { x: spot.x + dx, z: spot.z + dz }, speed: 2.8, onArrive: i === 0 ? 'finger' : 'arme' });
    if (walkObstacles(pitch).length) for (const v of m.visitors) if (v.id.startsWith('polizei')) v.home = { ...v.pos };
    text = tr('Die Nachbarin hat die Polizei gerufen. Zwei Beamte schauen vorbei …', 'The neighbour has called the police. Two officers wander over …');
  } else if (type === 'gewitter') {
    m.weather = 'rain';
    // Der Schiri rennt sofort, die Spieler brauchen einen Moment – keiner ist vor ihm im Unterstand.
    // Wege und Plätze: shelter.js (Dach des Spielorts, Umwege um Wände, Autos, Banden, Bänke).
    // Einer rutscht auf dem nassen Boden aus: der Nächste zum Unterstand, der noch mindestens 6 m davon weg ist.
    const sh = shelterFor(pitch);
    const hasRef = !!m.referee;
    const ents = hasRef ? [m.referee, ...m.players] : m.players;
    const plan = planShelter(pitch, ents, hasRef);
    const off = hasRef ? 1 : 0;
    const refT = hasRef ? plan[0].len / REF_RUN : 0;
    inc.routes = new Map(plan.map((o, j) => [j === 0 && hasRef ? 'ref' : ents[j].id, { slot: o.slot, pts: o.pts, k: 0 }]));
    inc.sheltered = new Set();
    inc.face = sh.face;
    inc.delay = m.players.map((p, i) => Math.max(0.35 + (i % 4) * 0.05, refT + 0.5 + (i % 4) * 0.05 - plan[i + off].len / STORM_RUN));
    // Runter vom offenen Platz geht es sofort (nach kurzer Schrecksekunde): Wer warten muss, damit der Schiri zuerst
    // im Unterstand ist, wartet hinter der Linie am Ausstiegspunkt, nicht mitten auf dem Feld. Ankunft bleibt gleich.
    inc.react = m.players.map((p, i) => 0.35 + (i % 4) * 0.05);
    m.players.forEach((p, i) => {
      const r = inc.routes.get(p.id);
      const e = r.pts[0];
      r.exit = sh.exitZ !== undefined && r.pts.length > 1 && Math.abs(e.z - sh.exitZ) < 1e-6 && inc.delay[i] > inc.react[i];
      if (r.exit) r.resume = inc.delay[i] + hypot(e.x - p.pos.x, e.z - p.pos.z) / STORM_RUN;
    });
    const slipper = m.players.map((p, i) => ({ p, i, len: plan[i + off].len })).filter(({ p, len }) => p.role !== 'gk' && len >= 6).sort((a, b) => a.len - b.len)[0];
    if (slipper) inc.slip = { id: slipper.p.id, at: Math.min(inc.delay[slipper.i], inc.react[slipper.i]) + 0.35, done: false, side: slipper.i % 2 ? 1 : -1 };
    // Der Vorfall dauert, bis auch der Letzte angekommen ist (Großfeld: weite Wege), plus Zeit zum Verschnaufen.
    const arrive = Math.max(refT, ...m.players.map((p, i) => inc.delay[i] + plan[i + off].len / STORM_RUN)) + (slipper ? 1.6 : 0);
    inc.timer = Math.max(inc.timer, arrive + 2.5);
    text = sh.text;
    m.events.push({ type: 'lightning' });
  } else if (type === 'sprenger') {
    m.sprinklers = true;
    inc.delay = m.players.map((_, i) => 0.25 + (i % 5) * 0.1);
    inc.fled = new Set();
    text = tr('Die Beregnungsanlage springt an! Der Platzwart hat die Zeitschaltuhr vergessen.', 'The sprinklers come on! The groundsman forgot the timer.');
  } else if (type === 'taube') {
    // Gleitet von schräg oben neben den Ball, landet und pickt – von der Latte aus (stepPerch) oder von weit her.
    const side = ball.pos.z > 0 ? -1 : 1;
    ball.holder = null;
    ball.pos.y = 0.11;
    ball.vel.x = ball.vel.y = ball.vel.z = 0;
    const land = { x: ball.pos.x + 1.2, z: ball.pos.z + side * 0.8 };
    const perched = !!m.pigeon;
    if (perched) {
      const pg = m.pigeon;
      Object.assign(pg, { land, state: 'gleiten', t: 0, flap: 1, y0: pg.y, d0: Math.max(1, dist2d(pg.pos, land)) });
    } else m.pigeon = { pos: { x: land.x - 9, z: land.z + side * 6 }, y: 6, y0: 6, d0: hypot(9, 6), land, facing: norm(9, -side * 6), state: 'gleiten', t: 0, flap: 0 };
    text = perched
      ? r.pick(tr(['Die Taube von der Latte kommt zum Ball herunter. Sie hat Zeit.', 'Erst saß sie auf dem Tor, jetzt pickt sie am Elfmeterpunkt.', 'Die Taube landet direkt vor dem Ball und guckt den Schiri an.'], ['The pigeon from the crossbar drops down to the ball. It is in no hurry.', 'First it sat on the goal, now it pecks at the penalty spot.', 'The pigeon lands right in front of the ball and stares at the referee.']))
      : r.pick(tr(['Eine Taube landet neben dem Ball. Sie hat Zeit.', 'Taube auf dem Platz! Sie pickt am Elfmeterpunkt.', 'Eine Taube setzt sich direkt vor den Ball und guckt den Schiri an.'], ['A pigeon lands next to the ball. It is in no hurry.', 'Pigeon on the pitch! It pecks at the penalty spot.', 'A pigeon settles right in front of the ball and stares at the referee.']));
  } else if (type === 'kraehe') {
    // Kommt von hoch außen und stößt auf den Kopf des Spielers nächst am Ball herab (stepCrow).
    ball.holder = null;
    ball.pos.y = 0.11;
    ball.vel.x = ball.vel.y = ball.vel.z = 0;
    const side = ball.pos.z > 0 ? 1 : -1;
    const from = { x: ball.pos.x - 10, z: side * (pitch.halfWidth + 6) };
    m.crow = { pos: from, y: 7, facing: norm(ball.pos.x - from.x, ball.pos.z - from.z), state: 'kreisen', t: 0.9, flap: 1, attacks: 0, target: crowTarget(m, ball.pos), hit: null };
    text = r.pick(tr(['Eine Krähe! Sie stößt im Sturzflug auf die Spieler herab …', 'Krähe im Anflug – und sie hat es auf die Köpfe abgesehen.', 'Eine Krähe kreist tief über dem Platz. Dann stürzt sie herab.'], ['A crow! It dive-bombs the players …', 'Crow incoming – and it is going for their heads.', 'A crow circles low over the pitch. Then it dives.']));
  } else if (type === 'ersatzschiri') {
    // Zwei Spieler laufen zum Schiri, die anderen schauen hin.
    // Helfer nach dem Abstand in einer halben Sekunde (Laufrichtung mitgedacht): Wer gerade vom Schiri wegsprintet, ist nicht der Nächste.
    const soon = (p) => dist2d({ x: p.pos.x + p.vel.x * 0.5, z: p.pos.z + p.vel.z * 0.5 }, m.referee.pos);
    // Nur wer gerade normal läuft – nicht mitten im Zweikampf (Sportplatz Seed 6: Helfer in der Grätsche bremste ruckartig).
    inc.helpers = m.players.filter((p) => p.role !== 'gk' && p.state === 'normal').sort((a, b) => soon(a) - soon(b)).slice(0, 2).map((p) => p.id);
    // Mit Bandentür (Halle): Der Schiri humpelt durch die Tür zur Bank, ein Zuschauer kommt von draußen durch dieselbe Tür.
    const door = shelterFor(pitch).door;
    if (door) {
      const name = personName(r, r.int(30, 70));
      inc.exit = { k: 0, stuck: 0, done: false, pts: [door.in, door.out, { x: door.x + 2.2, z: pitch.halfWidth + 1.35 }], standIn: { name, look: look(r, { belly: r.range(0.5, 1) }) } };
    }
    text = tr(`${m.referee.name} greift sich an die Wade – Zerrung. Wer kann pfeifen?`, `${m.referee.name} clutches his calf – a strain. Who can referee?`);
  } else if (type === 'fan') {
    // Ein angetrunkener Fan steigt hinter der Bande auf die Bande und springt aufs Parkett: zum Torwart (Kuss) oder zum Ball.
    const sh = shelterFor(pitch);
    const gks = m.players.filter((p) => p.role === 'gk');
    const kiss = gks.length > 0 && r.chance(0.5);
    const keeper = kiss ? r.pick(gks) : null;
    const x0 = r.range(-6, 12);
    const fanLook = look(r, { belly: r.range(0.6, 1), beard: r.chance(0.5) });
    ball.holder = null;
    ball.pos.y = 0.11;
    ball.vel.x = ball.vel.y = ball.vel.z = 0;
    inc.fan = { mode: kiss ? 'kiss' : 'ball', keeperId: keeper?.id ?? null, stage: 'warten', t: 0, ct: 0, st: 0, chase: 0, carry: 0, g: 0, retarget: 0, k: 0, wp: 0, chasers: [], done: false, aim: null };
    m.visitors.push({ id: 'fan', look: { ...FAN_LOOK, ...fanLook }, kit: FAN_KIT, pos: { x: x0, z: sh.climb.from }, target: { x: x0, z: sh.climb.from }, speed: 0, manual: true, facing: { x: 0, z: 1 }, gesture: 'geballt', climbCt: 0 });
    text = kiss
      ? r.pick(tr(['Ein Fan springt über die Bande! Er will zum Torwart …', 'Betrunkener Fan auf dem Parkett – er hat nur Augen für den Torwart.'], ['A fan jumps the boards! He is heading for the goalkeeper …', 'Drunk fan on the parquet – he only has eyes for the goalkeeper.']))
      : r.pick(tr(['Ein Fan springt über die Bande und schnappt sich den Ball!', 'Betrunkener Fan auf dem Parkett – er will den Ball haben.'], ['A fan jumps the boards and goes for the ball!', 'Drunk fan on the parquet – he wants the ball.']));
    m.events.push({ type: 'fan_jump' });
  }
  inc.text = text;
  m.events.push({ type: 'incident', kind: type, stage: 'start', text });
}

// Nächster Sprenger zu (x, z): { d, x, z }.
function nearestJet(pitch, pos) {
  let best = null;
  for (const [sx, sz] of SPRINKLER_SPOTS) {
    const x = sx * pitch.halfLength;
    const z = sz * pitch.halfWidth;
    const d = hypot(pos.x - x, pos.z - z);
    if (!best || d < best.d) best = { d, x, z };
  }
  return best;
}

// Während des Vorfalls: Uhr steht, alle reagieren.
export function stepIncident(m, dt) {
  const inc = m.incident;
  const r = m.incidentRng;
  const { pitch, ball } = m;
  inc.timer -= dt;
  inc.t += dt;
  stepVisitors(m, dt);

  if (inc.type === 'hund') stepDog(m, dt);
  if (inc.type === 'taube') stepPigeon(m, dt);
  if (inc.type === 'kraehe' && m.crow) stepCrow(m, dt);
  if (inc.type === 'gewitter' && m.referee) followRoute(inc, inc.routes.get('ref'), m.referee, 'ref', REF_RUN, dt);
  if (inc.type === 'gewitter' && Math.floor(inc.t / 2.8) !== Math.floor((inc.t - dt) / 2.8)) m.events.push({ type: 'lightning' });
  if (inc.type === 'autoalarm' && Math.floor(inc.t / 1.4) !== Math.floor((inc.t - dt) / 1.4)) m.events.push({ type: 'alarm' });
  if (inc.type === 'ersatzschiri' && m.referee) {
    if (inc.exit) stepRefExit(m, inc, dt);
    else walkFree(m, m.referee, { x: m.referee.pos.x, z: -pitch.halfWidth - 3 }, 1.1, dt);
  }
  const fanF = inc.type === 'fan' ? inc.fan : null;
  if (fanF) stepFan(m, dt);
  const climber = inc.type === 'zaun' ? inc.climber : null;

  for (const [i, p] of m.players.entries()) {
    // Gestürzte (Rutscher, Hechtsprung nach dem Hund) liegen und stehen auf wie nach einem Foul.
    if (p.state !== 'normal') {
      stateMove(m, p, dt);
      if (inc.routes) inc.routes.get(p.id).stale = true;
      continue;
    }
    let target = null;
    let speed = 0;
    if (inc.type === 'gewitter') {
      const slip = inc.slip;
      const route = inc.routes.get(p.id);
      if (slip && !slip.done && slip.id === p.id && inc.t >= slip.at) {
        slip.done = true;
        // Rutscht in Laufrichtung (seitlich versetzt); danach wird der Weg vom neuen Standort aus geplant.
        const leg = route.pts[Math.min(route.k, route.pts.length - 1)];
        const dir = norm(leg.x - p.pos.x, leg.z - p.pos.z);
        tumble(p, norm(dir.x - 0.3 * slip.side * dir.z, dir.z + 0.3 * slip.side * dir.x), 5.5, 0.8);
        route.stale = true;
        continue;
      }
      if (route.stale) {
        route.pts = planRoute(shelterFor(pitch), p.pos, route.slot);
        route.k = 0;
        route.stale = false;
        route.exit = false;
      }
      if (route.exit && route.k === 0 && inc.t >= inc.react[i]) {
        if (glide(p, route.pts[0], STORM_RUN, dt)) route.k = 1; // raus hinter die Linie, dort kurz warten
      } else if (inc.t >= (route.exit ? route.resume : inc.delay[i])) followRoute(inc, route, p, p.id, STORM_RUN, dt);
      else {
        p.vel.x *= 0.85;
        p.vel.z *= 0.85;
      }
      continue;
    } else if (inc.type === 'sprenger') {
      // Wer in den Strahl gerät, rennt zum Rand; die anderen schauen zu.
      const jet = nearestJet(pitch, p.pos);
      if (inc.t >= inc.delay[i] && (inc.fled.has(p.id) || jet.d < SPRINKLER_REACH)) {
        inc.fled.add(p.id);
        target = freePoint(walkObstacles(pitch), { x: p.pos.x, z: -pitch.halfWidth - 2 - (i % 3) * 0.8 }) ?? p.pos; // nicht durch Bande und Bänke
        speed = 5;
      } else p.facing = norm(jet.x - p.pos.x, jet.z - p.pos.z);
    } else if (inc.type === 'hund' && m.dog && p.role !== 'gk' && dist2d(p.pos, m.dog.pos) < 9) {
      target = m.dog.pos;
      speed = 3.8;
      // Der Hund hat den Ball im Maul und ist zum Greifen nah: Hechtsprung – und daneben.
      if (m.dog.hasBall && dist2d(p.pos, m.dog.pos) < DOG_LUNGE && inc.t >= (inc.lungeOk?.[p.id] ?? 0)) {
        (inc.lungeOk ??= {})[p.id] = inc.t + 3.5;
        tumble(p, norm(m.dog.pos.x - p.pos.x, m.dog.pos.z - p.pos.z), 4.5, 0.6);
        continue;
      }
    } else if (inc.type === 'taube' && m.pigeon && m.pigeon.state !== 'gleiten' && p.role !== 'gk' && dist2d(p.pos, m.pigeon.pos) < 7) {
      // Hin und mit den Armen scheuchen – aber nicht drauftreten.
      // Sitzt sie hinter einem Hindernis (Bande, Zaun, Garage …) oder gibt es keinen freien Weg, bleibt er stehen und winkt.
      if (dist2d(p.pos, m.pigeon.pos) > 1.6 && walkFree(m, p, m.pigeon.pos, 2.6, dt)) continue;
      p.facing = norm(m.pigeon.pos.x - p.pos.x, m.pigeon.pos.z - p.pos.z);
    } else if (inc.type === 'kraehe' && m.crow) {
      // Sitzt sie am Boden, gehen die Nahen mit den Armen rudernd auf sie los; fliegt sie, schauen alle zu ihr hoch.
      const cr = m.crow;
      const d = dist2d(p.pos, cr.pos);
      if (cr.state === 'hocken' && p.role !== 'gk' && d < CROW.sight && d > CROW.shoo - 0.3 && walkFree(m, p, cr.pos, CROW.chase, dt)) continue;
      p.facing = norm(cr.pos.x - p.pos.x || 1e-3, cr.pos.z - p.pos.z);
    } else if (inc.type === 'polizei') {
      // Alle drehen sich zu den Beamten um.
      const cop = m.visitors.find((v) => v.gesture && v.id.startsWith('polizei'));
      if (cop) p.facing = norm(cop.pos.x - p.pos.x, cop.pos.z - p.pos.z);
    } else if (inc.type === 'zaun' && inc.fence) {
      const { fence } = inc;
      const side = Math.sign(fence.x);
      if (climber && p.id === climber.id) {
        // Zum Zaun, dort hoch (die Höhe liest die Darstellung aus climber.ct), oben schauen, wieder runter.
        const base = { x: fence.x - side * 0.45, z: fence.z };
        // Am Ballfangzaun selbst (gewollt) endet der freie Weg eine Handbreit davor; erst dort steigt er hoch.
        const stand = freePoint(walkObstacles(pitch), base) ?? base;
        if (!climber.done && climber.ct < 0 && dist2d(p.pos, stand) > 0.3) {
          if (!walkFree(m, p, stand, 5.5, dt)) climber.done = true; // Weg zugestellt: er gibt auf, statt durch Hindernisse zu gehen
          continue;
        }
        if (!climber.done) {
          climber.ct = Math.max(0, climber.ct) + dt;
          p.pos.x = base.x;
          p.pos.z = base.z;
          p.vel.x = p.vel.z = 0;
          p.facing = { x: side, z: 0 };
          if (climber.ct >= CLIMB.up + CLIMB.top + CLIMB.down) climber.done = true;
        }
      } else if (inc.helpers.includes(p.id)) {
        target = freePoint(walkObstacles(pitch), { x: fence.x - side * 0.5, z: fence.z + (inc.helpers[0] === p.id ? 1.1 : -1.1) }) ?? p.pos;
        speed = 4.5;
        if (dist2d(p.pos, target) <= 0.8) p.facing = { x: side, z: 0 };
      } else {
        const w = clampToPitch(pitch, fence.x - side * (4 + (i % 4) * 1.2), fence.z + ((i % 5) - 2) * 1.3, 0.5);
        const spot = freePoint(walkObstacles(pitch), w) ?? w;
        target = spot;
        speed = 2.2;
        if (dist2d(p.pos, spot) <= 0.8) p.facing = { x: side, z: 0 };
      }
    } else if (inc.type === 'autoalarm') {
      // Alle schauen zum Auto.
      const side = Math.sign(inc.info.z || 1);
      p.facing = norm((inc.info.x ?? 0) - p.pos.x, (inc.info.z ?? side * (pitch.halfWidth + 3)) - p.pos.z);
    } else if (fanF) {
      const fan = m.visitors.find((v) => v.id === 'fan');
      if (fan) {
        p.facing = norm(fan.pos.x - p.pos.x, fan.pos.z - p.pos.z);
        const going = ['jagd', 'kuss', 'beute'].includes(fanF.stage);
        if (going && fanF.chasers.includes(p.id)) {
          target = freePoint(walkObstacles(pitch), fan.pos) ?? p.pos;
          speed = CHASE_RUN;
        } else if (fanF.stage === 'raus' && fanF.chasers.includes(p.id)) {
          const door = shelterFor(pitch).door;
          target = { x: door.in.x + (fanF.chasers[0] === p.id ? -1.0 : 1.0), z: door.in.z - 0.8 }; // wer ihn gepackt hat, begleitet ihn bis zur Tür
          speed = 3.5;
        }
      }
    } else if (inc.type === 'ersatzschiri' && m.referee) {
      const ref = m.referee;
      if (inc.helpers.includes(p.id)) {
        stepEscort(m, inc, p, dt);
        continue;
      }
      p.facing = norm(ref.pos.x - p.pos.x, ref.pos.z - p.pos.z);
    }
    if (target && dist2d(p.pos, target) > 0.8 && walkFree(m, p, target, speed, dt)) continue;
    p.vel.x *= 0.85;
    p.vel.z *= 0.85;
  }
  const dogBusy = inc.type === 'hund' && m.dog && !m.dog.hasBall && inc.t < 14;
  const climbBusy = climber && !climber.done && inc.t < 16;
  const fanBusy = fanF && !fanF.done && inc.t < 60;
  const crowBusy = inc.type === 'kraehe' && m.crow && !['weg', 'satt'].includes(m.crow.state) && inc.t < 30;
  const exitBusy = inc.exit && !(inc.exit.done && m.visitors.some((v) => v.id === 'ersatz' && dist2d(v.pos, inc.exit.pts[0]) < 0.6)) && inc.t < 40;
  if (inc.timer > 0 || dogBusy || climbBusy || fanBusy || crowBusy || exitBusy) return;
  endIncident(m, r);
}

// Schiri in der Halle: humpelt durch die Bandentür zur Bank. Der Zuschauer kommt, sobald er draußen ist, von außen durch dieselbe Tür.
function stepRefExit(m, inc, dt) {
  const e = inc.exit;
  const ref = m.referee;
  const door = shelterFor(m.pitch).door;
  if (e.k < e.pts.length) {
    const t = e.pts[e.k];
    if (dist2d(ref.pos, t) < 0.3) e.k++;
    else if (!walkFree(m, ref, t, REF_LIMP, dt)) {
      e.stuck += dt;
      if (e.stuck > 2) e.k = e.pts.length; // zugestellt: bleibt, wo er ist
    } else e.stuck = 0;
  }
  if (e.k >= e.pts.length) {
    ref.vel.x = ref.vel.z = 0;
    ref.facing = { x: 0, z: -1 };
    e.done = true;
  }
  if (e.k >= 2 && !m.visitors.some((v) => v.id === 'ersatz')) {
    const hw = m.pitch.halfWidth;
    m.visitors.push({ id: 'ersatz', look: e.standIn.look, kit: STAND_IN_KIT, pos: { x: door.x - 3.8, z: hw + 2.6 }, target: { ...door.in }, speed: 3.0 });
  }
}

// Fan: warten, über die Bande, zum Torwart oder zum Ball, gepackt, hinausgeführt. Ohne Zufall außer den Zielen mit dem Ball (incidentRng).
function stepFan(m, dt) {
  const inc = m.incident;
  const f = inc.fan;
  const { pitch, ball } = m;
  const sh = shelterFor(pitch);
  const obs = walkObstacles(pitch);
  const fan = m.visitors.find((v) => v.id === 'fan');
  if (!fan) {
    f.done = true;
    return;
  }
  const hw = pitch.halfWidth;
  f.t += dt;
  const mkSteward = () => m.visitors.push({ id: 'ordner', look: STEWARD_LOOK, kit: STEWARD_KIT, pos: { x: sh.door.x + 4, z: hw + 2.4 }, target: { x: sh.door.x + 4, z: hw + 2.4 }, speed: STEWARD_RUN, manual: true, facing: { x: 0, z: -1 } });
  const steward = m.visitors.find((v) => v.id === 'ordner');
  const wobble = (target, speed, mag) => {
    const goal = freePoint(obs, target) ?? fan.pos;
    const d = dist2d(fan.pos, goal);
    let aim = goal;
    if (d > 2) {
      const w = rotate(norm(goal.x - fan.pos.x, goal.z - fan.pos.z), Math.sin(inc.t * 4.2) * mag);
      aim = clampToPitch(pitch, fan.pos.x + w.x * 3, fan.pos.z + w.z * 3, 0.6);
    }
    walkFree(m, fan, aim, speed, dt);
  };
  const keeper = f.keeperId ? m.players.find((p) => p.id === f.keeperId) : null;
  const near = (p, q, d) => dist2d(p.pos, q.pos) < d;
  // Gepackt wird er erst am Ziel: nach einem Moment am Torwart, bzw. nachdem er den Ball ein Stück getragen hat (vorher weicht er aus).
  const caught = () => (f.stage === 'kuss' ? f.st >= 1.2 : f.stage === 'beute' && f.carry >= 2) && ((steward && near(steward, fan, CATCH)) || m.players.some((p) => p.state === 'normal' && f.chasers.includes(p.id) && near(p, fan, CATCH)));
  // Wer ihn jagt: die zwei nächsten Feldspieler (alle halbe Sekunde neu).
  if (['jagd', 'kuss', 'beute'].includes(f.stage) && (f.k -= dt) <= 0) {
    f.k = 0.5;
    f.chasers = m.players.filter((p) => p.role !== 'gk' && p.state === 'normal').sort((a, b) => dist2d(a.pos, fan.pos) - dist2d(b.pos, fan.pos)).slice(0, 2).map((p) => p.id);
  }
  if (m.referee) m.referee.facing = norm(fan.pos.x - m.referee.pos.x, fan.pos.z - m.referee.pos.z);
  if (steward && ['jagd', 'kuss', 'beute', 'gefasst'].includes(f.stage)) {
    walkFree(m, steward, freePoint(obs, fan.pos) ?? steward.pos, STEWARD_RUN, dt);
    steward.gesture = null;
  }
  const grab = () => {
    if (f.stage === 'beute') {
      // Der Ball fällt, wo er gepackt wird.
      const spot = clampToPitch(pitch, fan.pos.x, fan.pos.z, 1);
      ball.pos.x = spot.x;
      ball.pos.z = spot.z;
      ball.pos.y = 0.11;
      ball.vel.x = ball.vel.y = ball.vel.z = 0;
    }
    f.stage = 'gefasst';
    f.g = 0;
    fan.vel.x = fan.vel.z = 0;
    fan.gesture = 'unschuld';
    m.events.push({ type: 'fan_caught' });
  };

  if (f.stage === 'warten') {
    if (f.t >= FAN_CLIMB.wait) f.stage = 'klettern';
  } else if (f.stage === 'klettern') {
    f.ct += dt;
    const total = FAN_CLIMB.up + FAN_CLIMB.top + FAN_CLIMB.down;
    const u = Math.min(1, f.ct / total);
    const k = u * u * (3 - 2 * u);
    const z1 = -hw + 0.55; // landet knapp hinter der Bande (auch aufgebläht frei)
    fan.pos.z = sh.climb.from + (z1 - sh.climb.from) * k;
    fan.climbCt = f.ct;
    fan.gesture = 'klettern';
    fan.vel.x = fan.vel.z = 0;
    fan.facing = { x: 0, z: 1 };
    if (f.ct >= total) {
      f.stage = 'jagd';
      f.ct = 0;
      fan.climbCt = 0;
      fan.gesture = null;
      mkSteward();
    }
  } else if (f.stage === 'jagd') {
    f.chase += dt;
    const target = keeper ? keeper.pos : ball.pos;
    wobble(target, FAN_RUN, 0.5);
    fan.gesture = null;
    if (f.chase > FAN_GIVE_UP) grab();
    else if (keeper && dist2d(fan.pos, keeper.pos) < 0.9) {
      f.stage = 'kuss';
      f.st = 0;
    } else if (!keeper && dist2d(fan.pos, ball.pos) < 0.7) {
      f.stage = 'beute';
      f.retarget = 0;
      f.carry = 0;
      m.events.push({ type: 'fan_ball' });
    }
  } else if (f.stage === 'kuss') {
    f.chase += dt;
    f.st += dt;
    const d = norm(keeper.pos.x - fan.pos.x, keeper.pos.z - fan.pos.z);
    fan.facing = d;
    fan.vel.x = fan.vel.z = 0;
    fan.gesture = 'troesten';
    if (caught() || f.st >= FAN_KISS || f.chase > FAN_GIVE_UP) grab();
  } else if (f.stage === 'beute') {
    f.chase += dt;
    f.carry += dt;
    if ((f.retarget -= dt) <= 0) {
      f.retarget = 1.1;
      const r = m.incidentRng;
      f.aim = { x: r.range(-pitch.halfLength, pitch.halfLength) * 0.8, z: r.range(-hw, hw) * 0.8 };
    }
    wobble(f.aim, FAN_CARRY, 0.8);
    fan.gesture = 'geballt';
    ball.holder = null;
    ball.pos.x = fan.pos.x + fan.facing.x * 0.45;
    ball.pos.z = fan.pos.z + fan.facing.z * 0.45;
    ball.pos.y = 0.28;
    ball.vel.x = ball.vel.y = ball.vel.z = 0;
    if (caught() || f.chase > FAN_GIVE_UP) grab();
  } else if (f.stage === 'gefasst') {
    f.g += dt;
    fan.vel.x = fan.vel.z = 0;
    if (f.g >= 1 && (!steward || near(steward, fan, 1.6) || f.g > 5)) {
      f.stage = 'raus';
      f.wp = 0;
    }
  } else if (f.stage === 'raus') {
    // Zur Tür und hinaus; der Ordner geht hinter ihm her.
    const pts = [sh.door.in, sh.door.out];
    const t = pts[Math.min(f.wp, pts.length - 1)];
    if (dist2d(fan.pos, t) < 0.3 && f.wp < pts.length - 1) f.wp++;
    else if (!walkFree(m, fan, t, FAN_ESCORT, dt)) f.stuck = (f.stuck ?? 0) + dt;
    fan.gesture = 'abgang';
    if (steward) {
      const behind = { x: fan.pos.x - fan.facing.x * 0.8, z: fan.pos.z - fan.facing.z * 0.8 };
      walkFree(m, steward, freePoint(obs, behind) ?? steward.pos, STEWARD_RUN, dt);
      steward.gesture = dist2d(steward.pos, fan.pos) < 1.4 ? 'troesten' : null;
    }
    if ((f.wp >= pts.length - 1 && dist2d(fan.pos, t) < 0.3) || (f.stuck ?? 0) > 3) {
      f.done = true;
      f.stage = 'fertig';
      fan.vel.x = fan.vel.z = 0;
    }
  }
}

function endIncident(m, r) {
  const inc = m.incident;
  const { pitch, ball } = m;
  const other = 1 - lastTeam(m);
  let text;
  let restart = () => startSetPiece(m, { type: 'freekick', team: other, spot: clampToPitch(pitch, ball.pos.x, ball.pos.z, 1) });
  if (inc.type === 'hund') {
    const spot = clampToPitch(pitch, m.dog.pos.x, m.dog.pos.z, 1);
    m.dog.hasBall = false;
    m.dog.leaving = true;
    ball.pos.x = spot.x;
    ball.pos.z = spot.z;
    restart = () => startSetPiece(m, { type: 'freekick', team: other, spot });
    text = tr('Der Hund lässt den Ball fallen. Herrchen entschuldigt sich. Weiter!', 'The dog drops the ball. The owner apologises. Play on!');
    for (const v of m.visitors) if (v.follow === 'dog') v.gesture = null; // geht mit dem Hund
  } else if (inc.type === 'zaun') {
    m.ballHidden = false;
    text = inc.lost ? tr('Ersatzball aus dem Kofferraum. Weiter!', 'Spare ball from someone\'s boot. Play on!') : tr('Ball ist wieder da – mit Kratzern vom Rosenbusch.', 'The ball is back – with scratches from the rose bush.');
    if (pitch.boundary === 'walls') {
      const x = inc.info.side * (pitch.halfLength - 2);
      restart = () => startSetPiece(m, { type: 'freekick', team: other, spot: { x, z: 0 } });
    }
  } else if (inc.type === 'autoalarm') {
    text = tr('„Wer war das?!" Alle zeigen auf irgendwen. Weiter.', '"Who did that?!" Everyone points at someone. Play on.');
    for (const v of m.visitors) v.target = { x: v.pos.x + 8, z: v.pos.z + Math.sign(v.pos.z) * 6 };
  } else if (inc.type === 'polizei') {
    text = r.pick(tr(['„Aber nicht mehr so laut, Jungs." Weiter geht\'s.', 'Die Beamten gucken noch ein bisschen zu. Einer nickt anerkennend.'], ['"Keep it down a bit, lads." Play on.', 'The officers watch for a while. One of them nods approvingly.']));
    for (const v of m.visitors) {
      v.target = v.id === 'trainer' ? { x: v.pos.x - 3 * inc.side, z: v.pos.z } : v.home ?? { x: -pitch.wallX - 2, z: v.pos.z };
      v.gesture = null;
      v.reactNear = false;
    }
  } else if (inc.type === 'gewitter') {
    m.pitch = { ...pitch, surface: wetSurface(pitch.surface, 0.72) };
    restart = () => startSetPiece(m, { type: 'kickoff', team: other });
    text = tr('Es regnet noch, aber es wird weitergespielt. Der Boden ist jetzt rutschig.', 'It is still raining, but play goes on. The ground is slippery now.');
  } else if (inc.type === 'sprenger') {
    m.sprinklers = false;
    m.pitch = { ...pitch, surface: wetSurface(pitch.surface, 0.85) };
    restart = () => startSetPiece(m, { type: 'kickoff', team: other });
    text = tr('Wasser ist aus. Der Rasen ist jetzt schön schnell.', 'The water is off. The grass is nice and quick now.');
  } else if (inc.type === 'taube') {
    if (m.pigeon) m.pigeon.state = 'weg';
    text = tr('Die Taube fliegt beleidigt davon. Weiter!', 'The pigeon flies off in a huff. Play on!');
  } else if (inc.type === 'kraehe') {
    if (m.crow) m.crow.state = 'weg';
    text = r.pick(tr(['Die Krähe gibt auf und zieht krächzend ab. Weiter!', 'Vertrieben! Die Krähe schimpft noch vom Flutlichtmast. Weiter!'], ['The crow gives up and flies off cawing. Play on!', 'Driven off! The crow is still cursing from the floodlight pole. Play on!']));
  } else if (inc.type === 'fan') {
    m.visitors = m.visitors.filter((v) => !v.manual);
    text = inc.fan.mode === 'kiss'
      ? tr('Der Fan ist draußen, der Torwart wischt sich die Wange ab. Weiter!', 'The fan is out; the keeper wipes his cheek. Play on!')
      : tr('Der Ordner hat den Fan hinausgeführt, der Ball ist wieder im Spiel. Weiter!', 'The steward has led the fan out and the ball is back in play. Play on!');
  } else if (inc.type === 'ersatzschiri') {
    // Halle: Der Zuschauer ist schon durch die Bandentür hereingekommen und pfeift von dort aus; sonst taucht er hinter der Linie auf.
    const si = inc.exit?.standIn;
    const name = si?.name ?? personName(r, r.int(30, 70));
    const here = si ? m.visitors.find((v) => v.id === 'ersatz') : null;
    m.referee = { ...m.referee, name, trait: 'zuschauer', kit: STAND_IN_KIT, look: si?.look ?? look(r, { belly: r.range(0.5, 1) }), pos: here ? { x: here.pos.x, z: here.pos.z } : { x: 0, z: -pitch.halfWidth - 1 }, vel: { x: 0, z: 0 } };
    if (si) m.visitors = m.visitors.filter((v) => v.id !== 'ersatz');
    text = tr(`Zuschauer ${name} übernimmt die Pfeife. Das kann ja was werden.`, `Spectator ${name} takes the whistle. This should be interesting.`);
  }
  m.incidents.push({ type: inc.type, time: inc.time, report: REPORTS[inc.type === 'zaun' && inc.lost ? 'zaun_weg' : inc.type === 'fan' ? `fan_${inc.fan.mode}` : inc.type], cost: inc.type === 'zaun' && inc.lost ? 15 : 0 });
  m.incident = null;
  m.events.push({ type: 'incident', kind: inc.type, stage: 'end', text });
  if (inc.resume) {
    m.phase = 'setpiece';
    m.phaseTimer = Math.max(0.8, inc.resume.phaseTimer);
  } else {
    m.phase = 'play';
    restart();
  }
}

// Nasser Boden: Der Ball rollt weiter und rutscht beim Aufsetzen weiter (ball.js). Die Spieler schlagen ihre Pässe so fest wie auf
// trockenem Boden (passDecel), sie kommen also schneller an, und der Ball geht öfter ins Aus. SPIELWERT, gemessen (Großfeld, Tore
// je Spiel, 240 bis 480 Spiele): trocken 2,35 · so 2,33 · mit angepasst weichen Pässen und 30 % holprigerem Boden wie bis Version 174 1,80.
export function wetSurface(s, grip) {
  if (s.wet) return s;
  return { ...s, wet: true, name: `${s.name} (${tr('nass', 'wet')})`, rollDecel: s.rollDecel * grip, passDecel: s.rollDecel, slideDamp: s.slideDamp * 0.75, scrapeChance: s.scrapeChance * 0.6 };
}

function walk(e, target, speed, dt) {
  const d = dist2d(e.pos, target);
  if (d < 0.2) {
    e.vel.x = e.vel.z = 0;
    return;
  }
  const dir = norm(target.x - e.pos.x, target.z - e.pos.z);
  const v = Math.min(speed, d / dt);
  e.vel.x = dir.x * v;
  e.vel.z = dir.z * v;
  e.facing = dir;
  e.pos.x += e.vel.x * dt;
  e.pos.z += e.vel.z * dt;
}

// Setzt e genau auf das Ziel, wenn es in diesem Schritt erreicht wird (kein Rest, damit die Plätze stimmen).
function glide(e, t, speed, dt) {
  const d = dist2d(e.pos, t);
  if (d < 1e-6) {
    e.vel.x = e.vel.z = 0;
    return true;
  }
  const dir = { x: (t.x - e.pos.x) / d, z: (t.z - e.pos.z) / d };
  const v = Math.min(speed, d / dt);
  e.vel.x = dir.x * v;
  e.vel.z = dir.z * v;
  e.facing = dir;
  e.pos.x += e.vel.x * dt;
  e.pos.z += e.vel.z * dt;
  return v * dt >= d - 1e-9;
}

// Wie walk, aber nur auf freiem Weg (Hindernisse des Spielorts, siehe shelter.js): Umweg um Ecken, und wer das Ziel nicht
// erreichen kann (es liegt in oder hinter einem Hindernis), bleibt stehen. Rückgabe: false = steht fest.
// Der Wegpunkt wird einige Bilder lang gemerkt (spart Rechenzeit), nichts davon liegt im Spielstand.
const plans = sideMap();
function walkFree(m, e, target, speed, dt, dog = false) {
  const obs = walkObstacles(m.pitch, dog);
  if (!obs.length) {
    walk(e, target, speed, dt);
    return true;
  }
  let pl = plans.get(e);
  if (!pl || pl.n-- <= 0 || hypot(pl.to.x - target.x, pl.to.z - target.z) > 0.4 || (pl.wp && (dist2d(e.pos, pl.wp) < 0.35 || !pathClear(obs, e.pos, pl.wp)))) {
    pl = { to: { x: target.x, z: target.z }, wp: freeStep(obs, e.pos, target), n: 15 };
    plans.set(e, pl);
  }
  if (!pl.wp) {
    e.vel.x = e.vel.z = 0;
    return false;
  }
  const x = e.pos.x;
  const z = e.pos.z;
  walk(e, pl.wp, speed, dt);
  if (crossesObstacle(obs, { x, z }, e.pos)) {
    e.pos.x = x;
    e.pos.z = z;
    e.vel.x = e.vel.z = 0;
    pl.n = 0;
    return false;
  }
  return true;
}

// Begleiter des verletzten Schiris: feste Plätze links/rechts neben ihm (quer zu seiner Gehrichtung), Geschwindigkeit
// = Schiri-Tempo + sanfte Korrektur zum Platz, Beschleunigung begrenzt, Blick in Gehrichtung (bei Stillstand zum Schiri)
// und nur mit begrenzter Drehrate. Früher: Ziel hinter dem Schiri, Tempo 3,2 gegen 1,1 und ein Totbereich von 0,8 m ->
// Ruck-Laufen mit Blick-Sprung um fast 180 Grad fast in jedem Schritt (siehe tests/escort_jitter.test.js).
// brake: Abbremsen darf stärker sein als Antreten – wer beim Ausfall des Schiris gerade sprintet, lief sonst mit 6 m/s² Verzögerung
// noch über eine Sekunde weg (gemessen: Rasenplatz Seed 5, Abstand 2,5 → 5,3 m). Maximale Verzögerung im Mannschaftssport
// rund −6 bis −9 m/s² (Harper u. a. 2019, Sports Medicine 49); gewählt 9.
export const ESCORT = { side: 1.05, back: 0.25, gain: 2.2, maxSpeed: 3.2, accel: 6, brake: 9, turn: 7, far: 3.5 };

function stepEscort(m, inc, p, dt) {
  const ref = m.referee;
  const pitch = m.pitch;
  const es = (inc.escort ??= { dir: { x: 0, z: -1 }, side: new Map() });
  // Gehrichtung des Schiris, geglättet (steht er, bleibt die letzte Richtung).
  const rv = hypot(ref.vel.x, ref.vel.z);
  if (rv > 0.3 && es.t !== inc.t) {
    es.t = inc.t;
    const k = Math.min(1, dt * 6);
    es.dir = norm(es.dir.x + (ref.vel.x / rv - es.dir.x) * k, es.dir.z + (ref.vel.z / rv - es.dir.z) * k);
  }
  const dir = es.dir;
  const perp = { x: dir.z, z: -dir.x };
  // Seite einmal festlegen: der Erste nimmt die Seite, auf der er steht; der Zweite die andere.
  if (!es.side.has(p.id)) {
    const cr = (p.pos.x - ref.pos.x) * perp.x + (p.pos.z - ref.pos.z) * perp.z;
    const taken = [...es.side.values()][0];
    es.side.set(p.id, taken ? -taken : cr >= 0 ? 1 : -1);
  }
  const sd = es.side.get(p.id);
  // Draußen vor der Bandentür bleiben die Helfer an der Tür (nie hinter der Bande).
  const door = shelterFor(pitch).door;
  const out = door && ref.pos.z > pitch.halfWidth - 0.3;
  const w = out
    ? { x: door.in.x + sd * ESCORT.side, z: door.in.z - 0.6 }
    : { x: ref.pos.x + perp.x * sd * ESCORT.side - dir.x * ESCORT.back, z: ref.pos.z + perp.z * sd * ESCORT.side - dir.z * ESCORT.back };
  const obs = walkObstacles(pitch);
  const slot = freePoint(obs, w) ?? w;
  const ex = slot.x - p.pos.x;
  const ez = slot.z - p.pos.z;
  const d = hypot(ex, ez);
  let vx;
  let vz;
  if (d > ESCORT.far) {
    // weit weg: auf dem Hindernis-freien Weg dem Platz zu
    const wp = freeStep(obs, p.pos, slot) ?? slot;
    const n = norm(wp.x - p.pos.x, wp.z - p.pos.z);
    vx = n.x * ESCORT.maxSpeed;
    vz = n.z * ESCORT.maxSpeed;
  } else {
    const fx = out ? 0 : ref.vel.x;
    const fz = out ? 0 : ref.vel.z;
    vx = fx + ex * ESCORT.gain;
    vz = fz + ez * ESCORT.gain;
  }
  const vm = hypot(vx, vz);
  if (vm > ESCORT.maxSpeed) (vx *= ESCORT.maxSpeed / vm), (vz *= ESCORT.maxSpeed / vm);
  // Beschleunigung begrenzen
  const dx = vx - p.vel.x;
  const dz = vz - p.vel.z;
  const dm = hypot(dx, dz);
  const lim = (hypot(vx, vz) < hypot(p.vel.x, p.vel.z) ? ESCORT.brake : ESCORT.accel) * dt;
  if (dm > lim) (vx = p.vel.x + (dx / dm) * lim), (vz = p.vel.z + (dz / dm) * lim);
  const x0 = p.pos.x;
  const z0 = p.pos.z;
  p.pos.x += vx * dt;
  p.pos.z += vz * dt;
  if (crossesObstacle(obs, { x: x0, z: z0 }, p.pos)) {
    p.pos.x = x0;
    p.pos.z = z0;
    // Am Hindernis stehen bleiben, das Tempo aber auch hier nur mit der Bremse abbauen (vorher in einem Schritt auf 0: Halle Seed 3).
    const v = hypot(p.vel.x, p.vel.z);
    const k = v > 0 ? Math.max(0, 1 - (ESCORT.brake * dt) / v) : 0;
    vx = p.vel.x * k;
    vz = p.vel.z * k;
  }
  p.vel.x = vx;
  p.vel.z = vz;
  // Blick: in Gehrichtung (wenn er wirklich geht), sonst zum Schiri; mit Drehrate, kürzester Weg.
  const sp = hypot(vx, vz);
  const want = sp > 0.5 ? { x: vx / sp, z: vz / sp } : norm(ref.pos.x - p.pos.x, ref.pos.z - p.pos.z);
  const a0 = Math.atan2(p.facing.x, p.facing.z);
  const aw = Math.atan2(want.x, want.z);
  const da = Math.atan2(Math.sin(aw - a0), Math.cos(aw - a0));
  const a1 = a0 + clamp(da, -ESCORT.turn * dt, ESCORT.turn * dt);
  p.facing = { x: Math.sin(a1), z: Math.cos(a1) };
}

// Gewitter: über die Wegpunkte zum Platz im Unterstand, dort zum Spielfeld schauen.
function followRoute(inc, route, e, id, speed, dt) {
  if (route.k < route.pts.length) {
    if (glide(e, route.pts[route.k], speed, dt)) route.k++;
    if (route.k < route.pts.length) return;
  }
  e.vel.x = e.vel.z = 0;
  e.facing = { ...inc.face };
  inc.sheltered.add(id);
}

function stepVisitors(m, dt) {
  for (const v of m.visitors ?? []) {
    v.vel ??= { x: 0, z: 0 };
    v.facing ??= { x: 1, z: 0 };
    if (v.manual) continue; // wird vom Vorfall selbst bewegt (Fan, Ordner)
    if (v.follow === 'dog' && m.dog) {
      // Hinter dem Hund her; ist der Vorfall vorbei, geht es mit ihm vom Platz.
      const off = v.gesture ? 1.2 : 0.8;
      v.target = { x: m.dog.pos.x - m.dog.facing.x * off, z: m.dog.pos.z - m.dog.facing.z * off };
    }
    const moved = dist2d(v.pos, v.target) < 0.3 || walkFree(m, v, v.target, v.speed, dt);
    // Kommt ein Besucher nach dem Vorfall nicht weiter (zugestellter Weg, kein Ausgang), geht er unbemerkt ab.
    v.stuck = moved || m.incident ? 0 : (v.stuck ?? 0) + dt;
    if (v.onArrive && dist2d(v.pos, v.target) < 0.3) {
      v.gesture = v.onArrive;
      v.onArrive = null;
      // Schaut den Trainer an, sonst die Spieler.
      const coach = m.visitors.find((o) => o.id === 'trainer');
      const p = coach ?? m.players.reduce((a, b) => (dist2d(a.pos, v.pos) < dist2d(b.pos, v.pos) ? a : b));
      v.facing = norm(p.pos.x - v.pos.x, p.pos.z - v.pos.z);
    }
    if (v.reactNear && !v.gesture) {
      // Der Trainer zuckt mit den Schultern, sobald ein Beamter bei ihm steht.
      const cop = m.visitors.find((o) => o.id.startsWith('polizei') && o.gesture && dist2d(o.pos, v.pos) < 3.5);
      if (cop) {
        v.gesture = 'schulter';
        v.facing = norm(cop.pos.x - v.pos.x, cop.pos.z - v.pos.z);
      }
    }
  }
}

// Taube: gleitet ein, landet, pickt und hüpft herum; kommt einer zu nah, flattert sie ein Stück weg.
// Ohne eigenen Zufall (Bewegung aus der Zeit), damit der Zufallsstrom der Vorfälle gleich bleibt.
function stepPigeon(m, dt) {
  const pg = m.pigeon;
  pg.t += dt;
  if (pg.state === 'gleiten') {
    const d = dist2d(pg.pos, pg.land);
    const step = Math.min(d, 9 * dt);
    if (d > 0.05) {
      pg.facing = norm(pg.land.x - pg.pos.x, pg.land.z - pg.pos.z);
      pg.pos.x += pg.facing.x * step;
      pg.pos.z += pg.facing.z * step;
    }
    pg.y = Math.max(0, pg.y0 * Math.min(1, (d - step) / pg.d0));
    pg.flap = 1;
    if (d - step < 0.05) {
      pg.state = 'picken';
      pg.y = 0;
      m.events.push({ type: 'coo' });
    }
    return;
  }
  const near = m.players.find((p) => p.state === 'normal' && dist2d(p.pos, pg.pos) < 1.7);
  if (pg.state === 'picken' && near && pg.t > 2.5) {
    // Hochflattern, ein Stück weg vom Spieler, wieder landen.
    pg.state = 'flattern';
    pg.hop = 0;
    pg.facing = norm(pg.pos.x - near.pos.x || 1, pg.pos.z - near.pos.z);
  }
  if (pg.state === 'flattern') {
    pg.hop += dt;
    pg.pos.x += pg.facing.x * 3 * dt;
    pg.pos.z += pg.facing.z * 3 * dt;
    pg.y = 1.2 * Math.sin(Math.min(1, pg.hop / 0.9) * Math.PI);
    pg.flap = 1;
    if (pg.hop >= 0.9) {
      pg.state = 'picken';
      pg.y = 0;
    }
    return;
  }
  // Picken: kleine Schritte im Kreis, Kopf nickt (Darstellung).
  pg.flap = 0;
  const a = pg.t * 1.3;
  pg.facing = norm(Math.cos(a), Math.sin(a));
  pg.pos.x += pg.facing.x * 0.35 * dt;
  pg.pos.z += pg.facing.z * 0.35 * dt;
}

// Krähe: Wen nimmt sie sich vor? Den Feldspieler (nicht den Torwart) am nächsten zu diesem Punkt.
function crowTarget(m, at) {
  let best = null;
  for (const p of m.players) if (p.role !== 'gk' && p.state === 'normal' && (!best || dist2d(p.pos, at) < dist2d(best.pos, at))) best = p;
  return best?.id ?? null;
}

// Krähe: kreisen → Sturzflug auf den Kopf (krächzt, beim ersten Treffer fällt der Spieler um) → wieder hoch → landet beim
// Ball und hüpft auf die Spieler zu. Wer ihr zu nahe kommt, wird beim nächsten Sturzflug das Ziel. Nach CROW.attacks
// Angriffen hat sie genug: Kommt dann einer heran, fliegt sie davon (endIncident). Ohne eigenen Zufall.
function stepCrow(m, dt) {
  const cr = m.crow;
  const { pitch, ball } = m;
  cr.t += dt;
  const victim = cr.target != null ? m.players.find((p) => p.id === cr.target) : null;
  if (cr.state === 'kreisen') {
    // Hoch über dem Feld eindrehen, dann zustoßen.
    cr.flap = 1;
    const a = Math.atan2(cr.facing.x, cr.facing.z) + 1.6 * dt;
    cr.facing = { x: Math.sin(a), z: Math.cos(a) };
    cr.pos.x += cr.facing.x * 7 * dt;
    cr.pos.z += cr.facing.z * 7 * dt;
    cr.y += (CROW.up + 1 - cr.y) * Math.min(1, 2 * dt);
    if (cr.t > 1.2) Object.assign(cr, { state: 'sturz', t: 0 });
    return;
  }
  if (cr.state === 'sturz') {
    if (!victim) return Object.assign(cr, { state: 'landen', t: 0, land: clampToPitch(pitch, ball.pos.x + 1.5, ball.pos.z, 1) });
    const d = dist2d(cr.pos, victim.pos);
    const step = Math.min(d, CROW.dive * dt);
    cr.facing = norm(victim.pos.x - cr.pos.x || 1e-3, victim.pos.z - cr.pos.z);
    cr.pos.x += cr.facing.x * step;
    cr.pos.z += cr.facing.z * step;
    cr.flap = 0; // Flügel angelegt
    cr.y = Math.max(CROW.head, cr.y - Math.max(2.5, (cr.y - CROW.head) / Math.max(0.15, d / CROW.dive)) * dt);
    if (d - step < 0.35 && cr.y < CROW.head + 0.4) {
      cr.attacks++;
      cr.hit = { id: victim.id, t: m.time };
      m.events.push({ type: 'caw', playerId: victim.id });
      // Der Erste erschrickt so, dass er sich hinsetzt; danach ducken sie sich nur noch (Darstellung: Hände über den Kopf).
      if (cr.attacks === 1 && victim.state === 'normal') tumble(victim, { x: -cr.facing.x, z: -cr.facing.z }, 2.2, 0.9);
      Object.assign(cr, { state: 'steigen', t: 0 });
    }
    return;
  }
  if (cr.state === 'steigen') {
    cr.flap = 1;
    cr.pos.x += cr.facing.x * 7 * dt;
    cr.pos.z += cr.facing.z * 7 * dt;
    cr.y += 3 * dt;
    if (cr.t > 0.8) Object.assign(cr, { state: 'landen', t: 0, land: clampToPitch(pitch, ball.pos.x + (cr.attacks % 2 ? 1.6 : -1.6), ball.pos.z + 1.2, 1), y0: cr.y });
    return;
  }
  if (cr.state === 'landen') {
    cr.land ??= clampToPitch(pitch, ball.pos.x + 1.5, ball.pos.z, 1);
    cr.y0 ??= cr.y;
    cr.d0 ??= Math.max(1, dist2d(cr.pos, cr.land));
    const d = dist2d(cr.pos, cr.land);
    const step = Math.min(d, 8 * dt);
    if (d > 0.05) {
      cr.facing = norm(cr.land.x - cr.pos.x, cr.land.z - cr.pos.z);
      cr.pos.x += cr.facing.x * step;
      cr.pos.z += cr.facing.z * step;
    }
    cr.flap = 1;
    cr.y = Math.max(0, cr.y0 * Math.min(1, (d - step) / cr.d0));
    if (d - step < 0.05) {
      Object.assign(cr, { state: 'hocken', t: 0, y: 0, flap: 0, land: null, y0: null, d0: null });
      m.events.push({ type: 'caw' });
    }
    return;
  }
  if (cr.state === 'hocken') {
    // Renitent: hüpft dem Nächsten ein Stück entgegen, statt abzuhauen.
    let near = null;
    for (const p of m.players) if (p.role !== 'gk' && p.state === 'normal' && (!near || dist2d(p.pos, cr.pos) < dist2d(near.pos, cr.pos))) near = p;
    if (!near) return;
    const d = dist2d(near.pos, cr.pos);
    cr.facing = norm(near.pos.x - cr.pos.x || 1e-3, near.pos.z - cr.pos.z);
    const hop = (cr.t * 2.2) % 1;
    cr.y = d > 0.9 ? 0.18 * Math.sin(hop * Math.PI) : 0;
    if (d > 0.9) {
      cr.pos.x += cr.facing.x * CROW.hop * dt;
      cr.pos.z += cr.facing.z * CROW.hop * dt;
    }
    if (Math.floor(cr.t / 1.5) !== Math.floor((cr.t - dt) / 1.5)) m.events.push({ type: 'caw' });
    if (d < CROW.shoo && cr.t > 1.2) {
      if (cr.attacks >= CROW.attacks) {
        // Genug: davon, weg vom Scheuchenden.
        cr.facing = norm(cr.pos.x - near.pos.x || 1, cr.pos.z - near.pos.z);
        cr.state = 'satt'; // endIncident schickt sie weg, sobald die Mindestdauer um ist
        return;
      }
      Object.assign(cr, { state: 'kreisen', t: 0, flap: 1, target: near.id });
      cr.facing = norm(cr.pos.x - near.pos.x || 1, cr.pos.z - near.pos.z);
    }
  }
}

// Taube vor dem Vorfall: anfliegen, auf der Latte sitzen, beim Schuss aufflattern, über dem Platz kreisen.
function perchFlight(m, pg, dt) {
  const { land, side } = pg;
  pg.t += dt;
  if (pg.state === 'anflug') {
    const d = dist2d(pg.pos, land);
    const step = Math.min(d, 6 * dt);
    if (d > 0.05) {
      pg.facing = norm(land.x - pg.pos.x, land.z - pg.pos.z);
      pg.pos.x += pg.facing.x * step;
      pg.pos.z += pg.facing.z * step;
    }
    pg.y = land.y + pg.dy * Math.min(1, (d - step) / pg.d0);
    if (d - step < 0.05) {
      Object.assign(pg, { state: 'latte', t: 0, flap: 0, y: land.y, facing: { x: -side, z: 0 } });
      pg.pos.x = land.x;
      pg.pos.z = land.z;
      m.events.push({ type: 'coo' });
    }
  } else if (pg.state === 'latte') pg.flap = 0;
  else if (pg.state === 'auf') {
    // Hoch und vom Tor weg ins Feld.
    pg.flap = 1;
    pg.facing = norm(-side, land.z > 0 ? -0.3 : 0.3);
    pg.pos.x += pg.facing.x * 4 * dt;
    pg.pos.z += pg.facing.z * 4 * dt;
    pg.y += 3.2 * dt;
    if (pg.y > 5) Object.assign(pg, { state: 'wartet', t: 0 });
  } else {
    // Kreisen: gleichmäßig eindrehen, etwa 7 m Radius.
    pg.flap = 1;
    const a = Math.atan2(pg.facing.x, pg.facing.z) + 0.85 * dt;
    pg.facing = { x: Math.sin(a), z: Math.cos(a) };
    pg.pos.x += pg.facing.x * 6 * dt;
    pg.pos.z += pg.facing.z * 6 * dt;
    pg.y = 5 + Math.sin(pg.t * 2) * 0.4;
  }
}

function stepDog(m, dt) {
  const dog = m.dog;
  const r = m.incidentRng;
  const { ball, pitch } = m;
  dog.t = (dog.t ?? 0) + dt;
  if (!dog.hasBall) {
    dog.target = ball.pos;
    dog.speed = 7;
    if (dist2d(dog.pos, ball.pos) < 0.6) {
      dog.hasBall = true;
      ball.holder = null;
      m.events.push({ type: 'bark' });
    }
  } else if ((dog.retarget -= dt) <= 0) {
    dog.retarget = 1.1;
    dog.target = { x: r.range(-pitch.halfLength, pitch.halfLength) * 0.8, z: r.range(-pitch.halfWidth, pitch.halfWidth) * 0.8 };
    dog.speed = 6.5;
    if (r.chance(0.5)) m.events.push({ type: 'bark' });
  }
  moveDog(dog, dt, walkObstacles(pitch, true));
  if (dog.hasBall) {
    // Schüttelt den Ball im Maul: schnell hin und her, quer zur Laufrichtung.
    const shake = Math.sin(dog.t * 26) * 0.07;
    ball.pos.x = dog.pos.x + dog.facing.x * 0.45 - dog.facing.z * shake;
    ball.pos.z = dog.pos.z + dog.facing.z * 0.45 + dog.facing.x * shake;
    ball.pos.y = 0.28;
    ball.vel.x = ball.vel.y = ball.vel.z = 0;
  }
}

function moveDog(dog, dt, obs = []) {
  if (!dog.target) return;
  const d = dist2d(dog.pos, dog.target);
  if (d < 0.1) return;
  let dir = norm(dog.target.x - dog.pos.x, dog.target.z - dog.pos.z);
  // Mit dem Ball im Maul schlägt er Haken: Sein Kurs pendelt um die Richtung zum Ziel.
  if (dog.hasBall) dir = rotate(dir, Math.sin((dog.t ?? 0) * 5.5) * 0.9);
  // Weich einlenken statt auf der Stelle drehen.
  const was = dog.facing;
  dog.facing = norm(dog.facing.x * 0.8 + dir.x * 0.2, dog.facing.z * 0.8 + dir.z * 0.2);
  dog.turn = was.x * dog.facing.z - was.z * dog.facing.x; // + = dreht nach links (Neigung in der Kurve)
  const step = Math.min(d, dog.speed * dt);
  // Nicht durch Bande, Zäune, Bänke: an der Kante entlangrutschen, sonst stehen bleiben und ein neues Ziel suchen.
  const from = { x: dog.pos.x, z: dog.pos.z };
  const nx = dog.pos.x + dog.facing.x * step;
  const nz = dog.pos.z + dog.facing.z * step;
  const to = [{ x: nx, z: nz }, { x: nx, z: from.z }, { x: from.x, z: nz }].find((q) => !crossesObstacle(obs, from, q));
  dog.blocked = to ? 0 : (dog.blocked ?? 0) + dt;
  if (!to) dog.retarget = 0;
  else {
    dog.pos.x = to.x;
    dog.pos.z = to.z;
  }
}

// Nach dem Vorfall: Hund und Besucher verlassen die Szene, während weitergespielt wird.
export function stepLeftovers(m, dt) {
  if (m.dog?.leaving) {
    m.dog.target = { x: m.dog.pos.x, z: m.pitch.halfWidth + 12 };
    m.dog.speed = 5;
    moveDog(m.dog, dt, walkObstacles(m.pitch, true));
    if (m.dog.pos.z > m.pitch.halfWidth + 10 || m.dog.blocked > 1.5) m.dog = null; // kein Ausgang: unbemerkt weg
  }
  if (m.pigeon && ['anflug', 'latte', 'auf', 'wartet'].includes(m.pigeon.state)) perchFlight(m, m.pigeon, dt);
  if (m.pigeon?.state === 'weg') {
    // Davon: steigt schräg auf und verschwindet über dem Dach.
    const pg = m.pigeon;
    pg.flap = 1;
    pg.pos.x += pg.facing.x * 6 * dt;
    pg.pos.z += pg.facing.z * 6 * dt;
    pg.y += 3 * dt;
    if (pg.y > 12) m.pigeon = null;
  }
  if (m.crow?.state === 'weg') {
    // Davon: mit kräftigem Flügelschlag schräg hoch und weg vom Platz.
    const cr = m.crow;
    cr.flap = 1;
    cr.pos.x += cr.facing.x * 8 * dt;
    cr.pos.z += cr.facing.z * 8 * dt;
    cr.y += 3.5 * dt;
    if (cr.y > 14) m.crow = null;
  }
  if (m.visitors?.length) {
    stepVisitors(m, dt);
    m.visitors = m.visitors.filter((v) => ((v.follow === 'dog' && m.dog) || dist2d(v.pos, v.target) > 0.3) && (v.stuck ?? 0) < 1.5); // Herrchen geht erst mit dem Hund
  }
}
