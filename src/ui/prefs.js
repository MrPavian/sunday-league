import { tr } from '../core/i18n.js';
import { VIEW_MODES } from '../sim/highlights.js';
import { motionReduced } from './ds.js';
// Kleine Vorlieben der Oberfläche, die mehrere Bildschirme brauchen.
const KEY = 'sunday-league:coachlevel';

// Trainer-Ansicht: 'einsteiger' (wenige große Entscheidungen) oder 'profi' (alle Befehle).
export function coachLevel() {
  try {
    return localStorage.getItem(KEY) === 'profi' ? 'profi' : 'einsteiger';
  } catch {
    return 'einsteiger';
  }
}

export function setCoachLevel(level) {
  try {
    localStorage.setItem(KEY, level === 'profi' ? 'profi' : 'einsteiger');
  } catch {
    // egal
  }
}

// Vereinsheim „Heute": 'raum' (Wand und Tisch, Wand siehe wallView) oder 'klassisch' (schlichte Kacheln).
const HOME_KEY = 'sunday-league:homeview';
export function homeView() {
  try {
    return localStorage.getItem(HOME_KEY) === 'klassisch' ? 'klassisch' : 'raum';
  } catch {
    return 'raum';
  }
}

export function setHomeView(view) {
  try {
    localStorage.setItem(HOME_KEY, view === 'klassisch' ? 'klassisch' : 'raum');
  } catch {
    // egal
  }
}

// Wand im Vereinsheim (Raum): eine von drei Varianten statt des früheren Fensters (Nutzerwunsch 2026-11-08: wechselbar).
// 'vitrine' = Pokalvitrine, 'foto' = Mannschaftsfoto, 'gross' = größere Taktiktafel, Pinnwand und Kalender.
export const WALL_VIEWS = ['vitrine', 'foto', 'gross'];
export const WALL_LABEL = () => ({ vitrine: tr('Vitrine', 'Trophy cabinet'), foto: tr('Mannschaftsfoto', 'Team photo'), gross: tr('Große Tafeln', 'Big boards') });
const WALL_KEY = 'sunday-league:wallview';
export function wallView() {
  try {
    const v = localStorage.getItem(WALL_KEY);
    return WALL_VIEWS.includes(v) ? v : 'vitrine';
  } catch {
    return 'vitrine';
  }
}
export function setWallView(view) {
  try {
    localStorage.setItem(WALL_KEY, WALL_VIEWS.includes(view) ? view : 'vitrine');
  } catch {
    // egal
  }
}

// Stadionsprecher (sim/announcer.js): 'stimme' (Einblendung mit Gong, dazu spricht er, audio/speaker.js), 'text' (nur die Einblendung) oder 'aus'.
const PA_KEY = 'sunday-league:announcer';
export function announcerMode() {
  try {
    const v = localStorage.getItem(PA_KEY);
    return v === 'text' || v === 'aus' ? v : 'stimme';
  } catch {
    return 'stimme';
  }
}
export function setAnnouncerMode(v) {
  try {
    localStorage.setItem(PA_KEY, v === 'stimme' || v === 'aus' ? v : 'text');
  } catch {
    // egal
  }
}

// Manager-Beratung (intel/advice.js, AFS Phase 12): 'an' (höchstens ein Hinweis je Woche), 'selten' (je zwei Wochen), 'aus'.
const ADVICE_KEY = 'sunday-league:advice';
export function adviceMode() {
  try {
    const v = localStorage.getItem(ADVICE_KEY);
    return v === 'selten' || v === 'aus' ? v : 'an';
  } catch {
    return 'an';
  }
}

export function setAdviceMode(v) {
  try {
    localStorage.setItem(ADVICE_KEY, v === 'selten' || v === 'aus' ? v : 'an');
  } catch {
    // egal
  }
}

// Was vom Spiel in 3D zu sehen ist (sim/highlights.js, ROADMAP 64) und ob Tore in Zeitlupe wiederholt werden (ROADMAP 65), dazu
// die Kameraregie (render/cameraplan.js). Die Spielschleife fragt in jedem Bild nach, deshalb im Speicher gehalten.
const VIEW_KEY = 'sunday-league:viewmode';
const REPLAY_KEY = 'sunday-league:goalreplay';
const CAMERA_KEY = 'sunday-league:camerawork';
export const VIEW_LABEL = () => ({ ganz: tr('Ganzes Spiel', 'Full match'), wichtig: tr('Alles Wichtige', 'Key events'), hoehepunkte: tr('Höhepunkte', 'Highlights'), tore: tr('Nur Tore', 'Goals only') });
const stored = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
let view = VIEW_MODES.includes(stored(VIEW_KEY)) ? stored(VIEW_KEY) : 'ganz';
let replays = stored(REPLAY_KEY) === '1';
let camera = stored(CAMERA_KEY); // null: nie gewählt – an, außer bei „Bewegung: Reduziert“
export const viewMode = () => view;
export const goalReplay = () => replays;
export const cameraWork = () => (camera === null ? !motionReduced() : camera === '1');
export function setViewMode(v) {
  view = VIEW_MODES.includes(v) ? v : 'ganz';
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    // egal
  }
}
export function setCameraWork(on) {
  camera = on ? '1' : '0';
  try {
    localStorage.setItem(CAMERA_KEY, camera);
  } catch {
    // egal
  }
}
// Interviews nach dem Spiel und die Runde am Moderatorentisch (render/interview.js, render/tvtable.js).
const TALK_KEY = 'sunday-league:interviews';
let talks = stored(TALK_KEY) !== '0';
export const interviews = () => talks;
export function setInterviews(on) {
  talks = on;
  try {
    localStorage.setItem(TALK_KEY, on ? '1' : '0');
  } catch {
    // egal
  }
}
// Abstand der Spielkamera: nah, normal, weit (render/quality.js CAMERA_RANGE). Vorgabe normal; mit WIDE.on auf großen Bildschirmen weit.
const RANGE_KEY = 'sunday-league:camerarange';
export const WIDE = { on: true, side: 600 }; // side: kurze Seite des Fensters in CSS-Pixeln, ab der ein Bildschirm groß ist (Tablet, Rechner)
let camRange = stored(RANGE_KEY); // null: nie gewählt
export const cameraRange = (w = globalThis.innerWidth ?? 0, h = globalThis.innerHeight ?? 0) => camRange ?? (WIDE.on && w > h && h >= WIDE.side ? 'weit' : 'normal');
export function setCameraRangePref(v) {
  camRange = ['nah', 'normal', 'weit'].includes(v) ? v : null;
  try {
    localStorage.setItem(RANGE_KEY, camRange ?? 'normal');
  } catch {
    // egal
  }
}
export function setGoalReplay(on) {
  replays = !!on;
  try {
    localStorage.setItem(REPLAY_KEY, replays ? '1' : '0');
  } catch {
    // egal
  }
}
