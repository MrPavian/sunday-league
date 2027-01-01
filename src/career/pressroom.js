// Presserunden des Präsidenten (ROADMAP 89 b, Schalter DESK.press in desk.js): Alle paar Wochen bittet ein Medium der Liga (data/media.js) um
// Antworten auf zwei Fragen (data/pressquestions.js). Ein Gespräch kostet einen Abend, ein „Kein Kommentar“ nur den Ruf beim Medium. Gedruckt
// wird eine der beiden Antworten; ob die Schlagzeile freundlich ausfällt, hängt davon ab, wie das Medium zum Präsidenten steht. Wer etwas
// verspricht (WORDS), wird daran gemessen: Gehalten bringt es Rückhalt, gebrochen kostet es ihn, und die nächste Runde fragt nach.
// Alle Zahlen sind Spielwerte; eine Quelle dafür, wie oft Präsidenten mit der Presse reden, gibt es nicht.
//
// Zustand: c.presse = { rel: { medium: −5…5 }, next: Spieltag, now: { season, round, medium, who, qs: [{ id, x, pick, effects }], head } | null,
//   words: [{ id, say, medium, season, round, … }], recall: { say, broke } | null, asked: { id: Woche }, log: [Schlagzeilen], coach, fresh }
import { tr } from '../core/i18n.js';
import { MEDIA } from '../data/media.js';
import { QUESTIONS, RECALL, WORDS } from '../data/pressquestions.js';
import { seasonOver } from './career.js';
import { consequences, snapshot } from './consequences.js';
import { deskOn, deskRng, effects, eveningsLeft, marks, nowOf, spendEvening } from './desk.js';
import { backing, supporters } from './deskmatters.js';

export const PRESSROOM = {
  start: 2, // erste Runde der Saison
  gap: [0, 6, 6, 5, 5, 5, 4, 4, 3, 3, 3, 3, 3], // Wochen zwischen zwei Runden je Liga
  pause: 12, // so viele Wochen kommt dieselbe Frage nicht wieder (eigene Pause: pause an der Frage)
  rel: { max: 5, silent: -2, kept: 1, broken: -2 }, // von Runde zu Runde geht das Verhältnis einen Schritt auf null zurück
  friendly: { base: 0.55, rel: 0.08, splash: -0.15 }, // Chance auf eine freundliche Schlagzeile; die Boulevardpresse schreibt schärfer
  good: { backing: 1, supporters: 1 }, bad: { backing: -2 },
  word: { kept: 3, broken: -4 }, // Rückhalt
  log: 6,
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const presse = (c) => (c.presse ??= { rel: {}, next: PRESSROOM.start, now: null, words: [], recall: null, asked: {}, log: [], coach: c.hired?.id ?? null, fresh: false });
const on = (c) => deskOn(c, 'press');
export const mediumOf = (id) => MEDIA.find((m) => m.id === id) ?? MEDIA[0];
export const relOf = (c, id) => presse(c).rel[id] ?? 0;
const bond = (c, id, d) => (presse(c).rel[id] = clamp(relOf(c, id) + d, -PRESSROOM.rel.max, PRESSROOM.rel.max));
export const relLabel = (v) => (v >= 3 ? tr('wohlgesinnt', 'friendly') : v >= 0 ? tr('sachlich', 'businesslike') : v >= -2 ? tr('kühl', 'cool') : tr('feindselig', 'hostile'));
const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 07:10' });
const defOf = (q) => (q.id === 'recall' ? RECALL : QUESTIONS[q.id]);
export const questionText = (c, q) => defOf(q).text(c, q.x);
export const answersOf = (q) => defOf(q).answers;
export const pressNow = (c) => (on(c) && c.presse?.now ? c.presse.now : null);
export const pressOpen = (c) => !!pressNow(c) && !pressNow(c).head;

const tracked = (c, fn) => {
  const before = snapshot(c);
  const was = marks(c);
  fn();
  return [...consequences(c, before), ...effects(c, was)];
};
const headline = (c, n, text, good) => {
  n.head = { text, good };
  presse(c).log = [{ medium: n.medium, text, good, season: c.season, round: c.round }, ...presse(c).log].slice(0, PRESSROOM.log);
};

// Eine Frage beantworten. Die erste Antwort kostet den Abend, die letzte bringt die Schlagzeile.
export function answer(c, i, k) {
  const n = pressNow(c);
  const q = n?.qs[i];
  const a = q && answersOf(q)[k];
  if (!a || n.head || q.pick !== null || (!n.qs.some((x) => x.pick !== null) && !eveningsLeft(c))) return false;
  if (!n.qs.some((x) => x.pick !== null)) spendEvening(c);
  q.pick = k;
  q.effects = tracked(c, () => a.run(c, q.x));
  if (a.frank) bond(c, n.medium, a.frank);
  const w = WORDS[a.word];
  if (w) presse(c).words.push({ id: a.word, say: a.say, medium: n.medium, season: c.season, round: c.round, ...w.make?.(c, q.x) });
  if (n.qs.every((x) => x.pick !== null)) print(c, n);
  return true;
}
function print(c, n) {
  const rng = deskRng(c, 941);
  const q = rng.pick(n.qs);
  const a = answersOf(q)[q.pick];
  const F = PRESSROOM.friendly;
  const good = rng.chance(clamp(F.base + F.rel * relOf(c, n.medium) + (mediumOf(n.medium).tone === 'boulevard' ? F.splash : 0), 0.1, 0.9));
  n.after = tracked(c, () => {
    const e = good ? PRESSROOM.good : PRESSROOM.bad;
    backing(c, e.backing);
    if (e.supporters) supporters(c, e.supporters);
  });
  headline(c, n, good ? a.good : a.bad, good);
}
// Kein Kommentar: kostet keinen Abend, aber das Medium merkt es sich.
export function decline(c, { missed = false } = {}) {
  const n = pressNow(c);
  if (!n || n.head || n.qs.some((x) => x.pick !== null)) return false;
  bond(c, n.medium, PRESSROOM.rel.silent);
  n.after = tracked(c, () => (backing(c, -1), supporters(c, -1)));
  headline(c, n, missed ? tr('Der Präsident war nicht zu erreichen', 'The president could not be reached') : tr('Kein Kommentar aus dem Präsidium', 'No comment from the president'), false);
  return true;
}

// Wort halten: prüfen, was fällig ist. end = letzter Spieltag ist vorbei.
function checkWords(c, end) {
  const d = presse(c);
  d.words = d.words.filter((w) => {
    const W = WORDS[w.id];
    if (!W || w.season !== c.season) return false;
    const ok = W.kept(c, w, end || (W.weeks != null && c.round - w.round >= W.weeks));
    if (ok === null) return true;
    bond(c, w.medium, ok ? PRESSROOM.rel.kept : PRESSROOM.rel.broken);
    backing(c, ok ? PRESSROOM.word.kept : PRESSROOM.word.broken);
    (ok ? W.good : W.bad)?.(c, w);
    const name = mediumOf(w.medium).name;
    if (!ok) d.recall = { say: w.say, broke: W.broke(w) };
    const text = ok ? tr(`${name}: „${w.say}“ Wort gehalten.`, `${name}: "${w.say}" A promise kept.`) : tr(`${name}: „${w.say}“ ${W.broke(w)}`, `${name}: "${w.say}" ${W.broke(w)}`);
    if (end) (c.pendingNews ??= []).push(text);
    else say(c, text);
    return false;
  });
}

// Zwei Fragen: erst die Nachfrage und was sich aufdrängt, dann etwas anderes.
function draw(c, rng) {
  const d = presse(c);
  const qs = [];
  if (d.recall) qs.push({ id: 'recall', x: d.recall });
  d.recall = null;
  const pool = Object.entries(QUESTIONS)
    .filter(([id, q]) => (c.level ?? 1) >= (q.from ?? 1) && (c.level ?? 1) <= (q.to ?? 12) && !(nowOf(c) - (d.asked[id] ?? -999) < (q.pause ?? PRESSROOM.pause)))
    .map(([id, q]) => ({ id, hot: !!q.hot, x: q.needs(c, rng) }))
    .filter((q) => q.x);
  while (qs.length < 2 && pool.length) {
    const hot = pool.filter((q) => q.hot);
    const q = rng.pick(hot.length ? hot : pool);
    pool.splice(pool.indexOf(q), 1);
    d.asked[q.id] = nowOf(c);
    qs.push({ id: q.id, x: q.x });
  }
  return qs.map((q) => ({ ...q, pick: null, effects: [] }));
}

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
export function startWeek(c) {
  if (!on(c)) return;
  const d = presse(c);
  if (pressOpen(c)) {
    if (d.now.qs.some((x) => x.pick !== null)) { // nach der ersten Antwort gegangen: Die wird gedruckt
      d.now.qs = d.now.qs.filter((x) => x.pick !== null);
      print(c, d.now);
    } else decline(c, { missed: true });
    say(c, `${mediumOf(d.now.medium).name}: ${d.now.head.text}`);
  }
  d.now = null;
  if ((c.hired?.id ?? null) !== d.coach) Object.assign(d, { coach: c.hired?.id ?? null, fresh: !!c.hired });
  if (seasonOver(c) || c.week?.breakWeek) return;
  checkWords(c, false);
  if (c.round < d.next) return;
  const rng = deskRng(c, 937);
  const list = MEDIA.filter((m) => (c.level ?? 1) >= m.from && (c.level ?? 1) <= m.to);
  let roll = rng.next() * list.reduce((s, m) => s + m.w, 0);
  const m = list.find((x) => (roll -= x.w) < 0) ?? list[0];
  const qs = draw(c, rng);
  d.fresh = false;
  d.next = c.round + PRESSROOM.gap[clamp(c.level ?? 1, 1, 12)];
  bond(c, m.id, -Math.sign(relOf(c, m.id)));
  if (qs.length) d.now = { season: c.season, round: c.round, medium: m.id, who: rng.int(0, m.people.length - 1), qs, head: null };
}
export function finishRound(c) {
  if (on(c) && c.presse && seasonOver(c)) checkWords(c, true);
}
export function nextSeason(c) {
  if (c.presse) Object.assign(c.presse, { next: PRESSROOM.start, now: null, words: [] });
}
