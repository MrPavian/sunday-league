// Beraterteam des Präsidenten (ROADMAP 86 e, Nutzerwunsch 2026-12-30): zwei bis vier Leute mit Fachwissen. Sie zeigen vor einer
// Entscheidung am Schreibtisch, was dabei herauskommen kann, und übernehmen alle paar Wochen ein Anliegen aus ihrem Gebiet, ohne dass ein
// Abend draufgeht. Bis zur Landesliga machen das Ehrenamtliche, darüber kostet es Geld. Alle Zahlen sind Spielwerte, das Honorar steht in deskprices.js.
//
// Zustand: c.experts = { [Gebiet]: { name, used: Woche } }   Woche = Saison × 100 + Spieltag
import { tr } from '../core/i18n.js';
import { personIdentity } from '../data/origins.js';
import { consequences, snapshot } from './consequences.js';
import { desk, deskOn, deskRng, effects, marks, optionsOf, settle } from './desk.js';
import { balanceTill } from './debt.js';
import { MATTERS, price } from './deskmatters.js';
import { book } from './finances.js';
import { weightOf } from './outcomes.js';

export const EXPERT = {
  seats: (level) => (level >= 9 ? 4 : level >= 5 ? 3 : 2),
  paidFrom: 7,
  rest: 3, // so viele Wochen Pause nach einem übernommenen Anliegen (und nach der Berufung)
};
// area = Gebiet am Schreibtisch (deskmatters.js AREAS)
export const EXPERTS = {
  bau: { area: 'platz', name: tr('Bau und Platz', 'Building and pitch') },
  recht: { area: 'verband', name: tr('Recht', 'Law') },
  presse: { area: 'nachbarn', name: tr('Öffentlichkeitsarbeit', 'Public relations') },
  medizin: { area: 'kabine', name: tr('Medizin und Psychologie', 'Medicine and psychology') },
  jugend: { area: 'jugend', name: tr('Pädagogik', 'Education') },
};
const now = (c) => (c.season ?? 1) * 100 + (c.round ?? 0);
export const experts = (c) => (deskOn(c, 'experts') ? (c.experts ??= {}) : {});
export const seats = (c) => EXPERT.seats(c.level ?? 1);
export const freeSeat = (c) => Object.keys(experts(c)).length < seats(c);
export const fee = (c) => ((c.level ?? 1) >= EXPERT.paidFrom ? price(c, 'honorar') : 0);
export const candidateFor = (c, id) => personIdentity(deskRng({ seed: c.seed, season: c.season, round: 0 }, 953 + Object.keys(EXPERTS).indexOf(id)), 45).name;
// Wochen, bis jemand wieder ein Anliegen übernehmen kann (0 = bereit).
export function restOf(c, id) {
  const e = experts(c)[id];
  return e ? Math.max(0, e.used + EXPERT.rest - now(c)) : 0;
}

export function appointExpert(c, id) {
  if (!deskOn(c, 'experts') || !EXPERTS[id] || experts(c)[id] || !freeSeat(c)) return false;
  experts(c)[id] = { name: candidateFor(c, id), used: now(c) };
  return true;
}
export const dismissExpert = (c, id) => !!experts(c)[id] && delete c.experts[id];
export const expertFor = (c, area) => Object.keys(experts(c)).find((id) => EXPERTS[id]?.area === area) ?? null;

// Gutachten zu einem Anliegen: je Antwort die möglichen Folgen mit ihrer Aussicht. Jeder Ausgang wird an einer Kopie des Spielstands
// ausprobiert; welcher es wirklich wird, verrät niemand.
export function advise(c, i) {
  const it = desk(c).items[i];
  const id = it && it.choice === null && expertFor(c, MATTERS[it.id].area);
  if (!id) return null;
  if (it.advice) return it.advice;
  const save = JSON.stringify(c);
  const probe = (cost, run) => {
    const copy = JSON.parse(save);
    copy.cash -= cost; // der Preis steht schon am Knopf
    const before = snapshot(copy);
    const was = marks(copy);
    run(copy, structuredClone(it.ctx), deskRng(copy, 967));
    return [...consequences(copy, before), ...effects(copy, was)];
  };
  const costs = optionsOf(c, it).map((o) => o.cost);
  it.advice = MATTERS[it.id].options.map((o, k) => {
    const list = (o.run.odds ?? [{ w: 1, run: o.run }]).filter((x) => weightOf(x, c, it.ctx));
    const w = list.map((x) => weightOf(x, c, it.ctx));
    const sum = w.reduce((s, x) => s + x, 0);
    const p = w.map((x) => Math.round((x / sum) * 10));
    p[p.length - 1] = 10 - p.slice(0, -1).reduce((s, x) => s + x, 0); // zusammen immer zehn
    return list.map((x, n) => ({ p: p[n], chips: probe(costs[k], x.run) }));
  });
  return it.advice;
}
// Jemand aus dem Team übernimmt das Anliegen: kein Abend, danach Pause.
export function delegate(c, i, choice) {
  const it = desk(c).items[i];
  const id = it && it.choice === null && expertFor(c, MATTERS[it.id].area);
  if (!id || restOf(c, id)) return null;
  const text = settle(c, i, choice, { free: true });
  if (text) c.experts[id].used = now(c);
  return text;
}

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
export function finishRound(c) {
  const n = Object.keys(experts(c)).length;
  if (!n || !fee(c)) return;
  book(c, tr('Beraterteam', 'Advisers'), -fee(c) * n);
  balanceTill(c);
}
export function nextSeason(c) {
  // Abgestiegen: weniger Plätze am Tisch, die zuletzt Berufenen gehen.
  const ids = Object.keys(c.experts ?? {});
  for (const id of ids.slice(seats(c))) delete c.experts[id];
}
