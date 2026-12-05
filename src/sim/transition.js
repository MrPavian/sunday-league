// Umschalten nach Ballgewinn (FIS 2.0 Schritt 13, docs/FIS-2.0-18-UMSCHALTEN.md). Schalter TRANSITION, aus = wie vorher (bitgleich).
// Diagnose (60 Spiele je Format, ausgewogen gegen ausgewogen): Gegen einen ungeordneten Gegner gibt es schon heute deutlich öfter einen
// Schuss binnen 10 s als gegen einen geordneten. Der Schwachpunkt ist die Ballsicherung: Nach Gewinnen im Mittelfeld und im letzten
// Drittel ist der Ball in 30–50 % der Fälle binnen 3 s wieder weg, meist ohne Pass (der Gewinner ist im Moment des Gewinns zu 67–88 %
// bedrängt und verliert ihn im Gewühl). Kompendium 8.1/8.3: je nach Lage Konter (Vorwärtsspielen, Vorwärtslaufen) oder Ball sichern.
// Lage: Ballgewinn liegt höchstens win s zurück (m.lostAt des Gegners). Der Gegner ist ungeordnet, wenn höchstens open · seine
// Feldspieler torseitig vom Ball stehen. Teilschalter (je einzeln messen):
//   secure – Gegner geordnet und der Ballführende bedrängt (Gegner < 2,2 m): Er entscheidet sofort (Bedenkzeit quick s) und spielt
//            wie unter Druck ab (ai/decide.js underPressure) – Ball sichern statt ins Gewühl dribbeln.
//   runs   – Gegner ungeordnet: Stürmer und Mittelfeld laufen sofort push m in die Tiefe (im Sprint, ai/support.js), statt sich
//            erst neu anzubieten; Abseitslinie wie beim Freilaufen.
//   look   – Gegner ungeordnet: Der Pass nach vorn zählt mehr (options.js, + fwd je Meter Raumgewinn).
// Alle Werte Spielwerte.
import { attackDir } from './players.js';
import { dist2d } from '../core/math.js';

export const TRANSITION = { on: false, win: 3, open: 0.5, secure: true, quick: 0.15, runs: true, push: 8, look: true, fwd: 0.06 };

// Lage nach Ballgewinn für team: null (kein frischer Gewinn), 'open' (Gegner ungeordnet) oder 'closed'. Einmal je Zeitpunkt berechnet.
export function transitionOf(m, team) {
  if (!TRANSITION.on) return null;
  const c = (m.transition ??= [{ t: -1, v: null }, { t: -1, v: null }])[team];
  if (c.t === m.time) return c.v;
  c.t = m.time;
  c.v = null;
  if (m.lastTouchTeam !== team || m.time - (m.lostAt?.[1 - team] ?? -99) >= TRANSITION.win) return null;
  const s = attackDir(m, team), bx = m.ball.pos.x * s;
  let n = 0, behind = 0;
  for (const o of m.players) if (o.team !== team && o.role !== 'gk' && o.state === 'normal') { n++; if (o.pos.x * s > bx) behind++; }
  c.v = behind <= TRANSITION.open * n ? 'open' : 'closed';
  return c.v;
}

// secure: frischer Gewinn gegen geordneten Gegner, Ballführender p bedrängt.
export function transitionSecure(m, p) {
  if (!TRANSITION.on || !TRANSITION.secure || transitionOf(m, p.team) !== 'closed') return false;
  return m.players.some((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal' && dist2d(o.pos, p.pos) < 2.2);
}
