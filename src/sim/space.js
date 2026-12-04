// Raum- und Druckmodell (FIS 2.0 Schritt 7, docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 9, docs/FIS-2.0-08-RAUM.md).
// Schalter SPACE (aus = Freilaufen und Passwahl wie vorher, bitgleich).
//
// Wer kommt zuerst an einen Punkt? Ankunftszeit = Reaktion (aus Antizipation) + Weg / Höchsttempo, wobei die Bewegung in Richtung
// des Punkts während der Reaktion schon Weg gutmacht. Kontrolle eines Punkts für eine Mannschaft = logistische Funktion der Differenz
// der schnellsten Ankunftszeiten (Gegner minus eigene), Breite k Sekunden. Die Idee folgt den Ankunftszeit-Modellen der
// Raumkontrolle (Spearman „pitch control“); die Formel hier ist vereinfacht, alle Werte sind Modellannahmen (Spielwerte).
// Nur auf Kandidatenpunkten berechnet (Freilaufen ≈ 20 je Neuwahl, Passziele ≤ 10 je Entscheidung), kein Raster.
//   support – Gewicht der Kontrolle beim Freilaufen (ai/support.js supportSpot), 0 = aus
//   options – Gewicht der Kontrolle am Annahmepunkt bei der Passwahl (options.js choosePassTarget), 0 = aus
//   k       – Breite der logistischen Funktion in Sekunden
//   react   – Reaktionszeit bei Antizipation 1 … 0 (s)
import { topSpeed } from './context.js';

export const SPACE = { on: false, support: 0, options: 0, k: 0.4, react: [0.15, 0.45] };

// Ankunftszeit (s) von Spieler q am Punkt pt.
export function arrival(q, pt) {
  const dx = pt.x - q.pos.x, dz = pt.z - q.pos.z;
  const d = Math.hypot(dx, dz);
  const ant = Math.min(1, Math.max(0, q.attrs?.anticipation ?? 0.5));
  const react = SPACE.react[1] - (SPACE.react[1] - SPACE.react[0]) * ant;
  const toward = d > 1e-6 ? Math.max(0, ((q.vel?.x ?? 0) * dx + (q.vel?.z ?? 0) * dz) / d) : 0;
  return react + Math.max(0, d - toward * react) / topSpeed(q);
}

// Schnellste Ankunft einer Mannschaft (ohne die in skip genannten Spieler und ohne Liegende).
export function fastest(list, team, pt, skip = null) {
  let t = Infinity;
  for (const q of list) {
    if (q.team !== team || q.state === 'down' || (skip && skip.includes(q))) continue;
    const a = arrival(q, pt);
    if (a < t) t = a;
  }
  return t;
}

// Kontrolle 0…1 des Punkts für team. own – Ankunftszeit der eigenen Seite (z. B. nur des Passempfängers), sonst die schnellste
// eigene ohne skip. list – wahrgenommene Spieler (perception.js) oder alle.
export function control(m, team, pt, { own = null, skip = null, list = m.players } = {}) {
  const tOwn = own ?? fastest(list, team, pt, skip);
  const tOpp = fastest(list, 1 - team, pt);
  if (tOpp === Infinity) return 1;
  return 1 / (1 + Math.exp(-(tOpp - tOwn) / SPACE.k));
}
