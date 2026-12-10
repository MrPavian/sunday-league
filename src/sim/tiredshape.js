// Müde Ordnung (I5 Torverteilung, Nutzerauftrag 2026-12-10). Schalter TIRED, aus = wie vorher (bitgleich).
// Befund (docs/BALANCING-QA-23-I4I5-SPIELVERLAUF.md, ROADMAP): 54 % der Tore fallen vor der Pause, echt 45 % (Bericht 02: 2. Hälfte
// 53–56 %). Treiber ist der Kraftverbrauch: Müde Spieler erzeugen weniger Tore – heute trifft Müdigkeit vor allem den Angriff
// (Fehler beim Schuss und Pass, langsamere Läufe); Zweikämpfe der Verteidiger (FATIGUE_DEF) waren kein Hebel.
// Diese Schicht lässt Müdigkeit auf das Abwehrverhalten wirken, je Teilschalter einzeln messen (Spielwerte):
//   lag    – Steilpass: die Abwehr schaltet um lag · mittlere Müdigkeit ihrer Verteidiger (1 − Kraft) Sekunden später um
//            (actions.js, m.pass.react).
//   spread – gegen den Ball: die Mannschaft steht weniger kompakt, compact wächst um spread · mittlere Müdigkeit ihrer Feldspieler
//            (ai/support.js anchor) – die Abstände zwischen den Reihen werden größer.
export const TIRED = { on: false, lag: 0, spread: 0 };

const tiredness = (ps) => (ps.length ? ps.reduce((s, q) => s + (1 - (q.stamina ?? 1)), 0) / ps.length : 0);

// Zusätzliche Umschaltzeit der Abwehr beim Steilpass (defs: Verteidiger der verteidigenden Mannschaft).
export const tiredLag = (defs) => (TIRED.on && TIRED.lag ? TIRED.lag * tiredness(defs) : 0);

// Faktor auf compact gegen den Ball (ab 1).
export function tiredSpread(m, team) {
  if (!TIRED.on || !TIRED.spread) return 1;
  return 1 + TIRED.spread * tiredness(m.players.filter((q) => q.team === team && q.role !== 'gk'));
}
