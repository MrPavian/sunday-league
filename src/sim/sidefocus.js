// Angriffsseite (Trainerbefehl „Über links/rechts“, plan.js focus; docs/TAKTIK-KERN-25-ANGRIFFSSEITE.md). Schalter SIDE_FOCUS, aus = wie
// vorher (bitgleich). Nur Großfeld: Dort kostete der Befehl 0,19 ± 0,07 Tore und einen Schuss je Spiel (768 Paarungen), auf vier kleineren
// Plätzen nichts Messbares. Ursache: Mitspieler und Ballführender hingen bis kurz vor dem Strafraum an der Seite fest; Angriffe von außen
// enden aber nur zu 17–24 % mit einem Schuss, durch die Mitte zu 30 %.
// Jetzt lenken Freilaufen, Passwahl und Stellung den Angriff auf die Seite, der Ballführende sucht seinen Weg selbst (ai/decide.js), und
// from · halbe Länge hinter der Mitte (letztes Drittel) stellen sich Mittelfeld und Sturm normal vor das Tor (ai/support.js). Spielwert.
export const SIDE_FOCUS = { on: true, minFormat: 11, from: 0.33 };
export const sideOn = (m) => SIDE_FOCUS.on && (m.pitch.format ?? 5) >= SIDE_FOCUS.minFormat;

// Rücken Mittelfeld und Sturm auf die Befehlsseite, wenn der Ball x m vor der Mittellinie ist (in Angriffsrichtung)?
export const sideShift = (m, x) => !sideOn(m) || x <= m.pitch.halfLength * SIDE_FOCUS.from;
