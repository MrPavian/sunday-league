// Beste Szenen des Spiels für die Zusammenfassung nach dem Abpfiff (ROADMAP 65): welche Szenen aufgehoben werden und in welcher
// Reihenfolge sie laufen. Je Szene bleibt ein Schnappschuss des Spiels im Speicher (replay.js; gemessen 2026-12-25 am Spielende:
// Parkplatz und Großfeld je rund 0,2 MB) – deshalb die Obergrenzen. Kennt kein three.js und keine Oberfläche.
import { STEP } from './replay.js';

// Alles Spielwerte. max – so viele Szenen insgesamt, Tore gehen vor; chances – davon höchstens so viele große Chancen ohne Tor (die
// mit dem höchsten xG); after/chanceAfter – so lange läuft eine Szene nach dem Tor bzw. nach dem Schuss weiter (Sekunden); near –
// liegen zwei Szenen enger beieinander, zeigt eine schon beide; min – kürzer lohnt sich eine Szene nicht (Eingriff kurz davor);
// every – Abstand der Schnappschüsse, wenn nur für diese Szenen mitgeschrieben wird (selten: jede Kopie kostet Rechenzeit).
export const BEST = { max: 10, chances: 3, after: 1.6, chanceAfter: 2.2, near: 5.5, min: 0.5, every: 10 };

const steps = (s) => Math.round(s / STEP);

// Szene: { n: Schritt des Tors bzw. Schusses, from: Schnappschuss davor, goal: Tor oder Chance, xg (nur Chancen), … }.
export function createBestScenes() {
  let goals = [];
  let chances = [];
  return {
    add(s) {
      if (s.n - s.from.n < steps(BEST.min)) return;
      s.to = s.n + steps(s.goal ? BEST.after : BEST.chanceAfter);
      if (s.goal) {
        chances = chances.filter((c) => s.n - c.n > steps(BEST.near)); // Chance direkt vor dem Tor: ist in dessen Szene zu sehen
        goals = [...goals, s].slice(0, BEST.max);
      } else {
        const last = chances.at(-1);
        if (last && s.n - last.n <= steps(BEST.near)) {
          if (last.xg >= s.xg) return;
          chances = chances.slice(0, -1);
        }
        chances = [...chances, s];
        if (chances.length > BEST.chances) {
          const worst = chances.reduce((a, b) => (b.xg < a.xg ? b : a));
          chances = chances.filter((c) => c !== worst);
        }
      }
      chances = chances.slice(0, Math.max(0, BEST.max - goals.length));
    },
    // Eingriff des Trainers: Danach läuft das echte Spiel anders als die Kopie – die Szene endet spätestens an Schritt n.
    cut(n) {
      for (const s of [...goals, ...chances]) s.to = Math.min(s.to, n);
    },
    // Tore zuerst, dann die Chancen, jeweils in der Reihenfolge des Spiels.
    list: () => [...goals, ...chances],
  };
}
