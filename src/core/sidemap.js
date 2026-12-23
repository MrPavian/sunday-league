// Merker neben dem Spielstand: Manche Module merken sich etwas je Spiel oder Figur in einer WeakMap, damit im Spielstand keine
// Zwischenwerte liegen (z. B. sim/actpick.js: Rollenmittel, einmal je Spiel berechnet). Wer ein laufendes Spiel kopiert
// (sim/replay.js), muss sie mitnehmen – sonst rechnet die Kopie sie mitten im Spiel neu und weicht ab. Reine Zwischenspeicher,
// die sich jederzeit gleich neu rechnen lassen, brauchen das nicht (normale WeakMap).
const maps = [];

export function sideMap() {
  const w = new WeakMap();
  maps.push(w);
  return w;
}

// seen: Map Original → Kopie; copy: kopiert einen Wert mit denselben Bezügen.
export function copySideMaps(seen, copy) {
  for (const w of maps) for (const [from, to] of [...seen]) if (from !== to && w.has(from)) w.set(to, copy(w.get(from)));
}
