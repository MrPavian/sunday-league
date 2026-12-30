// Termine mit Sponsoren (ROADMAP 83 b und d, Nutzerwunsch 2026-12-30): Der Verein sucht selbst nach Firmen und pflegt die, die er hat.
// Zeit ist knapp: drei Termine vor dem ersten Spieltag, danach einer je Woche – entweder jemanden ansprechen oder einen Sponsor besuchen
// oder zum Heimspiel einladen. Dafür meldet sich für die kleineren Flächen nicht mehr jedes Jahr von selbst jemand.
//
// QUELLEN: Kontakte im eigenen Verein nutzen (Spieler, Eltern, Ehemalige), Kontakt halten mit Karte, Besuch und Feedbackgespräch:
// Fußball-Verband Mittelrhein, EINSZUEINS 6-2019 (bonn.fvm.de, „Sponsoring: Tipps für Vereine“). Persönliche Bindung zählt mehr als
// Werbung: Broeksteeg 2025, Radboud-Universität. Regelmäßige Treffen lohnen sich: Sachsen-Broschüre Sportsponsoring
// (publikationen.sachsen.de, Artikel 13529). Alle Zahlen unten sind Spielwerte.
// Eingemessen über 5 Jahre in 6 Ligen (Geld aller Sponsoren, 100 % = früher einfach annehmen): früher annehmen 100, früher immer
// nachverhandeln 127; jetzt nur annehmen 89, annehmen und suchen 97, gut verhandeln und suchen 129.
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { jobName } from '../data/names.js';
import { humanClub, humanFixture, playerOf } from './career.js';
import { book } from './finances.js';
import { clubLegends } from './legends.js';
import { isCoach } from './personal.js';
import { adjustRel, bossOf, liveBans, makeOffer, SLOTS, slotsFor, sponsorsFor, standing } from './sponsors.js';
import { BRANCHEN } from './sponsorwish.js';

export const MEET = {
  on: true,
  before: 3, // Termine vor dem ersten Spieltag
  week: 1, // … und danach je Woche
  unasked: 0.7, // so oft fragt für eine Fläche außer der Brust von selbst jemand an
  way: { klinken: 0.3, kneipe: 0.45, spieler: 0.6, ehemalige: 0.6, empfehlung: 0.8 }, // Aussicht je Weg
  lage: 0.3, // wie sehr zählt, wie der Verein dasteht (sponsors.js standing)
  round: 35, // zwei Runden für den Tisch in der Kneipe: fünf Leute zu 3,50 € (Spielwert)
  stay: 2, // so viele Wochen steht ein Angebot während der Saison
  warm: 75, // ab so viel Zufriedenheit empfiehlt ein Sponsor den Verein weiter
  coffee: 5, // Besuch
  guest: { win: 8, draw: 3, loss: -2 }, // als Gast beim Heimspiel
};

// Beruf eines Spielers → Branche, in der er jemanden kennt.
const JOB_BRANCH = Object.fromEntries(
  Object.entries({
    lebensmittel: ['Bäcker', 'Metzger', 'Landwirt', 'Gemüsehändler', 'Konditor', 'Winzer'],
    gastro: ['Barista', 'Kellner', 'Pizzabäcker', 'Pizzabote', 'Koch', 'Gastwirt'],
    getraenke: ['Verkäufer im Getränkemarkt', 'Bierbrauer', 'DJ'],
    auto: ['Azubi Kfz-Mechatroniker', 'Mechatroniker', 'Taxifahrer', 'Fahrlehrer', 'Autoverkäufer', 'Busfahrer', 'Lagerist', 'Gabelstaplerfahrer'],
    gesundheit: ['Zahnarzt', 'Pflegekraft', 'Physiotherapeut', 'Ergotherapeut', 'Tierarzt', 'Orthopädietechniker', 'Optiker', 'Apotheker', 'Hausarzt', 'Rettungssanitäter'],
    koerper: ['Friseur', 'Tätowierer', 'Influencer'],
    freizeit: ['Fitnesstrainer', 'Sportlehrer', 'Tanzlehrer', 'Bademeister'],
    handwerk: ['Dachdecker', 'Elektriker', 'Tischler', 'Fliesenleger', 'Schornsteinfeger', 'Zimmermann', 'Glaser', 'Stuckateur', 'Heizungsbauer', 'Maler', 'Schlosser', 'Gärtner', 'Landschaftsgärtner'],
    bau: ['Maurer', 'Gerüstbauer', 'Kranführer', 'Baggerfahrer', 'Straßenbauer', 'Architekt', 'Bauingenieur'],
    finanzen: ['Versicherungsmakler', 'Steuerberater', 'Bankkaufmann', 'Immobilienmakler', 'Buchhalter'],
    handel: ['Kioskbesitzer', 'Handyladen-Betreiber', 'IT-Admin', 'Fahrradkurier', 'Paketbote'],
    dienst: ['Bestatter', 'Gebäudereiniger', 'Softwareentwickler', 'Webdesigner', 'Möbelpacker'],
  }).flatMap(([b, jobs]) => jobs.map((j) => [j, b])),
);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Wie viele Termine diese Woche noch frei sind. Gezählt wird je Saison und Spieltag.
const used = (c) => (c.meets?.season === c.season && c.meets.round === c.round ? c.meets.n : 0);
export const meetLeft = (c) => Math.max(0, (c.round === 0 ? MEET.before : MEET.week) - used(c));
const spend = (c) => (c.meets = { season: c.season, round: c.round, n: used(c) + 1 });

// Werbeflächen ohne Vertrag und ohne selbst gefundenen Interessenten.
export const freeSlots = (c) => slotsFor(c.level ?? 1).filter((slot) => !c.sponsors.some((s) => s.slot === slot) && !(c.offers ?? []).some((o) => o.slot === slot && o.hunted));

// Firmen, die man noch ansprechen kann (nicht dabei, nicht gesperrt, kein Konkurrenzschutz dagegen).
function firms(c, slot) {
  const level = c.level ?? 1;
  const taken = new Set([...c.sponsors, ...(c.offers ?? [])].map((s) => s.id));
  const banned = new Set(liveBans(c).map((b) => b.id));
  const shut = new Set(c.sponsors.filter((s) => s.exclusive).map((s) => s.branche));
  const open = sponsorsFor(level).filter((s) => !taken.has(s.id) && !banned.has(s.id) && !shut.has(s.branche));
  const big = open.filter((s) => (s.from ?? 1) >= 3);
  return slot === 'trikot' && level >= 5 && big.length ? big : open;
}

// Der Spieler, der diese Woche jemanden kennt (reihum, fest je Spieltag).
export function contactPlayer(c, slot) {
  const open = new Set(firms(c, slot).map((s) => s.branche));
  const list = humanClub(c).squad.filter((i) => !isCoach(c, i) && open.has(JOB_BRANCH[playerOf(c, i)?.profession]));
  if (!list.length) return null;
  const p = playerOf(c, list[(c.season * 7 + c.round) % list.length]);
  return { name: p.name, job: jobName(p.profession), branche: JOB_BRANCH[p.profession] };
}

// Die Wege zu einer neuen Firma, die gerade offenstehen: { id, label, note, p, cost }.
export function waysFor(c, slot) {
  const p = (id) => clamp(MEET.way[id] + MEET.lage * standing(c, {}), 0.1, 0.95);
  const mate = contactPlayer(c, slot);
  const legend = clubLegends(c).find((l) => !(c.farewell?.dead ?? []).some((d) => d.idx === l.idx && d.name === l.name));
  const fan = c.sponsors.find((s) => (s.rel ?? 50) >= MEET.warm);
  return [
    { id: 'klinken', label: tr('Klinken putzen', 'Go from door to door'), note: tr('Laden für Laden die Hauptstraße runter', 'shop by shop down the high street') },
    { id: 'kneipe', label: tr('In der Kneipe umhören', 'Ask around in the pub'), note: tr('Der Wirt kennt jeden', 'the landlord knows everyone'), cost: MEET.round },
    mate && { id: 'spieler', label: tr(`${mate.name} fragen`, `Ask ${mate.name}`), note: `${mate.job} · ${tr('kennt jemanden', 'knows someone')}: ${BRANCHEN[mate.branche]}`, branche: mate.branche },
    legend && { id: 'ehemalige', label: tr(`${legend.name} fragen`, `Ask ${legend.name}`), note: tr('Vereinslegende, überall gern gesehen', 'club legend, welcome everywhere') },
    fan && { id: 'empfehlung', label: tr('Empfehlung holen', 'Get a recommendation'), note: tr(`${bossOf(fan)} (${fan.name}) hört sich um`, `${bossOf(fan)} (${fan.name}) asks around`), not: fan.branche },
  ].filter(Boolean).map((w) => ({ ...w, p: p(w.id) }));
}

const FOUND = {
  klinken: (n) => tr(`Im siebten Laden klappt es: ${n} will mit euch reden.`, `It works in the seventh shop: ${n} wants to talk to you.`),
  kneipe: (n) => tr(`Nach der zweiten Runde rückt der Wirt mit einem Namen raus: ${n}.`, `After the second round the landlord comes up with a name: ${n}.`),
  spieler: (n, w) => tr(`${w.label.replace(/ fragen$/, '')} hat angerufen: ${n} ist dabei, wenn die Zahlen stimmen.`, `${w.label.replace(/^Ask /, '')} made a call: ${n} is in if the numbers are right.`),
  ehemalige: (n, w) => tr(`${w.label.replace(/ fragen$/, '')} musste nur einmal lächeln: ${n} will reden.`, `${w.label.replace(/^Ask /, '')} only had to smile once: ${n} wants to talk.`),
  empfehlung: (n) => tr(`Ein gutes Wort zur rechten Zeit: ${n} möchte euch kennenlernen.`, `A good word at the right time: ${n} would like to meet you.`),
};
const MISSED = {
  klinken: tr('Zwölf Läden, zwölfmal „Kommt nächstes Jahr wieder“.', 'Twelve shops, twelve times "come back next year".'),
  kneipe: tr('Viel Bier, viele Versprechen, kein Name.', 'Plenty of beer, plenty of promises, no name.'),
  spieler: tr('Der Chef hatte keine Zeit. Vielleicht ein andermal.', 'The boss had no time. Maybe another day.'),
  ehemalige: tr('Alle wollten ein Foto, keiner einen Vertrag.', 'Everyone wanted a photo, nobody a contract.'),
  empfehlung: tr('Diesmal hat keiner angebissen.', 'Nobody took the bait this time.'),
};

// Eine Firma ansprechen: kostet einen Termin. Klappt es, liegt ein Angebot auf dem Tisch (auch mitten in der Saison).
export function hunt(c, wayId, slot) {
  if (!MEET.on || meetLeft(c) <= 0 || !freeSlots(c).includes(slot)) return null;
  const w = waysFor(c, slot).find((x) => x.id === wayId);
  if (!w) return null;
  if (w.cost && c.cash < w.cost) return 'nocash';
  if (w.cost) book(c, tr('Runde in der Kneipe (Sponsorensuche)', 'Round in the pub (looking for sponsors)'), -w.cost);
  const rng = createRng((c.seed * 59 + c.season * 23 + c.round * 71 + used(c) * 7 + wayId.length * 3 + slot.length) >>> 0);
  spend(c);
  const all = firms(c, slot);
  const kind = (s) => s.trait === 'treu' || s.trait === 'grosszuegig'; // in der Kneipe sitzen die Geselligen
  const pool = all.filter((s) => (w.branche ? s.branche === w.branche : wayId === 'kneipe' ? kind(s) : s.branche !== w.not));
  if (rng.next() >= w.p || !(pool.length || all.length)) {
    c.sponsorNote = MISSED[wayId];
    return false;
  }
  const o = makeOffer(rng, rng.pick(pool.length ? pool : all), slot, c.level ?? 1, { hunted: true, until: c.round + MEET.stay, rel: wayId === 'empfehlung' ? 65 : wayId === 'klinken' ? 50 : 58 });
  (c.offers ??= []).push(o);
  c.sponsorNote = `${FOUND[wayId](o.name, w)} (${SLOTS[slot]})`;
  return true;
}

// Auf einen Kaffee beim Sponsor: einmal je Halbserie. Er sagt offen, ob er verlängern würde.
const half = (c) => c.season * 2 + (c.round >= (c.fixtures?.length ?? 10) / 2 ? 1 : 0);
export const canVisit = (c, s) => MEET.on && meetLeft(c) > 0 && s.coffee !== half(c);
export function visit(c, i) {
  const s = c.sponsors[i];
  if (!s || !canVisit(c, s)) return false;
  spend(c);
  s.coffee = half(c);
  adjustRel(s, MEET.coffee);
  const stays = (s.left ?? 1) > 1 || (s.rel ?? 50) + (s.trait === 'treu' ? 10 : 0) >= 55; // wie closeSponsors
  c.sponsorNote = stays
    ? tr(`Kaffee bei ${bossOf(s)}. „Wenn es so weitergeht, bleibe ich dabei.“`, `Coffee with ${bossOf(s)}. "If it goes on like this, I am staying."`)
    : tr(`Kaffee bei ${bossOf(s)}. „Ehrlich? Im Moment würde ich nicht verlängern.“`, `Coffee with ${bossOf(s)}. "Honestly? Right now I would not renew."`);
  return true;
}

// Als Gast zum Heimspiel: Das Ergebnis entscheidet, wie er nach Hause geht (finishRound).
const homeGame = (c) => humanFixture(c)?.home === humanClub(c).id;
export const canInvite = (c, s) => MEET.on && meetLeft(c) > 0 && homeGame(c) && s.guest !== c.season * 100 + c.round;
export function invite(c, i) {
  const s = c.sponsors[i];
  if (!s || !canInvite(c, s)) return false;
  spend(c);
  s.guest = c.season * 100 + c.round;
  c.sponsorNote = tr(`${bossOf(s)} kommt am Sonntag zum Heimspiel. Hoffentlich gibt es was zu sehen.`, `${bossOf(s)} is coming to the home game on Sunday. Let us hope there is something to see.`);
  return true;
}

// Nach dem Spieltag (hooks.js, die Runde ist schon weitergezählt): der Gast geht nach Hause.
export function finishRound(c) {
  if (!MEET.on) return;
  const r = c.fixtures?.[c.round - 1]?.find((f) => f.home === humanClub(c).id)?.result;
  for (const s of c.sponsors ?? []) {
    if (!r || s.guest !== c.season * 100 + c.round - 1) continue;
    const kind = r.home > r.away ? 'win' : r.home < r.away ? 'loss' : 'draw';
    adjustRel(s, MEET.guest[kind]);
    c.sponsorNote = {
      win: tr(`${bossOf(s)} stand beim ${r.home}:${r.away} am Geländer und hat mitgesungen.`, `${bossOf(s)} stood at the railing for the ${r.home}:${r.away} and sang along.`),
      draw: tr(`${bossOf(s)} fand das ${r.home}:${r.away} „ganz ordentlich“. Die Bratwurst war besser.`, `${bossOf(s)} called the ${r.home}:${r.away} "quite decent". The bratwurst was better.`),
      loss: tr(`${bossOf(s)} ging beim ${r.home}:${r.away} vor dem Abpfiff. „Der Verkehr, ihr wisst ja.“`, `${bossOf(s)} left before the end of the ${r.home}:${r.away}. "The traffic, you know."`),
    }[kind];
  }
}

// Neue Woche: Wer zu lange warten musste, hat sich anders entschieden; die Nachricht vom Gast steht auch in der Chatgruppe.
export function startWeek(c) {
  if (!MEET.on || c.round === 0) return;
  c.offers = (c.offers ?? []).filter((o) => o.hunted && o.until >= c.round);
  if (c.sponsorNote) c.week?.chat.push({ from: null, text: c.sponsorNote, time: 'Mo 08:15' });
}
