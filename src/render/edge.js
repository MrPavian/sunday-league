// Leben am Rand (Roadmap 74 i; Schalter MOTION.edge): Trainer je Typ, die Bank springt auf, Welle, Schals und Enttäuschung auf den Rängen. Nur
// Darstellung, ohne three.js und DOM; nichts wird gewürfelt.
import { coachCue } from './coaches.js';
import { variation } from './reactions.js';

// Trainertypen, fest je Verein. quiet – Anteil der Abschnitte, in denen er nur zusieht: Trainer beobachten im Spiel vor allem schweigend und
// wechseln das mit Anweisungen und Lob ab (Smith & Cushion 2006, PubMed 16492600, sechs Profi-Jugendtrainer; ohne Prozentwerte). pace – so weit läuft
// er seitlich auf und ab (m), moves – was er tut, stand – Haltung beim Zusehen. Anteile und Strecken sind Spielwerte.
export const TEMPERS = {
  ruhig: { share: 0.3, quiet: 0.8, pace: 0, stand: 'arme', moves: ['zeigen', 'ruhig', 'klatschen'] },
  dirigent: { share: 0.3, quiet: 0.45, pace: 0.7, stand: null, moves: ['deuten', 'zeigen', 'raus', 'ruhig', 'scheuchen'] },
  antreiber: { share: 0.25, quiet: 0.45, pace: 0.8, stand: null, moves: ['klatschen', 'call', 'raus', 'geballt'] },
  tobend: { share: 0.15, quiet: 0.3, pace: 1, stand: null, moves: ['schimpfen', 'abwinken', 'call', 'reklamieren', 'frust'] },
};
export function coachTemper(name) {
  let r = variation('trainertyp', name);
  return Object.keys(TEMPERS).find((t) => (r -= TEMPERS[t].share) < 0) ?? 'ruhig';
}

// Was er in Ruhe gerade tut: Geste und wie weit er seitlich steht (−1…1 mal pace). Alle SPAN s etwas Neues, die Geste dauert ACT s.
const SPAN = 4.5, ACT = 2.2;
export function coachHabit(temper, name, t, heat = 0) {
  const o = TEMPERS[temper], k = Math.floor(t / SPAN), u = variation('gerade', name, k), quiet = o.quiet * (heat >= 2 ? 0.6 : 1); // hitziges Duell: weniger Ruhe
  const at = o.pace * (2 * variation('schritt', name, Math.floor(k / 2)) - 1);
  if (u < quiet) return { gesture: k % 3 ? o.stand : null, at };
  return { gesture: t - k * SPAN < ACT ? o.moves[Math.floor(((u - quiet) / (1 - quiet)) * o.moves.length)] : null, at };
}

// Reaktion je Typ: Der Ruhige ballt nur kurz die Faust, der Antreiber klatscht nach dem Gegentor, der Tobende macht aus allem eine große Szene.
const SWAP = {
  ruhig: { faust: 'geballt', abwinken: 'kopfschuetteln', reklamieren: 'arme', schimpfen: 'reklamieren', haende: 'kopfschuetteln' },
  dirigent: { kopfschuetteln: 'ruhig' },
  antreiber: { kopfschuetteln: 'klatschen' },
  tobend: { kopfschuetteln: 'schimpfen', reklamieren: 'schimpfen', geballt: 'faust' },
};
const LONG = { ruhig: 0.7, tobend: 1.4 };
export const temperCue = (temper, cue) => (!cue || cue.prio >= 4 ? cue : { ...cue, gesture: SWAP[temper][cue.gesture] ?? cue.gesture, time: cue.time * (LONG[temper] ?? 1) });

// Gesten der Trainerfigur → Bewegung einer Zuschauer-Figur (crowd.js TYPE): Betreuer auf der Bank und Trainer auf den großen Plätzen.
export const AS_CROWD = {
  faust: 'cheer', geballt: 'clap', klatschen: 'clap', haende: 'head', kopfschuetteln: 'sad', frust: 'head', zeigen: 'point', deuten: 'point', call: 'wave', scheuchen: 'wave', raus: 'wave',
  ruhig: 'protest', arme: 'folded', abwinken: 'protest', reklamieren: 'protest', schimpfen: 'protest', unschuld: 'protest', abgang: 'protest',
};
// Bank: Alle reagieren wie ein Trainer ohne eigenen Typ, nach dem Gegentor sinken sie zusammen. share – so viele machen mit (Spielwert).
export function benchCue(team, e, teamOf, heat, shotTeam) {
  const cue = coachCue(team, e, teamOf, heat, shotTeam);
  if (!cue || e.type === 'coachclash' || e.type === 'coachcard') return null;
  const lost = e.type === 'goal' && cue.gesture !== 'faust';
  return { kind: lost ? 'sad' : AS_CROWD[cue.gesture], share: cue.gesture === 'faust' ? 1 : cue.prio >= 2 ? 0.6 : 0.4, dur: cue.gesture === 'faust' ? 4.5 : lost ? 6 : cue.time };
}

// Welle: läuft mit 12 m/s um den Platz, 6 bis 12 m breit (Farkas, Helbing & Vicsek 2002, Nature 419, 131–132); Richtung mal so, mal so (Farkas & Vicsek 2006:
// 7 von 15 im Uhrzeigersinn). Häufigkeit, Zeitpunkt und Anteil sind Spielwerte: höchstens eine je Spiel, zweite Hälfte ab Minute from, wenn es deutlich steht
// (lead Tore) und Leute für fill der gezeigten Plätze da sind (Besucherzahl, nicht die von der Grafikstufe gezeigten).
export const WAVE = { speed: 12, width: 9, from: 55, lead: 2, fill: 0.6, share: 0.85, laps: 1 };
export const waveTime = (m, minute, filled) => m.half === 2 && m.phase === 'play' && !m.extra && minute >= WAVE.from + 20 * variation('welle', m.seed ?? 1) && Math.abs(m.score[0] - m.score[1]) >= WAVE.lead && filled >= WAVE.fill;
// Weg am Rechteck der Ränge entlang (halbe Maße hx, hz) bis zu einem Platz (m), 0 … 4 (hx + hz).
export function around(x, z, hx, hz) {
  const k = Math.max(Math.abs(x) / hx, Math.abs(z) / hz) || 1, u = x / k, v = z / k;
  if (u >= hx - 1e-6) return v + hz;
  if (v >= hz - 1e-6) return 2 * hz + (hx - u);
  if (u <= -hx + 1e-6) return 2 * hz + 2 * hx + (hz - v);
  return 4 * hz + 2 * hx + (u + hx);
}
