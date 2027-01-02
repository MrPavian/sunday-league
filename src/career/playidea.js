// Eingespielte Spielidee (ROADMAP 66, docs/TAKTIK-KERN-34-SPIELIDEE.md): Was die Mannschaft über Wochen übt, sitzt. Jede Spielweise hat beim
// eigenen Verein einen Stand von 0 bis 1 (club.drill); die eingestellte wächst mit jeder Trainingswoche, die anderen verblassen langsam.
// Wirkung im Spiel in sim/drilled.js. Gilt mit dem Schalter DRILL; alte Spielstände und neue Vereine: Was eingestellt ist, sitzt schon.
//
// QUELLE zur Dauer: 58 Trainerwechsel der Premier League 2020–2025, bei 31 festigte sich die Spielidee messbar, bei den meisten davon in der
// ersten Saisonhälfte (19 Spiele); große Umstellungen gelingen fast nur mit einer vollen Vorbereitung (Hooker 2025, Hudl,
// https://static.hudl.com/craft/performance-insights-research-stage/2025/The-Manager-Bounce_-From-Immediate-Shock-to-Tactical-Identity-Sean-Hooker.pdf).
// Mehrere Spielideen (Nutzerwunsch 2026-12-31): Bis zu drei lassen sich nebeneinander einstudieren (club.ideas, die eingestellte zählt immer mit).
// Dann lässt sich ohne Bruch wechseln, dafür sitzt jede nur bis top, und das Training verteilt sich (pace). Keine Quelle zur Größe gefunden.
// Spielwerte: weeks (kürzer als dort, weil eine Saison hier ab 10 Spieltage hat), start, fade, summer, top, pace (je nach Zahl der Spielideen).
import { quote, tr } from '../core/i18n.js';
import { DRILL } from '../sim/drilled.js';
import { STYLES } from '../sim/tactics.js';
import { normDays, plan } from './teamtraining.js';

export const IDEA = { start: 0.3, book: 0.6, weeks: 8, fade: 0.03, summer: 0.35, focus: 1.5, settled: 0.95, top: [1, 0.85, 0.7], pace: [1, 0.7, 0.5] }; // book: „Ausgewogen“ kann jeder ein wenig

const own = (c) => c.clubs.find((x) => x.human);
const floor = (style) => (style === 'ausgewogen' ? IDEA.book : IDEA.start);
export const styleNow = (c) => own(c).tactic?.style ?? 'ausgewogen';
const drillOf = (c) => (own(c).drill ??= { [styleNow(c)]: 1 });

// Geübt wird immer, was eingestellt ist, dazu die einstudierten.
export const ideasOf = (c) => [...new Set([styleNow(c), ...(own(c).ideas ?? [])])].slice(0, IDEA.top.length);
export const topOf = (c) => IDEA.top[ideasOf(c).length - 1];
export function toggleIdea(c, style) {
  const list = ideasOf(c);
  if (!STYLES[style] || style === styleNow(c) || (!list.includes(style) && list.length >= IDEA.top.length)) return;
  own(c).ideas = list.includes(style) ? list.filter((s) => s !== style) : [...list, style];
  if (own(c).ideas.length < 2) delete own(c).ideas;
}

export const known = (c, style) => drillOf(c)[style] ?? floor(style);
export const pctText = (k) => { const n = Math.round(k * 100); return tr(`${n} %`, `${n}%`); };
// Für das Spiel: der Stand aller Spielweisen (career.js teamFor); aus = nichts.
export const drillForMatch = (c) => (DRILL.on ? Object.fromEntries(Object.keys(STYLES).map((s) => [s, known(c, s)])) : null);

// Zuwachs je Woche und Spielidee: mehr Trainingstage als üblich und der Schwerpunkt „Spielidee“ gehen schneller, mehrere Ideen langsamer.
const paceOf = (c) => IDEA.pace[ideasOf(c).length - 1];
export const weekGain = (c) => ((1 - IDEA.start) / IDEA.weeks) * (plan(c).days / normDays(c)) * (plan(c).focus === 'spielidee' ? IDEA.focus : 1) * paceOf(c);
const goal = (c) => topOf(c) * IDEA.settled; // ab hier sitzt sie, so gut es geht
export const weeksLeft = (c, style) => Math.ceil(Math.max(0, goal(c) - known(c, style)) / weekGain(c));

function practise(c, gain, fade, styles = ideasOf(c)) {
  const drill = drillOf(c), top = topOf(c);
  for (const s of new Set([...Object.keys(drill), ...styles])) {
    const before = known(c, s), on = styles.includes(s);
    drill[s] = on && before <= top ? Math.min(top, before + gain) : Math.max(on ? top : floor(s), before - fade);
    if (on && before < goal(c) && drill[s] >= goal(c)) (c.ideaNews ??= []).push(s);
  }
}

// Testspiel (friendlies.js): übt die eingestellte Spielweise wie eine Trainingswoche, ein Trainingslager (camps.js) wie mehrere. Ergebnis: Stand vorher und nachher in Prozent.
export function rehearse(c, weeks = 1) {
  if (!DRILL.on) return null;
  const style = styleNow(c), from = Math.round(known(c, style) * 100);
  practise(c, weekGain(c) * weeks, 0, [style]);
  return { label: STYLES[style].label, from, to: Math.round(known(c, style) * 100) };
}

// Hooks (hooks.js), ausgeschaltet ohne Wirkung. Der Stand wird festgehalten, bevor jemand umstellt – sonst säße die neue Spielweise sofort.
export const create = (c) => void (DRILL.on && drillOf(c));
export const migrate = create;
export function finishRound(c) {
  if (DRILL.on) practise(c, weekGain(c), IDEA.fade);
}
export function nextSeason(c) {
  if (DRILL.on) practise(c, IDEA.summer * paceOf(c), IDEA.fade * 4);
}
export function startWeek(c) {
  if (!DRILL.on) return;
  drillOf(c); // neuer Verein nach einem Wechsel
  if (!c.ideaNews || !c.week) return;
  for (const s of c.ideaNews) c.week.chat.push({ from: null, text: tr(`Training: ${quote(STYLES[s].label)} sitzt jetzt. Die Laufwege stimmen.`, `Training: ${quote(STYLES[s].label)} is settled now. The runs match up.`), time: 'Do 21:05' });
  c.ideaNews = null;
}

// Ein Satz für die Taktiktafel.
export function ideaText(c, style) {
  const k = known(c, style), pct = Math.round(k * 100);
  const n = ideasOf(c).length, top = Math.round(topOf(c) * 100);
  if (k >= goal(c) && n > 1) return tr(`Zu ${pct} % eingespielt. Mit ${n} Spielideen sitzt jede höchstens zu ${top} %.`, `${pct}% settled. With ${n} playing ideas each one settles at ${top}% at most.`);
  if (k >= goal(c)) return tr('Eingespielt: Das kann die Mannschaft im Schlaf.', 'Settled: the team can do this in their sleep.');
  return tr(`Zu ${pct} % eingespielt. Bis es sitzt, gibt es mehr Fehlpässe; noch etwa ${weeksLeft(c, style)} Trainingswochen.`, `${pct}% settled. Until it clicks there will be more stray passes; about ${weeksLeft(c, style)} more training weeks.`);
}
