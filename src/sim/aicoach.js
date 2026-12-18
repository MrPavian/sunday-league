// Trainer auf der anderen Seite: Die KI-Vereine sehen dieselben Situationen wie du
// (situations.js) und stellen mit denselben Befehlen um (plan.js) – kein Bonus,
// keine Abkürzung, nur eine eigene Handschrift:
//   Stratege  – reagiert oft und nimmt die naheliegende Lösung
//   Alte Schule – reagiert selten, mag Pressing, Kompaktheit, lange Bälle
//   Großmaul  – will immer mehr: Risiko, Aufrücken, Pressing
//   Kumpeltyp – lässt die Jungs meistens machen
//   Ballbesitz – hält den Ball, geht wenig Risiko
// Eigener Zufall (m.coachRng), damit das Spiel selbst nicht aus dem Takt gerät.
import { createRng } from '../core/rng.js';
import { setOrder } from './plan.js';

export const PERSONAS = {
  stratege: { react: 0.85, like: ['route:kombi'], avoid: [] },
  oldschool: { react: 0.4, like: ['press:hoch', 'shape:kompakt', 'build:direkt', 'press:tief', 'route:konter'], avoid: ['build:kurz', 'build:halten', 'tempo:ruhig'] },
  grossmaul: { react: 0.6, like: ['risk:aggressiv', 'shape:aufruecken', 'press:hoch', 'route:tiefe'], avoid: ['press:tief', 'build:halten'] },
  kumpeltyp: { react: 0.35, like: [], avoid: [] },
  // Ballbesitz (AFS Phase 6): mag, was gemessen den Ballbesitz hebt (build:halten +2,2–3,2, risk:sicher +1,1–2,1 Prozentpunkte
  // auf Rasenplatz und Großfeld, scripts/afs-effects.mjs), meidet lange und schnelle Wege. react wie normal (Spielwert).
  ballbesitz: { react: 0.55, like: ['build:halten', 'risk:sicher'], avoid: ['build:direkt', 'route:konter', 'route:tiefe', 'risk:aggressiv'] },
  normal: { react: 0.55, like: [], avoid: [] },
};
export const DIFFICULTY = { easy: 0.5, normal: 1, hard: 1.35 };
const MAX_CHANGES = 4;

// Aufholjagd (I4, Nutzer 2026-12-17): Liegt die Mannschaft hinten, stellt der KI-Trainer – je nach Persönlichkeit – um. Schalter CHASE,
// aus = wie vorher (bitgleich). Ob: Würfel mit react (wie jede Umstellung); ab wann: at · Spielzeit ± jitter, bei 2+ Toren twoGoals früher;
// was: plan, nur in Gruppen ohne Befehl. Gleicht die Mannschaft aus oder geht vorn, nimmt er die eigenen Befehle zurück. Jede Umstellung
// und Rücknahme zählt wie jede andere Umstellung (MAX_CHANGES je Spiel).
// Dein Team stellt nie von selbst um (aiCoaches). Wie gut die Mannschaft das umsetzt, hängt an Kraft und Können (plan.js execution).
// Richtung belegt: Zurückliegende haben mehr Ballbesitz, Führende stehen tiefer (Lago-Peñas & Dellal 2010, J Hum Kinet 25: 93–100;
// PMC3588697). Ein automatisches Pressing aller Zurückliegenden ab der Pause (comeback.js-Versuch) brachte Halbzeitführung gewinnt
// 72/72/76/72 % (echt 69–74) – aber nicht jeder Trainer reagiert so (Nutzer). Zeitpunkte und Pläne: Spielwerte.
export const CHASE = {
  on: true,
  at: { grossmaul: 0.55, oldschool: 0.65, stratege: 0.65, normal: 0.7, ballbesitz: 0.75, kumpeltyp: 0.8 },
  jitter: 0.05,
  twoGoals: 0.1,
  react: 0, // Zuschlag auf die Reaktionsfreude (react) nur für die Aufholjagd
  // Nachgeschärft (Nutzer 2026-12-17, „Stärkerer Plan“: je Persönlichkeit nur 1–3 Befehle zeigte keine gesicherte Wirkung).
  plan: {
    grossmaul: ['press:hoch', 'shape:aufruecken', 'risk:aggressiv', 'tempo:schnell'],
    oldschool: ['press:hoch', 'shape:aufruecken', 'build:direkt'],
    stratege: ['press:hoch', 'shape:aufruecken', 'risk:aggressiv'],
    normal: ['press:hoch', 'shape:aufruecken', 'risk:aggressiv'],
    ballbesitz: ['press:mittel', 'shape:aufruecken', 'tempo:schnell'],
    kumpeltyp: ['press:mittel', 'shape:aufruecken'],
  },
};

const personaOf = (m, team) => PERSONAS[m.coachPersona?.[team]] ?? PERSONAS.normal;
const coachRng = (m) => (m.coachRng ??= createRng(((m.seed ?? 1) * 2246822519) >>> 0));
const skillOf = (m, team) => (m.humanTeam != null && team !== m.humanTeam ? DIFFICULTY[m.difficulty] ?? 1 : 1);

function stepChase(m, team, budget) {
  const d = m.score[1 - team] - m.score[team];
  const all = (m.chaseState ??= [null, null]);
  let st = all[team];
  if (d < 1) {
    for (const [g, v] of st?.set ?? []) if (budget.changes < MAX_CHANGES && m.orders?.[team]?.[g] === v && setOrder(m, team, g, null, { by: 'ai' })) budget.changes++;
    all[team] = null;
    return;
  }
  const name = PERSONAS[m.coachPersona?.[team]] ? m.coachPersona[team] : 'normal';
  if (!st) st = all[team] = { j: (coachRng(m).next() * 2 - 1) * CHASE.jitter, done: false, set: [] };
  if (st.done || m.time < m.duration * (CHASE.at[name] + st.j - (d >= 2 ? CHASE.twoGoals : 0))) return;
  st.done = true;
  if (!coachRng(m).chance(Math.min(0.95, (personaOf(m, team).react + CHASE.react) * skillOf(m, team)))) return;
  for (const item of CHASE.plan[name]) {
    const [group, value] = item.split(':');
    if (budget.changes >= MAX_CHANGES || m.orders?.[team]?.[group] != null || !setOrder(m, team, group, value, { by: 'ai' })) continue;
    budget.changes++; // gleiches Budget wie jede Umstellung (MAX_CHANGES)
    st.set.push([group, value]);
    m.events.push({ type: 'ai_coach', team, situation: 'CHASE', group, value });
  }
}

// Coacht die KI diese Mannschaft? Nicht, wenn du selbst an der Linie stehst oder spielst.
export const aiCoaches = (m, team) => m.aiCoach !== false && team !== m.humanTeam && !(m.manager && team === m.coachTeam);

export function stepAiCoach(m, team) {
  if (!aiCoaches(m, team) || m.phase !== 'play') return;
  const st = (m.aiCoachState ??= [null, null])[team] ?? (m.aiCoachState[team] = { next: m.duration * 0.15, changes: 0 });
  if (CHASE.on) stepChase(m, team, st);
  if (m.time < st.next || st.changes >= MAX_CHANGES) return;
  st.next = m.time + 2;
  const top = (m.situations?.[team] ?? []).find((s) => s.severity * s.confidence >= 0.3);
  if (!top) return;
  const p = personaOf(m, team);
  const rng = coachRng(m);
  const skill = skillOf(m, team);
  // Überlegt – und nicht gleich wieder.
  st.next = m.time + Math.max(25, m.duration * 0.16);
  if (!rng.chance(Math.min(0.95, p.react * skill))) return;
  const opts = top.options.filter((o) => o.value != null && !p.avoid.includes(`${o.group}:${o.value}`));
  if (!opts.length) return;
  const weights = opts.map((o, i) => (i === 0 ? 2 : 1) + (p.like.includes(`${o.group}:${o.value}`) ? 3 : 0));
  let r = rng.next() * weights.reduce((a, b) => a + b, 0);
  const pick = opts.find((_, i) => (r -= weights[i]) < 0) ?? opts[0];
  if (setOrder(m, team, pick.group, pick.value, { by: 'ai' })) {
    st.changes++;
    m.events.push({ type: 'ai_coach', team, situation: top.type, group: pick.group, value: pick.value });
  }
}

// Halbzeit: Seitenbefehle sind Momentaufnahmen – die KI überlegt neu.
export function aiCoachHalftime(m, team) {
  if (!aiCoaches(m, team)) return;
  const rng = coachRng(m);
  for (const g of ['side', 'cover']) if (m.orders?.[team]?.[g] && rng.chance(0.5)) setOrder(m, team, g, null, { by: 'ai' });
}
