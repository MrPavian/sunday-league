// Der Schreibtisch des Präsidenten (ROADMAP 84, Nutzerwunsch 2026-12-30): mehr zu tun als Geld und Trainerwahl.
//   a  Jede Woche landen ein bis drei Anliegen auf dem Tisch (deskmatters.js). Die Abende reichen nicht für alles; was liegen bleibt,
//      hat Folgen.
//   b  Haushaltsplan vor der Saison (clubbudget.js)     c  Gespräch mit dem Trainer (coachtalk.js)
//   d  Mitgliederversammlung (assembly.js)              e  Spieltag auf der Tribüne (stand.js)
// Dazu feste Runden mit Trainerstab, Spielersuche, Stadt, Sponsoren und Polizei (councils.js, ROADMAP 86).
// Wie viele Abende: Vorsitzende geben 40,4 Stunden im Monat an (Quelle in deskmatters.js), also gut neun je Woche; zwei Abende zu gut
// vier Stunden (hergeleitet). Alle anderen Zahlen sind Spielwerte.
// Dazu eigene Anliegen je Ligastufe (deskleagues.js) und Geschichten über mehrere Wochen (deskstories.js), ROADMAP 89 a.
//
// Zustand: c.desk = { season, round, spent, items: [{ id, ctx, choice, text }], seen: { id: Woche }, growth: { youth, team }, last: [Texte],
//   due: [{ id, in: Wochen, ctx }], past: { id: [Saison, Wahl, Ausgang] } }   due = was aus laufenden Geschichten noch kommt,
//   past = das letzte Mal (Wahl -1: liegen geblieben, Ausgang 1 gut, -1 schlecht, 0 weder noch)
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { ASSEMBLY, officeOf } from './assembly.js';
import { cabinetOn, helper, react } from './cabinet.js';
import { consequences, snapshot } from './consequences.js';
import { board, weight } from './pressure.js';
import { MATTERS, price, rest } from './deskmatters.js';
import { isChain, linked, nextChain } from './due.js';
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
  sponsor: true, // ein Sponsor als Gast auf der Tribüne (stand.js), braucht stand
  council: true, // feste Runden (councils.js, ROADMAP 86 a, b)
  safety: true, // Sicherheitsrunde vor großen Heimspielen (86 c), braucht council
  plan: true, // Zukunftsplan über drei oder fünf Jahre (futureplan.js, 86 d)
  experts: true, // Beraterteam (experts.js, 86 e)
  leagues: true, // eigene Anliegen je Ligastufe (deskleagues.js, 89 a)
  stories: true, // Geschichten über mehrere Wochen (deskstories.js, 89 a)
  press: true, // Presserunden (pressroom.js, 89 b)
  chains: false, // Folgen über Jahre (due.js und deskchains.js, PM-09, ROADMAP 90 b), braucht das Vereinsgedächtnis (annals.js)
  election: false, // echte Wahlen alle drei Jahre (election.js, PM-06, ROADMAP 90 b), braucht cabinet und standing
  fresh: true, // frischer Schreibtisch (PM-10, ROADMAP 90 b): ein Anliegen ruht eine ganze Saison, der Vorrat verteilt sich über die
  //   Spieltage (leere Wochen gehören dazu), und wer wiederkommt, erinnert an das letzte Mal
  situation: true, // die Lage: höchstens fünf Zeilen oben im Büro und zwei auf der Startseite (situation.js, PM-05, ROADMAP 90 b)
  pages: true, // die Seite „Du“ in drei Unterseiten: Diese Woche, Langfristig, Ich (clubhouse/desk.js mePages, PM-05, ROADMAP 90 b)
  cabinet: false, // Präsidium mit Gesichtern (cabinet.js, PM-07, ROADMAP 90 b): Kasse als drittes Amt, Haltungen zu den Anliegen, Treue
  standing: false, // Ruf des Präsidenten (standing.js, PM-08, ROADMAP 90 b): geht beim Vereinswechsel mit, bestimmt die Angebote nach einer Abwahl
  evenings: 2,
  count: [0.15, 0.6], // Wurf unter 0,15: ein Anliegen, unter 0,6: zwei, sonst drei
  pause: 5, // so viele Wochen kommt dasselbe Anliegen nicht wieder (yearly: einmal je Saison)
  tales: 2, // so viele Geschichten laufen höchstens gleichzeitig
  tale: 3, // so viele beginnen je Saison etwa (Chance je Woche = tale / Spieltage)
  taleRest: 3, // so viele Saisons kommt dieselbe Geschichte nicht wieder
};

const hash = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ (p | 0), 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x5bd1e995);
export const deskRng = (c, salt) => createRng(hash(c.seed ?? 0, c.season ?? 1, c.round ?? 0, salt));
export const deskOn = (c, part) => DESK.on && DESK[part] && isPresident(c);

export function desk(c) {
  return (c.desk ??= { season: c.season, round: c.round, spent: 0, items: [], seen: {}, growth: { youth: 0, team: 0 }, last: [] });
}
// Neuer Verein: Was in dieser Saison schon auf dem Tisch lag, kommt dort nicht gleich wieder. Gekauftes bleibt beim alten Verein (clubchange.js).
export function carryDesk(c, seen) {
  if (DESK.fresh && seen) desk(c).seen = Object.fromEntries(Object.entries(seen).map(([id, week]) => [id, isChain(id) ? week : Math.min(week, nowOf(c))]));
}
// Faktor auf die Entwicklung der Spieler (youth: Jugend, team: Erste); Haushalt, Ämter und die Entscheidungen am Schreibtisch.
export const growthOf = (c, key) => (DESK.on && isPresident(c) ? 1 + (c.desk?.growth?.[key] ?? 0) : 1);

export const eveningsLeft = (c) => Math.max(0, DESK.evenings + (officeOf(c, 'vize')?.kind === 'organisator' ? 1 : 0) - desk(c).spent);
export const spendEvening = (c) => desk(c).spent++;

const fits = (c, m) => (c.level ?? 1) >= (m.from ?? 1) && (c.level ?? 1) <= (m.to ?? 12);
const isTale = (id) => !!MATTERS[id]?.tale; // Geschichte über Wochen oder Kette über Jahre
const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 09:30' });

// Geschichten: Was fällig ist, kommt zuerst, höchstens eins je Woche. Sonst beginnt ab und zu eine neue.
function nextTale(c, rng) {
  const d = desk(c);
  for (const s of (d.due ??= [])) s.in--;
  for (let s; (s = d.due.find((x) => x.in <= 0)); ) {
    d.due.splice(d.due.indexOf(s), 1);
    const m = MATTERS[s.id];
    if (m?.needs(c, rng) && (!m.still || m.still(c, s.ctx))) return { id: s.id, ctx: s.ctx };
  }
  if (d.due.length >= DESK.tales || !rng.chance(DESK.tale / Math.max(6, c.fixtures?.length ?? 10))) return null;
  const pool = Object.entries(MATTERS)
    .filter(([id, m]) => m.part === 'stories' && !m.step && fits(c, m) && !(nowOf(c) - (d.seen[id] ?? -999) < DESK.pause) && !d.due.some((s) => MATTERS[s.id].tale === m.tale))
    .map(([id, m]) => ({ id, ctx: m.needs(c, rng) }))
    .filter((e) => e.ctx);
  if (!pool.length) return null;
  const e = rng.pick(pool);
  rest(c, e.id, DESK.taleRest);
  return e;
}
export const nowOf = (c) => (c.season ?? 1) * 100 + (c.round ?? 0);

// Gedächtnis des Schreibtischs: das letzte Mal je Anliegen. good: -1 | 0 | 1
const remember = (c, it, good) => DESK.fresh && !MATTERS[it.id].step && ((desk(c).past ??= {})[it.id] = [c.season ?? 1, it.choice ?? -1, good]);
const AGAIN = {
  platz: tr('Der Platz hat ein gutes Gedächtnis.', 'The pitch has a good memory.'),
  jugend: tr('Der Zettel vom letzten Mal hängt noch an der Pinnwand.', 'The note from last time is still on the pinboard.'),
  nachbarn: tr('In der Nachbarschaft hat das keiner vergessen.', 'Nobody in the neighbourhood has forgotten.'),
  verband: tr('Das Aktenzeichen ist dasselbe.', 'The file number is the same.'),
  kabine: tr('In der Kabine rollen ein paar mit den Augen.', 'A few people in the dressing room roll their eyes.'),
  alle: [tr('Das hatten wir doch schon.', 'We have had this before.'), tr('Da ist es wieder.', 'Here it is again.'), tr('Manche Themen haben ein Jahresabo.', 'Some matters have an annual subscription.')],
};
// Zweite Fassung: was über das letzte Mal noch bekannt ist, als Vorspann zum Text. Nach einem Wechsel im Amt war es der Vorgänger.
export function again(c, it) {
  if (!it.past) return '';
  const [season, choice, good, from] = it.past; // from: die Station davor (due.js)
  const m = MATTERS[from ?? it.id];
  const h = hash(season, c.season ?? 1, it.id.length, it.id.charCodeAt(0));
  const gap = c.season - season;
  const when = !gap ? tr('In dieser Saison', 'This season') : gap <= 1 ? tr('Letzte Saison', 'Last season') : tr(`Vor ${gap} Saisons`, `${gap} seasons ago`);
  const before = (c.legacy?.eras ?? []).at(-1);
  const who = before?.office === 'president' && season <= before.to ? before.name : null;
  const label = m.options[choice]?.label;
  const then = !label ? tr(`${when} blieb es liegen.`, `${when} it was left undone.`)
    : who ? tr(`${when} hat sich ${who} dafür entschieden: „${label}“.`, `${when} ${who} chose: "${label}".`)
      : tr(`${when} hast du dich dafür entschieden: „${label}“.`, `${when} you chose: "${label}".`);
  if (from) return tr(`Weißt du noch? „${m.title}“: `, `Remember? "${m.title}": `) + then;
  const end = good > 0 ? tr('Das ging gut.', 'It went well.') : good < 0 && label ? tr('Das ging schief.', 'It went wrong.') : '';
  return [[...AGAIN.alle, AGAIN[m.area], AGAIN[m.area]][h % 5], then, end].filter(Boolean).join(' ');
}

// Woche beginnt: Liegengebliebenes abrechnen, neue Anliegen ziehen.
function roll(c) {
  const d = desk(c);
  d.last = [];
  const rng = deskRng(c, 11);
  const lucky = officeOf(c, 'vize')?.kind === 'kennt';
  for (const [i, it] of d.items.entries()) {
    if (it.choice !== null || !MATTERS[it.id]) continue;
    const done = helper(c, i, it); // wer dir vertraut, springt ein (cabinet.js)
    if (done) {
      d.last.push(done);
      say(c, done);
      continue;
    }
    // Wer jeden kennt, regelt manches nebenbei (Vizeamt, assembly.js).
    const aside = lucky && !isTale(it.id) && rng.chance(0.6);
    const text = aside
      ? tr(`${officeOf(c, 'vize').name} hat sich nebenbei gekümmert: „${MATTERS[it.id].title}“ ist erledigt.`, `${officeOf(c, 'vize').name} took care of it on the side: "${MATTERS[it.id].title}" is settled.`)
      : `${tr('Liegen geblieben', 'Left undone')}: ${MATTERS[it.id].ignore(c, it.ctx, rng)}`;
    if (!aside) remember(c, it, -1);
    linked(c, it, -1);
    d.last.push(text);
    say(c, text);
  }
  const now = nowOf(c);
  const pause = DESK.fresh ? 100 : DESK.pause; // nowOf: 100 = eine Saison
  const tale = nextChain(c, rng, (text) => say(c, text)) ?? (deskOn(c, 'stories') ? nextTale(c, rng) : null);
  const x = rng.next();
  let n = x < DESK.count[0] ? 1 : x < DESK.count[1] ? 2 : 3;
  const mine = Object.entries(MATTERS).filter(([, m]) => fits(c, m) && (!m.part || (m.part === 'leagues' && deskOn(c, 'leagues')) || (m.part === 'fresh' && DESK.fresh)));
  const since = ([id]) => now - (d.seen[id] ?? -999);
  const pool = mine
    .filter((e) => !(since(e) < pause))
    .map(([id, m]) => ({ id, m, ctx: m.needs(c, rng) }))
    .filter((e) => e.ctx);
  if (DESK.fresh) {
    const left = Math.max(1, (c.fixtures?.length ?? 10) - (c.round ?? 0));
    const later = mine.filter((e) => since(e) < pause && since(e) + left > pause).length; // wird in dieser Saison noch frei
    n = Math.min(n, Math.floor((pool.length + later) / left + rng.next()));
  }
  const put = (e) => d.items.push({ id: e.id, ctx: e.ctx, choice: null, text: null, ...(e.past ? { past: e.past } : DESK.fresh && d.past?.[e.id] && { past: d.past[e.id] }) });
  d.items = [];
  if (tale) put(tale);
  while (d.items.length < n && pool.length) {
    // Dieselbe Ecke des Vereins nicht zweimal in einer Woche.
    const open = pool.filter((e) => !d.items.some((it) => MATTERS[it.id].area === e.m.area));
    if (!open.length) break;
    let r = rng.next() * open.reduce((s, e) => s + (e.m.weight ?? 1), 0);
    const e = open.find((o) => (r -= o.m.weight ?? 1) < 0) ?? open[0];
    pool.splice(pool.indexOf(e), 1);
    d.seen[e.id] = e.m.yearly ? ((c.season ?? 1) + 1) * 100 - pause : now;
    put(e);
  }
}

// Laufende Geschichten, von denen noch etwas kommt.
export const openTales = (c) => (deskOn(c, 'stories') ? (desk(c).due ?? []).map((s) => MATTERS[s.id]?.tale).filter(Boolean) : []);
export const openItems = (c) => (deskOn(c, 'matters') ? desk(c).items.filter((it) => it.choice === null) : []);
// Eine gewiefte Kasse handelt herunter (Amt, assembly.js).
const costOf = (c, o) => (o.cost ? Math.round(price(c, o.cost) * (cabinetOn(c) && officeOf(c, 'kasse')?.kind === 'sparsam' ? ASSEMBLY.discount : 1)) : 0);
export const optionsOf = (c, it) => MATTERS[it.id].options.map((o, i) => ({ i, label: o.label, cost: costOf(c, o), lasts: o.lasts ?? 0, off: (o.if && !o.if(c, it.ctx)) || (o.cost ? c.cash < costOf(c, o) : false) }));

// Ein Anliegen erledigen: kostet einen Abend und vielleicht Geld. Liefert den Ergebnistext oder null.
// free: Jemand aus dem Beraterteam übernimmt (experts.js), der Abend bleibt frei. by: das Amt, das es von sich aus erledigt (cabinet.js).
export function settle(c, i, choice, { free = false, by = null } = {}) {
  const it = desk(c).items[i];
  const o = it && MATTERS[it.id].options[choice];
  if (!o || it.choice !== null || (!free && !eveningsLeft(c)) || optionsOf(c, it)[choice].off) return null;
  const before = snapshot(c);
  const was = marks(c);
  if (!free) spendEvening(c);
  it.choice = choice;
  if (o.cost) book(c, MATTERS[it.id].title, -costOf(c, o));
  if (o.lasts) rest(c, it.id, o.lasts);
  const paid = { ...before, cash: c.cash };
  it.text = o.run(c, it.ctx, deskRng(c, 100 + i * 7 + choice));
  it.effects = [...consequences(c, before), ...effects(c, was)];
  const good = Math.sign([...consequences(c, paid), ...effects(c, was)].reduce((s, e) => s + (e.good === true ? 1 : e.good === false ? -1 : 0), 0)); // der Preis selbst zählt nicht
  remember(c, it, good);
  linked(c, it, good);
  if (cabinetOn(c)) react(c, it, by);
  return it.text;
}
// Folgen, die nur den Präsidenten angehen: Rückhalt, Laune des Trainers, Zustand des Platzes, Entwicklung von Jugend und Mannschaft.
export const marks = (c) => ({ trust: weight(c) ? board(c).trust : null, joy: c.hired?.happy ?? null, youth: desk(c).growth.youth, team: desk(c).growth.team, pitch: hasGround(c) ? platz(c).cond : null, due: c.desk.due?.length ?? 0, years: c.due?.length ?? 0 });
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
  if (now.due > was.due) out.push({ text: tr('Fortsetzung folgt', 'To be continued'), good: null });
  if (now.years > was.years) out.push({ text: tr('Das merkt sich jemand', 'Someone will remember this'), good: null });
  return out;
}

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
export function startWeek(c) {
  if (!deskOn(c, 'matters')) return;
  const d = desk(c);
  if (d.season !== c.season) d.items = d.items.filter((it) => isTale(it.id)); // über den Sommer erledigt sich manches, eine Geschichte nicht
  Object.assign(d, { season: c.season, round: c.round, spent: 0 });
  roll(c);
}
export function nextSeason(c) {
  if (c.desk) c.desk.growth = { youth: 0, team: 0 }; // die Spieler sind entwickelt (career.js), das Konto beginnt neu
}
