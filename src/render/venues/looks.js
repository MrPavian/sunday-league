// Verschiedene Plätze für die Gegner (ROADMAP 73, Nutzerwunsch 2026-12-23): gleiche Maße, Tore, Wände und Unterstände, aber eine andere
// Umgebung und ein anderer Boden – das Spiel selbst bleibt gleich. Jeder Gegner hat fest seinen Platz (aus der Kennung des Vereins, nie
// gewürfelt), passend zum Namen: am Hafen das Werk, am Ufer der Deich. Der eigene Platz und Spiele ohne Karriere sehen aus wie immer.
// Welche Umgebung zu welchem Namen gehört und wie oft welcher Boden vorkommt: Spielwerte. Ohne three.js (tests/plaetze.test.js).
export const GROUNDS = { on: false };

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
export const GRASSES = ['satt', 'trocken', 'moos'];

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

// Aussehen des Platzes eines Vereins: { scene, mow, gras, name } oder null (wie immer).
export function groundLook(club, venue, level = 1) {
  const list = SCENES[venue];
  if (!GROUNDS.on || !club || club.human || !list) return null;
  const id = String(club.id).replace(/^pokal-[a-z]+-/, ''); // im Pokal derselbe Platz wie in der Liga
  let scene = FIXED[id]?.[venue] ?? NAMES.find(([s, re]) => list.includes(s) && re.test(id))?.[0];
  if (!scene || (level >= TOP && ['dorf', 'deich', 'schule'].includes(scene))) {
    const pool = level >= TOP && list === LAWN ? ['wald', 'werk', 'siedlung'] : list;
    scene = pool[hash(id, 1) % pool.length];
  }
  return { name: club.name, scene, mow: MOWS[hash(id, 2) % (level >= TOP ? MOWS.length - 1 : MOWS.length)], gras: level >= TOP ? 'satt' : GRASSES[hash(id, 3) % GRASSES.length] };
}
