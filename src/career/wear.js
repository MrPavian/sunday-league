// Erhalt und Sanierung (PM-11, ROADMAP 90 b): Gebäude altern über 8 bis 15 Saisons. Abgenutzt ist nur ein Hinweis, marode halbiert die
// Wirkung, und irgendwann gibt es einen Schaden mit Sperrung. Höchstens ein Sanierungsthema je Saison: eine Ecke des Vereins auf einmal.
//   c.facilities.worn  { id: 0…}  0 = neu, ab WEAR.seen abgenutzt, ab 1 marode; fehlt = 0 (alte Spielstände fangen neu an)
//   c.facilities.fixed Saison der letzten Sanierung   c.facilities.hurt  Saison des letzten Schadens
//   c.facilities.shut  { id, weeks } nach einem Schaden gesperrt: ohne Wirkung. Zulassung und Grafik bleiben, wie sie sind.
// Nur im Amt des Präsidenten. Schalter aus = nichts altert. Einstufung der Zahlen steht an jeder Zeile.
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { CLUB_PERKS } from '../data/jobs.js';
import { tally } from './balance.js';
import { balanceTill } from './debt.js';
import { buildParts, OWN_WORK } from './etat.js';
import { adjustMood } from './events.js';
import { FACILITIES, FACILITY_GROUPS, GASTRO_TIERS, STAND_TIERS } from './facilities.js';
import { book } from './finances.js';
import { coachPerk, isPresident } from './personal.js';
import { chronicle } from './sagas.js';
import { buildShare } from './standing.js';

export const WEAR = {
  on: false,
  seen: 0.6, // ab hier abgenutzt (SPIELWERT)
  join: 0.3, // was in derselben Ecke schon so weit ist, wird gleich mitgemacht (SPIELWERT)
  price: 0.25, // Sanierung: ein Viertel der Baukosten (SPIELWERT; Kunstrasen: 162.500 €, ein neuer Belag kostet 20 bis 40 € je m², hausjournal.net)
  own: 0.4, // QUELLE: Eigenanteil bei Sanierungen mindestens 40 % (Vereinsinvestitionsprogramm Berlin, foerderdatenbank.de)
  diy: 0.3, // so alt ist es nach einer Sanierung in Eigenarbeit schon wieder (SPIELWERT)
  half: 0.5, // Wirkung, wenn marode
  risk: 0.6, // Schaden je Saison, wenn etwas marode ist (SPIELWERT)
  repair: 0.2, // Notreparatur, Anteil der Sanierung (SPIELWERT)
  shut: 3, // Wochen gesperrt (SPIELWERT)
  pot: 0.2, // Haushaltstopf „Gelände“ großzügig oder sparsam: so viel langsamer oder schneller (SPIELWERT)
};
// Saisons bis marode. Kunstrasen: 12 bis 15 Jahre (QUELLE: Vortrag zu Kunstrasenplätzen beim Landessportbund Niedersachsen), der Rest SPIELWERT.
const LIFE = { ballmaschine: 8, vereinsbus: 8, bratwurststand: 8, duschen: 10, grill: 10, kraftraum: 10, videoraum: 8, kunstrasen: 13, stehstufen: 15, tribuene: 15, sitzplaetze: 15, tribdach: 15, stadion: 15, drittliga: 15, arena: 15, sitzplatz8000: 15, grossarena: 15, parkplatz: 15 };
const LASTS = 12;
const AGELESS = ['schulkoop', 'marketing']; // Verträge und Leute, kein Gebäude
const LIGHTS = ['flutlicht1800', 'flutlicht1200', 'flutlicht800', 'flutlicht'];

const active = (c) => WEAR.on && isPresident(c) && !!c.facilities;
const wornOf = (c, id) => c.facilities?.worn?.[id] ?? 0;
// Was altert: alles Gebaute, von Tribünen, Theken und Flutlicht nur die höchste Stufe (das Ältere ist darin aufgegangen).
function ageing(c) {
  const built = c.facilities.built;
  const tiers = [STAND_TIERS.map(([id]) => id), GASTRO_TIERS.map(([id]) => id), LIGHTS];
  const old = new Set(tiers.flatMap((t) => t.filter((id) => built[id]).slice(1)));
  return Object.keys(built).filter((id) => built[id] && FACILITIES[id] && !old.has(id) && !AGELESS.includes(id));
}

// Wie viel von der Wirkung bleibt (facilities.js): 1, marode die Hälfte, gesperrt nichts.
export function strength(c, id) {
  if (!active(c)) return 1;
  if (c.facilities.shut?.id === id) return 0;
  return wornOf(c, id) >= 1 ? WEAR.half : 1;
}
const NAMES = { neu: tr('neu', 'new'), gut: tr('gut', 'good'), abgenutzt: tr('abgenutzt', 'worn'), marode: tr('marode, halbe Wirkung', 'run-down, half the effect') };
const stageOf = (v) => (v >= 1 ? 'marode' : v >= WEAR.seen ? 'abgenutzt' : v >= WEAR.join ? 'gut' : 'neu');
// Zustand eines Ausbaus für die Anzeige: { id, name } oder null.
export function condition(c, id) {
  if (!active(c) || !ageing(c).includes(id)) return null;
  const shut = c.facilities.shut;
  if (shut?.id === id) return { id: 'gesperrt', name: tr(`gesperrt, noch ${shut.weeks} ${shut.weeks === 1 ? 'Woche' : 'Wochen'}`, `closed for ${shut.weeks} more ${shut.weeks === 1 ? 'week' : 'weeks'}`) };
  const s = stageOf(wornOf(c, id));
  return { id: s, name: NAMES[s] };
}

const discount = (c) => (coachPerk(c) === 'handwerk' ? CLUB_PERKS.handwerk.mul : 1) * buildShare(c);
function priceOf(c, id) {
  const parts = buildParts(c, id);
  const full = parts?.total ?? FACILITIES[id].cost;
  const share = parts ? Math.max(WEAR.own, parts.club / parts.total) : 1;
  return full * WEAR.price * Math.min(1, share) * discount(c);
}
// Das Thema dieser Saison: die Ecke mit dem ältesten Gebäude, sobald dort etwas abgenutzt ist. null = nichts zu tun oder schon saniert.
export function topic(c) {
  if (!active(c) || c.facilities.fixed === c.season) return null;
  const ids = ageing(c);
  let best = null;
  for (const g of FACILITY_GROUPS) {
    const mine = ids.filter((id) => (FACILITIES[id].group ?? 'heim') === g.id && wornOf(c, id) >= WEAR.join);
    const top = Math.max(0, ...mine.map((id) => wornOf(c, id)));
    if (top >= WEAR.seen && top > (best?.top ?? 0)) best = { group: g.id, name: g.name, ids: mine, top, bad: top >= 1 };
  }
  if (!best) return null;
  const full = best.ids.reduce((s, id) => s + priceOf(c, id), 0);
  return { ...best, cost: Math.round(full), diy: Math.round(Math.max(full / 2, full - OWN_WORK)) };
}
export const topicNames = (t) => t.ids.map((id) => FACILITIES[id].name).join(', ');

// Sanieren: Handwerker (wie neu) oder Eigenarbeit (billiger, hält nicht so lange).
export function renovate(c, mode = 'handwerker') {
  const t = topic(c);
  const diy = mode === 'einsatz';
  const cost = t && (diy ? t.diy : t.cost);
  if (!t || c.cash < cost) return null;
  const f = c.facilities;
  book(c, tr(`Sanierung: ${t.name}`, `Renovation: ${t.name}`), -cost);
  for (const id of t.ids) f.worn[id] = diy ? Math.min(f.worn[id], WEAR.diy) : 0;
  if (t.ids.includes(f.shut?.id)) delete f.shut;
  f.fixed = c.season;
  tally(c, 'redone');
  adjustMood(c, 0.03);
  chronicle(c, tr(`Saniert: ${t.name}${diy ? ', in Eigenarbeit' : ''}.`, `Renovated: ${t.name}${diy ? ', by the members themselves' : ''}.`), 'bau_klein');
  return (f.note = diy
    ? tr('Vier Samstage, elf Leute, ein Mischer. Es ist nicht wie neu, aber es ist von euch.', 'Four Saturdays, eleven people, one mixer. It is not like new, but it is yours.')
    : tr('Die Handwerker waren da. Alle drücken auf Schalter, die plötzlich funktionieren.', 'The builders have been. Everyone keeps pressing switches that suddenly work.'));
}

const DAMAGE = {
  heim: tr('Rohrbruch im Vereinsheim. Das Wasser war diesmal überall, nur nicht in der Dusche.', 'Burst pipe in the clubhouse. This time the water was everywhere except in the shower.'),
  platz: tr('Auf dem Gelände hat etwas nachgegeben, das seit Jahren „noch eine Saison“ halten sollte.', 'Something on the ground gave way that had been meant to last "one more season" for years.'),
  tribuene: tr('Auf der Tribüne löst sich eine Platte. Keiner saß darunter, zum Glück.', 'A panel came loose in the stand. Nobody was sitting under it, luckily.'),
  gastro: tr('In der Theke hat es geraucht, und es war nicht die Wurst.', 'There was smoke behind the bar, and it was not the sausages.'),
  training: tr('Im Trainingsgelände kommt der Putz herunter.', 'Plaster is coming down at the training ground.'),
  rest: tr('Der Prüfer hat ein rotes Band gespannt. Er hatte es schon dabei.', 'The inspector put up red tape. They had brought it along.'),
};

// Jede Woche: Sperrung läuft ab, und was marode ist, kann kaputtgehen (höchstens einmal je Saison).
export function finishRound(c) {
  if (!active(c)) return;
  const f = c.facilities;
  if (f.shut && --f.shut.weeks <= 0) delete f.shut;
  if (f.hurt === c.season || f.shut) return;
  const bad = ageing(c).filter((id) => wornOf(c, id) >= 1);
  const rng = createRng((c.seed * 53 + c.season * 211 + c.round * 17 + 5) >>> 0);
  if (!bad.length || !rng.chance(WEAR.risk / Math.max(6, c.fixtures?.length ?? 10))) return;
  const id = rng.pick(bad);
  const cost = Math.round(priceOf(c, id) * WEAR.repair);
  f.hurt = c.season;
  f.shut = { id, weeks: WEAR.shut };
  book(c, tr(`Notreparatur: ${FACILITIES[id].name}`, `Emergency repair: ${FACILITIES[id].name}`), -cost);
  balanceTill(c);
  adjustMood(c, -0.03);
  c.week?.chat?.push({ from: null, text: tr(`${DAMAGE[FACILITIES[id].group] ?? DAMAGE.rest} Gesperrt für ${WEAR.shut} Wochen: ${FACILITIES[id].name}.`, `${DAMAGE[FACILITIES[id].group] ?? DAMAGE.rest} Closed for ${WEAR.shut} weeks: ${FACILITIES[id].name}.`), time: 'Mo 08:10' });
}

// Sommer: Alles ist ein Jahr älter. Der Topf „Gelände“ der letzten Saison bremst oder beschleunigt das.
export function nextSeason(c) {
  if (!active(c)) return;
  const f = c.facilities;
  const pot = c.budget?.season === c.season - 1 ? c.budget.pots?.platz ?? 0 : 0;
  const was = f.worn ?? {};
  f.worn = {};
  // In Tausendsteln, aufgerundet: nach genau LIFE Saisons ist die 1 erreicht.
  const year = (id) => (f.built[id] < c.season ? Math.ceil((1000 * (1 - WEAR.pot * pot)) / (LIFE[id] ?? LASTS)) : 0);
  for (const id of ageing(c)) f.worn[id] = Math.round((was[id] ?? 0) * 1000 + year(id)) / 1000;
  delete f.shut;
}
