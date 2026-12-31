// Verschiedene Plätze für die Gegner (ROADMAP 73, Nutzerwunsch 2026-12-23): gleiche Maße, Tore, Wände und Unterstände, aber eine andere
// Umgebung und ein anderer Boden – das Spiel selbst bleibt gleich. Jeder Gegner hat fest seinen Platz (aus der Kennung des Vereins, nie
// gewürfelt), passend zum Namen: am Hafen das Werk, am Ufer der Deich. Der eigene Platz sieht aus wie immer oder wie gewählt (OWN_GROUND),
// Spiele ohne Karriere wie immer.
// Welche Umgebung zu welchem Namen gehört und wie oft welcher Boden vorkommt: Spielwerte. Ohne three.js (tests/plaetze.test.js).
import { tr } from '../../core/i18n.js';

export const GROUNDS = { on: true };
// Umgebung und Mähmuster des eigenen Platzes wählen (club.ground je Spielort, Knöpfe im Reiter Anlage, ui/clubhouse/club.js). Nur Darstellung.
export const OWN_GROUND = { on: false };

const LAWN = ['wald', 'dorf', 'werk', 'deich', 'schule', 'siedlung'];
export const SCENES = {
  hinterhof: ['kaefig', 'klinker', 'platte'],
  parkplatz: ['supermarkt', 'werkhof', 'parkdeck'],
  park: ['fluss', 'spielplatz', 'schlosspark'],
  ascheplatz: ['zeche', 'garten', 'bahn'],
  rasenplatz: LAWN,
  sportplatz: LAWN,
  grossfeld: LAWN,
};
export const MOWS = ['quer', 'laengs', 'schach', 'schraeg', 'ohne'];
export const MOW_NAMES = { quer: tr('Querstreifen', 'Cross stripes'), laengs: tr('Längsstreifen', 'Long stripes'), schach: tr('Schachbrett', 'Chequered'), schraeg: tr('Schräg', 'Diagonal'), ohne: tr('Ohne Muster', 'Plain') };
export const GRASSES = ['satt', 'trocken', 'moos'];

// Lage in Worten für die Vorschau (ui/clubhouse/home.js). Die Namen in sim/pitch.js gehören zur Kulisse des eigenen Platzes.
const PLACES = {
  kaefig: tr('im Fußballkäfig', 'in the football cage'), klinker: tr('zwischen Klinkerhäusern', 'between brick houses'), platte: tr('im Hof der Plattenbauten', 'between the tower blocks'),
  supermarkt: tr('vor dem Supermarkt', 'outside the supermarket'), werkhof: tr('auf dem Werkhof', 'in the works yard'), parkdeck: tr('auf dem Parkdeck', 'on the car park deck'),
  fluss: tr('am Fluss', 'by the river'), spielplatz: tr('am Spielplatz', 'by the playground'), schlosspark: tr('im Schlosspark', 'in the palace park'),
  zeche: tr('an der Zeche', 'by the colliery'), garten: tr('an den Schrebergärten', 'by the allotments'), bahn: tr('an der Bahnstrecke', 'by the railway'),
  wald: tr('am Wald', 'by the woods'), dorf: tr('im Dorf', 'in the village'), werk: tr('am Werksgelände', 'by the factory'), deich: tr('am Deich', 'by the dyke'),
  schule: tr('an der Schule', 'by the school'), siedlung: tr('in der Siedlung', 'on the housing estate'),
};
export const sceneName = (scene) => PLACES[scene][0].toUpperCase() + PLACES[scene].slice(1);
export const placeText = (look) => (look ? `${tr('Platz', 'Ground')} ${PLACES[look.scene]}` : '');

const NAMES = [
  ['deich', /deich|ufer|weser|see|fluss|brueck|bridge|moor|insel/],
  ['werk', /hafen|werft|schleus|industri|stahl|huette|eisen|kanal|zeche|motor/],
  ['wald', /wald|eich|buch|linde|tann|forst|birk|heide/],
  ['dorf', /dorf|hof|kirch|feld|tal|muehl|berg|au$/],
  ['schule', /djk|sankt|jugend|schul|turn/],
  ['siedlung', /stadt|nord|sued|ost|west|zentrum/],
];
// Feste Plätze der Freizeitliga: Döner im Käfig, die Laterne in der Zechensiedlung, der Kanal am Wasser.
const FIXED = { doener: { hinterhof: 'kaefig' }, laterne: { ascheplatz: 'zeche' }, lindenhof: { ascheplatz: 'garten' }, kanal: { park: 'fluss' }, kiosk: { parkplatz: 'supermarkt' } };
const TOP = 8; // ab der Oberliga kein Dorf-, Deich- oder Schulplatz mehr

const hash = (id, salt) => {
  let h = 2166136261 ^ salt;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  return Math.imul(h, 2246822519) >>> 8;
};

// Welche Umgebungen es an einem Spielort in dieser Liga gibt.
export const scenesFor = (venue, level = 1) => (level >= TOP && SCENES[venue] === LAWN ? ['wald', 'werk', 'siedlung'] : SCENES[venue] ?? []);
export const isLawn = (venue) => SCENES[venue] === LAWN;

// Eigener Platz: Umgebung (null = wie immer) und Mähmuster wählen.
export function setOwnGround(club, venue, part) {
  const g = { ...club.ground?.[venue], ...part };
  club.ground = { ...club.ground, [venue]: g };
  if (!g.scene) delete club.ground[venue];
}

// Aussehen des Platzes eines Vereins: { scene, mow, gras, name } oder null (wie immer).
export function groundLook(club, venue, level = 1) {
  const list = SCENES[venue];
  if (!GROUNDS.on || !club || !list) return null;
  if (club.human) {
    const own = OWN_GROUND.on ? club.ground?.[venue] : null;
    return own && scenesFor(venue, level).includes(own.scene) ? { name: club.name, scene: own.scene, mow: own.mow ?? MOWS[0], gras: GRASSES[0] } : null;
  }
  const id = String(club.id).replace(/^pokal-[a-z]+-/, ''); // im Pokal derselbe Platz wie in der Liga
  let scene = FIXED[id]?.[venue] ?? NAMES.find(([s, re]) => list.includes(s) && re.test(id))?.[0];
  if (!scene || (level >= TOP && ['dorf', 'deich', 'schule'].includes(scene))) {
    const pool = scenesFor(venue, level);
    scene = pool[hash(id, 1) % pool.length];
  }
  return { name: club.name, scene, mow: MOWS[hash(id, 2) % (level >= TOP ? MOWS.length - 1 : MOWS.length)], gras: level >= TOP ? 'satt' : GRASSES[hash(id, 3) % GRASSES.length] };
}
