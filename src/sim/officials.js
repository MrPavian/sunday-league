// Gespann (Audit P2-12b, docs/TAKTIK-KERN-27-GESPANN.md): zwei Assistenten an der Linie. Schalter OFFICIALS, aus = wie vorher (bitgleich).
// Wer da ist, steht in m.officials: ohne Karriere Assistenten nur auf dem Platz mit Abseits, sonst nach der Liga (career/referees.js).
// offside: Abseits wird nach dem Abstand übersehen – auf Fußspitzenbreite halb/halb (tight; an der Grenze wird geraten, Wühr u. a. 2015,
//   PMC4529197), je klarer, desto seltener (fade m). fade ist so gewählt, dass im Mittel wie vorher 15 % durchrutschen (gemessen 144 Spiele);
//   echt lagen Assistenten in 17,5 % der Situationen falsch, 773 der 868 Fehler nicht gehobene Fahnen (Premier League, Catteeuw u. a. 2010).
// out: Abstand zur Seitenlinie (m), Spielwert.
// Gemessen und verworfen: Fouls melden, die der Schiri nicht sieht – kam bis 15 m Entfernung nur dreimal in 144 Spielen vor.
import { clamp } from '../core/math.js';
import { attackDir } from './players.js';
import { minute90 } from './minute.js';
import { STOPPAGE, halfSplit } from './stoppage.js';

export const OFFICIALS = { on: true, tight: 0.5, fade: 0.8, out: 0.4 };

export const assistantsOn = (m) => OFFICIALS.on && !!m.officials?.assistants;

// Platz des Assistenten: 0 in der Hälfte x > 0, 1 in der anderen – auf Höhe des vorletzten Verteidigers oder des Balls, wenn der näher am
// Tor ist, und gegenüber der Diagonalen des Schiris (refview.js diag).
export function assistantSpot(m, i) {
  const h = i === 0 ? 1 : -1, { halfLength: hl, halfWidth: hw } = m.pitch;
  const xs = m.players.filter((p) => attackDir(m, p.team) === -h).map((p) => p.pos.x * h).sort((a, b) => b - a);
  return { x: h * clamp(Math.max(xs[1] ?? 0, m.ball.pos.x * h), 0, hl), z: -h * (hw + OFFICIALS.out) };
}

// Chance, dass ein Abseits übersehen wird. by: so weit (m) stand er hinter der Linie, ab tol gilt es als Abseits.
export const offsideMiss = (by, tol) => OFFICIALS.tight * Math.exp(-Math.max(0, by - tol) / OFFICIALS.fade);

// Fahne hoch (Darstellung): Assistent der Hälfte, in der es war.
export const raiseFlag = (m, x) => (m.flag = { i: x > 0 ? 0 : 1, at: m.time });

// Vierter Offizieller (Audit P2-12c, Roadmap 11.18 Punkt 18; echt in allen Spielen der 3. Liga seit 2023/24, dfb.de 16.05.2023). Schalter
// FOURTH, nur Anzeige: Zu Beginn der letzten Spielminute einer Hälfte zeigt er die Nachspielzeit (m.board); Spieldauer und Ablauf bleiben.
// Minuten: echter Mittelwert je Hälfte (stoppage.js, 2,9 und 5,1), je Tor und Wechsel mehr oder weniger als üblich (typ, gemessen)
// ½ Minute dazu oder weg (per, Spielwert; Regel 7 nennt beides als Grund).
export const FOURTH = { on: true, typ: [1, 7], per: 0.5 }; // typ: 576 Spiele mit SUB_LATE, 1,06 und 6,81
export const fourthOn = (m) => FOURTH.on && !!m.officials?.fourth;

const stops = (m) => m.score[0] + m.score[1] + m.subsUsed[0] + m.subsUsed[1];
export function stepBoard(m) {
  if (!fourthOn(m) || m.phase !== 'play' || m.extra || m.board?.half === m.half || minute90(m) < m.half * 45) return;
  const all = stops(m), n = all - (m.board?.stops ?? 0), avg = m.half === 1 ? STOPPAGE.h1 : STOPPAGE.h2;
  m.board = { half: m.half, at: m.time, stops: all, min: Math.max(1, Math.round(avg + (n - FOURTH.typ[m.half - 1]) * FOURTH.per)) };
  m.events.push({ type: 'added_time', half: m.half, minutes: m.board.min });
}

// Laufende Nachspielminute (1 … angezeigte) oder 0: Die letzte Spielminute der Hälfte wird auf die angezeigten Minuten verteilt.
export function addedMinute(m) {
  const b = m.board, end = m.half === 1 ? m.duration * halfSplit() : m.duration;
  if (!b || b.half !== m.half || m.extra || m.time >= end) return 0;
  return 1 + Math.min(b.min - 1, Math.floor(((m.time - b.at) / (end - b.at)) * b.min));
}
