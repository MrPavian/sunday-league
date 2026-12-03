// Gemeinsame Sicht für die KI (FIS 2.0 Schritt 3, docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 3): Formeln, die vorher an mehreren
// Stellen nachgebaut waren, stehen hier einmal. Jede Aufrufstelle behält ihre bisherigen Werte (Radius, Filter) – das Spiel ist
// bitgleich wie vorher. Eine Vereinheitlichung der Werte kommt später als eigener, gemessener Schritt.
//   baseSpeed – Grundtempo aus Pace (Vorhersagen in ai/support.js: Ball erreichen, Abbremsen)
//   topSpeed  – dazu die Eigenschaft „schnell“ (Bewegung in actions.js, Laufduell beim Steilpass in ai/decide.js)
//   opponentNear – steht ein Gegner näher als r? field: ohne Torwart, normal: nur Spieler im Zustand „normal“.
//     Radien heute: 1,8 m (Passwahl, actions.js), 2 m (Annahme, actions.js), 2,2 / 2,5 m (Flanke, ai/decide.js), Torwartzone
//     · 0,6 (Abwurf, ai/keeper.js). Der Druckwert für Streuung und Analytics bleibt profiles.js pressureOn.
import { dist2d } from '../core/math.js';
import { hasTrait } from '../data/traits.js';

export const baseSpeed = (p) => 4.6 + 2.6 * p.attrs.pace;
export const topSpeed = (p) => 4.6 + 2.6 * p.attrs.pace + (hasTrait(p, 'schnell') ? 0.6 : 0);
export const opponentNear = (m, p, r, { field = false, normal = false } = {}) =>
  m.players.some((o) => o.team !== p.team && (!field || o.role !== 'gk') && (!normal || o.state === 'normal') && dist2d(o.pos, p.pos) < r);
