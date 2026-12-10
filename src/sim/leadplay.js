// Spielverhalten bei Führung (FIS 2.0 Folgeauftrag 3, Nutzerauftrag 2026-12-10). Schalter LEAD, aus = wie vorher (bitgleich).
// Ausgangslage (docs/BALANCING-QA-23-I4I5-SPIELVERLAUF.md, I4): Führungen sind im Spiel zu sicher – Halbzeitführung gewinnt 80 %,
// echt 69–74 %. Bisher spielt der Führende nicht anders als sonst (nur Nervosität, mentality.js, und die Trainerkarte ENDGAME).
// Lage: Vorsprung 1 bis max Tore ab from · Spielzeit (from = MENTAL.pressFrom 0,75, dieselbe Schwelle wie der Ergebnisdruck).
// Teilschalter, je einzeln messen; beide wirken nur, wo der Trainer in dieser Gruppe nichts angeordnet hat (plan.js ORDER_EFFECTS):
//   deep   – Rückzug: wie „Pressing tief“ und „kompakt“. Belegt ist, dass Führende weniger Ballbesitz haben und tiefer stehen
//            (Lago-Peñas & Dellal 2010, J Hum Kinet 25: 93–100; Überblick Lago-Peñas 2012, PMC3588697) – Stärke der Wirkung: Spielwerte.
//            Nachgeschärft (Nutzer 2026-12-10, „Nachschärfen“: tief + kompakt allein änderte Ballbesitz und Ausgang nicht):
//            rest – zusätzlich wie „Absicherung gegen Konter“ (zwei Verteidiger bleiben hinten, weniger Aufrücken);
//            direct – mit Ball wie „Aufbau direkt“ (lang und schnell nach vorn statt Ballbesitz). Spielwerte.
//   manage – Verwalten: wie „Ball halten“ und „ruhig“; dazu lässt sich, wer einwirft, und der Torwart mit dem Ball hold s länger Zeit
//            (ai/decide.js, ai/keeper.js; die Uhr läuft dabei, in der Standardpause steht sie). Spielwerte.
import { MENTAL } from './mentality.js';
import { ORDER_EFFECTS } from './plan.js';

export const LEAD = { on: false, from: MENTAL.pressFrom, max: 2, deep: true, rest: false, direct: false, manage: true, hold: 2 };

// Führt team gerade knapp in der Schlussphase?
export function leading(m, team) {
  if (!LEAD.on || !m.score || !m.duration) return false;
  const d = m.score[team] - m.score[1 - team];
  return d >= 1 && d <= LEAD.max && (m.extra || m.time >= LEAD.from * m.duration);
}

// Zielwerte (plan.js planMods) für den Führenden; orders = Befehle des Trainers (oder null).
export function leadTarget(target, orders) {
  // In der festen Reihenfolge der Befehlsgruppen (wie planMods), jeweils auf das Ergebnis der vorigen.
  const deep = LEAD.deep;
  const add = [
    ...(LEAD.manage ? [['build', 'halten']] : deep && LEAD.direct ? [['build', 'direkt']] : []),
    ...(deep ? [['press', 'tief']] : []),
    ...(deep && LEAD.rest ? [['guard', 'konter']] : []),
    ...(deep ? [['shape', 'kompakt']] : []),
    ...(LEAD.manage ? [['tempo', 'ruhig']] : []),
  ];
  for (const [group, value] of add) if (orders?.[group] == null) target = { ...target, ...ORDER_EFFECTS[group][value](target) };
  return target;
}

// Zusätzliche Haltezeit (s) beim Einwurf und für den Torwart mit dem Ball.
export const leadHold = (m, team) => (LEAD.on && LEAD.manage && leading(m, team) ? LEAD.hold : 0);
