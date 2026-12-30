// Sponsorengespräch (ROADMAP 83a, Nutzerwunsch 2026-12-30: „so ist es einfach nur Knöpfedrückerei“): Statt eines Würfelwurfs
// („Nachverhandeln“) ein Gespräch in Runden über Geld, Laufzeit, Bonus und Gegenleistung. Schalter TALK, aus = wie vorher.
//
// Woran es sich anlehnt:
// - Ablauf wie im Leitfaden des Fußball-Verbands Mittelrhein (EINSZUEINS 6-2019, „Sponsoring – Tipps für Vereine“): erst
//   kennenlernen und den Verein vorstellen (Argumente), dann gemeinsame Punkte suchen, „Spielraum in Preisgestaltung einkalkulieren“,
//   Prämien, Laufzeit und Gegenwert klar festlegen.
// - Was zählt: Bei Dorfvereinen wiegen Heimat, persönliche Bindung und Verantwortung schwerer als Werbung (Broeksteeg 2025, Radboud
//   Universität, Interviews in Groesbeek). Deshalb hat „Heimat“ bei zwei von vier Eigenarten das größte Gewicht.
// Alle Zahlen sind Spielwerte. Kein Zufall beim Klicken: Was der Chef höchstens zahlt, steht je Saison und Angebot fest (Seed).
import { num, tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { capacity } from './facilities.js';
import { adjustMood, moodText } from './events.js';
import { RIVAL, rivalList } from './rivals.js';
import { adjustRel, bossOf, goalText, onTable, signContract, standing, TERM_MUL, termChance, TERMS } from './sponsors.js';
import { BRANCHE_WISHES, newWish, WISHES, wishKindFor, wishLabel } from './sponsorwish.js';

export const TALK = {
  on: false,
  room: { treu: 0.07, ehrgeizig: 0.09, knauserig: 0.13, grosszuegig: 0.11 }, // so viel mehr als sein erstes Angebot ist höchstens drin
  luck: 0.05, // ± je Angebot
  standing: 0.1, // wie gut der Verein dasteht (sponsors.js standing)
  renew: 0.16, // Verlängerung: Im Angebot steckt der Aufschlag schon drin (closeSponsors), er gibt nur noch wenig dazu
  patience: { treu: 4, ehrgeizig: 3, knauserig: 2, grosszuegig: 4 },
  leave: { treu: 0.1, ehrgeizig: 0.35, knauserig: 0.6, grosszuegig: 0.15 }, // steht er auf, wenn die Geduld aufgebraucht ist?
  give: [0.4, 0.65, 0.85], // so viel von seinem Spielraum legt er je Runde offen
  near: 0.08, far: 0.2, // Abstand zur Schmerzgrenze: knapp drüber, deutlich drüber, unverschämt
  annoy: [0.01, 0.025, 0.05], // so viel Spielraum kostet ein Vorschlag, der knapp / deutlich / unverschämt drüber liegt
  bonus: { treu: 0.5, ehrgeizig: 0.35, knauserig: 0.7, grosszuegig: 0.5 }, // so stark rechnet er den Bonus gegen das Wochengeld
  term: 0.25, // wie sehr ihm eine lange Bindung gefällt (termChance über oder unter 50 %)
  exclusive: 0.05, // Konkurrenzschutz („Größere Fläche und Exklusivität = höherer Wert“, IHK-Leitfaden Sponsoring)
  wish: { base: 0.03, own: 0.05, sport: 0.03 }, // Zusage: Grundwert, Aufschlag für seinen eigenen Wunsch, sportliche Zusage beim Ehrgeizigen
  args: 2, // so viele Argumente hört er sich an
  derby: { share: 5, room: 0.06, mood: -0.05 }, // jede fünfte Firma wirbt auch beim Rivalen: Sie zahlt etwas mehr, die Fans murren
  rival: -8, // Zufriedenheit eines Sponsors, wenn ein zweiter aus seiner Branche dazukommt
};

// Argumente: wie viel sie bei welcher Eigenart zählen.
export const ARGS = {
  heimat: { label: tr('Der Verein hält den Ort zusammen', 'The club holds the place together'), w: { treu: 1, ehrgeizig: 0.4, knauserig: 0.5, grosszuegig: 1.2 } },
  sport: { label: tr('Sportlich geht hier was', 'We are going places on the pitch'), w: { treu: 0.4, ehrgeizig: 1.2, knauserig: 0.4, grosszuegig: 0.6 } },
  zuschauer: { label: tr('Zu uns kommen Leute', 'People come to watch us'), w: { treu: 0.5, ehrgeizig: 0.9, knauserig: 1.1, grosszuegig: 0.4 } },
  treue: { label: tr('Wir kennen uns doch', 'We go back a long way'), w: { treu: 1.2, ehrgeizig: 0.6, knauserig: 0.8, grosszuegig: 1 } },
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const tenth = (v) => Math.max(1, Math.round(v * 10) / 10);
const weeks = (c) => Math.max(1, c.fixtures?.length ?? 10);
const lastSeason = (c) => c.history?.at(-1) ?? null;
const lastGate = (c) => c.gate?.seasons?.at(-1)?.avg ?? (c.gate?.games ? Math.round(c.gate.total / c.gate.games) : null);

// Wie gut ein Argument gerade zieht (0–1) und womit man es belegt. treue nur bei Verlängerungen (stark ab drei gemeinsamen Jahren).
export function argFacts(c, o, id) {
  if (id === 'heimat') return { v: ((c.mood ?? 0) + 1) / 2, text: tr(`Stimmung im Verein: ${moodText(c.mood ?? 0)}`, `Mood at the club: ${moodText(c.mood ?? 0)}`) };
  if (id === 'sport') {
    const last = lastSeason(c);
    const n = last?.table?.length ?? 8;
    return last ? { v: 1 - (last.pos - 1) / Math.max(1, n - 1), text: tr(`letzte Saison Platz ${last.pos} von ${n}`, `finished ${last.pos} of ${n} last season`) } : { v: 0.4, text: tr('noch keine Saison gespielt', 'no season played yet') };
  }
  if (id === 'zuschauer') {
    const avg = lastGate(c);
    return avg == null ? { v: 0.3, text: tr('noch keine Heimspiele', 'no home games yet') } : { v: clamp(avg / capacity(c), 0, 1), text: tr(`im Schnitt ${num(avg)} Zuschauer, Platz für ${num(capacity(c))}`, `${num(avg)} spectators on average, room for ${num(capacity(c))}`) };
  }
  return { v: Math.min(1, (o.seasons ?? 0) / 3), text: tr(`${o.seasons} ${o.seasons === 1 ? 'Saison' : 'Saisons'} zusammen`, `${o.seasons} ${o.seasons === 1 ? 'season' : 'seasons'} together`) };
}
export const argsFor = (o) => Object.keys(ARGS).filter((id) => id !== 'treue' || o.renew);

// Gegenleistungen, die zu seiner Branche passen (sponsorwish.js); die erste ist sein eigener Wunsch.
export function favoursFor(c, o) {
  const own = wishKindFor(o, c.season);
  return [own, ...(BRANCHE_WISHES[o.branche] ?? []).filter((k) => k !== own)];
}
// Was ihm eine Zusage wert ist (Anteil am Wochengeld): die Kosten auf die Saison verteilt plus ein Grundwert.
export function favourValue(c, o, kind) {
  const w = WISHES[kind];
  if (!w) return 0;
  return TALK.wish.base + (w.cost ?? 0) / weeks(c) + (kind === wishKindFor(o, c.season) ? TALK.wish.own : 0) + (w.kind === 'spiel' && o.trait === 'ehrgeizig' ? TALK.wish.sport : 0);
}
const termValue = (o, term) => (term > 1 ? (termChance(o, term) - 0.5) * TALK.term : 0);
const bonusCost = (c, o, bonus) => ((TALK.bonus[o.trait] ?? 0.5) * (bonus - o.bonus)) / (o.weekly * weeks(c));

const rngOf = (c, o, salt) => createRng((c.seed * 41 + c.season * 17 + [...o.id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) + salt) >>> 0);
// Sein Spielraum über dem ersten Angebot – verdeckt, der Spieler sieht nur Laune und Antworten.
export function roomOf(c, o) {
  const luck = (rngOf(c, o, 3).next() * 2 - 1) * TALK.luck;
  return Math.max(0, (TALK.room[o.trait] ?? 0.1) + luck + TALK.standing * standing(c, o) + (derbyBoard(c, o) ? TALK.derby.room : 0) - (o.renew ? TALK.renew : 0) + (o.talk?.shift ?? 0));
}
// Was er für dieses Paket pro Spieltag zahlt, wenn er den Anteil f seines Spielraums hergibt (1 = Schmerzgrenze).
function pays(c, o, d, f) {
  const extra = f * roomOf(c, o) + termValue(o, d.term) + favourValue(c, o, d.wish) + (d.exclusive ? TALK.exclusive : 0) - bonusCost(c, o, d.bonus);
  return tenth(o.weekly * TERM_MUL[d.term] * (1 + extra));
}
export const limitFor = (c, o, d) => pays(c, o, d, 1);

const TRAIT_OPEN = {
  treu: tr('Schön, dass ihr da seid. Kaffee? Mir geht es um den Verein, nicht um die Bande.', 'Good to see you. Coffee? For me it is about the club, not the advertising board.'),
  ehrgeizig: tr('Zeit ist Geld. Ich will bei Gewinnern auf der Brust stehen – was habt ihr zu bieten?', 'Time is money. I want my name on winners – what have you got?'),
  knauserig: tr('Setzt euch. Aber eins vorweg: Zu verschenken hab ich nichts.', 'Sit down. But one thing first: I have nothing to give away.'),
  grosszuegig: tr('Kommt rein, kommt rein! Für den Ort mach ich ja gern was.', 'Come in, come in! I am always happy to do something for the place.'),
};

// Gespräch beginnen (oder fortsetzen). Der Stand hängt am Angebot und wird mitgespeichert.
export function openTalk(c, i) {
  const o = c.offers?.[i];
  if (!onTable(c, o)) return null;
  if (!o.talk) {
    const patience = (TALK.patience[o.trait] ?? 3) + (o.renew ? 1 : 0);
    o.talk = { patience, max: patience, shift: 0, args: [], tries: 0, last: false, offer: { weekly: o.weekly, term: 1, bonus: o.bonus, wish: null, exclusive: false }, log: [] };
    say(o, 'boss', TRAIT_OPEN[o.trait] ?? TRAIT_OPEN.treu);
    say(o, 'boss', tr(`${num(o.weekly)} € pro Spieltag, ${num(o.bonus)} € extra bei: ${goalText(o.goal)}. Und was mir gefallen würde: ${wishLabel(newWish(o, c.season))}.`, `€${num(o.weekly)} per matchday, €${num(o.bonus)} on top for: ${goalText(o.goal)}. And something I would like: ${wishLabel(newWish(o, c.season))}.`));
  }
  return o.talk;
}
const say = (o, who, t, no = false) => o.talk.log.push({ who, t, ...(no ? { no } : {}) });

const ARG_REPLY = {
  good: tr('Das stimmt. Genau deshalb reden wir ja miteinander.', 'True. That is exactly why we are talking.'),
  ok: tr('Mag sein. Aber davon allein wird keiner satt.', 'Maybe. But that alone feeds nobody.'),
  cold: tr('Schön für euch. Aber darum geht es mir nicht.', 'Good for you. But that is not what this is about for me.'),
  bad: tr('Na ja. Das würde ich an eurer Stelle nicht so laut sagen.', 'Well. In your place I would not say that too loudly.'),
};
// Ein Argument vorbringen: zieht es (Eigenart × Lage des Vereins), wächst der Spielraum, sonst schrumpft er.
export function argue(c, i, id) {
  const o = c.offers?.[i];
  const t = o?.talk;
  if (!t || t.last || !ARGS[id] || t.args.includes(id) || t.args.length >= TALK.args || !argsFor(o).includes(id)) return null;
  const f = argFacts(c, o, id);
  const effect = clamp(((ARGS[id].w[o.trait] ?? 0.5) * f.v - 0.35) * 0.15, -0.04, 0.08);
  t.args.push(id);
  t.shift += effect;
  const kind = effect >= 0.03 ? 'good' : effect >= 0 ? 'ok' : f.v >= 0.5 ? 'cold' : 'bad';
  say(o, 'you', `${ARGS[id].label} (${f.text}).`);
  say(o, 'boss', ARG_REPLY[kind], effect < 0);
  return kind;
}

// Laune zum Anzeigen: aus Argumenten und bisherigen Vorschlägen.
export function talkMood(o) {
  const s = o.talk?.shift ?? 0;
  return s >= 0.03 ? tr('gut gelaunt', 'in a good mood') : s >= -0.02 ? tr('sachlich', 'businesslike') : tr('gereizt', 'irritated');
}

// Vorschlag auf erlaubte Werte bringen.
export function cleanDeal(c, o, d) {
  const term = TERMS.includes(d.term) ? d.term : 1;
  return { weekly: tenth(d.weekly || o.weekly), term, bonus: clamp(Math.round((d.bonus ?? o.bonus) / 10) * 10, 10, o.bonus * 2), wish: favoursFor(c, o).includes(d.wish) ? d.wish : null, exclusive: !!d.exclusive && !rivals(c, o).length };
}
// Wirbt die Firma auch beim Rivalen (rivals.js)? Dann passt sie nicht zu den Fans. Name des Vereins oder null.
export function derbyBoard(c, o) {
  const r = rivalList(c).find((x) => x.here && x.pts >= RIVAL);
  const h = [...o.id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) + c.season;
  return r && !o.renew && h % TALK.derby.share === 0 ? r.name ?? null : null;
}
// Sponsoren aus derselben Branche, die schon Vertrag haben: dann geht kein Konkurrenzschutz.
export const rivals = (c, o) => (c.sponsors ?? []).filter((s) => s.branche === o.branche);

const YES = {
  treu: tr('Abgemacht. Handschlag drauf – mehr brauch ich nicht.', 'Deal. Shake on it – that is all I need.'),
  ehrgeizig: tr('Gut. So gefällt mir das. Und jetzt gewinnt.', 'Good. I like that. Now go and win.'),
  knauserig: tr('Hm. Na schön. Aber keinen Cent mehr.', 'Hm. All right then. But not a cent more.'),
  grosszuegig: tr('Einverstanden! Und die erste Runde nach dem Heimsieg geht auf mich.', 'Agreed! And the first round after a home win is on me.'),
};
const NEAR = {
  treu: tr('Fast. So könnte ich es machen:', 'Nearly. This is how I could do it:'),
  ehrgeizig: tr('Knapp daneben. Mein Vorschlag:', 'Just off. My proposal:'),
  knauserig: tr('Zu viel. Aber gut, ich rechne noch mal:', 'Too much. But fine, let me do the sums again:'),
  grosszuegig: tr('Ihr habt Mumm! Das hier geht:', 'You have got guts! This I can do:'),
};
const FAR = {
  treu: tr('Das ist deutlich mehr, als ich dachte. Das hier wäre drin:', 'That is a lot more than I had in mind. This would be possible:'),
  ehrgeizig: tr('Dafür müsstet ihr höher spielen. Ich biete:', 'You would have to play higher up for that. I offer:'),
  knauserig: tr('Wollt ihr mich ruinieren? Das hier, und das ist schon viel:', 'Are you trying to ruin me? This, and that is plenty:'),
  grosszuegig: tr('Oha. Bei aller Liebe, das hier ist realistisch:', 'Whoa. With all due love, this is realistic:'),
};
const RUDE = tr('Meint ihr das ernst? Bleiben wir auf dem Teppich:', 'Are you serious? Let us keep our feet on the ground:');
const LAST = tr('Mein letztes Wort:', 'My final word:');
const GONE = {
  treu: tr('Schade. Ich dachte, wir kennen uns besser.', 'A pity. I thought we knew each other better.'),
  ehrgeizig: tr('So kommen wir nicht zusammen. Es gibt noch andere Vereine.', 'We will not get anywhere like this. There are other clubs.'),
  knauserig: tr('Dann eben nicht. Spart mir eine Menge Geld.', 'Suit yourselves. Saves me a lot of money.'),
  grosszuegig: tr('Tut mir leid, da bin ich raus. Nichts für ungut.', 'Sorry, I am out. No hard feelings.'),
};
export const dealText = (c, o, d) => [
  tr(`${num(d.weekly)} € pro Spieltag`, `€${num(d.weekly)} per matchday`),
  d.term === 1 ? tr('1 Saison', '1 season') : tr(`${d.term} Saisons`, `${d.term} seasons`),
  tr(`${num(d.bonus)} € Bonus`, `€${num(d.bonus)} bonus`),
  ...(d.wish ? [wishLabel(newWish(o, c.season, d.wish))] : []),
  ...(d.exclusive ? [tr('Konkurrenzschutz', 'exclusivity')] : []),
].join(' · ');

// Womit man ihm entgegenkommen könnte: der wertvollste Hebel, der im Vorschlag noch fehlt.
function hint(c, o, d) {
  const own = favoursFor(c, o)[0];
  const levers = [
    d.wish !== own && { v: favourValue(c, o, own) - favourValue(c, o, d.wish), t: tr(`Wenn ihr mir das fest zusagt, sieht es anders aus: ${wishLabel(newWish(o, c.season, own))}.`, `If you firmly promise me this, things look different: ${wishLabel(newWish(o, c.season, own))}.`) },
    d.term === 1 && { v: termValue(o, 2), t: tr('Über zwei Jahre ließe sich eher reden.', 'Over two years we could talk more easily.') },
    d.term > 1 && { v: -termValue(o, d.term), t: tr('So lange will ich mich nicht festlegen.', 'I do not want to commit for that long.') },
    !d.exclusive && !rivals(c, o).length && { v: TALK.exclusive - 0.01, t: tr('Und die Konkurrenz neben mir auf dem Trikot? Das müsste nicht sein.', 'And my competitors next to me on the shirt? That need not be.') },
    d.bonus > o.bonus && { v: bonusCost(c, o, d.bonus), t: tr('Beim Bonus habt ihr ganz schön zugelangt.', 'You have helped yourselves to quite a bonus there.') },
    d.bonus <= o.bonus && o.trait === 'ehrgeizig' && { v: 0.045, t: tr('Beim Bonus lasse ich eher mit mir reden: Wer liefert, wird bezahlt.', 'I am more open on the bonus: those who deliver get paid.') },
  ].filter((x) => x && x.v > 0.02);
  return levers.sort((a, b) => b.v - a.v)[0]?.t ?? '';
}

// Ein Vorschlag des Vereins. Ergebnis: 'yes' (abgemacht, noch unterschreiben), 'counter', 'last' (letztes Wort) oder 'gone'.
export function propose(c, i, deal) {
  const o = c.offers?.[i];
  const t = o?.talk;
  if (!t || t.last || t.agreed || !onTable(c, o)) return null;
  const d = cleanDeal(c, o, deal);
  const gap = (d.weekly - limitFor(c, o, d)) / (o.weekly * TERM_MUL[d.term]);
  say(o, 'you', dealText(c, o, d));
  if (gap <= 0.0001) {
    t.offer = d;
    t.agreed = true;
    say(o, 'boss', (YES[o.trait] ?? YES.treu) + (gap < -0.06 ? tr(' (Das ging schnell. Da wäre mehr drin gewesen.)', ' (That was quick. There was more in it.)') : ''));
    return 'yes';
  }
  const step = gap <= TALK.near ? 0 : gap <= TALK.far ? 1 : 2;
  t.shift -= TALK.annoy[step];
  t.patience -= step === 2 ? 2 : 1;
  const f = TALK.give[Math.min(TALK.give.length - 1, t.tries)];
  t.tries++;
  if (t.patience <= 0 && (step === 2 || rngOf(c, o, 11 + t.tries).next() < (TALK.leave[o.trait] ?? 0.3))) {
    c.offers = c.offers.filter((x) => x !== o);
    c.sponsorNote = tr(`${bossOf(o)} steht auf: „${GONE[o.trait] ?? GONE.treu}“ Das Angebot ist weg.`, `${bossOf(o)} gets up: "${GONE[o.trait] ?? GONE.treu}" The offer is gone.`);
    return 'gone';
  }
  t.offer = { ...d, weekly: Math.min(d.weekly, pays(c, o, d, f)) };
  t.last = t.patience <= 0;
  const lead = t.last ? LAST : step === 2 ? RUDE : (step === 1 ? FAR : NEAR)[o.trait] ?? NEAR.treu;
  say(o, 'boss', `${lead} ${dealText(c, o, t.offer)}.${t.last ? '' : ` ${hint(c, o, d)}`}`.trim(), step > 0);
  return t.last ? 'last' : 'counter';
}

// Unterschreiben: das, was gerade auf dem Tisch liegt. Eine zugesagte Gegenleistung steht im Vertrag (promised); worth = was er
// dafür pro Spieltag drauflegt – hält der Verein sie nicht, holt er sich das am Saisonende zurück (sponsors.js closeSponsors).
export function signTalk(c, i) {
  const o = c.offers?.[i];
  const t = o?.talk;
  if (!t || !onTable(c, o)) return false;
  const d = t.offer;
  const wish = d.wish ? { ...newWish(o, c.season, d.wish), promised: true, worth: Math.round(o.weekly * favourValue(c, o, d.wish) * 10) / 10 } : null;
  const { talk, ...plain } = o;
  const [others, derby] = [rivals(c, o), derbyBoard(c, o)];
  if (!signContract(c, plain, { weekly: d.weekly, term: d.term, bonus: d.bonus, rel: clamp(Math.round((o.rel ?? 50) + t.shift * 100), 0, 100), exclusive: d.exclusive, ...(wish ? { wish } : {}) })) return false;
  if (d.exclusive) c.offers = c.offers.filter((x) => x.branche !== o.branche);
  for (const r of others) adjustRel(r, TALK.rival);
  if (derby) adjustMood(c, TALK.derby.mood);
  return true;
}
