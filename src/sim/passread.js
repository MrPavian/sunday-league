// Übersicht bei der Passwahl (Folgeauftrag 3, Player Intelligence): Wer wenig Übersicht hat, schätzt die Anspielstationen ungenauer
// ein und wählt öfter die zweit- oder drittbeste. Gemessen mit scripts/fis-diag/decdiag.mjs: Ohne diese Schicht liest die Passwahl
// (options.js choosePassTarget) den Übersichtswert gar nicht – viel und wenig Übersicht treffen gleich oft die beste Station.
// Modell wie mind.js (Nutzerentscheid 2026-11-27): Ein starker Wert spielt wie bisher, ein schwacher macht Fehler.
//   hi, lo – Übersicht ab hi fehlerfrei, bei lo und darunter volle Schwäche. Hergeleitet aus dem Spielerpool (generator.js, Niveau 5,
//            200 Kader): 90-%-Punkt 0,62, 10-%-Punkt 0,36 – gerundet 0,62 / 0,36.
//   k      – Streuung der Bewertung je Anspielstation bei voller Schwäche (Standardabweichung in Punkten der Passwertung). Spielwert.
// Wirkt nur bei der KI, nur bei flachen Pässen (keine Flanken/hohen Bälle), nicht bei Ecken/Zonen-Pässen und nicht bei vorgegebenem Ziel (Doppelpass, Steilpass mit targetId).
// An seit 2026-12-08 (Nutzerentscheid, k = 1,2): viel/wenig Übersicht treffen die beste Station 5–12 Punkte verschieden oft
// (vorher 0–3); Tore und Passquote im Rauschen (qa-fis, 550 Spiele je Format). Aus: Spiel wie vorher (keine Zufallszahlen).
import { clamp } from '../core/math.js';

export const PASS_READ = { on: true, hi: 0.62, lo: 0.36, k: 1.2 };

export const readWeak = (p) => clamp((PASS_READ.hi - (p.attrs?.vision ?? 0.5)) / (PASS_READ.hi - PASS_READ.lo), 0, 1);
