// Gespann (Audit P2-12b, docs/TAKTIK-KERN-27-GESPANN.md): zwei Assistenten an der Linie. Schalter OFFICIALS, aus = wie vorher (bitgleich).
// Wer da ist, steht in m.officials: ohne Karriere Assistenten nur auf dem Platz mit Abseits, sonst nach der Liga (career/referees.js).
// offside: Abseits wird nach dem Abstand übersehen – auf Fußspitzenbreite halb/halb (tight; an der Grenze wird geraten, Wühr u. a. 2015,
//   PMC4529197), je klarer, desto seltener (fade m). fade ist so gewählt, dass im Mittel wie vorher 15 % durchrutschen (gemessen 144 Spiele);
//   echt lagen Assistenten in 17,5 % der Situationen falsch, 773 der 868 Fehler nicht gehobene Fahnen (Premier League, Catteeuw u. a. 2010).
// out: Abstand zur Seitenlinie (m), Spielwert.
// Gemessen und verworfen: Fouls melden, die der Schiri nicht sieht – kam bis 15 m Entfernung nur dreimal in 144 Spielen vor.
import { clamp } from '../core/math.js';
import { attackDir } from './players.js';

export const OFFICIALS = { on: false, tight: 0.5, fade: 0.8, out: 0.5 };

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
