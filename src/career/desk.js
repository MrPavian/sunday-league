// Der Schreibtisch des Präsidenten (ROADMAP 84, Nutzerwunsch 2026-12-30): mehr zu tun als Geld und Trainerwahl.
//   a  Jede Woche landen ein bis drei Anliegen auf dem Tisch (deskmatters.js). Die Abende reichen nicht für alles; was liegen bleibt,
//      hat Folgen.
//   b  Haushaltsplan vor der Saison (clubbudget.js)     c  Gespräch mit dem Trainer (coachtalk.js)
//   d  Mitgliederversammlung (assembly.js)              e  Spieltag auf der Tribüne (stand.js)
// Dazu feste Runden mit Trainerstab, Spielersuche, Stadt, Sponsoren und Polizei (councils.js, ROADMAP 86).
// Wie viele Abende: Vorsitzende geben 40,4 Stunden im Monat an (Quelle in deskmatters.js), also gut neun je Woche; zwei Abende zu gut
// vier Stunden (hergeleitet). Alle anderen Zahlen sind Spielwerte.
//
// Zustand: c.desk = { season, round, spent, items: [{ id, ctx, choice, text }], seen: { id: Woche }, growth: { youth, team }, last: [Texte] }
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { officeOf } from './assembly.js';
import { consequences, snapshot } from './consequences.js';
import { board, weight } from './pressure.js';
import { MATTERS, price, rest } from './deskmatters.js';
import { book } from './finances.js';
import { isPresident } from './personal.js';
import { hasGround, platz } from './platz.js';

export const DESK = {
  on: true,
  matters: true, // a
  budget: true, // b
  talk: true, // c
  assembly: true, // d
  stand: true, // e
  sponsor: false, // ein Sponsor als Gast auf der Tribüne (stand.js), braucht stand
  council: true, // feste Runden (councils.js, ROADMAP 86 a, b)
  safety: true, // Sicherheitsrunde vor großen Heimspielen (86 c), braucht council
  plan: true, // Zukunftsplan über drei oder fünf Jahre (futureplan.js, 86 d)
  experts: true, // Beraterteam (experts.js, 86 e)
  evenings: 2,
  count: [0.15, 0.6], // Wurf unter 0,15: ein Anliegen, unter 0,6: zwei, sonst drei
  pause: 5, // so viele Wochen kommt dasselbe Anliegen nicht wieder (yearly: einmal je Saison)
};

const hash = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ (p | 0), 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x5bd1e995);
export const deskRng = (c, salt) => createRng(hash(c.seed ?? 0, c.season ?? 1, c.round ?? 0, salt));
export const deskOn = (c, part) => DESK.on && DESK[part] && isPresident(c);

export function desk(c) {
  return (c.desk ??= { season: c.season, round: c.round, spent: 0, items: [], seen: {}, growth: { youth: 0, team: 0 }, last: [] });
}
// Faktor auf die Entwicklung der Spieler (youth: Jugend, team: Erste); Haushalt, Ämter und die Entscheidungen am Schreibtisch.
export const growthOf = (c, key) => (DESK.on && isPresident(c) ? 1 + (c.desk?.growth?.[key] ?? 0) : 1);

export const eveningsLeft = (c) => Math.max(0, DESK.evenings + (officeOf(c, 'vize')?.kind === 'organisator' ? 1 : 0) - desk(c).spent);
export const spendEvening = (c) => desk(c).spent++;

const fits = (c, m) => (c.level ?? 1) >= (m.from ?? 1) && (c.level ?? 1) <= (m.to ?? 12);
const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 09:30' });

// Woche beginnt: Liegengebliebenes abrechnen, neue Anliegen ziehen.
function roll(c) {
  const d = desk(c);
  d.last = [];
  const rng = deskRng(c, 11);
  const lucky = officeOf(c, 'vize')?.kind === 'kennt';
  for (const it of d.items) {
    if (it.choice !== null || !MATTERS[it.id]) continue;
    // Wer jeden kennt, regelt manches nebenbei (Vizeamt, assembly.js).
    const text = lucky && rng.chance(0.6)
      ? tr(`${officeOf(c, 'vize').name} hat sich nebenbei gekümmert: „${MATTERS[it.id].title}“ ist erledigt.`, `${officeOf(c, 'vize').name} took care of it on the side: "${MATTERS[it.id].title}" is settled.`)
      : `${tr('Liegen geblieben', 'Left undone')}: ${MATTERS[it.id].ignore(c, it.ctx, rng)}`;
    d.last.push(text);
    say(c, text);
  }
  const now = (c.season ?? 1) * 100 + (c.round ?? 0);
  const x = rng.next();
  const n = x < DESK.count[0] ? 1 : x < DESK.count[1] ? 2 : 3;
  const pool = Object.entries(MATTERS)
    .filter(([id, m]) => fits(c, m) && !(now - (d.seen[id] ?? -999) < DESK.pause))
    .map(([id, m]) => ({ id, m, ctx: m.needs(c, rng) }))
    .filter((e) => e.ctx);
  d.items = [];
  while (d.items.length < n && pool.length) {
    // Dieselbe Ecke des Vereins nicht zweimal in einer Woche.
    const open = pool.filter((e) => !d.items.some((it) => MATTERS[it.id].area === e.m.area));
    if (!open.length) break;
    let r = rng.next() * open.reduce((s, e) => s + (e.m.weight ?? 1), 0);
    const e = open.find((o) => (r -= o.m.weight ?? 1) < 0) ?? open[0];
    pool.splice(pool.indexOf(e), 1);
    d.seen[e.id] = e.m.yearly ? ((c.season ?? 1) + 1) * 100 - DESK.pause : now;
    d.items.push({ id: e.id, ctx: e.ctx, choice: null, text: null });
  }
}

export const openItems = (c) => (deskOn(c, 'matters') ? desk(c).items.filter((it) => it.choice === null) : []);
export const optionsOf = (c, it) => MATTERS[it.id].options.map((o, i) => ({ i, label: o.label, cost: o.cost ? price(c, o.cost) : 0, lasts: o.lasts ?? 0, off: (o.if && !o.if(c)) || (o.cost ? c.cash < price(c, o.cost) : false) }));

// Ein Anliegen erledigen: kostet einen Abend und vielleicht Geld. Liefert den Ergebnistext oder null.
// free: Jemand aus dem Beraterteam übernimmt (experts.js), der Abend bleibt frei.
export function settle(c, i, choice, { free = false } = {}) {
  const it = desk(c).items[i];
  const o = it && MATTERS[it.id].options[choice];
  if (!o || it.choice !== null || (!free && !eveningsLeft(c)) || optionsOf(c, it)[choice].off) return null;
  const before = snapshot(c);
  const was = marks(c);
  if (!free) spendEvening(c);
  it.choice = choice;
  if (o.cost) book(c, MATTERS[it.id].title, -price(c, o.cost));
  if (o.lasts) rest(c, it.id, o.lasts);
  it.text = o.run(c, it.ctx, deskRng(c, 100 + i * 7 + choice));
  it.effects = [...consequences(c, before), ...effects(c, was)];
  return it.text;
}
// Folgen, die nur den Präsidenten angehen: Rückhalt, Laune des Trainers, Zustand des Platzes, Entwicklung von Jugend und Mannschaft.
export const marks = (c) => ({ trust: weight(c) ? board(c).trust : null, joy: c.hired?.happy ?? null, youth: desk(c).growth.youth, team: desk(c).growth.team, pitch: hasGround(c) ? platz(c).cond : null });
export function effects(c, was) {
  const now = marks(c);
  const out = [];
  const mark = (key, min, up, down) => {
    if (was[key] === null || now[key] === null || Math.abs(now[key] - was[key]) < min) return;
    out.push({ text: now[key] > was[key] ? up : down, good: now[key] > was[key] });
  };
  mark('trust', 1, tr('Rückhalt ↑', 'Backing ↑'), tr('Rückhalt ↓', 'Backing ↓'));
  mark('joy', 1, tr('Trainer zufriedener', 'Manager happier'), tr('Trainer verstimmt', 'Manager unhappy'));
  mark('pitch', 0.01, tr('Platz besser', 'Pitch better'), tr('Platz schlechter', 'Pitch worse'));
  mark('youth', 1e-6, tr('Jugend lernt schneller', 'Youth learns faster'), tr('Jugend lernt langsamer', 'Youth learns slower'));
  mark('team', 1e-6, tr('Mannschaft lernt schneller', 'Team learns faster'), tr('Mannschaft lernt langsamer', 'Team learns slower'));
  return out;
}

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
export function startWeek(c) {
  if (!deskOn(c, 'matters')) return;
  const d = desk(c);
  if (d.season !== c.season) d.items = []; // über den Sommer erledigt sich manches
  Object.assign(d, { season: c.season, round: c.round, spent: 0 });
  roll(c);
}
export function nextSeason(c) {
  if (c.desk) c.desk.growth = { youth: 0, team: 0 }; // die Spieler sind entwickelt (career.js), das Konto beginnt neu
}
