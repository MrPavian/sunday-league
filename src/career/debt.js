// Leere Kasse (Balancing-QA V8, docs/BALANCING-QA-20-V8-KASSE.md, Problem I19). Bisher wurden die Nebenkosten der Ausbauten jede Woche
// gebucht, auch ins Minus und ohne Folge – sonst gilt „Schulden gibt es nicht“. Nutzerentscheid 2026-12-02: je nach Schwierigkeitsgrad,
// und auch auf „Normal“ soll es irgendwann Punktabzug und Entlassung geben.
//  - entspannt: Reicht die Kasse nicht, wird der teuerste Ausbau stillgelegt (keine Wirkung, keine Kosten), bis wieder Geld da ist.
//  - normal: Der Vorstand gleicht die Kasse auf 0 aus und verliert dafür Vertrauen (Entlassung über das Vertrauen, pressure.js); ab dem
//    (free + 1). Zuschuss einer Saison zusätzlich Punktabzug. Karrieren ohne Vorstand (alte Spielstände): wie entspannt.
//  - hart: Die Kasse darf ins Minus. Solange sie im Minus ist, sinken Stimmung und Vertrauen jede Woche (Käufe und Ausbau prüfen die
//    Kasse ohnehin); je weeks Wochen am Stück im Minus Punktabzug.
//    cap (Spielwert, Nutzer-OK 2027-01-02; 0 = unbegrenzt): Ab Liga capFrom gibt der Vorstand je Saison höchstens so viele mittlere Heimspiele
//    (finances.js homeUnit). Ist das aufgebraucht, bleibt die Kasse im Minus und es gelten die Folgen von „hart“ (Fund F-06: ohne Grenze kamen
//    bis zu 292.000 € je Saison zusammen). Darunter ohne Grenze: In der Freizeitliga wären es 144 €, eine einzige Strafe kostet mehr.
// Alle Größen sind Spielwerte. Schalter aus = wie vorher (Buchung ins Minus ohne Folge).
import { tr } from '../core/i18n.js';
import { difficultyOf } from './difficulty.js';
import { adjustMood } from './events.js';
import { book, homeUnit } from './finances.js';
import { humanClub } from './career.js';
import { isPresident } from './personal.js';
import { board } from './pressure.js';
import { chronicle } from './sagas.js';

export const CASH_RULE = { on: true, cap: 6, capFrom: 9, reserve: 4, trustHit: 4, free: 3, bailoutPoints: 1, weeks: 8, debtPoints: 3, debtMood: 0.02, debtTrust: 3 };

export function cashRule(c) {
  if (!CASH_RULE.on) return 'alt';
  const d = difficultyOf(c);
  if (d === 'hart') return 'schulden';
  if (d === 'normal' && c.pressure) return 'vorstand';
  return 'stilllegen';
}

const say = (c, text) => c.week?.chat.push({ from: null, text, time: 'Mo 09:10' });
const fin = (c) => (c.debt ??= { season: c.season, bailouts: 0, minusWeeks: 0 });
function seasonFin(c) {
  const f = fin(c);
  if (f.season !== c.season) Object.assign(f, { season: c.season, bailouts: 0, paid: 0 });
  return f;
}
// Was der Vorstand in dieser Saison noch zuschießen kann.
const leftToGive = (c) => (CASH_RULE.cap && (c.level ?? 1) >= CASH_RULE.capFrom ? Math.max(0, CASH_RULE.cap * homeUnit(c.level ?? 1) - (seasonFin(c).paid ?? 0)) : Infinity);

// Punktabzug in der laufenden Saison (career.js table zieht ihn ab).
export function deductPoints(c, pts, why) {
  const id = humanClub(c).id;
  const d = ((c.deductions ??= {})[c.season] ??= {});
  d[id] = (d[id] ?? 0) + pts;
  chronicle(c, tr(`Punktabzug: ${pts} ${pts === 1 ? 'Punkt' : 'Punkte'} (${why}).`, `Point deduction: ${pts} ${pts === 1 ? 'point' : 'points'} (${why}).`), 'strafe');
  say(c, tr(`Der Verband zieht uns ${pts} ${pts === 1 ? 'Punkt' : 'Punkte'} ab – ${why}.`, `The association deducts ${pts} ${pts === 1 ? 'point' : 'points'} – ${why}.`));
}
export const deductionOf = (c, clubId, season = c.season) => c.deductions?.[season]?.[clubId] ?? 0;

// Stillgelegte Ausbauten (Regel „stilllegen“): wirken nicht und kosten nichts.
export const isDormant = (c, id) => !!c.facilities?.dormant?.[id];

// Kasse im Minus ausgleichen: mit Vorstand auf dessen Kosten (Vertrauen, ab dem free + 1. Zuschuss Punktabzug), ohne Vorstand legt der
// Kassenwart den Rest aus. Bei „hart“ bleibt das Minus stehen (weeklyDebt). Auch für Strafen und Gebühren am Schreibtisch (deskmatters.js pay).
// weekly: die Abrechnung am Wochenende; alles andere zählt nur, wenn diese Woche noch kein Zuschuss gezählt hat.
export function balanceTill(c, weekly = false) {
  const rule = cashRule(c);
  if (c.cash >= 0 || rule === 'schulden' || rule === 'alt') return;
  if (rule === 'stilllegen') {
    book(c, tr('Der Kassenwart legt den Rest aus', 'The treasurer covers the rest'), -c.cash);
    adjustMood(c, -CASH_RULE.debtMood);
    say(c, tr('Der Kassenwart hat den Rest aus eigener Tasche bezahlt. Er schreibt es auf. Er schreibt alles auf.', 'The treasurer paid the rest out of their own pocket. They write it down. They write everything down.'));
    return;
  }
  const s = seasonFin(c);
  const gift = Math.min(-c.cash, leftToGive(c));
  if (!gift) return;
  s.paid = (s.paid ?? 0) + gift;
  book(c, tr('Zuschuss vom Vorstand (leere Kasse)', 'Board subsidy (empty till)'), gift);
  if (c.cash < 0) say(c, tr('Erwin gibt, was noch da ist, und dreht die Taschen nach außen: „Mehr ist diese Saison nicht drin.“', 'Erwin hands over what is left and turns out his pockets: "That is all there is this season."'));
  const week = c.season * 100 + c.round;
  if (s.week === week && (s.extra || !weekly)) return; // zählt höchstens einmal je Woche
  s.week = week;
  s.extra = !weekly;
  s.bailouts++;
  const b = board(c);
  b.trust = Math.max(0, b.trust - CASH_RULE.trustHit);
  if (c.cash >= 0) say(c, isPresident(c)
    ? tr('Erwin hat die Kasse ausgeglichen. „Das ist kein Dauerzustand.“', 'Erwin balanced the books. "This can\'t go on."')
    : tr('Erwin hat die Kasse ausgeglichen. „Das ist kein Dauerzustand, Trainer.“', 'Erwin balanced the books. "This can\'t go on, coach."'));
  if (s.bailouts > CASH_RULE.free) deductPoints(c, CASH_RULE.bailoutPoints, tr('wiederholte Zuschüsse wegen leerer Kasse', 'repeated subsidies for an empty till'));
}

// Nebenkosten der Woche zahlen. upkeepOf(id) = Kosten eines Ausbaus, ids = gebaute Ausbauten. Gibt nichts zurück.
export function payUpkeep(c, ids, upkeepOf, text, nameOf = (id) => id) {
  const rule = cashRule(c);
  const f = c.facilities;
  if (rule !== 'stilllegen' && f?.dormant) {
    for (const id of Object.keys(f.dormant)) delete f.dormant[id]; // Regel gewechselt (Schwierigkeitsgrad): alles wieder in Betrieb
  }
  if (rule === 'stilllegen') {
    f.dormant ??= {};
    const sum = (list) => list.reduce((s, id) => s + upkeepOf(id), 0);
    // Wieder in Betrieb, sobald die Kasse alle Nebenkosten für reserve Wochen trägt.
    const sleeping = Object.keys(f.dormant);
    if (sleeping.length && c.cash >= sum(ids) * CASH_RULE.reserve) {
      for (const id of sleeping) delete f.dormant[id];
      say(c, tr('Die Kasse reicht wieder: Alle stillgelegten Ausbauten sind wieder in Betrieb.', 'The money is back: all mothballed facilities are running again.'));
    }
    let active = ids.filter((id) => !f.dormant[id] && upkeepOf(id) > 0).sort((a, b) => upkeepOf(b) - upkeepOf(a));
    while (active.length && c.cash < sum(active)) {
      const id = active.shift();
      f.dormant[id] = c.season;
      say(c, tr(`Kein Geld für die Nebenkosten: ${nameOf(id)} ist stillgelegt, bis wieder Geld in der Kasse ist.`, `No money for running costs: ${nameOf(id)} is mothballed until there is money again.`));
    }
    const cost = sum(active);
    if (cost) book(c, text, -cost);
    return;
  }
  const cost = ids.reduce((s, id) => s + upkeepOf(id), 0);
  if (cost) book(c, text, -cost);
  if (rule === 'vorstand') balanceTill(c, true);
}

// Jede Woche: Folgen einer Kasse im Minus (Regel „schulden“, oder der Vorstand hat nichts mehr zu geben).
export function weeklyDebt(c) {
  const rule = cashRule(c);
  if (rule !== 'schulden' && (rule !== 'vorstand' || leftToGive(c) > 0)) return;
  const f = fin(c);
  if ((c.cash ?? 0) >= 0) {
    f.minusWeeks = 0;
    return;
  }
  f.minusWeeks++;
  adjustMood(c, -CASH_RULE.debtMood);
  if (c.pressure) {
    const b = board(c);
    b.trust = Math.max(0, b.trust - CASH_RULE.debtTrust);
  }
  if (f.minusWeeks === 1) say(c, tr('Die Kasse ist im Minus. Keine Käufe, kein Ausbau – und der Vorstand schaut genau hin.', 'The till is in the red. No signings, no building – and the board is watching closely.'));
  if (f.minusWeeks % CASH_RULE.weeks === 0) deductPoints(c, CASH_RULE.debtPoints, tr(`${f.minusWeeks} Wochen mit Schulden`, `${f.minusWeeks} weeks in debt`));
}
