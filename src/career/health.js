// Krankheit, Rückkehr nach schwerer Verletzung und Psyche (ROADMAP 79 c, d und e). Schalter: LIFEPATHS.on (farewell.js); lange Krankheit,
// Herz und Depression zusätzlich „Schwere Ereignisse“ (heavyOn). Alle Auslosungen mit eigenem Zufall, sonst bleibt die Karriere gleich.
// Grenzen (Nutzerentscheid 2026-12-27): keine Suizide, niemand unter 18, keine Witze über Krankheit, es geht am Ende gut aus.
// Quellen:
// - Grippe: Winter 2025/26 rund 14 % der Bevölkerung krank (RKI, https://www.aerzteblatt.de/news/in-der-wintersaison-202526-fast-23000-todesfalle-durch-schwere-akute-respiratorische-infektionen-b556a7fc-2e74-4ea1-9ee9-00925b4824d5),
//   Wellen 48. bis 10. und 51. bis 14. Woche (RKI-Wochenberichte 2025/26, 2024/25).
// - Länger als sechs Wochen krank: 228 Krankmeldungen je 100 Versicherte im Jahr, davon 3,3 % (Fehlzeiten-Report 2025,
//   https://www.aerzteblatt.de/news/fehlzeiten-weiterhin-auf-hohem-niveau-8dea71e4-d39d-4b3e-bc49-61d09898cb92, https://www.aok.de/pp/bv/wido-pm/au-daten-2025/).
// - Herz: 12-Monats-Prävalenz koronare Herzkrankheit nach Alter (RKI, GEDA 2014/15, https://edoc.rki.de/handle/176904/2582).
// - Depression: ärztliche Diagnose in den letzten 12 Monaten, Männer nach Alter (RKI, GEDA 2014/15, https://edoc.rki.de/handle/176904/2787);
//   deutliche Besserung bei der Hälfte nach drei bis sechs Monaten Behandlung (https://gesund.bund.de/depression).
// - Knie: 20 bis 30 % trauen sich nicht zurück (https://gesund.bund.de/kreuzbandriss); zweiter Riss bei 20 % der Rückkehrer, unter 25 Jahren
//   bei 23 % (Wiggins u. a. 2016, https://pubmed.ncbi.nlm.nih.gov/26772611/).
// - Preise: Erste-Hilfe-Kurs 46,31 € je Person (Pauschale der Unfallversicherung 2026, https://dguv.de/fb-erstehilfe/nachrichten/meldungen-2025/lehrgangsgebuehren-2026/index.jsp),
//   Defibrillator ab rund 1.150 € (Preisvergleich, https://www.vergleich.org/defibrillator/).
import { euroFmt, tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { humanClub, playerOf } from './career.js';
import { derbyThisWeek } from './derby.js';
import { fitsEvent } from './eventfit.js';
import { adjustForm, adjustMood } from './events.js';
import { heavyOn, LIFEPATHS, people, recentJoy } from './farewell.js';
import { book } from './finances.js';
import { AFTER, AFTER_EVENTS, later, laterWeek, saved } from './afterwards.js';
import { adjustFitness, backFromInjury } from './fitness.js';
import { endCareer } from './injuries.js';
import { away } from './life.js';
import { leaveOldBoys } from './oldboys.js';
import { canLose, first, outcome, sitOut } from './outcomes.js';
import { isCoach } from './personal.js';
import { relationsOfPlayer } from './relations.js';
import { chronicle } from './sagas.js';
import { roleLabel, squadCandidates } from './staff.js';
import { monthOf } from './weather.js';

export const HEALTH = {
  flu: 0.14, fluMonths: [12, 1, 2, 3],
  longSick: 2.28 * 0.033, longWeeks: [7, 14], // mehr als sechs Wochen (Quelle), Obergrenze: Modell
  heart: [[31, 0.4, 0.2], [50, 3.4, 0.9], [60, 7.7, 3.4], [70, 13, 7.1], [80, 24.1, 16]], // Altersmitte, % Männer, % Frauen
  depression: [[65, 0.05], [45, 0.085], [30, 0.057], [18, 0.043]],
  fear: 0.25, again: [0.23, 0.2], againSeasons: 2, // Mitte von 20 bis 30 %; Rückfall unter 25 und ab 25, verteilt auf zwei Saisons (Modell)
  aid: 46.31 * 2, aed: 1150,
  // Spielwerte: schwere Fälle ab Saison 2, höchstens jede zweite Saison, dieselbe Art frühestens nach fünf, nicht in den letzten drei
  // Spieltagen. Damit seltener als in Wirklichkeit (eine Depression träfe fast jeden Kader jedes Jahr).
  from: 2, gap: 2, sameGap: 5, calm: 3, fluGap: 3,
  collapse: 0.06, // Zusammenbruch am Spielfeldrand je Saison, höchstens einmal je Karriere, geht immer gut aus (Spielwert)
};

const hashSeed = (...parts) => parts.reduce((h, p) => (Math.imul(h ^ p, 0x9e3779b1) + 0x7f4a7c15) >>> 0, 0x51ed270b);
const own = (c, salt) => createRng(hashSeed(c.seed ?? 0, c.season ?? 1, c.round ?? 0, salt));
const short = (name) => name.split(' ')[0];
const squad = (c) => humanClub(c).squad.filter((i) => !isCoach(c, i) && playerOf(c, i).age >= 18);
const fit = (c, i) => !(c.players[i]?.injuryWeeks > 0) && !(c.players[i]?.awayWeeks > 0);
const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${tr('und', 'and')} ${names.at(-1)}`);

export const depressionRate = (age) => HEALTH.depression.find(([from]) => age >= from)?.[1] ?? 0;
// Neue Herzfälle im Jahr: Zuwachs der Verbreitung von einem Lebensjahr zum nächsten (hergeleitet; ohne Verstorbene, also eher zu niedrig).
export function heartRate(age, female = false) {
  const k = female ? 2 : 1;
  const t = HEALTH.heart;
  const i = t.findIndex((x, j) => j < t.length - 1 && age >= x[0] && age < t[j + 1][0]);
  if (age < t[0][0]) return 0;
  const [a, b] = i < 0 ? t.slice(-2) : [t[i], t[i + 1]];
  return (b[k] - a[k]) / (b[0] - a[0]) / 100;
}

// --- Auslosung vor dem ersten Spieltag -----------------------------------------------------------------------------
function planSeason(c, h) {
  if (h.drawn === c.season) return;
  h.drawn = c.season;
  h.flu = h.due = null;
  if (c.round > 0) return;
  const rng = own(c, 101);
  const winter = c.fixtures.map((_, r) => r).filter((r) => HEALTH.fluMonths.includes(monthOf(c, r)));
  if (winter.length) h.flu = rng.pick(winter);
  h.careRound = rng.int(1, 5);
  h.due = drawHeavy(c, h, rng);
}

export function drawHeavy(c, h, rng) {
  if (!heavyOn(c) || c.season < HEALTH.from || c.season - (h.last ?? -99) < HEALTH.gap || c.farewell?.due || c.farewell?.last === c.season) return null;
  const open = (id) => fitsEvent(c, id) && c.season - (h.seen?.[id] ?? -99) >= HEALTH.sameGap;
  const hits = { tief: [], amt_krank: [], herz: [] };
  for (const idx of squad(c)) if (!playerOf(c, idx).custom && rng.next() < depressionRate(playerOf(c, idx).age)) hits.tief.push({ idx });
  for (const [role, x] of Object.entries(c.staff ?? {})) if (x?.name && !x.playing && rng.next() < HEALTH.longSick) hits.amt_krank.push({ role });
  for (const p of people(c)) if ((p.kind === 'amt' && c.staff?.[p.role]) || p.kind === 'ah') if (rng.next() < heartRate(p.age, p.female)) hits.herz.push({ key: p.key });
  // Erst die Art, dann der Mensch: sonst wäre es fast immer dieselbe Geschichte.
  const ids = Object.keys(hits).filter((id) => hits[id].length && open(id));
  if (!ids.length) return null;
  const id = rng.pick(ids);
  return { id, ...rng.pick(hits[id]), round: rng.int(1, Math.max(1, c.fixtures.length - 1 - HEALTH.calm)), club: humanClub(c).id };
}

// --- Jede Woche -------------------------------------------------------------------------------------------------------
export function healthWeek(c) {
  if (!LIFEPATHS.on || !c.week || !c.fixtures?.length) return;
  const h = (c.health ??= {});
  planSeason(c, h);
  comeBack(c, h);
  lowWeek(c, h);
  flu(c, h);
  // Derby, frische Diagnose und Feier gehen vor.
  if (c.week.event || derbyThisWeek(c) || c.flags?.injuryNews || c.flags?.invalid) return;
  [lowVisit, laterWeek, heavyCase, collapse, kneeFear, retrain, care, slump].some((f) => f(c, h));
}

export function setEvent(c, id, ctx, members = []) {
  const def = HEALTH_EVENTS[id] ?? AFTER_EVENTS[id];
  c.week.event = { id, ctx, members, text: def.text(c, ctx), options: def.options.map((o) => (typeof o.label === 'function' ? o.label(c, ctx) : o.label)), choice: null, result: null, story: 'Vereinsleben' };
  (c.eventLog ??= []).push({ id, season: c.season, round: c.round });
  if (c.eventLog.length > 40) c.eventLog.shift();
  return true;
}

// Jeder Kranke schreibt etwas anderes.
const FLU_LINES = () => [
  tr('Grippe. Ich liege flach.', "Flu. I'm flat on my back."),
  tr('39 Fieber. Sonntag bin ich raus.', "Temperature of 39. I'm out on Sunday."),
  tr('Mich hat die Grippe erwischt. Diese Woche wird das nichts.', "The flu has got me. No chance this week."),
  tr('Der Arzt sagt Grippe und eine Woche Bett.', 'The doctor says flu and a week in bed.'),
  tr('Kopf, Glieder, alles tut weh. Ich bleibe zu Hause.', "Head, arms, legs, everything aches. I'm staying home."),
  tr('Grippe, leider. Ich will euch nicht anstecken.', "Flu, sorry. I don't want to pass it on to you."),
  tr('Ich huste seit gestern durch. Ohne mich am Sonntag.', "I've been coughing since yesterday. Count me out on Sunday."),
  tr('Bin krankgeschrieben. Nächste Woche wieder.', "I've been signed off sick. Back next week."),
  tr('Zu Hause liegen alle mit Grippe, ich jetzt auch.', 'The whole family is down with the flu, and now me too.'),
  tr('Schüttelfrost. Ich lege mich wieder hin.', "I've got the shivers. Going back to bed."),
  tr('Ich komme gerade kaum die Treppe hoch. Grippe.', 'I can hardly get up the stairs right now. Flu.'),
  tr('Fieber und Tee statt Fußball. Viel Erfolg euch!', 'Fever and tea instead of football. Good luck to you all!'),
];
// Grippe: Jeder im Kader bekommt sie mit der Rate der Bevölkerung, alle in derselben Woche (Modell: Sie stecken sich beim Training an).
function flu(c, h) {
  if (h.flu !== c.round) return;
  h.flu = null;
  const rng = own(c, 103);
  const sick = squad(c).filter((i) => rng.next() < HEALTH.flu && fit(c, i));
  const lines = FLU_LINES();
  sick.forEach((i, k) => {
    const text = lines[(c.season + k) % lines.length];
    away(c, i, 1, text);
    const line = c.week.chat.find((x) => x.from === i);
    if (line) line.text = text;
  });
  // Die Entscheidung nur alle paar Jahre, sonst liest man jeden Winter dasselbe.
  if (sick.length < 2 || c.week.event || derbyThisWeek(c) || c.season - (h.fluTold ?? -99) < HEALTH.fluGap) return;
  h.fluTold = c.season;
  setEvent(c, 'grippe', { names: sick.map((i) => first(c, i)), s: sick[0] }, sick);
}

function heavyCase(c, h) {
  const d = h.due;
  if (!d || c.round < d.round) return false;
  if (d.club !== humanClub(c).id || !heavyOn(c) || c.round >= c.fixtures.length - HEALTH.calm) return (h.due = null), false;
  if (recentJoy(c)) return false;
  h.due = null;
  const told = (ctx, members) => ((h.last = c.season), ((h.seen ??= {})[d.id] = c.season), setEvent(c, d.id, ctx, members));
  if (d.id === 'tief') return squad(c).includes(d.idx) && fit(c, d.idx) && told({ s: d.idx }, [d.idx]);
  if (d.id === 'amt_krank') {
    const x = c.staff?.[d.role];
    return !!x?.name && !x.playing && told({ name: x.name, role: d.role });
  }
  const p = people(c).find((x) => x.key === d.key);
  return !!p && told({ name: p.name, role: p.role ?? null, old: p.idx });
}

// Kurs und Defibrillator ändern nur, wie es erzählt wird und was die Mannschaft daraus mitnimmt – überleben wird der Mann immer.
function collapse(c, h) {
  if (h.collapse || !heavyOn(c) || !fitsEvent(c, 'zusammenbruch') || c.season <= HEALTH.from || c.season - (h.last ?? -99) < HEALTH.gap || recentJoy(c)) return false;
  if (!own(c, 131).chance(HEALTH.collapse / c.fixtures.length)) return false;
  h.collapse = h.last = c.season;
  saved(c); // Wochen später steht er wieder am Zaun
  return setEvent(c, 'zusammenbruch', {});
}

// Langzeitkranker Ehrenamtler: Sein Eintrag wartet in h.sick, bis er zurück ist.
function comeBack(c, h) {
  const s = h.sick;
  if (!s || (--s.left > 0 && s.season === c.season)) return;
  h.sick = null;
  const holder = c.staff[s.role];
  if (holder && !holder.sub) {
    c.week.chat.push({ from: null, text: tr(`${s.rec.name} ist wieder gesund. Das Amt lässt er ${holder.name}, helfen will er trotzdem.`, `${s.rec.name} is well again. He leaves the post to ${holder.name}, but still wants to lend a hand.`), time: 'Do 18:45' });
    return;
  }
  c.staff[s.role] = s.rec;
  c.week.chat.push({ from: null, text: tr(`${s.rec.name} ist wieder da. Im Vereinsheim stehen alle auf und klatschen.${holder ? ` ${short(holder.name)} gibt ihm den Schlüssel zurück.` : ''}`, `${s.rec.name} is back. Everyone in the clubhouse stands up and applauds.${holder ? ` ${short(holder.name)} hands him back the key.` : ''}`), time: 'Do 18:45' });
}

// Nach einem Kreuzbandriss: career.js meldet, dass die Pause vorbei ist.
export function kneeBack(c, idx, injury) {
  if (!LIFEPATHS.on || injury?.type !== 'kreuzband' || !humanClub(c).squad.includes(idx) || isCoach(c, idx)) return;
  const rng = createRng(hashSeed(c.seed ?? 0, c.season, c.round, idx, 107));
  c.players[idx].knee = { season: c.season, fear: rng.chance(HEALTH.fear) };
}
function kneeFear(c) {
  const s = squad(c).find((i) => c.players[i]?.knee?.fear && fit(c, i));
  if (s == null) return false;
  c.players[s].knee.fear = false;
  return setEvent(c, 'knie_angst', { s }, [s]);
}
// Reißt das Band noch einmal? Je Einsatz, verteilt auf zwei Saisons (injuries.js).
export function tearsAgain(c, idx, round) {
  const k = LIFEPATHS.on && c.players[idx]?.knee;
  if (!k || c.season - k.season >= HEALTH.againSeasons) return false;
  const total = HEALTH.again[playerOf(c, idx).age < 25 ? 0 : 1];
  const each = 1 - (1 - total) ** (1 / (HEALTH.againSeasons * Math.max(1, c.fixtures.length)));
  return createRng(hashSeed(c.seed ?? 0, c.season, round, idx, 109)).next() < each;
}

// Sportinvalidität (injuries.js): Wer kein Amt bekommt, meldet sich später noch einmal.
export function invalidOut(c, idx) {
  const a = LIFEPATHS.on && c.alumni.find((x) => x.idx === idx);
  if (a) a.invalid = { season: c.season, round: c.round };
}
// Wer nach einer Verletzung nie wieder spielen kann und noch keine Aufgabe hat, kommt später mit einem Plan zurück.
function retrain(c) {
  const a = (c.alumni ?? []).find((x) => x.invalid && (c.season > x.invalid.season || c.round - x.invalid.round >= 6));
  if (!a) return false;
  delete a.invalid;
  return a.role === 'Ehrenmitglied' ? setEvent(c, 'umschulung', { name: a.name, old: a.idx }) : false;
}

function care(c, h) {
  if (c.season < 2 || !fitsEvent(c, 'vorsorge') || c.round < (h.careRound ?? 1) || c.season - (h.asked ?? -99) < 2) return false;
  if (!h.aid) return (h.asked = c.season), setEvent(c, 'vorsorge', {});
  if (h.aed || c.cash < HEALTH.aed * 3) return false;
  h.asked = c.season;
  return setEvent(c, 'defi', {});
}

function slump(c, h) {
  if (h.slump === c.season || c.round < 3) return false;
  const s = squad(c).filter((i) => (c.players[i]?.form ?? 0) <= -0.6 && fit(c, i))[0];
  if (s == null || !own(c, 113).chance(0.25)) return false; // Spielwert
  h.slump = c.season;
  // Ansprechpartner der Mannschaft (afterwards.js offenes_ohr): Er hat schon mit ihm geredet.
  if (h.talk != null && h.talk !== s && squad(c).includes(h.talk)) {
    adjustForm(c, s, 0.2);
    c.week.chat.push({ from: h.talk, text: tr(`Hab lange mit ${first(c, s)} geredet. Frag ihn ruhig auch mal.`, `Had a long talk with ${first(c, s)}. Do ask him too.`), time: 'Di 21:15' });
  }
  return setEvent(c, 'formtief', { s }, [s]);
}

// --- Texte ------------------------------------------------------------------------------------------------------------
const HELP = () => tr('Geht es dir selbst so? Reden hilft: TelefonSeelsorge, 0800 1110111, kostenlos und rund um die Uhr.', 'Feeling like this yourself? Talking helps. You can find a helpline at findahelpline.com.');
const sickText = (x) => tr(`${x.name} (${roleLabel(x.role)}) ist krank, und es wird dauern. „Sechs Wochen mindestens“, sagt der Arzt.`, `${x.name} (${roleLabel(x.role)}) is ill, and it will take time. "Six weeks at least," the doctor says.`);
// Amt freigeben, der Eintrag wartet auf die Rückkehr.
function pause(c, x, sub = null) {
  c.health.sick = { role: x.role, rec: c.staff[x.role], left: own(c, 127).int(...HEALTH.longWeeks), season: c.season };
  c.staff[x.role] = sub;
}
const quits = (c, s) => {
  const name = playerOf(c, s).name;
  endCareer(c, s, null);
  chronicle(c, tr(`${name} hört nach einem Kreuzbandriss auf.`, `${name} retires after a torn cruciate ligament.`), 'karriereende', { [`p${s}`]: name });
};
const retrained = (c, x, role) => {
  const a = c.alumni.find((y) => y.idx === x.old);
  if (a) a.role = role;
  adjustMood(c, 0.04);
  return role === 'Jugendtrainer'
    ? tr(`Vier Wochen später steht ${short(x.name)} mit der Pfeife auf dem Platz, und zwölf Kinder rennen auf ihn zu.`, `Four weeks later ${short(x.name)} is out on the pitch with a whistle, and twelve children come running towards him.`)
    : tr(`${short(x.name)} besteht die Prüfung. Sein erstes Spiel pfeift er am Samstag bei der E-Jugend, und die halbe Mannschaft schaut zu.`, `${short(x.name)} passes the exam. On Saturday he referees his first match, an under-11s game, and half the team comes to watch.`);
};

export const HEALTH_EVENTS = {
  grippe: {
    weight: 0,
    needs: () => null, // wird nie gezogen, nur gesetzt (healthWeek)
    text: (c, x) => tr(`${list(x.names)} haben Grippe und liegen im Bett. Sollen die anderen trotzdem trainieren?`, `${list(x.names)} have the flu and are in bed. Should the others train anyway?`),
    options: [
      {
        label: tr('Das Training fällt aus', 'Training is cancelled'),
        effect: (c) => {
          for (const i of squad(c)) adjustFitness(c, i, -0.03);
          return tr('Kein Training, keine neuen Kranken. Am Sonntag fehlt dafür etwas Luft.', 'No training, no new cases. But a little breath will be missing on Sunday.');
        },
      },
      {
        label: tr('„Bis Sonntag bist du doch wieder fit?“', '"You\'ll be fit again by Sunday, won\'t you?"'),
        effect: outcome([
          { w: 2, run: (c, x) => ((c.players[x.s].awayWeeks = 0), sitOut(c, x.s, 'yes'), adjustForm(c, x.s, -0.6), adjustFitness(c, x.s, -0.25), tr(`${first(c, x.s)} kommt am Sonntag, blass und mit Schal. Mehr als eine Viertelstunde Kraft hat er nicht.`, `${first(c, x.s)} turns up on Sunday, pale and wearing a scarf. He has strength for a quarter of an hour, no more.`)) },
          { w: 2, run: (c, x) => (away(c, x.s, 3, tr('Rückfall. Der Arzt hat mir zwei weitere Wochen Sport verboten.', 'Relapse. The doctor has banned me from sport for another two weeks.')), tr(`${first(c, x.s)} trainiert mit und liegt am Freitag wieder im Bett. Der Arzt verbietet ihm zwei weitere Wochen Sport, weil eine Grippe aufs Herz gehen kann.`, `${first(c, x.s)} trains and is back in bed by Friday. The doctor bans him from sport for another two weeks, because flu can affect the heart.`)) },
          { w: 1, run: (c, x) => ((c.players[x.s].grumpy = 1), tr(`„Ich habe 39 Fieber“, sagt ${first(c, x.s)} und legt auf.`, `"I have a temperature of 39," says ${first(c, x.s)}, and hangs up.`)) },
        ]),
      },
      {
        label: tr('Wer hustet, bleibt zu Hause', 'Anyone with a cough stays at home'),
        effect: outcome([
          { w: 3, run: () => tr('Zum Training kommen nur die Gesunden. Die anderen schlafen sich aus.', 'Only the healthy ones come to training. The others sleep it off.') },
          {
            w: 1,
            run: (c, x, rng) => {
              const rest = squad(c).filter((i) => fit(c, i));
              if (!rest.length) return tr('Zum Training kommen nur die Gesunden.', 'Only the healthy ones come to training.');
              const i = rng.pick(rest);
              away(c, i, 1, tr('Jetzt hat es mich auch erwischt.', "Now I've got it too."));
              return tr(`Am Samstag meldet sich auch noch ${first(c, i)} ab. Den Rest hat es verschont.`, `On Saturday ${first(c, i)} has to pull out as well. The others have been spared.`);
            },
          },
        ]),
      },
    ],
  },

  amt_krank: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) => sickText(x),
    options: [
      {
        label: tr('Jemand aus der Mannschaft springt ein', 'Someone from the team stands in'),
        effect: (c, x) => {
          const sub = squadCandidates(c, x.role, { playerOf, squad: squad(c) })[0];
          pause(c, x, sub ? { idx: sub.idx, name: sub.name, playing: true, since: c.season, sub: true } : null);
          return sub
            ? tr(`${short(sub.name)} übernimmt, bis ${short(x.name)} wieder da ist. Zur Einarbeitung bekommt er drei handgeschriebene Seiten.`, `${short(sub.name)} takes over until ${short(x.name)} is back. To help him settle in, he is given three handwritten pages.`)
            : tr('Es findet sich niemand, der Zeit hat. Das Amt ruht, bis er zurück ist.', 'Nobody can spare the time. The post stays vacant until he is back.');
        },
      },
      {
        label: tr('Das Amt neu vergeben', 'Give the post to someone else'),
        effect: (c, x) => {
          c.staff[x.role] = null;
          adjustMood(c, -0.03);
          return tr(`Das Amt ist frei. ${short(x.name)} sagt, er versteht das. Seine Tasse nimmt er mit nach Hause.`, `The post is vacant. ${short(x.name)} says he understands. He takes his mug home with him.`);
        },
      },
      {
        label: tr('Der Platz bleibt frei, bis er zurück ist', 'His place stays open until he is back'),
        effect: (c, x) => (pause(c, x), tr(`Die Mannschaft schickt eine Karte, auf der alle unterschrieben haben. ${short(x.name)} stellt sie auf den Nachttisch.`, `The team sends a card signed by everyone. ${short(x.name)} puts it on his bedside table.`)),
      },
    ],
  },

  herz: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) =>
      tr(
        `${x.name} (${x.role ? roleLabel(x.role) : 'Alte Herren'}) war beim Arzt. Das Herz. Es ist früh erkannt und gut zu behandeln, aber er soll kürzertreten.`,
        `${x.name} (${x.role ? roleLabel(x.role) : 'old boys'}) has been to the doctor. It's his heart. It was caught early and can be treated well, but he has to slow down.`,
      ),
    options: [
      {
        label: (c, x) => (x.role ? tr('Die Arbeit auf mehrere verteilen', 'Share the work among several people') : tr('Er spielt nur noch, wenn die Ärztin zustimmt', 'He only plays if his doctor agrees')),
        effect: (c, x) =>
          x.role
            ? tr(`Drei Leute tragen sich in die Liste ein. ${short(x.name)} bleibt und macht nur noch, was ihm Spaß macht.`, `Three people sign up. ${short(x.name)} stays on and only does the parts he enjoys.`)
            : tr(`Die Ärztin erlaubt ihm lockeres Spielen. ${short(x.name)} hält sich daran, meistens.`, `The doctor allows him to play at an easy pace. ${short(x.name)} sticks to it, most of the time.`),
      },
      {
        label: tr('Ihn mit Dank verabschieden', 'Thank him and let him go'),
        effect: (c, x) => (stopsWork(c, x), tr(`Es gibt Blumen und einen festen Platz am Stammtisch. ${short(x.name)} sagt, die Ruhe tut ihm gut.`, `There are flowers and a permanent seat at the regulars' table. ${short(x.name)} says the rest is doing him good.`)),
      },
      {
        label: tr('Ihn selbst entscheiden lassen', 'Let him decide for himself'),
        effect: outcome([
          { w: 2, run: (c, x) => tr(`${short(x.name)} fragt noch einmal seine Ärztin und macht weiter, nur langsamer.`, `${short(x.name)} asks his doctor once more and carries on, just more slowly.`) },
          { w: 1, run: (c, x) => (stopsWork(c, x), tr(`${short(x.name)} schläft eine Nacht darüber und hört auf. Zuschauen kommt er weiter.`, `${short(x.name)} sleeps on it and stops. He still comes to watch.`)) },
        ]),
      },
    ],
  },

  tief: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) => tr(`${first(c, x.s)} ist seit Wochen still und kommt kaum noch zum Training. Am Telefon sagt er leise: „Ich schlafe kaum noch und freue mich auf nichts mehr. Nicht mal auf Fußball.“`, `${first(c, x.s)} has been quiet for weeks and hardly comes to training any more. On the phone he says softly: "I hardly sleep, and I don't look forward to anything any more. Not even football."`),
    options: [
      {
        label: tr('Zuhören und mit ihm einen Termin beim Arzt machen', 'Listen, and make a doctor\'s appointment with him'),
        effect: (c, x) => (low(c, x.s, 'arzt'), `${tr(`Ihr redet eine Stunde. Am Morgen fährst du ihn zu seiner Hausärztin. Sein Platz in der Mannschaft bleibt frei.`, `You talk for an hour. In the morning you drive him to his GP. His place in the team stays open.`)} ${HELP()}`),
      },
      {
        label: tr('„Komm zum Training, das lenkt dich ab“', '"Come to training, it\'ll take your mind off things"'),
        effect: (c, x) => (low(c, x.s, 'druck'), `${tr(`${first(c, x.s)} kommt, sitzt lange in der Kabine und fährt wieder nach Hause. Am Abend ruft seine Schwester an: Er braucht jetzt Ruhe und einen Arzt.`, `${first(c, x.s)} comes, sits in the dressing room for a long time and drives home again. In the evening his sister calls: he needs rest now, and a doctor.`)} ${HELP()}`),
      },
      {
        label: tr('Ihm Zeit geben und jede Woche anrufen', 'Give him time and call every week'),
        effect: (c, x) => (low(c, x.s, 'zeit'), `${tr(`${first(c, x.s)} ist froh, dass niemand drängt. Jeden Mittwoch klingelt jetzt sein Telefon.`, `${first(c, x.s)} is glad that nobody is pushing him. Every Wednesday his phone now rings.`)} ${HELP()}`),
      },
    ],
  },

  tief_besuch: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c, x) => tr(`${first(c, x.s)} steht beim Training am Zaun, zum ersten Mal seit Langem. Er ist in Behandlung, und es wird langsam besser. Mitspielen will er noch nicht.`, `${first(c, x.s)} is standing by the fence at training, for the first time in a long while. He is getting treatment and things are slowly improving. He doesn't want to play yet.`),
    options: [
      {
        label: tr('„Schön, dass du da bist“', '"Good to see you"'),
        effect: (c, x) => tr(`Mehr braucht es nicht. Einer holt ihm einen Kaffee, und ${first(c, x.s)} bleibt bis zum Schluss.`, `Nothing more is needed. Someone gets him a coffee, and ${first(c, x.s)} stays until the end.`),
      },
      {
        label: tr('Fragen, wann er wieder spielt', 'Ask when he will play again'),
        effect: (c, x) => {
          if (c.health.low) c.health.low.left += 3;
          return tr(`${first(c, x.s)} zuckt mit den Schultern und geht früher nach Hause. Es war noch zu früh für diese Frage.`, `${first(c, x.s)} shrugs and goes home early. It was too soon for that question.`);
        },
      },
      {
        label: tr('Ihn die Bälle aufpumpen lassen', 'Let him pump up the balls'),
        effect: (c, x) => tr(`Eine kleine Aufgabe, ganz ohne Druck. Nächste Woche ist ${first(c, x.s)} wieder da und hat die Pumpe schon in der Hand.`, `A small job with no pressure at all. Next week ${first(c, x.s)} is back, with the pump already in his hand.`),
      },
    ],
  },

  knie_angst: {
    weight: 0,
    needs: () => null,
    text: (c, x) => tr(`Das Knie von ${first(c, x.s)} ist wieder gesund, sagt der Arzt. Im Training zieht er trotzdem in jedem Zweikampf zurück. „Ich warte immer auf das Knacken.“`, `The doctor says ${first(c, x.s)}'s knee has healed. In training he still pulls out of every tackle. "I keep waiting for it to go again."`),
    options: [
      {
        label: tr('Ihn mit jemandem reden lassen, der das auch hatte', 'Let him talk to someone who has been through it'),
        effect: outcome([
          { w: 2, run: (c, x) => (adjustForm(c, x.s, 0.2), tr(`Die beiden sitzen lange auf der Bank. Am Donnerstag geht ${first(c, x.s)} zum ersten Mal wieder richtig in den Zweikampf.`, `The two of them sit on the bench for a long time. On Thursday ${first(c, x.s)} goes into a proper tackle again for the first time.`)) },
          { w: 1, run: (c, x) => (away(c, x.s, 2, tr('Ich laufe noch zwei Wochen allein. Der Kopf braucht länger als das Knie.', "I'll run on my own for two more weeks. My head needs longer than my knee.")), tr('Es hilft ein bisschen. Zwei Wochen läuft er noch allein, dann will er es versuchen.', 'It helps a little. He will run on his own for two more weeks, then he wants to try.')) },
        ]),
      },
      {
        label: tr('„Du bist gesund. Sonntag spielst du.“', '"You\'re fit. You\'re playing on Sunday."'),
        effect: outcome([
          { w: 2, run: (c, x) => (adjustForm(c, x.s, -0.6), tr(`${first(c, x.s)} spielt und weicht jedem Zweikampf aus.`, `${first(c, x.s)} plays and avoids every tackle.`)) },
          { w: 1, run: (c, x) => ((c.players[x.s].grumpy = 2), tr(`„Es ist mein Knie“, sagt ${first(c, x.s)}. Mehr sagt er an dem Abend nicht.`, `"It's my knee," says ${first(c, x.s)}. That is all he says that evening.`)) },
          { w: (c) => (canLose(c) ? 1 : 0), run: (c, x) => { const n = first(c, x.s); quits(c, x.s); return tr(`${n} gibt nach dem Training sein Trikot ab. Er will wieder Sport machen, aber einen ohne Gegner.`, `After training ${n} hands in his shirt. He wants to do sport again, but one without opponents.`); } },
        ]),
      },
      {
        label: tr('Ihm Zeit lassen: drei Wochen ohne Zweikämpfe', 'Give him time: three weeks without tackles'),
        effect: outcome([
          { w: 4, run: (c, x) => (away(c, x.s, 3, tr('Ich trainiere mit, aber noch ohne Zweikämpfe.', "I'm training, but no tackles yet.")), tr(`Drei Wochen nur laufen, passen und schießen. Dann fragt ${first(c, x.s)} selbst, ob er wieder richtig mitmachen darf.`, `Three weeks of nothing but running, passing and shooting. Then it is ${first(c, x.s)} who asks if he can join in properly again.`)) },
          { w: (c) => (canLose(c) ? 1 : 0), run: (c, x) => { const n = first(c, x.s); quits(c, x.s); return tr(`${n} denkt lange nach und hört auf. Er fährt jetzt Rad und kommt zu jedem Heimspiel.`, `${n} thinks about it for a long time and stops. He cycles now and comes to every home game.`); } },
        ]),
      },
    ],
  },

  umschulung: {
    weight: 0,
    needs: () => null,
    text: (c, x) => tr(`${x.name} steht nach langer Zeit wieder in der Tür. Spielen kann er nicht mehr, aber er hat einen Zettel dabei: Lehrgänge für Trainer und Schiedsrichter. „Ich will wieder dazugehören.“`, `After a long time ${x.name} is standing in the doorway again. He can't play any more, but he has brought a leaflet: courses for coaches and referees. "I want to be part of it again."`),
    options: [
      { label: tr('Trainerschein: Er übernimmt eine Jugendmannschaft', 'Coaching badge: he takes on a youth team'), effect: (c, x) => retrained(c, x, 'Jugendtrainer') },
      { label: tr('Schiedsrichter: Er pfeift für unseren Verein', 'Referee: he officiates on behalf of our club'), effect: (c, x) => retrained(c, x, 'Schiedsrichter') },
      { label: tr('Ihm die Wahl lassen', 'Leave the choice to him'), effect: (c, x, rng) => retrained(c, x, rng.pick(['Jugendtrainer', 'Schiedsrichter'])) },
    ],
  },

  vorsorge: {
    weight: 0,
    needs: () => null,
    text: () => tr('Nach dem Training fragt jemand: „Was machen wir eigentlich, wenn hier einer umkippt?“ Keiner weiß es genau.', 'After training someone asks: "What do we actually do if somebody collapses here?" Nobody really knows.'),
    options: [
      {
        label: tr(`Zwei von uns machen den Erste-Hilfe-Kurs (${euroFmt(Math.round(HEALTH.aid))})`, `Two of us take the first aid course (${euroFmt(Math.round(HEALTH.aid))})`),
        effect: (c) => {
          book(c, tr('Erste-Hilfe-Kurs für zwei', 'First aid course for two'), -Math.round(HEALTH.aid));
          c.health.aid = c.season;
          return tr('Einen Samstag lang üben die beiden an einer Puppe. Am Montag zeigen sie es allen anderen: prüfen, rufen, drücken.', 'The two of them spend a Saturday practising on a dummy. On Monday they show everyone else: check, call, press.');
        },
      },
      {
        label: tr('Alle ab 35 gehen zum Gesundheits-Check, den zahlt die Kasse', 'Everyone over 35 goes for a health check, covered by health insurance'),
        effect: (c) => {
          c.health.check = c.season;
          return tr('Im Wartezimmer sitzen lauter bekannte Gesichter. Bei zweien ist der Blutdruck zu hoch. Gut, dass sie es jetzt wissen.', 'The waiting room is full of familiar faces. Two of them have high blood pressure. Good that they know now.');
        },
      },
      { label: tr('Darüber reden wir ein andermal', "We'll talk about it another time"), effect: () => tr('Das Thema bleibt liegen. Es kommt bestimmt wieder.', 'The subject is left for now. It is sure to come up again.') },
    ],
  },

  defi: {
    weight: 0,
    needs: () => null,
    text: () => tr('Die beiden Ersthelfer haben einen Vorschlag: ein Defibrillator neben der Eingangstür. „Bei einem Herzstillstand zählt jede Minute.“', 'The two first-aiders have a suggestion: a defibrillator next to the front door. "When a heart stops, every minute counts."'),
    options: [
      {
        label: tr(`Kaufen (${euroFmt(HEALTH.aed)})`, `Buy one (${euroFmt(HEALTH.aed)})`),
        effect: (c) => {
          book(c, tr('Defibrillator fürs Vereinsheim', 'Defibrillator for the clubhouse'), -HEALTH.aed);
          c.health.aed = c.season;
          chronicle(c, tr('Im Vereinsheim hängt jetzt ein Defibrillator.', 'There is now a defibrillator in the clubhouse.'), 'meilenstein');
          return tr('Er hängt neben der Tür, gut sichtbar. Alle hoffen, dass ihn nie jemand braucht.', 'It hangs next to the door, easy to see. Everyone hopes that nobody will ever need it.');
        },
      },
      { label: tr('Im Moment nicht', 'Not at the moment'), effect: () => tr('Die Ersthelfer nicken. In zwei Jahren fragen sie noch einmal.', 'The first-aiders nod. They will ask again in two years.') },
    ],
  },

  zusammenbruch: {
    weight: 0,
    heavy: true,
    needs: () => null,
    text: (c) => {
      const { aid, aed } = c.health ?? {};
      const help = !aid
        ? tr('Alle laufen durcheinander, bis jemand den Notruf wählt. Die Stimme am Telefon sagt an, was zu tun ist.', 'Everyone runs around until somebody calls the emergency number. The voice on the phone tells them what to do.')
        : aed
          ? tr('Unsere Ersthelfer wissen, was zu tun ist, und der Defibrillator hängt gleich neben der Tür.', 'Our first-aiders know what to do, and the defibrillator is right next to the door.')
          : tr('Unsere Ersthelfer wissen, was zu tun ist: prüfen, rufen, drücken.', 'Our first-aiders know what to do: check, call, press.');
      return `${tr('Beim Training bricht am Spielfeldrand ein Zuschauer zusammen.', 'During training a spectator collapses at the side of the pitch.')} ${help} ${tr('Als der Rettungswagen losfährt, sagt die Notärztin: „Er kommt durch.“', 'As the ambulance pulls away, the emergency doctor says: "He\'ll pull through."')}`;
    },
    options: [
      {
        label: (c) => (c.health?.aid ? tr('Den Ersthelfern vor allen danken', 'Thank the first-aiders in front of everyone') : tr(`Zwei von uns machen jetzt den Erste-Hilfe-Kurs (${euroFmt(Math.round(HEALTH.aid))})`, `Two of us now take the first aid course (${euroFmt(Math.round(HEALTH.aid))})`)),
        effect: (c) => {
          adjustMood(c, 0.05);
          if (c.health.aid) return tr('Die beiden werden rot. „Das hätte jeder gemacht“, sagen sie. Eben nicht jeder, sagt die Mannschaft und klatscht.', 'The two of them blush. "Anyone would have done it," they say. Not anyone, says the team, and applauds.');
          book(c, tr('Erste-Hilfe-Kurs für zwei', 'First aid course for two'), -Math.round(HEALTH.aid));
          c.health.aid = c.season;
          return tr('Es melden sich elf Leute für zwei Plätze. Beim nächsten Mal weiß hier jemand, was zu tun ist.', 'Eleven people sign up for two places. Next time, someone here will know what to do.');
        },
      },
      {
        label: tr('Ihn im Krankenhaus besuchen', 'Visit him in hospital'),
        effect: (c) => (adjustMood(c, 0.03), tr('Ihr bringt ihm einen Schal mit. Er will wissen, wie das Training ausgegangen ist.', 'You bring him a scarf. He wants to know who won the training match.')),
      },
      {
        label: tr('Das Training für heute beenden', 'End training for today'),
        effect: () => tr('Keiner hat noch Lust auf Fußball. Ihr sitzt zusammen im Vereinsheim, bis seine Frau anruft: Es geht ihm besser.', 'Nobody feels like football any more. You sit together in the clubhouse until his wife calls: he is feeling better.'),
      },
    ],
  },

  formtief: {
    weight: 0,
    needs: () => null,
    text: (c, x) => tr(`Bei ${first(c, x.s)} klappt gerade nichts. Er schießt vorbei, verstolpert Bälle und schaut nach jedem Fehler zur Bank.`, `Nothing is working for ${first(c, x.s)} at the moment. He shoots wide, stumbles over the ball and looks to the bench after every mistake.`),
    options: [
      {
        label: tr('Unter vier Augen fragen, was los ist', 'Ask him in private what is going on'),
        effect: outcome([
          { w: 2, run: (c, x) => (adjustForm(c, x.s, 0.5), tr(`${first(c, x.s)} ist froh, dass jemand fragt. Er denkt auf dem Platz zu viel nach. Ihr vereinbart eine einzige Aufgabe für Sonntag.`, `${first(c, x.s)} is glad that someone asks. He thinks too much on the pitch. You agree on one single task for Sunday.`)) },
          { w: 1, run: (c, x) => (adjustForm(c, x.s, 0.2), tr('„Alles gut.“ Das stimmt nicht ganz, aber er weiß jetzt, dass er kommen kann.', '"All good." That isn\'t quite true, but now he knows he can come to you.')) },
        ]),
      },
      {
        label: tr('Ihn vor der Mannschaft ansprechen', 'Bring it up in front of the team'),
        effect: outcome([
          { w: 2, run: (c, x) => (adjustForm(c, x.s, -0.3), (c.players[x.s].grumpy = 1), tr(`${first(c, x.s)} schaut auf den Boden. Sein nächster Fehlpass kommt nach zwei Minuten.`, `${first(c, x.s)} looks at the floor. His next misplaced pass comes two minutes later.`)) },
          { w: 1, run: (c, x) => (adjustForm(c, x.s, 0.4), tr('Die anderen klopfen ihm auf die Schulter. So eine Phase hatte hier schon jeder.', 'The others pat him on the back. Everyone here has been through a spell like this.')) },
        ]),
      },
      {
        label: tr('Eine Woche Pause: kein Spiel, nur Spaß am Ball', 'A week off: no match, just fun with the ball'),
        effect: (c, x) => (sitOut(c, x.s), (c.players[x.s].form = Math.max(-0.1, c.players[x.s].form ?? 0)), tr(`${first(c, x.s)} schaut am Sonntag zu und kickt am Dienstag mit den Kindern. Er lacht wieder.`, `${first(c, x.s)} watches on Sunday and has a kickabout with the kids on Tuesday. He is laughing again.`)),
      },
    ],
  },
};

function stopsWork(c, x) {
  if (x.role) c.staff[x.role] = null;
  else leaveOldBoys(c, x.old);
}

// Depression: Wochen bis zur Rückkehr. Mit ärztlicher Hilfe rund drei Monate, sonst länger, Druck macht es am längsten
// (Modell innerhalb der drei bis sechs Monate aus der Quelle).
const LOW_WEEKS = { arzt: 12, zeit: 15, druck: 18 };
function low(c, idx, way) {
  c.health.low = { idx, left: LOW_WEEKS[way], season: c.season };
  away(c, idx, 2, OUT());
  // Die Mannschaft nimmt Anteil, am meisten sein bester Freund (Spielwerte, bei der Rückkehr kommt alles zurück).
  adjustMood(c, -0.03);
  const f = friendOf(c, idx);
  if (f == null) return;
  adjustForm(c, f, -0.2);
  c.week.chat.push({ from: f, text: tr(`Ich fahre am Mittwoch bei ${first(c, idx)} vorbei. Einfach nur so.`, `I'm dropping by ${first(c, idx)}'s place on Wednesday. Just because.`), time: 'Mo 21:05' });
}
const friendOf = (c, idx) => relationsOfPlayer(c, idx).find((r) => !['rivalen', 'feinde'].includes(r.type) && !isCoach(c, r.other))?.other ?? null;
const OUT = () => tr('Ich setze noch aus. Danke für eure Nachrichten.', "I'm still sitting out. Thanks for your messages.");
function lowWeek(c, h) {
  const l = h.low;
  if (!l) return;
  const rec = c.players[l.idx];
  if (!rec || !squad(c).includes(l.idx)) return void (h.low = null);
  // Die Sommerpause zählt mit; der erste Besuch beim Training kommt trotzdem vor der Rückkehr.
  l.left = l.season === c.season ? l.left - 1 : Math.max(l.visit ? 0 : 3, l.left - 8);
  l.season = c.season;
  if (l.left > 0) return away(c, l.idx, 2, OUT());
  h.low = null;
  rec.awayWeeks = 0;
  rec.loyal = true;
  backFromInjury(c, l.idx, LOW_WEEKS.arzt);
  adjustMood(c, 0.03);
  const f = friendOf(c, l.idx);
  if (f != null) adjustForm(c, f, 0.2);
  later(c, 'offenes_ohr', AFTER.ear, { s: l.idx });
  c.week.chat = c.week.chat.filter((x) => x.from !== l.idx);
  if (rec.injuryWeeks > 0 || rec.ban?.games > 0) return;
  sitOut(c, l.idx, 'yes');
  c.week.chat.push({ from: l.idx, text: tr('Bin am Sonntag dabei. Es geht mir besser. Danke, dass ihr gewartet habt.', "I'm in on Sunday. I'm feeling better. Thank you for waiting for me."), time: 'Mi 19:30' });
}
// Rund einen Monat vor der Rückkehr kommt er zum ersten Mal wieder vorbei.
function lowVisit(c, h) {
  const l = h.low;
  if (!l || l.visit || l.left > 4) return false;
  l.visit = true;
  return setEvent(c, 'tief_besuch', { s: l.idx }, [l.idx]);
}
