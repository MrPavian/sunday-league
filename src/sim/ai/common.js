// KI, gemeinsame Werte: Schwierigkeitsgrad, Grenzen für Flügel und Strafraum, Abseitsabstand, Torwartzone.
// Aus sim/ai.js verschoben (FIS 2.0 Schritt 3, docs/FIS-2.0-01-ARCHITEKTUR.md 2.1), Code unverändert.
import { cap1 } from '../skill.js';
import { clamp } from '../../core/math.js';

// „Stürmer lässt sich fallen": wie weit die Spitze entgegenkommt (0 … 1). Gleitend statt einer harten
// Schwelle – die Umsetzung sinkt mit der Kraft (fwdDrop 0,51 → 0,48 nach wenigen Minuten). Kombinieren
// (fwdDrop ≈ 0,2) bleibt bei ≈ 0, der Befehl (≈ 0,5) bei 1.
export const dropK = (st) => clamp((st.fwdDrop - 0.2) / 0.25, 0, 1);
// Ab hier gilt man als „außen" (Anteil der halben Breite); die Zählung der Angriffsseiten
// (matchlog.js, laneOf) nimmt 0,33.
export const WIDE_LANE = 0.4;
// So weit gehen die Außen im Ballbesitz raus (Anteil der halben Breite; Stellschraube, gemessen mit wing-audit).
export const STRETCH = 0.8;
// Aus spitzem Winkel (außerhalb des Torraums verlängert) wird nur bis zu dieser Entfernung geschossen (m).
export const ACUTE_SHOT = 12;
// Ab hier (Vielfaches der halben Torbreite von der Mitte) gilt der Winkel als spitz.
export const ACUTE_Z = 3;
// Ab hier (Anteil der halben Länge in der gegnerischen Hälfte) laufen Spitze und ballferner Außen in den Strafraum, wenn der Ball außen ist.
export const BOX_RUN_FROM = 0.2;
export const LURK_GAP = 8; // m Platz hinter der gegnerischen Abwehr, ab dem der Stürmer vorne lauert
export const CAUGHT_TIME = 0.7; // s: so lange ist nach dem Ballverlust raus, wer vor dem Ball stand

// Schwierigkeitsgrad: Nur der Gegner des Menschen spielt klüger oder nachsichtiger –
// schneller entscheiden, entschlossener in den Zweikampf, öfter der kluge Pass.
// Werte der Spieler bleiben unangetastet.
const SKILL = { easy: 0.7, normal: 1, hard: 1.25 };
// Reaktionszeit des Torwarts: Stärke, dazu der Schwierigkeitsgrad beim Gegner-Keeper.
export const keeperReaction = (m, p) => (0.14 + (1 - cap1(p.attrs.keeping)) * 0.14) * (aiSkill(m, p) < 1 ? 1.35 : aiSkill(m, p) > 1 ? 0.85 : 1);
export const aiSkill = (m, p) => (m.humanTeam !== null && p.team !== m.humanTeam ? SKILL[m.difficulty] ?? 1 : 1);

// Abseits: so weit bleiben Stürmer vor der letzten Linie (Meter).
export const OFFSIDE_MARGIN = 0.8;

// Hält der Torwart den Ball, bleiben Gegner so weit weg (wie beim Abstoß).
export const keeperZone = (pitch) => Math.min(9, pitch.halfLength * 0.45);
