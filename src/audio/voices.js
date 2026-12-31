// Aufgenommene Zurufe der Spieler (ROADMAP 82) statt der früheren künstlichen Rufstimme. KI-erzeugt mit scripts/stimmen: sieben Männerstimmen, jede in
// zwei Lagen. Je Sprache eine Datei, in der alle Rufe hintereinander liegen. Geladen wird sie erst zum Spiel, entpackt nur der Ruf, der gerade gebraucht wird.
import { getLang } from '../core/i18n.js';
import { hasTrait } from '../data/traits.js';
import de from './stimmen/zurufe-de.ogg?url';
import en from './stimmen/zurufe-en.ogg?url';
import INDEX from './stimmen/zurufe.json';

// level – im Mittel so laut wie die frühere Rufstimme (gemessen über alle 18 Sätze: 0,0456 zu 0,0850); late – so spät (s) darf ein Ruf nach dem
// Entpacken noch kommen (Spielwert).
export const VOICES = { on: true, level: 0.54, late: 0.4 };
const URLS = { de, en };

const mark = (p) => [...String(p.id)].reduce((s, c) => s + c.charCodeAt(0), 0);
const PITCHES = 2;

// Wessen Stimme: Meckerer meckern, Anführer klingen kräftig, junge Spieler hell, große tief, ältere ruhig, die übrigen gemischt. Fest je Spieler. Spielwerte.
export function voiceOf(p) {
  if (hasTrait(p, 'meckerer')) return 'meckernd';
  if (p.captain || hasTrait(p, 'anfuehrer')) return 'kraeftig';
  if (p.age < 21) return 'jung';
  if (p.look?.height > 1.05) return 'tief';
  if (p.age >= 35) return 'ruhig';
  return ['normal', 'hektisch', 'kraeftig'][mark(p) % 3];
}

// Stimmlage: 0 die tiefere, 1 die höhere. Fest je Spieler.
export const pitchOf = (p) => mark(p) % PITCHES;

// Wo ein Ruf in der Datei liegt: [Anfang, Ende] in Bytes. line: laufende Nummer des Satzes (render/calls.js LINES).
export function clipRange(lang, pitch, voice, line) {
  const sizes = INDEX[lang], i = (pitch * INDEX.voices.length + INDEX.voices.indexOf(voice)) * INDEX.lines + line;
  const from = sizes.slice(0, i).reduce((s, n) => s + n, 0);
  return [from, from + sizes[i]];
}

export function createVoices(ctx) {
  let file = null;
  const clips = new Map();
  return {
    load: () => (file ??= fetch(URLS[getLang()]).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))),
    // Der entpackte Ruf; null, wenn die Datei fehlt oder das Gerät das Format nicht kennt – dann bleibt die Sprechblase.
    clip(player, line) {
      const pitch = pitchOf(player), voice = voiceOf(player), key = `${pitch}/${voice}/${line}`;
      if (!clips.has(key)) clips.set(key, this.load().then((data) => ctx.decodeAudioData(data.slice(...clipRange(getLang(), pitch, voice, line)))).catch(() => null));
      return clips.get(key);
    },
  };
}
