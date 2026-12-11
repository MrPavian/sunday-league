// Mentale Ermüdung (Folgeauftrag 3, Nutzerauftrag 2026-12-11). Schalter MFAT, aus = wie vorher (bitgleich).
// Gedanke: Über das Spiel lässt die Konzentration nach – unabhängig von der Kraft (die wirkt schon über stamina). Ab dem Anteil from
// der Spielzeit wächst die Ermüdung linear bis zum Abpfiff auf 1. Bezug I5 (ROADMAP): Tore fallen gleichmäßig über das Spiel, der späte
// Anstieg fehlt. Je Teilwert einzeln messen (Spielwerte, nicht gemessen):
//   skill – alle Werte im Duell (skill.js vs: Passen, Technik, Schuss, Zweikampf, Kopfball) sinken um skill · Ermüdung
//   read  – Steilpass: die Abwehr schaltet um read · Ermüdung Sekunden später um (actions.js, m.pass.react)
//   pull  – gegen den Ball: Raum- und Manndecker werden um pull · Ermüdung des Wegs zum Ball gezogen (ai/team.js)
import { clamp } from '../core/math.js';

export const MFAT = { on: false, from: 0.5, skill: 0, read: 0, pull: 0 };

// Ermüdung 0…1: vor from 0, zum Abpfiff 1.
export const lateness = (m) => (MFAT.on && m?.duration ? clamp((m.time / m.duration - MFAT.from) / (1 - MFAT.from), 0, 1) : 0);
export const mfatSkill = (m) => (MFAT.on && MFAT.skill ? MFAT.skill * lateness(m) : 0);
export const mfatRead = (m) => (MFAT.on && MFAT.read ? MFAT.read * lateness(m) : 0);
export const mfatPull = (m) => (MFAT.on && MFAT.pull ? MFAT.pull * lateness(m) : 0);
