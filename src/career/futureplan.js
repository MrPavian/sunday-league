// Zukunftsplan (ROADMAP 86 d, Nutzerwunsch 2026-12-30): In der Mitgliederversammlung (assembly.js) beschließt der Verein ein Leitbild für
// drei oder fünf Jahre. Jede Saison ist eine Etappe mit einem prüfbaren Ziel; das Leitbild setzt den Schwerpunkt der Vereinsarbeit, und
// am Ende wird abgerechnet.
//
// QUELLE für die Bausteine: DFB, „Vereinsfußball 2024: Ein Leitbild ist nötig“ (Leitbild, Vereinsphilosophie, Strukturen,
// Sportstättenplanung). Laufzeiten, Schwellen und Wirkungen sind Spielwerte.
//
// Zustand: c.plan = { id, since, years, base, steps: [true|false je abgeschlossene Saison], over?: true|false } | null
import { tr } from '../core/i18n.js';
import { targetPos } from './board.js';
import { humanClub } from './career.js';
import { clubLife } from './clublife.js';
import { deskOn } from './desk.js';
import { backing, earn, grow, neighbors, supporters } from './deskmatters.js';
import { adjustMood } from './events.js';
import { platz } from './platz.js';
import { chronicle } from './sagas.js';
import { adjustRel } from './sponsors.js';
import { word } from './standing.js';

export const PLAN = {
  years: [3, 5],
  share: 0.6, // so viele Etappen müssen gelingen
  step: { ok: 4, miss: -3 }, // Rückhalt je Etappe
  won: { trust: 12, fans: 2, mood: 0.06 },
  lost: { trust: -8 },
  vote: 6, // Prozentpunkte in der Versammlung nach einer geschafften (oder verfehlten) Etappe
};
const built = (c) => Object.keys(c.facilities?.built ?? {}).length;

// focus = Wirkung auf die Entwicklung über eine Saison   goal = Etappenziel in Worten   base = Merker zu Saisonbeginn
// kept = geschafft? (nach dem Saisonwechsel, s = Saisonbilanz)   bonus = zusätzlich bei geschaffter Etappe
export const VISIONS = {
  jugend: {
    name: tr('Mit eigenen Leuten', 'With our own people'), note: tr('Jugend lernt schneller, die Erste etwas langsamer', 'Youth learns faster, the first team a little slower'), focus: { youth: 0.07, team: -0.03 },
    goal: () => tr('jede Saison ein eigenes Talent in der Ersten', 'one of our own talents in the first team every season'),
    base: (c) => [...(c.youth?.prospects ?? [])], kept: (c, b) => b.some((i) => humanClub(c).squad.includes(i)),
  },
  aufstieg: {
    name: tr('Nach oben', 'Onwards and upwards'), note: tr('Die Erste lernt schneller, die Jugend langsamer', 'The first team learns faster, youth slower'), focus: { team: 0.05, youth: -0.04 },
    goal: (c) => tr(`jede Saison mindestens Platz ${targetPos(c, 'obere')}`, `finish in the top ${targetPos(c, 'obere')} every season`),
    base: (c) => targetPos(c, 'obere'), kept: (c, b, s) => s?.promoted === true || (s?.pos ?? 99) <= b,
  },
  dorf: {
    name: tr('Ein Verein für alle', 'A club for everyone'), note: tr('Geschaffte Etappen bringen Mitglieder im Förderverein', 'Completed stages bring new supporters'), focus: {},
    goal: () => tr('jede Saison ein gutes Verhältnis zu den Nachbarn', 'good relations with the neighbours every season'),
    base: () => 1, kept: (c, b) => clubLife(c).neighbors >= b, bonus: (c) => (supporters(c, 2), adjustMood(c, 0.03)),
  },
  kasse: {
    name: tr('Solide Kasse', 'Sound finances'), note: tr('Geschaffte Etappen gefallen den Sponsoren', 'Completed stages please the sponsors'), focus: { team: -0.02 },
    goal: () => tr('jede Saison mehr in der Kasse als zu Beginn', 'more in the kitty than at the start, every season'),
    base: (c) => c.cash, kept: (c, b) => c.cash > b, bonus: (c) => c.sponsors.forEach((s) => adjustRel(s, 8)),
  },
  gelaende: {
    name: tr('Ein Gelände mit Zukunft', 'A ground with a future'), note: tr('Geschaffte Etappen bringen einen Zuschuss', 'Completed stages bring a grant'), focus: {},
    goal: () => tr('jede Saison wird etwas gebaut', 'build something every season'),
    base: built, kept: (c, b) => built(c) > b, bonus: (c) => (earn(c, tr('Zuschuss für die Sportstätte', 'Grant for the sports ground'), 'sportstaette'), (platz(c).cond = Math.min(1, platz(c).cond + 0.05))),
  },
};

// Laufender Plan (null: keiner, abgelaufen oder als Trainer unterwegs).
export const planOf = (c) => (deskOn(c, 'plan') && c.plan && c.plan.over === undefined && VISIONS[c.plan.id] ? c.plan : null);
export const planYear = (c) => (planOf(c) ? c.season - c.plan.since + 1 : 0);
export const planNeed = (years) => Math.ceil(years * PLAN.share);
export function startPlan(c, id, years) {
  if (!deskOn(c, 'plan') || planOf(c) || !VISIONS[id] || !PLAN.years.includes(years)) return null;
  c.plan = { id, since: c.season, years, base: VISIONS[id].base(c), steps: [] };
  chronicle(c, tr(`Zukunftsplan beschlossen: „${VISIONS[id].name}“, ${years} Jahre.`, `Plan for the future agreed: "${VISIONS[id].name}", ${years} years.`), 'plan');
  return tr(`Zukunftsplan: „${VISIONS[id].name}“ für ${years} Jahre. Es werden ${planNeed(years)} von ${years} Etappen gebraucht.`, `Plan for the future: "${VISIONS[id].name}" for ${years} years. ${planNeed(years)} of ${years} stages are needed.`);
}
// Wie die letzte Etappe die Stimmung in der Versammlung verändert.
export const planVote = (c) => {
  const last = deskOn(c, 'plan') && c.plan?.since + c.plan?.steps.length === c.season ? c.plan.steps.at(-1) : undefined;
  return last === undefined ? 0 : last ? PLAN.vote : -PLAN.vote;
};

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
export function finishRound(c) {
  const p = planOf(c);
  if (!p) return;
  const n = Math.max(1, c.fixtures?.length ?? 1);
  for (const [key, v] of Object.entries(VISIONS[p.id].focus)) grow(c, key, v / n);
}
export function nextSeason(c, summary) {
  const p = planOf(c);
  if (!p) return;
  const v = VISIONS[p.id];
  const ok = !!v.kept(c, p.base, summary);
  p.steps.push(ok);
  word(c, ok);
  backing(c, ok ? PLAN.step.ok : PLAN.step.miss);
  if (ok) v.bonus?.(c);
  p.base = v.base(c);
  const news = (text) => c.week?.chat?.push({ from: null, text, time: 'Mo 10:00' });
  const done = p.steps.filter(Boolean).length;
  if (p.steps.length < p.years) {
    news(ok ? tr(`Zukunftsplan „${v.name}“: Etappe ${p.steps.length} geschafft.`, `Plan "${v.name}": stage ${p.steps.length} completed.`) : tr(`Zukunftsplan „${v.name}“: Etappe ${p.steps.length} verfehlt.`, `Plan "${v.name}": stage ${p.steps.length} missed.`));
    return;
  }
  p.over = done >= planNeed(p.years);
  backing(c, p.over ? PLAN.won.trust : PLAN.lost.trust);
  if (p.over) {
    supporters(c, PLAN.won.fans);
    neighbors(c, 1);
    adjustMood(c, PLAN.won.mood);
  }
  const text = p.over ? tr(`Der Zukunftsplan „${v.name}“ ist aufgegangen: ${done} von ${p.years} Etappen. Das steht jetzt auf einer Tafel im Vereinsheim.`, `The plan "${v.name}" has worked out: ${done} of ${p.years} stages. It is now on a plaque in the clubhouse.`)
    : tr(`Der Zukunftsplan „${v.name}“ ist gescheitert: ${done} von ${p.years} Etappen. Die Mappe liegt jetzt im Schrank mit den Wimpeln.`, `The plan "${v.name}" has failed: ${done} of ${p.years} stages. The folder is now in the cupboard with the pennants.`);
  news(text);
  chronicle(c, text, 'plan_ende');
}
