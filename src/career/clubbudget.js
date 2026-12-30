// Haushaltsplan des Präsidenten (ROADMAP 84 b): vor dem ersten Spieltag vier Töpfe auf sparsam, normal oder großzügig stellen. Normal ist
// das Bisherige: kostet nichts extra und ändert nichts. Der Kassenwart rechnet bis zum Saisonende voraus und warnt.
// Danach gilt der Plan; ein Nachtrag je Saison ist möglich, kostet aber Rückhalt bei den Mitgliedern. Alle Zahlen sind Spielwerte,
// Beträge in Trainer-Wochenlöhnen der Liga (deskmatters.js price).
import { tr } from '../core/i18n.js';
import { balanceTill } from './debt.js';
import { deskOn } from './desk.js';
import { backing, ground, grow, happy, price } from './deskmatters.js';
import { adjustMood } from './events.js';
import { book } from './finances.js';

// week: Kosten je Woche bei „großzügig“; „sparsam“ bringt davon save zurück. up/down: Wirkung über die ganze Saison.
export const POTS = {
  trainer: { week: 0.45, up: 0.08, down: -0.08, name: tr('Training', 'Training'), note: tr('Bälle, Geräte, Lehrgänge: wie schnell die Spieler besser werden', 'Balls, gear, courses: how fast players improve') },
  kader: { week: 0.45, up: 0.012, down: -0.012, name: tr('Mannschaft', 'Team'), note: tr('Essen, Fahrten, kleine Prämien: die Stimmung in der Kabine', 'Meals, trips, small bonuses: morale in the dressing room') },
  jugend: { week: 0.4, up: 0.1, down: -0.1, name: tr('Jugend', 'Youth'), note: tr('Betreuer, Turniere, Trikots: die Entwicklung der Talente', 'Helpers, tournaments, shirts: how the talents develop') },
  platz: { week: 0.35, up: 0.014, down: -0.014, name: tr('Gelände', 'Ground'), note: tr('Dünger, Kreide, Reparaturen: der Zustand des Platzes', 'Fertiliser, chalk, repairs: the state of the pitch') },
};
// save: Anteil, den „sparsam“ zurückbringt; share: Anteil am Spielbetrieb in der 2. und 1. Liga; trust: Rückhalt für einen Nachtrag
export const BUDGET = { save: 0.4, share: 0.12, trust: 4 };
export const LEVELS = { '-1': tr('sparsam', 'thrifty'), 0: tr('normal', 'normal'), 1: tr('großzügig', 'generous') };

export const budget = (c) => (c.budget?.season === c.season ? c.budget : null);
export const potsOf = (c) => budget(c)?.pots ?? { trainer: 0, kader: 0, jugend: 0, platz: 0 };
// Offen bis zum ersten Spieltag; danach ein Nachtrag.
export const canPlan = (c) => deskOn(c, 'budget') && (c.round === 0 || (budget(c) && !budget(c).revised));
const potCost = (c, id) => price(c, POTS[id].week, BUDGET.share);
export const weekCost = (c, pots = potsOf(c)) => Object.keys(POTS).reduce((s, id) => s + (pots[id] > 0 ? potCost(c, id) : pots[id] < 0 ? -Math.round(potCost(c, id) * BUDGET.save) : 0), 0);

export function setPot(c, id, v) {
  if (!canPlan(c) || !POTS[id] || ![-1, 0, 1].includes(v) || potsOf(c)[id] === v) return false;
  const late = c.round > 0;
  c.budget = { ...(budget(c) ?? { season: c.season, revised: false }), pots: { ...potsOf(c), [id]: v } };
  if (late) {
    c.budget.revised = true;
    backing(c, -BUDGET.trust);
  }
  return true;
}

// Voraussicht des Kassenwarts: was die letzten Wochen im Schnitt brachten, bis zum Saisonende fortgeschrieben. Vor dem ersten Spieltag
// zählt die letzte Saison; ohne Vorgeschichte gibt es nur die Kosten des Plans.
export function forecast(c, pots = potsOf(c)) {
  const weeks = Math.max(0, (c.fixtures?.length ?? 0) - (c.round ?? 0));
  const p = c.budgetPace;
  const base = p?.n ? p.sum / p.n : 0;
  return Math.round(c.cash + weeks * (base - weekCost(c, pots)));
}

export function finishRound(c) {
  if (!deskOn(c, 'budget')) return;
  const pots = potsOf(c);
  const cost = weekCost(c, pots);
  if (cost) book(c, cost > 0 ? tr('Haushaltsplan: mehr ausgegeben', 'Budget: extra spending') : tr('Haushaltsplan: gespart', 'Budget: savings'), -cost);
  if (cost > 0) balanceTill(c);
  const n = Math.max(1, c.fixtures?.length ?? 1);
  if (pots.trainer) grow(c, 'team', (pots.trainer > 0 ? POTS.trainer.up : POTS.trainer.down) / n);
  if (pots.jugend) grow(c, 'youth', (pots.jugend > 0 ? POTS.jugend.up : POTS.jugend.down) / n);
  if (pots.kader) adjustMood(c, pots.kader > 0 ? POTS.kader.up : POTS.kader.down);
  if (pots.platz) ground(c, pots.platz > 0 ? POTS.platz.up : POTS.platz.down);
  // Wochenschnitt der Kasse ohne den Plan selbst, große Einzelposten (Ausbau, Ablösen) gedeckelt mitgerechnet.
  const p = (c.budgetPace ??= { cash: null, sum: 0, n: 0 });
  if (p.cash !== null) {
    const cap = 8 * price(c, 1);
    p.sum = p.sum * 0.95 + Math.max(-cap, Math.min(cap, c.cash - p.cash + cost));
    p.n = p.n * 0.95 + 1;
  }
  p.cash = c.cash;
}
// Vor der Saison: Der Trainer merkt, ob an ihm gespart wird.
export function startWeek(c) {
  if (!deskOn(c, 'budget') || c.round !== 1 || !budget(c) || c.budget.told) return;
  c.budget.told = true;
  if (potsOf(c).trainer) happy(c, potsOf(c).trainer * 6);
}
