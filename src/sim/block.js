// Mittelfeldblock und Abspiel vor dem Kontakt (FIS 2.0, Druckanteil; docs/FIS-2.0-24-BLOCK.md). Schalter BLOCK, aus = wie vorher
// (bitgleich). Nutzerentscheid 2026-12-06 „A“ (neues Abwehr- und Angriffsmodell).
// Diagnose (docs/FIS-2.0-23-DRUCK.md): 72–82 % der Pässe fallen mit einem anlaufenden Verteidiger unter 5 m (Serie A etwa 10,5 %,
// StatsBomb). Zu vier Fünfteln ist es der Jäger, der jeden Ballführenden angeht; der Ballführende dribbelt bis zum Kontakt.
// Teilschalter (je einzeln messen):
//   hold – Abwehr: Führt ein Gegner den Ball außerhalb unserer Pressingzone und gibt es keinen Auslöser, stellt der Jäger nur – er
//          bleibt gap Meter torseitig vor dem Ball (ai/decide.js). Pressingzone: Ball in unserem letzten Drittel (zone, Anteil der
//          halben Länge aus Sicht des Verteidigers, − = eigene Hälfte); Stil „Mittelfeldpressing“ bis mid, hohes Pressing überall.
//          Auslöser (Masterprompt Abschnitt 11, Kompendium): Ballführender an der Seitenlinie (side, Anteil der halben Breite), mit dem
//          Rücken zur Spielrichtung (turned), Annahme verunglückt (touch, binnen touchT s). Kommt der Ballführende auf ihn zu, gibt es
//          den Zweikampf wie bisher (Reichweite 2,2 m).
//   flight – wie hold, aber schon während eines Passes des Gegners: Erreicht der Adressat den Ball vor dem Jäger, stellt der sich
//          gap Meter torseitig vor den Adressaten, statt mit dem Ball am Annahmepunkt anzukommen.
//   release – Angriff: Steht ein Gegner höchstens front Meter vor dem Ballführenden (Richtung Tor, Kegel cone), entscheidet er sofort
//          (Bedenkzeit quick s) und gilt als bedrängt (ai/decide.js underPressure) – Abspiel vor dem Kontakt statt Dribbling in den
//          Verteidiger. Nicht in Schusslage und nur bis relZone · halbe Länge (Angriffsdrittel: Eins-gegen-eins bleibt erlaubt).
// Alle Werte Spielwerte.
import { attackDir } from './players.js';
import { styleOf } from './plan.js';

export const BLOCK = { on: false, hold: true, gap: 6, zone: -1 / 3, mid: 1 / 3, side: 0.8, turned: true, touch: true, touchT: 0.6, flight: false, release: false, front: 4.5, cone: 0.6, quick: 0.15, relZone: 9 };

// Steht vor dem Ballführenden p (Richtung gegnerisches Tor) ein Gegner im Weg?
export function blockedAhead(m, p) {
  const s = attackDir(m, p.team);
  if (p.pos.x * s > m.pitch.halfLength * BLOCK.relZone) return false;
  for (const o of m.players) {
    if (o.team === p.team || o.role === 'gk' || o.state !== 'normal') continue;
    const rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z, d = Math.hypot(rx, rz);
    if (d < BLOCK.front && d > 0 && (rx * s) / d > BLOCK.cone) return true;
  }
  return false;
}

// Darf der Jäger von team den Ballführenden c angehen? (sonst stellen)
export function blockEngage(m, team, c) {
  const st = styleOf(m, team);
  if (st.pressZone === 'high' || (st.press && !st.pressZone)) return true;
  const { pitch, ball } = m;
  const adv = (ball.pos.x * attackDir(m, team)) / pitch.halfLength;
  if (adv < (st.pressZone === 'mid' ? BLOCK.mid : BLOCK.zone)) return true;
  if (BLOCK.side && Math.abs(c.pos.z) > pitch.halfWidth * BLOCK.side) return true;
  if (BLOCK.turned && c.facing && c.facing.x * attackDir(m, c.team) < -0.3) return true;
  if (BLOCK.touch && c.badTouchAt != null && m.time - c.badTouchAt < BLOCK.touchT) return true;
  return false;
}
