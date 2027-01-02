// Vorbereitung auf Reisen (ROADMAP 92, docs/RECHERCHE-LAGER-UND-REISEN.md): Trainingslager im Sommer und in der Winterpause mit Ort und
// Schwerpunkt, in der 1. Liga dazu die Werbereise nach Übersee. Abschlussfahrten macht ab der 3. Liga nur noch, wer gerade aufgestiegen ist
// (trip.js, tripOffered). Der Präsident bucht, den Schwerpunkt wählt dann sein Trainer. Stand in c.camps, gehört zum Verein (clubchange.js).
// SPIELWERTE, wo nicht anders vermerkt. Preise je Person mit Quelle: travel.js.
import { quote, tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { humanClub, humanFixture, playerOf, seasonOver } from './career.js';
import { starFans } from './bonuses.js';
import { backing, happy } from './deskmatters.js';
import { euroOf } from './europa.js';
import { adjustForm, adjustMood } from './events.js';
import { book } from './finances.js';
import { adjustFitness } from './fitness.js';
import { first } from './outcomes.js';
import { isCoach, isPresident } from './personal.js';
import { bookTour, tourGames } from './friendlies.js';
import { known, rehearse, styleNow } from './playidea.js';
import { relationOf, setRelation } from './relations.js';
import { chronicleOnce } from './sagas.js';
import { adjustRel } from './sponsors.js';
import { skipTournament, winterCupDue } from './tournament.js';
import { travelCost } from './travel.js';

export const CAMPS = { on: false };

// Orte. from/to: Ligastufen. Im Sommer fährt von der 3. Liga bis zur 1. Liga niemand in die Türkei, sondern in die Berge; im Winter ist es
// umgekehrt (QUELLE: dfb.de und bundesliga.com, 2026). good: wie viel der Schwerpunkt bringt.
export const SITES = {
  see: { when: 'sommer', from: 1, to: 7, flat: 40, good: 0, name: tr('Baggersee', 'Lake'), text: tr('Ein Wochenende im Zelt. Sportlich bringt es nichts.', 'A weekend in tents. Does nothing for fitness.') },
  sportschule: { when: 'sommer', from: 5, to: 12, good: 1, name: tr('Sportschule', 'Sports school'), text: tr('Zwei Nächte, Vollpension, Rasenplatz und Kraftraum.', 'Two nights, full board, grass pitch and gym.') },
  berge: { when: 'sommer', from: 8, to: 12, good: 1.5, name: tr('In den Bergen', 'In the mountains'), text: tr('Sechs Nächte auf 900 Metern: kühle Luft und zwei Einheiten am Tag.', 'Six nights at 900 metres: cool air and two sessions a day.') },
  belek: { when: 'winter', from: 4, to: 12, good: 1.5, name: 'Belek', text: tr('Sechs Tage Sonne, zwei Einheiten am Tag, abends Buffet.', 'Six days of sun, two sessions a day, buffet in the evening.') },
};
// Jedes Lager bringt Fitness und Eingespieltheit (Nutzerwunsch 2027-01-02), der Schwerpunkt entscheidet, was stärker wächst. Alles mal good:
// legs: Ausdauer der Mitfahrer, verblasst von Spieltag zu Spieltag (FADE). weeks: so viele Trainingswochen zählt es für die Spielidee, je nachdem,
// wie viele dabei sind. friends: neue Freundschaften (relations.js), sie spielen sich besser an. mood: Stimmung.
export const FOCUS = {
  kondition: { legs: 0.1, weeks: 1, friends: 1, mood: 0.05, name: tr('Kondition', 'Fitness'), text: tr('Doppelt so viel Ausdauer, dazu etwas Eingespieltheit.', 'Twice the stamina, plus some understanding between the players.') },
  spielidee: { legs: 0.05, weeks: 2, friends: 1, mood: 0.05, name: tr('Spielidee', 'Style of play'), text: tr('Die eingestellte Spielweise sitzt deutlich besser, dazu etwas Ausdauer.', 'The chosen style settles much further, plus some stamina.') },
  team: { legs: 0.05, weeks: 1, friends: 3, mood: 0.14, name: tr('Zusammenhalt', 'Team spirit'), text: tr('Neue Freundschaften und gute Stimmung, dazu etwas Ausdauer und Eingespieltheit.', 'New friendships and good morale, plus some stamina and understanding.') },
};
const FADE = 0.92; // je Spieltag: nach acht Spieltagen ist noch die Hälfte da
const FORM = 0.15; // wie bisher in der Sportschule
// Profis ab der 3. Liga: Der Verein zahlt alles, es fährt ein Stab mit, und das Hotel ist teurer. Keine Zahl für Profivereine gefunden.
const PRO = { from: 10, staff: 15, price: 2 };
export const clubPays = (c) => level(c) >= PRO.from;

// Werbereise. grant: Ligazuschuss je Verein mit Fernreise (QUELLE: 90min, 2024: 450.000 €). top: So viel kommt bei voller Bekanntheit dazu,
// damit sieben Tage rund 5 Mio. € und zwölf Tage rund 10 Mio. € bringen (QUELLE: 90min 2024, web.de 2017). price je Person: keine Quelle.
export const TOUR = {
  from: 12, people: 45, grant: 450000, top: 4550000, share: 0.05,
  days: { 7: { games: 2, pay: 1, price: 6000, form: -0.06, fit: -0.07, happy: -6, rel: 4, pop: 0.2 }, 12: { games: 4, pay: 2.1, price: 9000, form: -0.12, fit: -0.12, happy: -12, rel: 7, pop: 0.35 } },
  shop: 2000000, fade: 0.8,
};
// hours: Flug und zone: Zeitunterschied im Sommer (USA: Abendzeitung 2019 zur Westküste; die anderen: gerundet). pay: Markt (Spielwert).
// Vereine und Orte sind erfunden.
export const REGIONS = {
  asien: { name: tr('Asien', 'Asia'), to: tr('nach Asien', 'to Asia'), hours: 12, zone: 7, pay: 1, clubs: [['Hoshizora Cranes', 'HOC'], ['Tsukimori Athletic', 'TSA'], ['Haneulbit Rovers', 'HAR'], ['Lotus Bay Tigers', 'LOT']] },
  usa: { name: tr('USA', 'USA'), to: tr('in die USA', 'to the USA'), hours: 12, zone: 9, pay: 1, clubs: [['Copperhill Prospectors', 'COP'], ['Larkspur Bay Mariners', 'LBM'], ['Mesa Verano SC', 'MVS'], ['Steamwhistle City', 'STW']] },
  afrika: { name: tr('Südafrika', 'South Africa'), to: tr('nach Südafrika', 'to South Africa'), hours: 11, zone: 0, pay: 0.6, clubs: [['Jacaranda Vale Stars', 'JAV'], ['Goudkloof Wanderers', 'GOU'], ['Cape Aurora', 'CAP'], ['Baobab Plains Rangers', 'BAO']] },
};

const state = (c) => (c.camps ??= { done: {}, tour: null, pop: {} });
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const rngFor = (c, salt) => createRng((c.seed * 911 + c.season * 353 + salt * 7919) >>> 0);
const shuffled = (rng, list) => list.map((x) => [rng.next(), x]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
const level = (c) => c.level ?? 1;
const early = (c) => !!c.week && !seasonOver(c) && c.round === 0 && !humanFixture(c)?.result;
const crowdOf = (c) => humanClub(c).squad.filter((i) => !isCoach(c, i));

// --- Trainingslager ---------------------------------------------------------------------------------------------
// Was in diesem Sommer oder Winter schon war: { season, site, focus, text }.
export const campOf = (c, when) => (c.camps?.done[when]?.season === c.season ? c.camps.done[when] : null);
export const campDue = (c, when) => CAMPS.on && !campOf(c, when) && sitesFor(c, when).length > 0 && (when === 'winter' ? winterCupDue(c) : early(c) && tourOf(c)?.days !== 12); // nach zwölf Tagen Übersee bleibt keine Zeit
export const sitesFor = (c, when) => Object.keys(SITES).filter((k) => SITES[k].when === when && level(c) >= SITES[k].from && level(c) <= SITES[k].to);

export function campCost(c, key) {
  const s = SITES[key], players = crowdOf(c).length;
  if (s.flat) return { per: null, people: players, players, club: s.flat };
  const k = travelCost(c, key);
  return clubPays(c) ? { per: k.per * PRO.price, own: 0, share: 1, people: players, players, staff: PRO.staff, club: k.per * PRO.price * (players + PRO.staff) } : k;
}

// Neue Freundschaften unter den Mitfahrern, nur wo zwischen zweien noch nichts ist. Ergebnis: „A und B“.
function befriend(c, rng, going, n) {
  const free = shuffled(rng, going), out = [];
  while (out.length < n && free.length > 1) {
    const a = free.pop(), i = free.findIndex((b) => !relationOf(c, a, b));
    if (i < 0) continue;
    const [b] = free.splice(i, 1);
    setRelation(c, a, b, 'kumpel');
    out.push(tr(`${first(c, a)} und ${first(c, b)}`, `${first(c, a)} and ${first(c, b)}`));
  }
  return out;
}
const pts = (v) => Math.round(v * 100);
// Was vom Lager noch in den Beinen steckt: Ausdauer im Schnitt des Kaders, in Punkten.
export const legsLeft = (c) => pts(crowdOf(c).reduce((a, i) => a + (c.players[i]?.legs ?? 0), 0) / Math.max(1, crowdOf(c).length));

// Der Trainer des Präsidenten sucht sich den Schwerpunkt selbst aus: was gerade am meisten fehlt.
export const coachFocus = (c) => ((c.mood ?? 0) < -0.1 ? 'team' : known(c, styleNow(c)) < 0.7 ? 'spielidee' : 'kondition');

export function holdCamp(c, key, focus = 'kondition') {
  const s = SITES[key], when = s?.when;
  if (!s || !campDue(c, when) || !sitesFor(c, when).includes(key)) return null;
  const k = campCost(c, key);
  if (c.cash < k.club) return null;
  const f = isPresident(c) && c.hired ? coachFocus(c) : FOCUS[focus] ? focus : 'kondition', F = FOCUS[f];
  const rng = rngFor(c, when === 'winter' ? 2 : 1);
  if (k.club) book(c, tr(`Trainingslager: ${s.name} (${k.people} Spieler)`, `Training camp: ${s.name} (${k.people} players)`), -k.club);
  const list = crowdOf(c), going = shuffled(rng, list).slice(0, k.people), share = going.length / Math.max(1, list.length);
  const legs = F.legs * s.good;
  if (s.good) for (const idx of going) {
    const rec = c.players[idx];
    if (!rec) continue;
    rec.legs = Math.max(rec.legs ?? 0, legs);
    adjustForm(c, idx, FORM);
    adjustFitness(c, idx, 0.3); // ausgeruht zurück
  }
  adjustMood(c, s.good ? F.mood * share : 0.07);
  const idea = s.good ? rehearse(c, F.weeks * s.good * share) : null;
  const pals = s.good ? befriend(c, rng, going, F.friends) : [];
  const one = first(c, rng.pick(going.length ? going : list)), missing = list.length - going.length;
  const text = [
    { see: tr('Zelte, Grill, ein Ball und viel zu wenig Schlaf. Sportlich null, fürs Team Gold.', 'Tents, a barbecue, one ball and far too little sleep. Nothing for fitness, gold for the team.'),
      sportschule: tr(`Zwei Nächte, vier Einheiten, Kartenspielen bis Mitternacht. ${one} schläft auf der Rückfahrt im Stehen.`, `Two nights, four sessions, cards until midnight. ${one} falls asleep standing up on the way home.`),
      berge: tr(`Morgens Nebel im Tal, abends schwere Beine. ${one} hat auf der Alm Freundschaft mit einer Kuh geschlossen.`, `Mist in the valley in the morning, heavy legs at night. ${one} has made friends with a cow on the alpine pasture.`),
      belek: tr(`Sechs Tage Sonne, zwei Einheiten am Tag, abends Buffet. ${one} kommt mit Sonnenbrand im Nacken zurück.`, `Six days of sun, two sessions a day, buffet in the evening. ${one} comes back with a sunburnt neck.`) }[key],
    s.good ? tr(`Ausdauer +${pts(legs)} für die Mitfahrer, das lässt von Spieltag zu Spieltag nach.`, `Stamina +${pts(legs)} for those who went, fading from matchday to matchday.`) : '',
    idea?.to > idea?.from ? tr(`${quote(idea.label)} sitzt jetzt zu ${idea.to} % (vorher ${idea.from} %).`, `${quote(idea.label)} is now ${idea.to}% settled (was ${idea.from}%).`) : '',
    pals.length ? tr(`Neue Freunde: ${pals.join(', ')}.`, `New friends: ${pals.join(', ')}.`) : '',
    missing > 0 ? tr(`${missing === 1 ? 'Einer blieb' : `${missing} blieben`} zu Hause: zu teuer oder keinen Urlaub bekommen.`, `${missing === 1 ? 'One' : missing} stayed at home: too expensive or no time off work.`) : '',
  ].filter(Boolean).join(' ');
  state(c).done[when] = { season: c.season, site: key, focus: s.good ? f : null, text };
  if (when === 'winter') skipTournament(c, 'halle'); // die eine freie Woche ist vergeben
  return text;
}

// --- Werbereise ------------------------------------------------------------------------------------------------
export const tourOf = (c) => (c.camps?.tour?.season === c.season ? c.camps.tour : null);
export const tourDue = (c) => CAMPS.on && level(c) >= TOUR.from && early(c) && !tourOf(c) && !campOf(c, 'sommer');
export const popOf = (c, region) => c.camps?.pop[region] ?? 0;

// Bekanntheit in Übersee, 0 bis 1: gut die Hälfte durch Erfolge (Meisterschaften, letzter Platz, Europapokal, Stars), der Rest durch Reisen dorthin.
export function fameOf(c, region) {
  const top = (c.history ?? []).filter((h) => h.level === TOUR.from), last = (c.history ?? []).at(-1);
  const titles = top.filter((h) => h.pos === 1).length;
  return clamp01(0.05 + Math.min(0.25, titles * 0.05) + (last?.level === TOUR.from ? Math.max(0, 7 - last.pos) * 0.02 : 0) + (euroOf(c) ? 0.07 : 0) + Math.min(0.06, (starFans(c) - 1) / 4) + popOf(c, region) * 0.5);
}
export const fame100 = (c, region) => pts(fameOf(c, region));
// Fanartikel nach Übersee je Spieltag, solange der Verein in der 1. oder 2. Liga spielt. shop: voll bekannt in einem Markt. SPIELWERT, zum Vergleich:
// Ein Erstligist nimmt mit Fanartikeln im Schnitt 15,9 Mio. € im Jahr ein (QUELLE: DFL-Wirtschaftsreport 2025, 285,4 Mio. € für 18 Vereine).
export const overseas = (c) => (level(c) >= TOUR.from - 1 ? Math.round(Object.entries(c.camps?.pop ?? {}).reduce((a, [k, v]) => a + v * REGIONS[k].pay, 0) * TOUR.shop / (c.fixtures?.length || 34) / 100) * 100 : 0);
// Was eine Reise an Bekanntheit und Fanartikeln bringt, jeweils vorher und nachher.
export function tourEffect(c, region, days) {
  const after = { ...c, camps: { ...c.camps, pop: { ...c.camps?.pop, [region]: Math.min(1, popOf(c, region) + TOUR.days[days].pop) } } };
  return { fame: [fame100(c, region), fame100(after, region)], sold: [overseas(c), overseas(after)], pop: after.camps.pop };
}
export function tourOffer(c, region, days) {
  const d = TOUR.days[days], r = REGIONS[region];
  const income = Math.round((TOUR.grant + TOUR.top * fameOf(c, region) * d.pay * r.pay) / 1000) * 1000, cost = TOUR.people * d.price;
  return { income, cost, net: income - cost, games: d.games };
}

// Was der Trainer des Präsidenten davon hält (ROADMAP 92: „Ein Trainer muss da mitspielen“).
export function coachSays(c, region, days) {
  const r = REGIONS[region];
  if (!isPresident(c) || !c.hired) return null;
  if (days >= 12) return tr('„Zwölf Tage Hotel und Flughafen. Ein Trainingslager fällt dann aus, und die Saison beginnt mit müden Beinen.“', '“Twelve days of hotels and airports. That rules out a training camp, and we start the season with tired legs.”');
  if (r.zone) return tr(`„${r.hours} Stunden Flug, ${r.zone} Stunden Zeitunterschied. Da trainieren wir vor allem Schlafen.“`, `“A ${r.hours}-hour flight, ${r.zone} hours of time difference. Mostly we will be practising sleep.”`);
  return tr('„Kein Zeitunterschied, das geht. Ein Trainingslager wäre mir trotzdem lieber.“', '“No time difference, I can live with that. I would still prefer a training camp.”');
}

export function goOnTour(c, region, days) {
  const r = REGIONS[region], d = TOUR.days[days];
  if (!r || !d || !tourDue(c)) return null;
  const o = tourOffer(c, region, days);
  book(c, tr(`Werbereise ${r.to}: Flüge und Hotels (${TOUR.people} Leute)`, `Promotional tour ${r.to}: flights and hotels (${TOUR.people} people)`), -o.cost);
  book(c, tr(`Werbereise ${r.to}: Antrittsgeld, Sponsoren, Fanartikel und Ligazuschuss`, `Promotional tour ${r.to}: appearance fees, sponsors, merchandise and league grant`), o.income);
  const jet = r.zone ? 1 : 0.6; // ohne Zeitunterschied steckt es sich leichter weg
  for (const idx of crowdOf(c)) adjustFitness(c, idx, d.fit * jet), adjustForm(c, idx, d.form * jet);
  for (const s of c.sponsors ?? []) adjustRel(s, d.rel);
  if (isPresident(c)) happy(c, Math.round(d.happy * jet));
  else backing(c, 3); // der Vorstand wollte die Reise
  const s = state(c), { fame, sold, pop } = tourEffect(c, region, days);
  s.pop = pop;
  s.tour = { season: c.season, region, days: Number(days), ...o, fame, sold };
  bookTour(c, shuffled(rngFor(c, 3), r.clubs).slice(0, d.games));
  chronicleOnce(c, tr(`Erste Werbereise ${r.to}`, `First promotional tour ${r.to}`), 'reise');
  return s.tour;
}

// Hooks (hooks.js). Reisespiele, die niemand angesehen hat, bekommen nach dem ersten Spieltag ein ausgewürfeltes Ergebnis.
export function startWeek(c) {
  if (!CAMPS.on || !tourOf(c) || c.round === 0) return;
  const open = tourGames(c).filter((g) => !g.result), rng = rngFor(c, 4);
  for (const g of open) g.result = { home: rng.int(0, 4), away: rng.int(0, 3) };
  if (open.length) c.week?.chat.push({ from: null, text: tr(`Von der Werbereise: ${open.map((g) => `${g.result.home}:${g.result.away} gegen ${g.name}`).join(', ')}.`, `From the tour: ${open.map((g) => `${g.result.home}-${g.result.away} against ${g.name}`).join(', ')}.`), time: 'Mo 08:00' });
}
// Nach jedem Spieltag: Die Ausdauer aus dem Lager lässt nach, die Fanartikel nach Übersee werden abgerechnet.
export function finishRound(c) {
  if (!CAMPS.on) return;
  for (const rec of Object.values(c.players)) if (rec.legs && (rec.legs *= FADE) < 0.01) delete rec.legs;
  const sold = overseas(c);
  if (sold) book(c, tr('Fanartikel nach Übersee', 'Merchandise sold overseas'), sold);
}
// Ohne neue Reise verblasst der Name dort wieder. Über den Sommer ist die Ausdauer aus dem Winterlager weg.
export function nextSeason(c) {
  if (!CAMPS.on) return;
  for (const rec of Object.values(c.players)) delete rec.legs;
  const pop = c.camps?.pop ?? {};
  for (const k of Object.keys(pop)) if ((pop[k] *= TOUR.fade) < 0.05) delete pop[k];
}
