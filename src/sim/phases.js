// Phasen-Erkennung (Taktik-Kern Schritt 3, ROADMAP 63, docs/TAKTIK-KERN-04-PHASEN.md): Welche Spielphase hat eine Mannschaft gerade?
// Liest nur – kein Zufall, keine Wirkung aufs Spiel; heute nur von Messskripten benutzt, später vom Taktik-Kern.
//
// Definitionen nach Jerome et al. 2024 (Eur J Sport Sci 24(11):1627–1638, doi 10.1002/ejsc.12209, Stats-Perform-Daten, 1083 Spiele),
// jede Phase paarweise (mit Ball / gegen den Ball), nur bei Ball im Spiel:
//   aufbau / hoch        Ball in der eigenen Hälfte der ballbesitzenden Mannschaft
//   vorwaerts / mittel   Ball von der Mittellinie bis zur Mitte der gegnerischen Hälfte
//   letztes / tief       Ball im letzten Viertel vor dem Tor der verteidigenden Mannschaft
//   umschalten / umschaltenGegen  ab einem Ballbesitzwechsel im Spiel, bis zum nächsten Wechsel, Ball aus dem Spiel oder nach
//                        transition s eigenem Besitz; geht den Zonen vor
//   schnell / schnellGegen  schneller Angriff: Ball mehr als fast · Platzlänge (45 m von 105 m) in weniger als fastT s nach vorn;
//                        gilt bis fastHold s danach, bis zum Wechsel oder Ball aus dem Spiel; geht allem vor
// Vereinfachung gegenüber der Quelle: die Bedingung „mindestens zwei Pässe/Annahmen in der gegnerischen Hälfte“ entfällt, und der
// schnelle Angriff zählt erst ab dem Moment, in dem der Raumgewinn erreicht ist (die Quelle zählt den Lauf selbst mit).
// Ballbesitz: bestätigter Besitz aus dem Spielprotokoll (m.log.cur, sim/matchlog.js). Auf kleineren Plätzen dieselben Anteile der
// Platzlänge (hergeleitet). Zeitwerte aus der Quelle.
import { attackDir } from './players.js';

export const PHASE = { transition: 6, fast: 45 / 105, fastT: 8, fastHold: 7 };
export const PHASES_WITH = ['aufbau', 'vorwaerts', 'letztes', 'umschalten', 'schnell'];
export const PHASES_WITHOUT = ['hoch', 'mittel', 'tief', 'umschaltenGegen', 'schnellGegen'];
const MIRROR = { aufbau: 'hoch', vorwaerts: 'mittel', letztes: 'tief', umschalten: 'umschaltenGegen', schnell: 'schnellGegen' };

// Ballverlauf je Spiel (ohne Spuren im Spielzustand): Zeit und Ballposition in Spielrichtung der ballbesitzenden Mannschaft.
const MEM = new WeakMap();

// Phase der ballbesitzenden Mannschaft; einmal je Zeitpunkt berechnet. Für den schnellen Angriff mindestens alle 0,25 s aufrufen.
function possessionPhase(m) {
  const cur = m.log?.cur;
  let mem = MEM.get(m);
  if (!mem) MEM.set(m, (mem = { t: -1, v: null, cur: null, hist: [], fastUntil: -1 }));
  if (mem.t === m.time) return mem.v;
  mem.t = m.time;
  mem.v = null;
  if (!cur || m.phase !== 'play') {
    mem.cur = null;
    mem.hist.length = 0;
    mem.fastUntil = -1;
    return null;
  }
  if (mem.cur !== cur) {
    mem.cur = cur;
    mem.hist.length = 0;
    mem.fastUntil = -1;
  }
  const len = 2 * m.pitch.halfLength;
  const x = m.ball.pos.x * attackDir(m, cur.team) + m.pitch.halfLength; // 0 = eigene Torlinie … len = gegnerische
  const h = mem.hist;
  h.push({ t: m.time, x });
  while (h.length && h[0].t < m.time - PHASE.fastT) h.shift();
  if (mem.fastUntil < 0) {
    for (const p of h) if (p.t >= cur.start && x - p.x > PHASE.fast * len) { mem.fastUntil = m.time + PHASE.fastHold; break; }
  }
  if (mem.fastUntil >= m.time) return (mem.v = 'schnell');
  if (cur.how !== 'restart' && m.time - cur.start < PHASE.transition) return (mem.v = 'umschalten');
  return (mem.v = x < len / 2 ? 'aufbau' : x < len * 0.75 ? 'vorwaerts' : 'letztes');
}

export function phaseOf(m, team) {
  const v = possessionPhase(m);
  if (!v) return null;
  return m.log.cur.team === team ? v : MIRROR[v];
}
