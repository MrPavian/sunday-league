import { KEY_SCENE, keySceneApplies, keySceneHot } from './sim/keyscene.js';
import { createDirector, HIGHLIGHTS } from './sim/highlights.js';
import { createCalls } from './render/calls.js';
import { createCameraPlan } from './render/cameraplan.js';
import { crowdMood, MOOD } from './render/mood.js';
import { tr } from './core/i18n.js';
import { LEAGUE_SIZES, REAL_LEAGUE } from './career/realleagues.js';
import * as THREE from 'three';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import { Sound } from './audio/Sound.js';
import { Music } from './audio/Music.js';
import { createAnnouncer, hasAnnouncer } from './sim/announcer.js';
import { createOrderFeedback, feedOrderFeedback } from './sim/orderfeedback.js';
import { SPEAKER } from './audio/speaker.js';
import { announcerMode, cameraRange, cameraWork, goalReplay, interviews, viewMode } from './ui/prefs.js';
import { applyAccess } from './ui/ds.js';
import { exportCareer, loadCareer, saveCareer, SAVING } from './career/career.js';
import { createRng } from './core/rng.js';
import { Input } from './input/Input.js';
import { CameraRig } from './render/CameraRig.js';
import { MatchView } from './render/MatchView.js';
import { MOTION } from './render/player/motion.js';
import { PixelRenderer } from './render/PixelRenderer.js';
import { DebugOverlay } from './render/DebugOverlay.js';
import { createPace } from './render/pace.js';
import { cameraViewHeight, setCameraRange, createGovernor, currentQuality, detectPlatform, gpuName, LADDER, pickInitialQuality, QUALITY, setCurrentQuality } from './render/quality.js';
import { applyLighting } from './render/props.js';
import { benchSeats } from './render/bench.js';
import { buildCrowd } from './render/crowd.js';
import { RIM, rimLevel, rimSpots } from './render/rim.js';
import { INTERVIEW } from './render/interview.js';
import { previewFacts } from './career/preview.js';
import { paperOf } from './data/media.js';
import { PAPER } from './career/mondaypaper.js';
import { rimGear } from './render/rimGear.js';
import { moodOf, pickTimeOfDay, PUB_LOOK, resolveLighting } from './render/lighting.js';
import { setEmissiveLevel } from './render/materials.js';
import { disposeTree, mergeStatic } from './render/merge.js';
import { createPrelude } from './render/prelude.js';
import { SILENCE } from './render/silence.js';
import { applyColorSafeKits } from './render/colorSafe.js';
import { venueById } from './render/venues/index.js';
import { createMatch, MATCH, MATCH_LENGTHS, stepMatch } from './sim/match.js';
import { attackDir, getPlayer } from './sim/players.js';
import { SURFACES } from './sim/surfaces.js';
import { Clubhouse } from './ui/Clubhouse.js';
import { CoachCreator } from './ui/CoachCreator.js';
import { CoachHire } from './ui/CoachHire.js';
import { EndScreen } from './ui/EndScreen.js';
import { esc } from './ui/ds.js';
import { Hud } from './ui/Hud.js';
import { Menu } from './ui/Menu.js';
import { TitleScreen } from './ui/TitleScreen.js';
import { ShoutBar } from './ui/ShoutBar.js';
import { SubPanel } from './ui/SubPanel.js';
import { PlanPanel } from './ui/PlanPanel.js';
import { HalftimePanel } from './ui/HalftimePanel.js';
import { MATCH_STEPS, stopTutorial, tutorialActive, TutorialBubble } from './ui/Tutorial.js';
import { coachLevel } from './ui/prefs.js';
import { enableManager } from './sim/coach.js';
import { Settings } from './ui/Settings.js';
import { Ticker } from './ui/Ticker.js';
import { SaveSlots } from './ui/SaveSlots.js';
import { SceneOverlay } from './ui/SceneOverlay.js';
import { tigerForMatch } from './career/tiger.js';
import { installAndroidBack } from './app/android.js';
import { createNotice, createSafety, giveFile } from './app/safety.js';
import { applyTestSwitches, installDebugKeys, installGfxDebug, installTestHooks, testPitch } from './app/debug.js';
import { createMatchflow } from './app/matchflow.js';
import { createMenus, remember } from './app/menus.js';
import './style.css';
import './ds.css';
import './world.css';

const STEP = 1 / 60;
// Spieltempo (Taste C): Die Simulation bleibt gleich, sie läuft nur langsamer ab.
const TEMPOS = [
  { id: 'ruhig', label: tr('Tempo: ruhig', 'Tempo: calm'), factor: 0.72 },
  { id: 'normal', label: tr('Tempo: normal', 'Tempo: normal'), factor: 0.86 },
  { id: 'schnell', label: tr('Tempo: schnell', 'Tempo: fast'), factor: 1 },
  // Schlüsselszenen (Gameplay 2.0, Punkt 32, sim/keyscene.js): normal bei Chancen, Standards, Kontern; dazwischen Zeitraffer.
  // Nur an der Seitenlinie – wer selbst einen Spieler steuert, spielt in „normal“.
  { id: 'szenen', label: tr('Tempo: Schlüsselszenen', 'Tempo: key moments'), factor: 0.86, key: true },
];
const keyMemo = { match: null, memo: {}, hot: true, factor: 0.86 };
let tempo = 0;
try {
  tempo = Math.max(0, TEMPOS.findIndex((t) => t.id === localStorage.getItem('sunday-league:tempo')));
} catch {
  // ohne Speicher: ruhig
}
const params = new URLSearchParams(location.search);
let seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9);
const testDuration = Number(params.get('dauer')) || undefined; // Testschalter: ?dauer=60

const canvas = document.getElementById('game');
// Grafikqualität: Startstufe aus Plattform, Bildschirm und GPU; ?quality=PC_LOW bzw.
// localStorage sunday-league:quality legen sie fest (dann ohne Automatik). ?px=… setzt
// nur die interne Höhe (Testschalter).
const pixel = new PixelRenderer(canvas, { targetHeight: Number(params.get('px')) || null });
const platform = detectPlatform();
let fixedQuality = params.get('quality');
try {
  fixedQuality ??= localStorage.getItem('sunday-league:quality');
} catch {
  // egal
}
if (!QUALITY[fixedQuality]) fixedQuality = null;
const gl = pixel.renderer.getContext();
const startQuality = fixedQuality ?? pickInitialQuality({ platform, gpu: gpuName(gl), screenHeight: (screen?.height ?? innerHeight) * (devicePixelRatio || 1), webgl2: pixel.renderer.capabilities.isWebGL2 !== false });
setCurrentQuality(startQuality);
pixel.applyQuality(startQuality);
const governor = createGovernor(startQuality, { platform, auto: !fixedQuality });
const gfx = new DebugOverlay(pixel, { visible: params.has('gfx') });

const shakeDir = new THREE.Vector3();
let lightMood = null;
applyAccess(); // Textgröße und Bewegung (ds.js, ROADMAP 58)
try {
  if (localStorage.getItem('sunday-league:fx') === '0') pixel.setEffects(false);
} catch {
  // egal
}
const rig = new CameraRig();
const scene = new THREE.Scene();
const input = new Input();
const shoutBar = new ShoutBar(document.getElementById('shoutbar') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'shoutbar', hidden: true })), input);
const hud = new Hud(document.getElementById('hud'));
shoutBar.hud = hud; // Spielinfo zeigt die letzten Einblendungen (Barrierefreiheit)
const subPanel = new SubPanel(document.body.appendChild(Object.assign(document.createElement('div'), { id: 'subpanel', hidden: true })));
const planPanel = new PlanPanel(document.body.appendChild(Object.assign(document.createElement('div'), { id: 'planpanel', hidden: true })));
const halfPanel = new HalftimePanel(document.body.appendChild(Object.assign(document.createElement('div'), { id: 'halfpanel', hidden: true })));
shoutBar.onPlan = () => {
  if (mode !== 'play' || !match?.manager || match.phase === 'ended' || subPanel.isOpen) return;
  planPanel.open(match, match.coachTeam, { advanced: coachLevel() === 'profi' }, () => (drainInput = true));
};
// Abpfiff: Interview und Kreisblatt warten auf den Handschlag (render/handshake.js); Tippen oder Enter überspringt ihn. from: ein Tippen aus dem Spiel heraus zählt nicht.
let paper = null;
// Interview an der Seitenlinie (render/interview.js) oder Runde am Moderatorentisch (render/tvtable.js): nach dem Handschlag, vor besonderen Spielen
// auch vor dem Anpfiff (before). then – was danach kommt (Zeitung oder Anpfiff), special – was das Spiel besonders macht (career/preview.js).
let talk = null, then = null, special = null, said = null;
function interview(m, next, before = false) {
  said = null;
  if (!interviews() || (before && !special)) return false;
  const team = m.coachTeam ?? m.humanTeam ?? (careerMatch ? 0 : m.score[1] > m.score[0] ? 1 : 0); // in der Karriere ist Mannschaft 0 die eigene
  talk = view.startInterview(m, team, { level: rimLevel(pitch, career?.level), cup: !!careerMatch?.prepared?.bund, facts: special, before });
  if (!talk) return false;
  (then = next), (talk.cut = true);
  if (PAPER.on && !before) said = talk.said;
  talk.now.all = before ? tr('Zum Anpfiff', 'On to kick-off') : tr('Zur Zeitung', 'On to the paper');
  document.body.classList.add('talking');
  return true;
}
function endInterview() {
  const next = then;
  if (talk && match?.phase !== 'ended') view.endInterview(), rig.setZoom(1), (rig.zoomNow = 1), (rig.snap = true); // Schnitt zum Platz
  talk = then = null;
  document.body.classList.remove('talking');
  next?.();
}
window.addEventListener('pointerdown', (e) => paper && performance.now() > paper.from && !e.target.closest?.('button') && paper.show());
window.addEventListener('pointerdown', (e) => mode === 'play' && !e.target.closest?.('button') && view?.prelude?.skip());
let drainInput = false; // nach dem Schließen der Wechseltafel: liegengebliebene Tasten verwerfen
const endScreen = new EndScreen(document.getElementById('end'));
const sound = new Sound();
const music = new Music(sound);
sound.onLevel = (kind) => kind === 'music' && music.applyLevel(); // getrennte Regler (Barrierefreiheit)
sound.onStart = () => music.want && music.theme();
const settings = new Settings(document.getElementById('settings'));
// Ältere Einbettungen kennen den Container fürs Startbild noch nicht.
const titleRoot = document.getElementById('title') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'title', hidden: true }));
const title = new TitleScreen(titleRoot);
const saveSlots = new SaveSlots(document.getElementById('saves'));

let colorSafe = false;
let leagueSize = REAL_LEAGUE; // neue Karrieren: echte Ligagrößen (career/realleagues.js)
// Handy und Tablet: eigenes Layout (Bedienleiste, kein Tastaturhinweis). Gespielt wird immer als Trainer.
const TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
if (TOUCH) document.body.classList.add('touch');
try {
  colorSafe = localStorage.getItem('sunday-league:safekits') === '1';
  MATCH.length = MATCH_LENGTHS[localStorage.getItem('sunday-league:length')] ? localStorage.getItem('sunday-league:length') : 'kurz';
  const halves = JSON.parse(localStorage.getItem('sunday-league:halves') ?? 'null');
  if (halves && typeof halves === 'object') MATCH.halves = halves;
  if (localStorage.getItem('sunday-league:cupshare') === '1') MATCH.cupShare = 1;
  if (localStorage.getItem('sunday-league:pokalextra') === '1') MATCH.pokalExtra = true;
  if (['frei', 'begrenzt'].includes(localStorage.getItem('sunday-league:subs'))) MATCH.subs = localStorage.getItem('sunday-league:subs');
  const size = Number(localStorage.getItem('sunday-league:leaguesize'));
  if (LEAGUE_SIZES.includes(size)) leagueSize = size;
} catch {
  // egal
}


let venue = null;
let venueRoot = null;
let venueInfo = null;
let crowd = null; // Zuschauer des Spielorts (crowd.js)
let pitch = null;
let match = null;
let regie = null; // Höhepunkte, Tor-Wiederholung, beste Szenen (sim/highlights.js); null: gerade kein eigenes Spiel
let view = null;
let mode = 'menu'; // menu | play | club
let career = loadCareer();
let careerMatch = null; // { prepared, fixture } während eines Karrierespiels
const creator = new CoachCreator(document.getElementById('creator'));
const hireScreen = new CoachHire(document.getElementById('hire') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'hire', hidden: true })));
const ticker = new Ticker(document.getElementById('ticker'));

// Gemeinsamer Zustand für src/app/*: Zugriff auf die Variablen dieser Datei (keine Kopien), dazu die
// Bausteine, die mehrere Teile brauchen. menu, clubhouse und die Abläufe aus app/ kommen weiter unten dazu.
const ctx = {
  params, canvas, scene, rig, pixel, platform, governor, gfx, hud, sound, music, settings, saveSlots, title, endScreen,
  creator, hireScreen, ticker, subPanel, planPanel, halfPanel, testDuration, TEMPOS,
  loadVenue, frameVenue, showMatch, startMatch, setMode,
  get match() { return match; },
  get regie() { return regie; },
  get view() { return view; },
  get crowd() { return crowd; },
  get venue() { return venue; },
  get pitch() { return pitch; },
  get mode() { return mode; },
  get career() { return career; },
  set career(v) { career = v; },
  get careerMatch() { return careerMatch; },
  set careerMatch(v) { careerMatch = v; },
  get seed() { return seed; },
  set seed(v) { seed = v; },
  get tempo() { return tempo; },
  set tempo(v) { tempo = v; },
  get colorSafe() { return colorSafe; },
  set colorSafe(v) { colorSafe = v; },
  get leagueSize() { return leagueSize; },
  set leagueSize(v) { leagueSize = v; },
  get drainInput() { return drainInput; },
  set drainInput(v) { drainInput = v; },
};
// Auffangnetz (app/safety.js): Kein einzelner Fehler hält das Spiel an, und gescheitertes Speichern bleibt nicht unbemerkt.
const notice = createNotice({
  onReload: () => location.reload(),
  onReport: () => giveFile(safety.report(), 'sunday-league-fehlerbericht.json', tr('Sunday League – Fehlerbericht', 'Sunday League – error report')),
  onSave: () => career && giveFile(exportCareer(career), `sunday-league-saison-${career.season}.json`, tr('Sunday League – Spielstand', 'Sunday League – save game')),
});
const safety = createSafety({ state: () => ({ career, match, mode, venue: venue?.id }), show: notice });
ctx.safety = safety;
SAVING.failed = () => notice('save');
window.addEventListener('error', (e) => e.error && safety.note(e.error, 'slip', 'Ereignis', true));
window.addEventListener('unhandledrejection', (e) => e.reason instanceof Error && !(e.reason instanceof DOMException) && safety.note(e.reason, 'slip', 'Hintergrund', true)); // DOMException: gesperrter Ton, abgebrochenes Teilen
installGfxDebug(ctx);
const DIAG = installTestHooks(ctx);
const shot = installDebugKeys(ctx);
const menus = createMenus(ctx);
const flow = createMatchflow(ctx);
const { openMenu } = menus;
const { openHalftime, openStandBreak, commitCareerMatch, finishCareerMatch } = flow;
Object.assign(ctx, { openMenu, openClubhouse: flow.openClubhouse, finishCareerMatch });

let venueAdKey = null;
let venueAds = null; // Bandenwerbung und Platzname des Karriere-Heimplatzes (null: Vorgabe des Spielorts)
// look: Platz eines Gegners (render/venues/looks.js); Testschalter ?look=dorf,schach,trocken.
const TEST_LOOK = params.get('look')?.split(',');
function loadVenue(id, ads = null, look = null, turf = null) { // turf: Boden dieses Spiels (career/kunstrasen.js)
  if (TEST_LOOK) look = { name: 'SV Testplatz', scene: TEST_LOOK[0], mow: TEST_LOOK[1] ?? 'quer', gras: TEST_LOOK[2] };
  const adKey = cameraRange() + (ads ? JSON.stringify(ads) : '') + (look ? JSON.stringify(look) : '') + (turf ?? '') + (RIM.on ? `|${career?.level ?? ''}` : ''); // je Liga andere Leute am Rand
  if (venue?.id === id && (venueAdKey ?? '') === adKey) return;
  venueAdKey = adKey;
  venueAds = ads;
  venue = venueById(id);
  if (venueRoot) {
    scene.remove(venueRoot);
    disposeTree(venueRoot);
  }
  // Testschalter: ?surface=grass|ash|… spielt den Platz mit anderer Physik.
  // Stadionausbau des eigenen Platzes (venueExtras.stage); Testschalter ?stage=arena zeigt eine Stufe ohne Karriere.
  pitch = { ...venue.pitch, ...(look && { look }), surface: SURFACES[params.get('surface') ?? turf] ?? venue.pitch.surface, sponsorAds: venueAds, stage: venueAds?.stage ?? params.get('stage') ?? undefined, grounds: venueAds?.grounds ?? params.get('grounds')?.split(',') ?? undefined, extraStand: venue.pitch.extraStand || (!!venueAds?.extraStand && (venue.pitch.base ?? venue.id) === 'grossfeld') }; // Stahlrohrtribüne nur auf dem Großfeld (Grafik-Budget)
  setCameraRange(cameraRange()); // vor dem Bauen: Die Bodentextur richtet sich nach dem Ausschnitt
  venueRoot = new THREE.Group();
  lightMood = null;
  venueInfo = venue.build(venueRoot, pitch, createRng(venue.id.length * 7919), scene);
  // Statische Kulisse zu wenigen Meshes verschmelzen (?nomerge zum Vergleichen).
  // Zuschauer-Plätze zur gemeinsamen Crowd (zwei Draw Calls), dann statische Kulisse verschmelzen.
  // Leute am Spielfeldrand (rim.js), auf schwachen Geräten weniger; ihre Ausrüstung gehört zur Kulisse.
  const people = RIM.on ? rimSpots(pitch, career?.level, currentQuality().spectators ?? 1) : [];
  if (people.length) venueRoot.add(rimGear(people));
  crowd = buildCrowd(venueRoot, venue.id, venueInfo.crowdCap, [...benchSeats(pitch), ...people]);
  crowd.stay = venueAds?.protest ?? 1; // Preisprotest: nach der Pause fehlen einige
  if (!params.has('nomerge')) mergeStatic(venueRoot);
  scene.add(venueRoot);
  pixel.applyShadowSize(scene);
  pixel.classifyShadowCasters(scene, venueRoot);
  pixel.markShadowsDirty();
  sound.setVenue(venueInfo.crowdCap ? 'stadion' : venue.id); // ausgebaute Plätze klingen wie ein Stadion
  frameVenue();
}

// Ausschnitt der Spielkamera: Wunschhöhe des Spielorts mal eingestellter Abstand – auch sofort nach dem Umstellen.
function frameVenue() {
  setCameraRange(cameraRange());
  rig.viewHeight = cameraViewHeight(venueInfo.viewHeight);
  rig.viewHeightPortrait = venueInfo.viewHeightPortrait ? cameraViewHeight(venueInfo.viewHeightPortrait) : null; // Hochformat: Figuren lesbar halten
  rig.depth = pitch.halfWidth; // Hochformat: Platz an die Bedienleiste rücken (CameraRig.resize)
  resize();
}

function showMatch(m) {
  paper = then = null;
  endInterview();
  endScreen.hide();
  view?.dispose();
  applyColorSafeKits(m, colorSafe);
  // Reines Managerspiel: Wo es eine eigene Mannschaft gibt, steht man an der Seitenlinie (Trainer-Modus);
  // die KI steuert alle Spieler beider Teams. Ohne eigene Mannschaft läuft nur die Kulisse im Hintergrund.
  if (m.humanTeam !== null) enableManager(m);
  if (careerMatch?.prepared?.match === m) tigerForMatch(career, m, { home: !careerMatch.prepared.humanIsAway }); // Tim „Der Tiger“ am Zaun (nur Darstellung)
  match = m;
  regie = null;
  view = new MatchView(scene, match);
  pixel.setWeather(view.weather.state);
  lightMood = null; // Lichtpaket neu an die frische Ansicht geben (Pfützenfarbe)
  pixel.classifyShadowCasters(scene, venueRoot);
  pixel.setTeamEdges([m.teams[0].kit.shirt, m.teams[1].kit.shirt, m.referee?.kit?.shirt ?? 0x1c1c1c]);
  crowd?.setMatch(match);
  view.crowd = crowd; // Sanitäter mit der Trage (hurtoff.js)
  hud.init(match);
  // Stadionsprecher (sim/announcer.js): nur mit eigener Mannschaft und Lautsprecheranlage; dazu Einlaufmusik.
  sound.speaker?.stop();
  announcer = m.humanTeam !== null && announcerMode() !== 'aus' && hasAnnouncer(m) ? createAnnouncer(m, seed) : null;
  silence = m.tribute && m.humanTeam !== null ? { match: m, t: 0 } : null;
  view.silence = !!silence;
  veil.classList.remove('on');
  const walkOut = () => {
    // Heimspiel im ausgebauten Stadion: kurzer Blick auf die Ränge vor dem Anpfiff (Testschalter ?intro).
    if ((pitch.stage && careerMatch?.prepared?.match === m && !careerMatch.prepared.humanIsAway) || (params.has('intro') && m.humanTeam !== null)) rig.startIntro();
    // Vor dem Anpfiff: Mannschaftskreis und Seitenwahl (render/prelude.js), nur wer das ganze Spiel sieht; Tippen oder Enter überspringt.
    view.prelude = MOTION.prelude && m.humanTeam !== null && !silence && viewMode() === 'ganz' ? createPrelude(m) : null;
    if (!announcer || silence) return;
    hud.showStories(storiesWithLineups(m));
    music.walkout();
    if (recorded()) announce(announcer.feed([])); // Begrüßung und Aufstellung schon beim Einlaufen
  };
  special = INTERVIEW.on && careerMatch?.prepared?.match === m ? previewFacts(career, careerMatch) : null;
  if (silence || viewMode() !== 'ganz' || !interview(m, walkOut, true)) walkOut();
  // Taktik sichtbar (sim/orderfeedback.js): Greift ein eigener Befehl, kurzer Hinweis.
  orderFeedback = m.humanTeam !== null ? createOrderFeedback(m, m.manager ? m.coachTeam : m.humanTeam) : null;
  if (m.manager) shoutBar.show();
  else shoutBar.hide();
}

// human: Testspiel mit eigener Mannschaft (Trainer-Modus, nur über die Test-URLs); false: Kulisse.
// Durchsagen: Gong, Einblendung (nach der Tormeldung), dazu die Stimme (audio/speaker.js); beim Heimtor ruft die Kurve den Nachnamen.
let announcer = null;
// Laufschrift zum Anpfiff: erst die Anlässe der Partie, dann beide Aufstellungen. Ohne Bewegung stünde alles auf einmal da, dann nur die Anlässe.
const storiesWithLineups = (m) => [...(m.stories ?? []), ...(document.documentElement.dataset.motion === 'reduced' ? [] : announcer.lineups().map((text) => ({ text })))];
// Schweigeminute (render/silence.js): Die Simulation wartet, bis sie vorbei ist. Danach blendet das Bild kurz ab, und alle stehen zum Anstoß.
let silence = null;
const veil = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'veil' }));
const silenceText = document.body.appendChild(Object.assign(document.createElement('p'), { id: 'silence', hidden: true, role: 'status' }));
function stepSilence(dt) {
  if (rig.intro) return; // erst der Blick auf die Ränge
  if (silence.t === 0) silenceText.innerHTML = `<small>${tr('Schweigeminute für', "A minute's silence for")}</small> ${esc(silence.match.tribute.name)}`;
  silenceText.hidden = silence.t > SILENCE.hold;
  silence.t += dt;
  veil.classList.toggle('on', silence.t > SILENCE.hold);
  if (silence.t < SILENCE.hold + SILENCE.fade) return;
  view.silence = false;
  hud.showStories(announcer ? storiesWithLineups(silence.match) : silence.match.stories);
  silence = null;
  veil.classList.remove('on');
  if (announcer) music.walkout();
}
let orderFeedback = null;
const afterReplay = (fn, ms) => setTimeout(() => (regie?.state === 'replay' ? afterReplay(fn, 300) : fn()), ms); // die Tor-Wiederholung geht vor
const recorded = () => SPEAKER.on && announcerMode() === 'stimme';
function announce(lines) {
  for (const l of lines) {
    // Halbzeit und Abpfiff: erst nach der großen Einblendung des Spiels (Hud.js: 3,5 s bzw. „ABPFIFF“), sonst geht die Durchsage unter.
    const delay = l.kind === 'goal' || l.kind === 'welcome' ? 2600 : l.kind === 'lineup' ? 3800 : l.kind === 'half' ? 3700 : l.kind === 'end' ? 1300 : 300;
    const m0 = match;
    afterReplay(() => {
      if (m0 !== match || mode !== 'play') return;
      if (l.voice) return recorded() && sound.announce(l); // Aufstellung, Karten, Nachspielzeit blendet das Spiel schon ein
      const call = () => {
        if (m0 === match) hud.toast(`${tr('Die Fans', 'The fans')}: „${l.call.toUpperCase()}!“ – ${l.after}`, 3, 2);
      };
      const spoken = recorded() && !sound.silent(); // nach dem Tor ruft er ohne Gong los
      if (!spoken || l.kind !== 'goal') sound.gong();
      if (spoken) setTimeout(() => m0 === match && sound.announce(l, l.call ? call : null), l.kind === 'goal' ? 0 : 1100);
      hud.toastQueued(`${tr('Stadionsprecher', 'Announcer')}: ${l.text}`, 3.2, l.kind === 'end' ? 9 : 2); // wartet, falls gerade Wichtigeres steht
      if (l.call && !spoken) {
        setTimeout(() => {
          if (m0 !== match) return;
          sound.chant(2);
          call();
        }, 1700);
      }
    }, delay);
  }
}

function startMatch(human) {
  const matchPitch = testPitch(pitch, params);
  const m = createMatch({ seed: seed++, pitch: matchPitch, human, duration: testDuration, incidents: true });
  applyTestSwitches(m, human, params);
  showMatch(m);
}

function setMode(next) {
  mode = next;
  if (next === 'play') document.dispatchEvent(new Event('sl:match-start')); // offene Blätter wie „Was ist neu" schließen
  if (next === 'play') music.leave();
  else music.theme(); // Vereinsheim und Menü: ruhiges Thema (audio/Music.js)
  if (next !== 'play') shoutBar.hide(), sound.speaker?.stop();
  document.body.classList.toggle('in-menu', next !== 'play');
  document.body.classList.toggle('in-club', next === 'club');
}

// --- Hauptmenü ---------------------------------------------------------------------

const menu = new Menu(document.getElementById('menu'), menus.handlers);
ctx.menu = menu;

// --- Karriere ------------------------------------------------------------------

const clubhouse = new Clubhouse(document.getElementById('club'), flow.clubhouseHandlers);
ctx.clubhouse = clubhouse;

// App in den Hintergrund (Android: anderer App-Wechsel, Bildschirm aus) oder Seite zu:
// Karriere sichern – das System darf die App danach jederzeit beenden.
function saveOnLeave() {
  if (career) saveCareer(career);
}
document.addEventListener('visibilitychange', () => document.hidden && saveOnLeave());
window.addEventListener('pagehide', saveOnLeave);

// --- Loop ------------------------------------------------------------------------

// Licht & Atmosphäre: Tageszeit (fest je Spiel, nur Darstellung) × Wetter × Spielort.
// Testschalter: ?zeit=morgen|mittag|nachmittag|abend
const TIME_PARAM = { morgen: 'MORNING', mittag: 'DAY', tag: 'DAY', nachmittag: 'AFTERNOON', abend: 'EVENING' }[params.get('zeit')];
function updateLighting() {
  if (!venue || !venueRoot) return;
  const mood = moodOf(match);
  const time = TIME_PARAM ?? (match.midweek || match.mastOut ? 'EVENING' : pickTimeOfDay(match.seed, venue.id, mood)); // Mast aus: Anstoß am Abend // Pokal: Mittwochabend unter Flutlicht
  const key = `${venue.id}|${mood}|${time}|${pixel.qualityId}|${venueRoot.uuid}`;
  if (key === lightMood) return;
  lightMood = key;
  const L = resolveLighting({ venue: venue.id, mood, time, grade: pixel.quality.grade });
  applyLighting(venueRoot, scene, L);
  setEmissiveLevel(L.emissive * pixel.quality.emissive);
  pixel.setLighting(L, venueInfo.lights);
  view?.weather?.setLighting(L);
  view?.setMasts(L, venueInfo.lights);
  pixel.markShadowsDirty();
}

// Exakte Canvasgröße in Gerätepixeln (Chrome/Android-WebView, Firefox); sonst geschätzt.
let devSize = null;
let resized = false; // Bild neu zeichnen, auch wenn die Darstellung gerade steht (Vorauslaufen, runAhead)
function resize() {
  pixel.setSize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, devSize);
  rig.resize(pixel.width, pixel.height);
  resized = true;
}
window.addEventListener('resize', resize);
try {
  new ResizeObserver((entries) => {
    const box = entries[0]?.devicePixelContentBoxSize?.[0];
    if (!box) return;
    // Nur plausible Werte (±2 px zu CSS × DPR) – manche Emulationen melden CSS-Pixel.
    const dpr = window.devicePixelRatio || 1;
    const ok = Math.abs(box.inlineSize - innerWidth * dpr) <= 2 && Math.abs(box.blockSize - innerHeight * dpr) <= 2;
    if (!ok) return;
    devSize = { width: box.inlineSize, height: box.blockSize };
    if (devSize.width !== pixel.raster?.devWidth || devSize.height !== pixel.raster?.devHeight) resize();
  }).observe(canvas, { box: 'device-pixel-content-box' });
} catch {
  // ältere Browser: Schätzung aus CSS-Größe × DPR
}

if (params.get('venue')) {
  // Testschalter (scripts/e2e): ?venue=… startet direkt ein Testspiel im Trainer-Modus – nicht über die Oberfläche erreichbar.
  careerMatch = null;
  loadVenue(params.get('venue'));
  menu.hide();
  setMode('play');
  startMatch(true);
} else menus.showStartup();

// Automatische Qualität (siehe quality.js: Hysterese, Mindestverweildauer, Abklingzeit).
function governQuality(dt) {
  const next = governor.sample(dt, mode === 'play' && regie?.state !== 'ahead'); // Vorauslaufen kostet Rechenzeit, nicht Bilder
  if (!next) return;
  const down = LADDER[platform].indexOf(next) < LADDER[platform].indexOf(pixel.qualityId);
  setCurrentQuality(next);
  pixel.applyQuality(next, scene);
  resize();
  if (down) hud.toast(tr('Grafik etwas einfacher – für ein flüssigeres Spiel', 'Graphics simplified a little for smoother play'), 2.5, 2);
}

// Schon auf der untersten Stufe und immer noch unter ~24 Bildern? Dann gehen die
// Zusatzeffekte von selbst aus – aber nur, wenn man sie nie selbst umgeschaltet hat.
const fpsGuard = { t: 0, frames: 0, warmup: 3, done: false };
function guardFps(dt) {
  if (fpsGuard.done || mode !== 'play' || !pixel.effects || LADDER[platform].indexOf(pixel.qualityId) > 0) return;
  if (fpsGuard.warmup > 0) return void (fpsGuard.warmup -= dt);
  fpsGuard.t += dt;
  fpsGuard.frames++;
  if (fpsGuard.t < 4) return;
  const fps = fpsGuard.frames / fpsGuard.t;
  Object.assign(fpsGuard, { t: 0, frames: 0 });
  if (fps >= 24) return;
  fpsGuard.done = true;
  let chosen = null;
  try {
    chosen = localStorage.getItem('sunday-league:fx');
  } catch {
    // egal
  }
  if (chosen !== null) return;
  pixel.setEffects(false);
  remember('sunday-league:fx', '0');
  hud.toast(tr('Effekte automatisch aus – für ein flüssigeres Spiel (Einstellungen)', 'Effects switched off automatically for smoother play (Settings)'), 3, 2);
}

// Tutorial am ersten Spieltag (Tutorial.js): Hinweise an der Seitenlinie, das Spiel steht, solange einer offen ist.
const tutMatch = new TutorialBubble(document.body.appendChild(document.createElement('div')));
// m: was gerade zu sehen ist (mit Höhepunkten nicht immer das echte Spiel).
function tutorialTick(m) {
  const on = mode === 'play' && careerMatch && career && match.manager && tutorialActive(career, 'match');
  if (!on) return void (tutMatch.open && tutMatch.hide());
  const steps = MATCH_STEPS();
  const done = (part = 'match') => {
    stopTutorial(career, part);
    saveCareer(career);
    tutMatch.hide();
  };
  let i = career.tutorial.match;
  if (tutMatch.open) {
    // Halbzeit-Hinweis: Geht es weiter, ist auch der Hinweis erledigt.
    if (steps[i]?.id === 'half' && !halfPanel.isOpen) done();
    return;
  }
  if (subPanel.isOpen || planPanel.isOpen) return;
  const half = steps.findIndex((x) => x.id === 'half');
  if (i < half && steps[half].when(m)) i = career.tutorial.match = half; // Halbzeit kam vor der ersten Lagekarte
  if (m.phase === 'ended' || i >= steps.length) return done();
  if (!steps[i].when(m)) return;
  tutMatch.show(steps[i], {
    index: i,
    total: steps.length,
    onNext: () => {
      if (i + 1 >= steps.length) return done();
      career.tutorial.match = i + 1;
      saveCareer(career);
      tutMatch.hide();
    },
    onStop: () => done(null),
  });
}

// Tasten, die nicht das Spiel betreffen (Hilfe, Ton, Effekte, Tempo).
function uiKeys(intent) {
  if (intent.help) hud.toggleHelp();
  if (intent.mute) hud.toast(sound.toggleMute() ? tr('Ton aus', 'Sound off') : tr('Ton an', 'Sound on'), 1);
  if (intent.fx) {
    pixel.setEffects(!pixel.effects);
    hud.toast(pixel.effects ? tr('Effekte an', 'Effects on') : tr('Effekte aus (schneller)', 'Effects off (faster)'), 1.2);
    try {
      localStorage.setItem('sunday-league:fx', pixel.effects ? '1' : '0');
    } catch {
      // egal
    }
  }
  if (intent.tempo) {
    tempo = (tempo + 1) % TEMPOS.length;
    hud.toast(TEMPOS[tempo].label, 1.2, 2);
    try {
      localStorage.setItem('sunday-league:tempo', TEMPOS[tempo].id);
    } catch {
      // egal
    }
  }
}

// Höhepunkte, Tor-Wiederholung und beste Szenen (sim/highlights.js): Die Regie läuft in jedem Spiel mit und merkt sich die besten
// Szenen für den Abpfiff. Sind Höhepunkte und Wiederholung aus, reicht sie jeden Schritt nur durch.
const overlay = new SceneOverlay(hud.root, (all) => (talk ? talk.skip(all) : regie?.skip(all)));
let aheadFor = 0; // so lange rechnet das Spiel schon voraus (echte Sekunden)
function updateRegie() {
  if (mode !== 'play') return void (regie = null);
  regie ??= createDirector(match, { onHidden: hiddenEvents });
  regie.mode = viewMode();
  regie.replays = goalReplay();
}
// Ungesehene Schritte: nur die eigenen Zurufe bestätigen; der Taktik-Hinweis liest mit, damit er später nichts Altes meldet.
function hiddenEvents(events) {
  if (orderFeedback?.m === match) feedOrderFeedback(orderFeedback, events);
  const own = events.filter((e) => e.type === 'shout' || e.type === 'sub_requested');
  if (own.length) hud.handleEvents(Object.create(match, { events: { value: own } }));
}
// Wechselfenster der eigenen Mannschaft; ohne eigene Mannschaft passiert nichts.
function openSubs() {
  const team = match.manager ? match.coachTeam : match.humanTeam;
  if (team == null) return false;
  subPanel.open(match, team, () => (drainInput = true));
  return true;
}
function runAhead(dt) {
  aheadFor += dt;
  const raw = input.poll();
  uiKeys(raw);
  if (raw.sub && match.manager) return subPanel.open(match, match.coachTeam, () => (drainInput = true));
  if (raw.menu && !careerMatch) return openMenu();
  regie.ahead(HIGHLIGHTS.budget, raw);
  const { showAfter, minShow } = HIGHLIGHTS;
  if (regie.found && (aheadFor < showAfter || aheadFor > showAfter + minShow)) regie.open();
}
// Beste Szenen nach dem Abpfiff: Das Kreisblatt macht so lange Platz und kommt danach auf derselben Seite wieder.
function playBest() {
  if (regie?.playBest()) endScreen.hide();
}
// Wiederholung: Kamera schräg von hinten auf das Tor, in dem der Ball liegt; kein Ton, keine Einblendungen, keine Statistik.
// turn – Drehung (rad), lift – Höhe (×), zoom – Bildausschnitt (×); ahead – die Bildmitte liegt um diesen Anteil des Wegs vom Ball zum
// Tor vor dem Ball, höchstens aheadMax Meter: Schütze und Tor gemeinsam im Bild. Spielwerte.
const REPLAY_CAM = { turn: 0.7, lift: 1.5, zoom: 0.72, ahead: 0.5, aheadMax: 8 };
let goalSide = 0; // Seite des Tors, solange die Kamera gedreht ist
const cameraPlan = createCameraPlan();
const calls = createCalls(); // Zurufe der Spieler
function replayCamera(side) {
  goalSide = side;
  if (side) {
    rig.setAngle(-goalSide * REPLAY_CAM.turn, REPLAY_CAM.lift, REPLAY_CAM.zoom);
    hud.hideToast(); // der Torruf war schon zu sehen
  } else rig.setAngle();
  document.body.classList.toggle('replaying', !!side);
}
function followReplay(ball, dt) {
  const dx = goalSide * pitch.halfLength - ball.x;
  const k = Math.min(REPLAY_CAM.ahead, REPLAY_CAM.aheadMax / Math.max(1, Math.hypot(dx, ball.z)));
  rig.follow(ball.x + dx * k, ball.z * (1 - k), dt, venueInfo.bounds);
}

let last = performance.now();
let acc = 0;
const pace = createPace(); // Akku: nicht mehr Bilder, als man sieht (render/pace.js)
const panelOpen = () => subPanel.isOpen || planPanel.isOpen || halfPanel.isOpen;
// Das nächste Bild ist bestellt, bevor dieses entsteht: Ein Fehler kostet ein Bild, nicht das Spiel (technische Prüfung STB-01).
function frame(now) {
  requestAnimationFrame(frame);
  if (pace.skip(now, regie?.state === 'ahead' ? 'free' : mode !== 'play' ? 'menu' : panelOpen() ? 'still' : 'play')) return;
  const step = safety.attempt('Spiel', () => advance(now));
  if (step) draw(step);
  else acc = 0; // sonst holt das Spiel die Zeit nach, sobald es wieder läuft
  if (safety.frameDone() && view) view.prelude = null; // ohne Bild endet der Einlauf nie – angepfiffen wird trotzdem
}
// Zeit und Eingaben, dann so viele Spielschritte, wie seit dem letzten Bild fällig sind.
function advance(now) {
  if (DIAG) DIAG.frame++;
  const dt = Math.min(0.1, (now - last) / 1000);
  updateRegie();
  const ahead = () => !silence && regie?.state === 'ahead' && regie.mode !== 'ganz';
  if (!ahead()) guardFps(Math.min(0.5, (now - last) / 1000)); // lange Pausen (Tab im Hintergrund) nicht mitzählen
  governQuality((now - last) / 1000);
  gfx.update((now - last) / 1000);
  if (gfx.active) gfx.begin(performance.now());
  last = now;
  let speed = mode === 'play' ? TEMPOS[tempo].factor : 1;
  if (mode === 'play' && TEMPOS[tempo].key && viewMode() === 'ganz' && keySceneApplies(match)) {
    // Weich zwischen normal und Zeitraffer wechseln (KEY_SCENE.ramp je Sekunde), nicht ruckartig.
    const target = keyMemo.hot ? TEMPOS[tempo].factor : KEY_SCENE.fast;
    keyMemo.factor += (target - keyMemo.factor) * Math.min(1, dt * KEY_SCENE.ramp);
    speed = keyMemo.factor;
  } else keyMemo.factor = TEMPOS[tempo].factor;
  if (regie?.state === 'replay') speed = regie.speed();
  hud.setFastForward(mode === 'play' && speed > 1.5);
  acc += dt * speed;
  if (drainInput) {
    input.poll();
    drainInput = false;
  }
  // Wechseltafel offen: Das Spiel steht. Wechseltaste bestätigt, Menütaste bricht ab (auch am Gamepad).
  if (subPanel.isOpen) {
    acc = 0;
    const raw = input.poll();
    if (mode !== 'play' || !subPanel.match || subPanel.match !== match) subPanel.close();
    else if (raw.sub) subPanel.confirm();
    else if (raw.menu) subPanel.close();
  } else if (planPanel.isOpen) {
    acc = 0;
    const raw = input.poll();
    if (mode !== 'play' || planPanel.match !== match || raw.menu) planPanel.close();
  } else if (halfPanel.isOpen) {
    acc = 0;
    input.poll();
    if (mode !== 'play' || halfPanel.match !== match) halfPanel.close();
  } else if (tutMatch.open) {
    acc = 0;
    input.poll();
  }
  if (silence && (mode !== 'play' || silence.match !== match)) {
    silence = null;
    silenceText.hidden = true;
    veil.classList.remove('on');
  }
  if (silence) {
    acc = 0;
    input.poll();
    stepSilence(dt);
  }
  const opening = !!talk && match.phase !== 'ended'; // Runde am Moderatorentisch vor dem Anpfiff
  const before = !!view?.prelude && !view.prelude.ready;
  if (opening) (acc = 0), input.poll();
  if (before) {
    acc = 0;
    // Wechselfenster und Menü gehen sofort auf, die Szene läuft dahinter weiter; ein Zuruf gilt ab dem ersten Spielschritt.
    const raw = input.poll();
    uiKeys(raw);
    if (raw.sub) openSubs();
    else if (raw.menu && !careerMatch) openMenu();
    else if (raw.restart || raw.shout != null) view?.prelude?.skip();
    if (raw.shout != null) input.shoutNow(raw.shout);
  }
  const paused = subPanel.isOpen || planPanel.isOpen || halfPanel.isOpen || tutMatch.open || !!silence || before || opening;
  if (subPanel.isOpen || planPanel.isOpen || halfPanel.isOpen) regie?.touch(); // hier greift der Trainer ein
  if (!ahead()) aheadFor = 0;
  else if (paused) acc = 0;
  else {
    acc = 0;
    if (DIAG) DIAG.sys = 'ahead';
    runAhead(dt);
  }
  while (acc >= STEP && !ahead()) {
    let raw = input.poll();
    if (regie?.state === 'replay') {
      acc -= STEP;
      const m = regie.nextReplay();
      if (!m) break;
      m.events = m.events.filter((e) => !['sub', 'card', 'coachcard'].includes(e.type)); // wer schon geht, geht nicht noch einmal
      view.handleEvents(m);
      m.events.length = 0;
      continue;
    }
    if (mode === 'play' && raw.sub && match.phase !== 'ended' && openSubs()) raw = { ...raw, sub: false };
    const intent = mode === 'play' ? raw : undefined;
    if (mode === 'play') {
      uiKeys(intent);
      if (regie?.state === 'scene' && intent.shout != null && match.manager) hud.toast(tr('Gilt gleich nach dieser Szene', 'Takes effect right after this scene'), 1.4, 2);
      if ((regie?.shown ?? match).phase === 'ended' && intent.restart) {
        if (paper) paper.show();
        else if (talk) talk.skip(false);
        else if (careerMatch) finishCareerMatch();
        else startMatch(true);
      } else if (intent.menu && !careerMatch) openMenu();
    } else if (match.phase === 'ended') {
      startMatch(false);
    }
    if (DIAG) (DIAG.sys = 'stepMatch'), DIAG.simStep++;
    // m: das Spiel, das zu sehen ist – mit Regie manchmal eine Kopie, die auf das echte zuläuft (sim/highlights.js).
    const m = regie ? regie.next(intent) : (stepMatch(match, intent, STEP), match);
    if (keyMemo.match !== m) Object.assign(keyMemo, { match: m, memo: {}, hot: true });
    keyMemo.hot = keySceneHot(m, keyMemo.memo, m.events);
    if (DIAG) DIAG.sys = 'handleEvents';
    safety.attempt('Ereignisse', () => showEvents(m));
    if (m !== match) {
      m.events.length = 0;
      acc -= STEP;
      continue;
    }
    if (mode === 'play' && announcer) announce(announcer.feed(match.events));
    if (mode === 'play' && orderFeedback?.m === match) {
      const tip = feedOrderFeedback(orderFeedback, match.events);
      if (tip) {
        hud.toastQueued(`${tr('Taktik', 'Tactics')}: ${tip}`, 2.6, 1);
        sound.hint(); // leiser Zweiklang (ROADMAP 60)
      }
    }
    if (mode === 'play' && match.events.some((e) => e.type === 'end')) {
      const ended = match;
      commitCareerMatch();
      // Karrierespiel: Das Menü führt hier nirgends hin (das Ergebnis zählt) – Knopf weg.
      shoutBar.root.classList.toggle('no-menu', !!careerMatch);
      shoutBar.show(); // auch als Präsident auf der Tribüne: Der Knopf „Weiter“ sitzt in dieser Leiste (ohne ihn käme man auf dem Handy nicht zurück)
      const keys = careerMatch ? tr('<b>Enter</b> weiter ins Vereinsheim', '<b>Enter</b> back to the clubhouse') : undefined;
      const news = () => mode === 'play' && endScreen.show(ended, { keys, scenes: regie?.bestCount() ?? 0, onScenes: playBest, paper: INTERVIEW.on && careerMatch ? paperOf(career?.level ?? 1) : null, said });
      const show = () => (clearTimeout(wait), (paper = null), ended === match && mode === 'play' && !interview(ended, news) && news());
      const hands = MOTION.quiet ? view.hands.until() * 1000 : 0; // Zeit für den Handschlag
      const wait = setTimeout(show, Math.max(announcer ? 4600 : 1200, hands)); // mit Sprecher: Zeit für den Endstand
      if (hands) paper = { show, from: performance.now() + 600 };
    }
    if (mode === 'play' && match.events.some((e) => e.type === 'halftime')) (match.manager ? openHalftime : openStandBreak)();
    match.events.length = 0;
    acc -= STEP;
    if (subPanel.isOpen || planPanel.isOpen || halfPanel.isOpen) acc = 0;
  }
  if (gfx.active) gfx.simDone(performance.now());
  return { dt, speed, before, skipping: ahead() };
}
// Ereignisse eines Schritts zeigen und vertonen.
function showEvents(m) {
  hud.match = m;
  hud.handleEvents(m);
  view.handleEvents(m);
  crowd?.handleEvents(m);
  if (mode !== 'play') return;
  sound.handle(m, { x: rig.target.x, z: rig.target.z, half: rig.camera.right }), sound.fence(view.ballView.struck);
  cameraPlan.feed(m);
  const call = calls.feed(m);
  if (call) sound.call(call), MOTION.talk && view.talk.say(call);
}
// Bild, Anzeigen und Kamera. Jeder Teil für sich: Scheitert einer, sind die übrigen trotzdem zu sehen.
function draw({ dt, speed, before, skipping }) {
  if (DIAG) DIAG.sys = 'view.sync';
  const shown = regie?.shown ?? match;
  const replaying = regie?.state === 'replay';
  const board = skipping ? regie.board() : replaying ? match : shown; // für Anzeigetafel, Leiste und Tutorial
  safety.attempt('Figuren', () => {
    if (replaying) regie.glide(Math.min(1, acc / STEP), () => view.sync(shown, dt * speed));
    else if (!skipping) view.sync(shown, dt);
  });
  if (DIAG) DIAG.sys = 'hud';
  safety.attempt('Anzeigen', () => updateScreens(shown, board, { dt, skipping, replaying }));
  if (DIAG) DIAG.sys = 'camera';
  safety.attempt('Kamera', () => moveCamera(shown, { dt, before, skipping, replaying }));
  if (DIAG) DIAG.sys = 'render';
  safety.attempt('Zeichnen', () => renderScene(dt, skipping));
  if (gfx.active) gfx.end(performance.now());
  if (shot.wanted) shot.save();
  if (DIAG) DIAG.sys = 'idle';
}
function updateScreens(shown, board, { dt, skipping, replaying }) {
  if (endScreen.waiting && !regie?.clip) endScreen.resume(); // beste Szenen vorbei
  talk?.update(dt);
  if (talk?.over) endInterview();
  overlay.update({ replay: replaying, clip: regie?.clip ?? null, talk: talk?.now ?? null, ahead: skipping && aheadFor > HIGHLIGHTS.showAfter, line: skipping ? regie.line() : '' });
  hud.update(board, replaying ? 0 : dt); // Einblendungen warten, bis die Wiederholung vorbei ist (style.css .replaying)
  shoutBar.update(match, board);
  tutorialTick(board);
  sound.update(dt, mode !== 'play' || skipping || silence ? null : board); // Schweigeminute: kein Laut von den Rängen
  if (crowd) crowd.match = shown;
  if (!skipping) crowd?.update(dt);
}
function moveCamera(shown, { dt, before, skipping, replaying }) {
  const touchTeam = shown.ball.lastTouch != null ? getPlayer(shown, shown.ball.lastTouch)?.team : null;
  const side = replaying ? regie.side() : 0;
  if (side !== goalSide) replayCamera(side);
  if (replaying && view.interview) view.interview.talk.cut = true; // nach den besten Szenen: Schnitt zurück
  if (regie?.cut) {
    regie.cut = false;
    rig.snap = true;
  }
  // Elfmeter: Die Kamera geht nah an den Schützen (render/mood.js, Punkt 33).
  const focus = mode === 'play' && !replaying ? crowdMood(shown).focus : null;
  // Kameraregie (render/cameraplan.js): Ecke, Freistoß, Chance, Jubel, Karte, Wechsel.
  cameraPlan.on = cameraWork();
  const chat = view.interview?.talk;
  pixel.softBackdrop = !!goalSide || !!chat;
  if (chat && !replaying) rig.frame(chat.frame, dt, chat.cut), (chat.cut = false); // Interview: bleibt auch hinter dem Kreisblatt im Bild
  else if (silence || before) rig.follow(0, 0, dt, venueInfo.bounds, 0, 0, 0); // Schweigeminute, Seitenwahl: Mittelkreis
  else if (!cameraPlan.guide(rig, mode === 'play' && !replaying && !focus ? shown : null, dt)) {
    const near = focus || replaying ? null : cameraPlan.near(shown);
    rig.setZoom(near?.zoom ?? (replaying ? REPLAY_CAM.zoom : focus?.zoom ?? 1), near?.rate ?? MOOD.zoomRate);
    if (focus) rig.follow(focus.x, focus.z, dt, focus.wide ? { x: venueInfo.bounds.x, z: focus.wide } : venueInfo.bounds, 0, 0, 0);
    else if (replaying) followReplay(shown.ball.pos, dt);
    else rig.follow(shown.ball.pos.x, shown.ball.pos.z, dt, venueInfo.bounds, touchTeam != null ? attackDir(shown, touchTeam) : 0, venueInfo.lead ?? 0, shown.ball.vel.x);
  }
  const call = mode === 'play' && !replaying ? calls.current() : null;
  hud.showCall(call, call && rig.screenOf(call.player.pos.x, call.player.pos.z, 2.1));
  // Ball 2.0: bei Tor oder hartem Pfostentreffer zuckt das Bild um genau ein internes Pixel
  // (nur Darstellung; die Kameraführung selbst bleibt, wie sie ist).
  const shake = view.ballView?.shakeOffset(dt) ?? 0;
  if (shake) rig.camera.position.addScaledVector(shakeDir.set(1, 0, 0).applyQuaternion(rig.camera.quaternion), (shake * (rig.camera.top - rig.camera.bottom)) / rig.internalHeight);
}
function renderScene(dt, skipping) {
  // Kneipen-Reiter offen: der 3D-Raum (render/pub/PubView.js) statt des Platzes, Knöpfe über den Figuren mitführen.
  const pubView = mode === 'club' ? clubhouse.pubView : null;
  const pubStage = pubView ? document.querySelector('#club [data-pub-stage]') : null;
  const pubRect = pubStage?.getBoundingClientRect();
  if (pubView && pubRect?.width > 0 && pubRect.height > 0) {
    pubView.update(dt);
    pubView.frameRect(pubRect, window.innerWidth, window.innerHeight);
    const talker = pubView.talker();
    for (const btn of pubStage.querySelectorAll('[data-actor]')) {
      btn.classList.toggle('talk', btn.dataset.actor === talker);
      const at = pubView.screenOf(btn.dataset.actor, window.innerWidth, window.innerHeight);
      btn.hidden = !at || at.x < pubRect.x - 4 || at.x > pubRect.x + pubRect.width + 4; // hochkant: außerhalb des Ausschnitts
      if (at) btn.style.transform = `translate(${(at.x - pubRect.x).toFixed(0)}px, ${(at.y - pubRect.y).toFixed(0)}px) translate(-50%, -100%)`;
    }
    // Lampen leuchten immer (die Leuchtstärke ist global und kommt sonst vom Platz – tagsüber 0: „Raum ohne Licht“);
    // danach stellt updateLighting den Platz wieder her.
    setEmissiveLevel(pixel.quality.emissive);
    lightMood = null;
    pixel.renderIndoor(pubView.scene, pubView.camera, PUB_LOOK, { moving: true }); // eigenes Licht, nicht das des Platzes
  } else if (!skipping || resized) {
    resized = false;
    updateLighting();
    pixel.render(scene, rig.camera, { moving: !(subPanel.isOpen || planPanel.isOpen || halfPanel.isOpen) });
  }
}

requestAnimationFrame(frame);

// Als App installierbar und offline spielbar (nicht in der Android-App, die bringt alles mit).
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // In eingebetteten Seiten nicht erlaubt – dann eben ohne.
  });
}

installAndroidBack(ctx);
