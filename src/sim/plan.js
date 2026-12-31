// Spielplan: Der Spielstil aus dem Vereinsheim ist die Grundlage, die Befehle des
// Trainers (m.orders) verschieben ihn. Die Engine liest alles über styleOf() –
// eine Stelle, an der Plan, Befehle und Umsetzungsqualität zusammenlaufen.
// Ohne Befehle liefert styleOf() exakt die Werte des Spielstils (Golden-Test).
//
// Ebene 1 – Entscheidung: welcher Befehl (m.orders).
// Ebene 2 – Ausführung: wie gut die Mannschaft ihn umsetzt (execution, adherence).
// Ebene 3 – Chaos: bleibt in der Engine (Streuung, Zweikämpfe, Torwart).
import { clamp } from '../core/math.js';
import { hasTrait } from '../data/traits.js';
import { isBad, isGood } from './bonds.js';
import { formationSpot } from './formation.js';
import { applyPositionMalus } from './position.js';
import { LEAD, leadTarget, leading } from './leadplay.js';
import { philBase, TEMPO_ORDER, TEMPO_UP } from './philosophy.js';
import { drilled } from './drilled.js';
import { TASKS, tasksFit } from './tasks.js';
import { nineFits } from './falsenine.js';
import { STYLES, styleOn, systemFormation, systemsFor } from './tactics.js';

// Neue Stellgrößen, die nur Befehle setzen. Neutral = Verhalten wie bisher.
//   focus     – Angriffsseite: -1 links … +1 rechts (in Spielrichtung), 0 frei
//   channel   – 'wide' | 'centre' | null: Angriffe über außen oder durchs Zentrum
//   through   – Lust auf den Pass in die Tiefe (0 … 1)
//   risk      – Passrisiko: -1 sicher … +1 aggressiv
//   tempo     – Entscheidungstempo: <1 ruhig, >1 schnell
//   pressZone – wo das Pressing auslöst: 'high' (überall, zwei Mann drauf) | 'mid' (erst ab der Mittellinie) | null
//   funnel    – gegen den Ball: 'wide' (nach außen lenken) | 'centre' (Zentrum zumachen) | null
//   rest      – Restverteidigung: so viele Abwehrspieler bleiben bei Ballbesitz hinten
//   cover     – Seite absichern: -1 links … +1 rechts (Block verschiebt, Außenverteidiger bleibt)
//   defWidth  – Breite des Blocks gegen den Ball (0.78 = wie bisher)
//   fwdDrop   – Stürmer lässt sich fallen (0 … 1)
//   combo     – Kombinationsspiel: Doppelpässe, Ablagen, Rückpässe in den Rückraum (1 = wie bisher)
export const NEUTRAL = { focus: 0, channel: null, through: 0, risk: 0, tempo: 1, pressZone: null, funnel: null, rest: 0, cover: 0, defWidth: 0.78, fwdDrop: 0, combo: 1 };

// Vorgaben nur für kleine Plätze (ROADMAP 75 d, docs/TAKTIK-KERN-33-JE-PLATZ.md). Schalter SMALL_ORDERS, aus = es gibt sie nicht (bitgleich).
//   route:bande    – Pässe und Schüsse über die Mauer suchen wie in der Halle (actions.js boardChoice), nur wo der Ball abprallt; in der Halle
//                    spielen alle ohnehin über die Bande. Öfter (schon bei engem direktem Weg) kostete 0,2–0,3 Tore je Spiel.
//   route:distanz  – Draufhalten: shoot m weiter weg schießen, seltener noch einmal abspielen (rate)
//   guard:mann     – Mann gegen Mann auf dem ganzen Platz (manmark.js), einer sichert ab; kostet Kraft wie „Hoch pressen“ (tire)
//   shape:torwart  – der Torwart spielt bei Ballbesitz mit und steht als Anspielstation an der Mittellinie (ai/keeper.js)
// Werte ohne Quelle: Spielwerte.
export const SMALL_ORDERS = { on: true, maxFormat: 5, shoot: 3, rate: 0.85, tire: 1.18, only: ['route:bande', 'route:distanz', 'guard:mann', 'shape:torwart'] };

// Befehlsgruppen – je Gruppe gilt höchstens ein Befehl, Gruppen lassen sich kombinieren.
// Wirkung: Funktion (aktuelle Werte → Änderungen). Echte Stellgrößen, keine Torbonusse.
export const ORDER_EFFECTS = {
  // MIT BALL: Aufbau
  build: {
    halten: (s) => ({ passRate: s.passRate * 1.25, shortPass: s.shortPass + 0.02, forward: s.forward * 0.5, long: 0, risk: -0.7, shoot: s.shoot - 1 }),
    kurz: (s) => ({ shortPass: Math.max(s.shortPass, 0.065), passRate: s.passRate * 1.35, long: s.long * 0.3, cross: s.cross * 0.75 }),
    direkt: (s) => ({ forward: s.forward + 0.04, long: Math.max(s.long, 0.35), shortPass: s.shortPass * 0.5, tempo: 1.15, through: Math.max(s.through, 0.2) }),
  },
  // MIT BALL: Angriffsweg
  route: {
    aussen: (s) => ({ width: Math.max(s.width * 1.2, 1.2), cross: Math.max(s.cross, 0.8), channel: 'wide' }),
    mitte: (s) => ({ width: s.width * 0.85, cross: s.cross * 0.5, channel: 'centre' }),
    tiefe: (s) => ({ through: 0.65, forward: s.forward + 0.02 }),
    kombi: (s) => ({ combo: Math.max(s.combo, 1) * 2.3, shortPass: s.shortPass + 0.01, fwdDrop: Math.max(s.fwdDrop, 0.3) }),
    bande: () => ({ board: true }),
    distanz: (s) => ({ shoot: s.shoot + SMALL_ORDERS.shoot, passRate: s.passRate * SMALL_ORDERS.rate }),
    konter: (s) => ({ fwdHold: s.fwdHold + 0.15, long: Math.max(s.long, 0.45), through: Math.max(s.through, 0.45), line: s.line - 0.06, tempo: 1.15 }),
  },
  // MIT BALL: Angriffsseite
  side: {
    left: () => ({ focus: -1 }),
    right: () => ({ focus: 1 }),
  },
  // GEGEN DEN BALL: Pressinghöhe
  press: {
    hoch: (s) => ({ press: true, pressZone: 'high', line: Math.max(s.line + 0.06, 0.1), tire: Math.max(s.tire * 1.1, 1.18) }),
    mittel: (s) => ({ press: true, pressZone: 'mid', line: 0.05, tire: Math.max(s.tire, 1.08) }),
    tief: (s) => ({ press: false, pressZone: null, line: Math.min(s.line - 0.08, -0.1), compact: s.compact * 0.88, tire: s.tire * 0.92 }),
  },
  // GEGEN DEN BALL: Ausrichtung
  guard: {
    aussen: () => ({ funnel: 'wide' }),
    zentrum: (s) => ({ funnel: 'centre', defWidth: 0.4, compact: s.compact * 0.95 }),
    konter: (s) => ({ rest: 2, push: s.push * 0.6 }),
    mann: (s) => ({ man: true, tire: Math.max(s.tire * 1.1, SMALL_ORDERS.tire) }),
  },
  // GEGEN DEN BALL: eine Seite absichern
  cover: {
    left: () => ({ cover: -1 }),
    right: () => ({ cover: 1 }),
  },
  // FORM
  shape: {
    aufruecken: (s) => ({ push: s.push + 0.08, line: s.line + 0.04 }),
    kompakt: (s) => ({ compact: s.compact * 0.75, defWidth: 0.62, push: s.push - 0.03 }),
    stuermer_fallen: () => ({ fwdDrop: 0.7, fwdHold: 0 }),
    torwart: () => ({ gkJoin: true }),
  },
  // Tempo: Bedenkzeit, wie oft abgespielt wird – und Kraft (ruhig spart, schnell kostet).
  tempo: {
    ruhig: (s) => ({ tempo: 0.7, passRate: TEMPO_ORDER.on && TEMPO_ORDER.keepRate ? s.passRate : s.passRate * 0.7, tire: s.tire * 0.8 }), // TEMPO_ORDER (philosophy.js)
    schnell: (s) => ({ tempo: 1.35, passRate: s.passRate * 1.3, tire: s.tire * 1.12,
      ...(TEMPO_UP.on ? { through: Math.max(s.through, 0.25) } : {}) }), // TEMPO_UP (philosophy.js)
  },
  risk: {
    sicher: () => ({ risk: -1 }),
    aggressiv: (s) => ({ risk: 1, shoot: s.shoot + 0.8, push: s.push + 0.03, through: Math.max(s.through, 0.2) }),
  },
  // Einzelaufgaben und Standards (tasks.js)
  watch: { star: () => ({ watch: true }) },
  corner: { near: () => ({ corner: 'near' }), far: () => ({ corner: 'far' }), short: () => ({ corner: 'short' }) },
};
export const ORDER_GROUPS = Object.keys(ORDER_EFFECTS);

export const ordersOf = (m, team) => m.orders?.[team] ?? null;
export const orderOf = (m, team, group) => m.orders?.[team]?.[group] ?? null;

// Passt der Befehl zum Format (Spieler je Mannschaft)? „Nach außen lenken“ gibt es erst im 11 gegen 11: Auf kleineren Plätzen lenkte
// keine gemessene Fassung, ohne Tore zu kosten (Master-Test B2); dort übernimmt das „Zentrum zumachen“.
// „Stürmer lässt sich fallen“ gibt es ab 9 gegen 9 (falsenine.js).
export const orderFits = (format, group, value, pitch) => (!TASKS.groups.includes(group) || tasksFit(format)) && nineFits(format, group, value) && !(group === 'guard' && value === 'aussen' && format < 11) && (!SMALL_ORDERS.only.includes(`${group}:${value}`)
  || (SMALL_ORDERS.on && format <= SMALL_ORDERS.maxFormat && (value !== 'bande' || !pitch || (pitch.boundary === 'walls' && !pitch.boardPlay))));

// Befehl setzen oder (value = null) zurücknehmen. Wird fürs Spielprotokoll und die
// Nachanalyse gemerkt (m.decisions).
export function setOrder(m, team, group, value, { by = 'coach' } = {}) {
  if (!ORDER_EFFECTS[group] || (value != null && (!ORDER_EFFECTS[group][value] || !orderFits(m.pitch.format, group, value, m.pitch)))) return false;
  m.orders ??= [{}, {}];
  const before = m.orders[team][group] ?? null;
  if (before === value) return false;
  if (value == null) delete m.orders[team][group];
  else m.orders[team][group] = value;
  if (m.modsCache) m.modsCache[team] = null;
  (m.decisions ??= []).push({ t: m.time, half: m.half, team, group, value, before, by });
  m.events?.push({ type: 'order', team, group, value, by });
  return true;
}

// Spielstil während des Spiels wechseln (Halbzeit, Plan-Blatt).
export function setStyle(m, team, style) {
  if (!STYLES[style]) return;
  style = styleOn(style, m.pitch);
  if (m.plan[team]?.style === style) return;
  const before = m.plan[team]?.style ?? null;
  m.plan[team] = { ...m.plan[team], style };
  if (m.modsCache) m.modsCache[team] = null;
  (m.decisions ??= []).push({ t: m.time, half: m.half, team, group: 'style', value: style, before, by: 'coach' });
}

// System (Formation) während des Spiels wechseln (vom Nutzer gewünscht, 2026-10-22): Jeder Feldspieler bekommt den Platz
// der neuen Formation, der seinem bisherigen am nächsten liegt – bevorzugt einer auf seiner eigenen Position. Die Spieler
// laufen ihre neuen Grundpositionen von selbst an; bis sie dort sind, stimmt die Ordnung nicht (kein zusätzlicher Abzug).
// Nach einem Platzverweis bleiben die Plätze frei, die am schlechtesten passen. Gibt true zurück, wenn umgestellt wurde.
export function setSystem(m, team, system, { by = 'coach' } = {}) {
  const format = m.pitch.format ?? 5;
  if (!systemsFor(format)[system] || m.plan[team]?.system === system) return false;
  const entries = systemFormation(format, system).map((e, i) => ({ ...e, i }));
  const mine = m.players.filter((p) => p.team === team);
  const free = new Set(entries.map((e) => e.i));
  const assign = new Map();
  const keeper = mine.find((p) => p.role === 'gk');
  const gkEntry = entries.find((e) => e.role === 'gk');
  if (keeper && gkEntry) {
    assign.set(keeper, gkEntry);
    free.delete(gkEntry.i);
  }
  const cost = (p, e) => {
    const f = p.formationEntry ?? { x: -0.4, z: 0 };
    return Math.abs(f.x - e.x) * 2 + Math.abs(f.z - e.z) + (e.role === p.position ? 0 : 0.5);
  };
  const outfield = mine.filter((p) => p !== keeper);
  const pairs = [];
  for (const p of outfield) for (const e of entries) if (e.role !== 'gk') pairs.push({ p, e, c: cost(p, e) });
  pairs.sort((a, b) => a.c - b.c || a.e.i - b.e.i);
  for (const { p, e } of pairs) {
    if (assign.has(p) || !free.has(e.i)) continue;
    assign.set(p, e);
    free.delete(e.i);
  }
  for (const [p, e] of assign) {
    const { i, ...entry } = e;
    p.formationEntry = entry;
    if (p.role !== 'gk') p.role = entry.role;
    p.home = formationSpot(m.pitch, entry, team, m.sidesSwapped);
    applyPositionMalus(p);
  }
  const before = m.plan[team]?.system ?? null;
  m.plan[team] = { ...m.plan[team], system };
  (m.decisions ??= []).push({ t: m.time, half: m.half, team, group: 'system', value: system, before, by });
  m.events?.push({ type: 'system', team, value: system, before, by });
  return true;
}

// Ebene 2 – Wie gut setzt dieser Spieler eine Anweisung um? Wer Fußball versteht
// (Technik, Passspiel), frisch ist und auf seiner Position spielt, macht es; der
// Rest nur halb. 0.35 … 1.
export function adherence(m, p) {
  const a = p.attrs;
  let v = 0.35 + 0.3 * ((a.technique + a.passing) / 2) + 0.25 * p.stamina;
  if (p.position && p.role !== p.position && p.role !== 'gk') v -= 0.08; // fremde Position
  if (hasTrait(p, 'ex_profi')) v += 0.12;
  if (hasTrait(p, 'meckerer')) v -= 0.05;
  return clamp(v, 0.35, 1);
}

// Mannschaft: Durchschnitt plus Teamchemie (Kumpels ziehen mit, Streithähne nicht).
export function execution(m, team) {
  const mine = m.players.filter((p) => p.team === team && p.role !== 'gk');
  if (!mine.length) return 0.5;
  let v = mine.reduce((s, p) => s + adherence(m, p), 0) / mine.length;
  const rels = m.teams[team]?.rels;
  if (rels) {
    let chem = 0;
    for (const t of Object.values(rels)) chem += isGood(t) ? 1 : isBad(t) ? -1.5 : 0;
    v += clamp(chem * 0.01, -0.08, 0.06);
  }
  if (mine.some((p) => hasTrait(p, 'anfuehrer'))) v += 0.04;
  return clamp(v, 0.35, 1);
}

const EXEC_REFRESH = 5; // Spielsekunden: so oft wird die Umsetzung neu bewertet (Kraft, Wechsel)

export function planMods(m, team) {
  m.modsCache ??= [null, null];
  const bucket = Math.floor((m.time ?? 0) / EXEC_REFRESH);
  const cached = m.modsCache[team];
  if (cached && (!cached.orders || cached.bucket === bucket)) return cached.mods;
  const base = drilled(m, team, philBase(m.plan?.[team]?.style, { ...NEUTRAL, ...(STYLES[m.plan?.[team]?.style] ?? STYLES.ausgewogen) })); // Spielphilosophie (philosophy.js PHIL), eingespielt oder nicht (drilled.js)
  const orders = ordersOf(m, team);
  // Spielverhalten bei Führung (leadplay.js LEAD): wirkt wie zusätzliche Befehle, darum auch ohne Befehle regelmäßig neu bewerten.
  const lead = leading(m, team);
  if ((!orders || !Object.keys(orders).length) && !lead) {
    m.modsCache[team] = { mods: base, orders: LEAD.on };
    if (LEAD.on) m.modsCache[team].bucket = bucket;
    return base;
  }
  // Feste Reihenfolge der Gruppen (Aufbau → Angriff → … → Risiko), nicht die Klickreihenfolge:
  // Sonst hinge das Ergebnis davon ab, was zuerst gesetzt wurde (z. B. „Ball halten" + „Konter":
  // lange Bälle 0,45 oder 0,14). So gewinnt immer der speziellere Befehl (Tempo, Risiko, Form).
  let target = base;
  for (const group of ORDER_GROUPS) {
    const fx = orders?.[group] != null ? ORDER_EFFECTS[group]?.[orders[group]] : null;
    if (fx) target = { ...target, ...fx(target) };
  }
  if (lead) target = leadTarget(target, orders);
  // Umsetzung: Zahlen wandern nur so weit Richtung Befehl, wie die Mannschaft es kann.
  // Schalter (Pressing an/aus, Kanal, Lenken) gelten ganz – ob gut, zeigt dann der Platz.
  const k = execution(m, team);
  const mods = { ...target, exec: k };
  for (const key of Object.keys(target)) {
    if (typeof target[key] === 'number' && typeof base[key] === 'number' && key !== 'rest') mods[key] = base[key] + (target[key] - base[key]) * k;
  }
  m.modsCache[team] = { mods, orders: true, bucket };
  return mods;
}

// Schlussphase (Gameplay 2.0, Punkt 28): In der letzten Minute geht bei einer Ecke der Torwart mit nach vorn, wenn seine Mannschaft
// mit einem Tor hinten liegt (setpieces.js keeperUp, ai.js keeperIntent). gkUp – Anteil der Spielzeit vor dem Ende. Spielwert.
// Gemessen und verworfen (2026-11-21, je 60 Spiele Rasenplatz und 30 Großfeld): offener spielen bei engem Spielstand und Aufrücken der
// zurückliegenden Mannschaft – Ausgleich nach einem Tor Rückstand 7/25 → 3/25 (Rasenplatz) und 2/16 → 0/16 (Großfeld).
export const LATE = { on: true, gkUp: 0.03 };

// Rückstand der Mannschaft (0, wenn sie nicht hinten liegt).
export const deficit = (m, team) => Math.max(0, (m.score?.[1 - team] ?? 0) - (m.score?.[team] ?? 0));

export const styleOf = planMods;

// Nur zum Anzeigen (Taktiktafel): Zielwerte aus Stil und Befehlen, ohne Umsetzung und ohne den
// Zeit-Cache von planMods anzufassen – die Oberfläche darf den Spielverlauf nicht beeinflussen.
export function planTarget(m, team) {
  let target = philBase(m.plan?.[team]?.style, { ...NEUTRAL, ...(STYLES[m.plan?.[team]?.style] ?? STYLES.ausgewogen) });
  for (const [group, value] of Object.entries(ordersOf(m, team) ?? {})) {
    const fx = ORDER_EFFECTS[group]?.[value];
    if (fx) target = { ...target, ...fx(target) };
  }
  return target;
}

// Engagement nach vorn bei eigenem Ballbesitz: -1 (alle hinter den Ball) … 0 (ausgewogen)
// … +1 (alles nach vorn). Aus den vorhandenen Stellgrößen – Nachrücken, Linie, Risiko,
// Restverteidigung –, gewichtet mit der Umsetzung (planMods). Wer sich vorne reinwirft,
// hat beim Ballverlust weniger Leute hinter dem Ball (ai.js: anchor, Laufwege).
export function commitment(m, team) {
  const st = planMods(m, team);
  const c = (st.push - 0.22) * 6 + st.line * 2 + st.risk * 0.35 - (st.rest ?? 0) * 0.3;
  return clamp(c, -1, 1);
}
