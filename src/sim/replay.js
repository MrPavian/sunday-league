// Laufendes Spiel kopieren und Vergangenes noch einmal ablaufen lassen (Tor-Wiederholung und Höhepunkte, ROADMAP 64/65). Die
// Simulation ist deterministisch: Aus einer Kopie des Spielstands entsteht Schritt für Schritt dasselbe Spiel, samt Ereignissen.
// Das echte Spiel wird dabei nie verändert. Kennt kein three.js und keine Oberfläche.
import { copySideMaps } from '../core/sidemap.js';
import { createRng } from '../core/rng.js';
import { stepMatch } from './match.js';

export const STEP = 1 / 60;

// Tiefe Kopie mit denselben inneren Bezügen (Spieler im Kader und auf dem Platz bleiben ein und dasselbe Objekt), dazu der Stand
// des Zufalls und die Merker neben dem Spielstand (core/sidemap.js). Der Platz wird nie verändert, nur ersetzt – er wird geteilt.
// Ebenso die Momentaufnahmen des Protokolls (matchlog.js, zwei je Sekunde): Nur die Liste wird kopiert, die Einträge bleiben, wie sie
// sind. Sonst würde jede Kopie im Lauf des Spiels teurer.
export function copyMatch(match) {
  const seen = new Map([[match.pitch, match.pitch]]);
  if (match.log) seen.set(match.log.samples, match.log.samples.slice());
  const copy = (v) => {
    if (v === null || typeof v !== 'object') return v;
    if (seen.has(v)) return seen.get(v);
    const put = (o) => (seen.set(v, o), o);
    if (typeof v.state === 'function' && typeof v.next === 'function') return put(createRng(v.state()));
    if (ArrayBuffer.isView(v)) return put(v.slice());
    if (v instanceof Map) {
      const o = put(new Map());
      for (const [a, b] of v) o.set(copy(a), copy(b));
      return o;
    }
    if (v instanceof Set) {
      const o = put(new Set());
      for (const a of v) o.add(copy(a));
      return o;
    }
    const o = put(Array.isArray(v) ? [] : Object.create(Object.getPrototypeOf(v)));
    for (const k of Object.keys(v)) o[k] = copy(v[k]);
    return o;
  };
  const out = copy(match);
  copySideMaps(seen, copy);
  return out;
}

// Kopie aus einem Schnappschuss, Schritt für Schritt vorgespult bis Schritt n.
export function playFrom(shot, n) {
  const m = copyMatch(shot.match);
  for (let i = shot.n; i < n; i++) {
    stepMatch(m, undefined, STEP);
    m.events.length = 0;
  }
  return m;
}

// Rekorder: spielt das echte Spiel weiter (step) und merkt sich dabei alle every Sekunden einen Schnappschuss – nur so viele, dass
// man back Sekunden zurück kann. Gezählt wird in Schritten (n), nicht in Spielzeit: Die Uhr m.time steht bei Unterbrechungen.
// Zurufe, Lagekarte, Taktik-Blatt und Wechseltafel verändern das Spiel von außen; über so einen Eingriff hinweg liefe eine Kopie
// anders weiter. Deshalb verwirft der Rekorder dann alles Ältere und beginnt neu. Eingriffe zwischen zwei Schritten erkennt er an
// Ereignissen, die schon vor dem Schritt da sind; was kein Ereignis meldet (Blätter und Tafeln), meldet der Aufrufer mit touch().
// every darf sich im Spiel ändern (rec.every); touchedAt – Schritt des letzten Eingriffs: Ältere Kopien stimmen nur bis davor.
export function createRecorder(match, { every, back }) {
  const keep = Math.round(back / STEP);
  let touched = false;
  const snap = () => ({ n: rec.n, match: Object.assign(copyMatch(match), { events: [] }) });
  const rec = {
    n: 0,
    every,
    touchedAt: -1,
    shots: [],
    touch() {
      touched = true;
    },
    step(input) {
      if (match.phase === 'ended') return;
      if (match.events.length || input?.shout != null || input?.sub) touched = true;
      stepMatch(match, input, STEP);
      rec.n++;
      if (touched) (rec.shots = []), (rec.touchedAt = rec.n);
      touched = false;
      if (!rec.shots.length || rec.n - rec.shots.at(-1).n >= Math.round(rec.every / STEP)) rec.shots.push(snap());
      while (rec.shots[1]?.n <= rec.n - keep) rec.shots.shift();
    },
    // Neuester Schnappschuss bis Schritt n; reicht die Aufnahme nicht so weit zurück: null.
    find: (n) => rec.shots.filter((s) => s.n <= n).at(-1) ?? null,
    // Kopie genau an Schritt n oder null.
    at(n) {
      const shot = rec.find(n);
      return shot && playFrom(shot, n);
    },
  };
  rec.shots.push(snap());
  return rec;
}
