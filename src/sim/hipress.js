// Hohes Pressing wirksam (FIS 2.0 Folgeauftrag 5, Nutzerentscheid 2026-12-14 „Beides, je einzeln“). Schalter HIPRESS, aus = wie vorher.
// Diagnose (60 Spiele je Format, „ausgewogen“ + press:hoch gegen ohne Befehl, gleiche Kader/Seeds): im gegnerischen Aufbau ändert sich
// kaum etwas – Druck am Ballführenden (≤ 3 m) +2 … +5 Punkte, Großfeld −4; eigene Spieler im Umkreis 6 m +0,1 … +0,4; kurze freie
// Anspielstationen bleiben 1,4–1,9; hohe Ballgewinne binnen 8 s 16–22 % mit wie ohne. 59–65 % der Aufbauten beginnen nach Abstoß
// oder Torwart.
// Mit Schalter, nur bei hohem Pressing (pressZone 'high') und Ball im Verteidigungsdrittel des Gegners: Stürmer und Mittelfeldspieler,
// die noch keine Aufgabe am Ball haben (nicht Jäger/zweiter Mann), stellen die n nächsten kurzen Anspielstationen des Gegners
// (Feldspieler ≤ range m vom Ball) zu – auf der Linie Ball → Gegner, at · Abstand vom Ball (Deckungsschatten und nah am Mann).
//   gk    – auch wenn der gegnerische Torwart den Ball hat oder ein Abstoß/Standard des Gegners noch nicht ausgeführt ist.
//   shadow – wenn ein gegnerischer Feldspieler im Aufbau den Ball führt.
// Alle Werte Spielwerte.
// Gemessen (press:hoch gegen „ausgewogen“, 60 Spiele je Format): gk und shadow mit n 3 / at 0,75 einzeln ohne Wirkung (hohe Ballgewinne,
// xG des Gegners im Rauschen); Ursache (hpc/hpi-Diagnose): eigene Spieler standen beim Abspiel 6–9 m vom Ziel, und echte Blocker im
// Passweg liefen nicht auf den Abfangpunkt. Zusammen mit support.js ANTICIPATE.pass, n 4 / at 0,9 (120 Spiele je Format):
// Passquote des Gegners 7er/9er/Großfeld −1,1/−2,3/−3,0 Punkte, Ballgewinn ≤ 5 s +1,3/+2,2/+5,3, xG des Gegners −0,12/−0,12/−0,15;
// 5er unverändert. An seit 2026-12-14 (Nutzerentscheid). Hohes Pressing gibt es nur über den Befehl press:hoch.
import { dist2d } from '../core/math.js';
import { attackDir, clampToPitch } from './players.js';

export const HIPRESS = { on: true, gk: true, shadow: true, n: 4, range: 22, at: 0.9 };

// Setzt Zustell-Aufgaben für team (m.tactics). busy: ids, die schon am Ball arbeiten. Gibt die Zahl der Zuteilungen zurück.
export function highPress(m, team, st, busy, holderGk) {
  if (!HIPRESS.on || st.pressZone !== 'high') return 0;
  const { ball, pitch } = m, s = attackDir(m, team);
  if (ball.pos.x * s < pitch.halfLength / 3) return 0; // nur im Verteidigungsdrittel des Gegners
  const sp = m.setPiece, restart = sp && sp.team !== team && !sp.taken;
  const gkCase = holderGk || restart;
  if (gkCase ? !HIPRESS.gk : !HIPRESS.shadow) return 0;
  const from = holderGk ? holderGk.pos : ball.pos;
  const opps = m.players.filter((o) => o.team !== team && o.role !== 'gk' && o.state === 'normal' && o.id !== ball.lastTouch && dist2d(o.pos, from) <= HIPRESS.range)
    .sort((a, b) => dist2d(a.pos, from) - dist2d(b.pos, from)).slice(0, HIPRESS.n);
  const free = m.players.filter((p) => p.team === team && (p.role === 'fwd' || p.role === 'mid') && p.state === 'normal' && p.id !== m.controlledId && !busy.has(p.id));
  let k = 0;
  for (const o of opps) {
    const spot = { x: from.x + (o.pos.x - from.x) * HIPRESS.at, z: from.z + (o.pos.z - from.z) * HIPRESS.at };
    let best = null;
    for (const p of free) if (!busy.has(p.id) && (!best || dist2d(p.pos, spot) < dist2d(best.pos, spot))) best = p;
    if (!best) break;
    busy.add(best.id);
    m.tactics[best.id] = { type: 'mark', ...clampToPitch(pitch, spot.x, spot.z) };
    k++;
  }
  return k;
}
