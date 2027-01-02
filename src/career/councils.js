// Feste Runden des Präsidenten (ROADMAP 86 a–c, Nutzerwunsch 2026-12-30): Trainerstab, Spielersuche, Sponsoren, Stadt und Ordnungsamt
// tagen regelmäßig; wie oft, wählt man selbst. Jede Runde kostet einen Abend (desk.js), berichtet und fasst einen Beschluss, der beim
// nächsten Mal geprüft wird. Wer fehlt, für den entscheiden die anderen. Vor großen Heimspielen tagt dazu die Sicherheitsrunde (Teil c).
//
// QUELLE für die Sicherheitsrunde: Örtlicher Ausschuss Sport und Sicherheit, z. B. Düsseldorf und Chemnitz (Stand 2012/13): Stadt,
// Ordnungsamt, Polizei, Feuerwehr, Ordnerdienst, Fanbetreuung. Wie oft solche Runden tagen: keine belastbare Quelle; alle Abstände
// und Wirkungen sind Spielwerte. Beträge: deskprices.js.
//
// Zustand: c.councils = { trust: { id: 0–100 }, every: { id: Wochen, 0 = nie }, next: { id: Spieltag }, open: { id: { motion, base, n } },
//   log: { id: { season, round, motion, lines, effects, away } }, due: [id], search: { pos, by, effort, until, found } | null, guard: { … } | null }
import { tr } from '../core/i18n.js';
import { real } from './etat.js';
import { addRumor, humanClub, humanFixture, maxSquad, playerOf, recruit, seasonOver, table } from './career.js';
import { neighborText } from './clublife.js';
import { posName, weakSpot } from './coachtalk.js';
import { consequences, snapshot } from './consequences.js';
import { derbyThisWeek } from './derby.js';
import { deskOn, deskRng, effects, eveningsLeft, marks, spendEvening } from './desk.js';
import { backing, earn, ground, grow, happy, neighbors, pay, price, supporters, team, youth } from './deskmatters.js';
import { adjustMood } from './events.js';
import { book } from './finances.js';
import { conditionLabel, hasGround, platz, termLeft } from './platz.js';
import { isRival } from './rivals.js';
import { adjustRel, bossOf, relLabel } from './sponsors.js';
import { word } from './standing.js';

export const COUNCIL = {
  steps: [0, 6, 3], // nie, selten, oft (Wochen)
  start: { stab: 2, scouts: 3, stadt: 4, sponsoren: 5 }, // erste Runde der Saison
  perWeek: 2, // mehr Runden kommen nicht in eine Woche
  trust: { start: 50, come: 3, kept: 10, broken: -12, away: -9, never: -1, floor: 20 },
  missed: { backing: -2, coach: -5 }, // wer fehlt: Rückhalt bei den Mitgliedern, beim Trainerstab auch die Laune des Trainers
  growth: 0.05, // Trainerstab: Entwicklung der Mannschaft über eine Saison bei vollem Vertrauen (bei keinem: minus so viel)
  points: 1.4, // Punkte je Spiel, die man dem Trainerstab als Ziel gibt
  search: { chance: { 0: 0.25, 1: 0.5 }, scout: 0.15, weeks: 8, joy: 5 },
  // Sicherheit: Wahrscheinlichkeit für Ärger am Spieltag ohne Vorbereitung
  guard: { risk: 0.45, from: 5, pro: 9, gap: 5 },
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const councils = (c) => (c.councils ??= { trust: {}, every: {}, next: { ...COUNCIL.start }, open: {}, log: {}, due: [], search: null, guard: null });
export const councilTrust = (c, id) => councils(c).trust[id] ?? COUNCIL.trust.start;
const bond = (c, id, d) => (councils(c).trust[id] = clamp(councilTrust(c, id) + d, 0, 100));
export const councilEvery = (c, id) => councils(c).every[id] ?? COUNCIL.steps[1];
export const councilLabel = (v) => (v >= 70 ? tr('vertrauensvoll', 'full of trust') : v >= 45 ? tr('sachlich', 'businesslike') : v >= 25 ? tr('kühl', 'cool') : tr('zerrüttet', 'broken down'));

const points = (c) => table(c).find((r) => r.club.human)?.pts ?? 0;
const wins = (c) => table(c).find((r) => r.club.human)?.w ?? 0;
const injured = (c) => humanClub(c).squad.filter((i) => c.players[i]?.injuryWeeks > 0).length;
// Spiele bis zur nächsten Runde (am Saisonende weniger).
const ahead = (c, id) => Math.min(councilEvery(c, id) || COUNCIL.steps[1], Math.max(0, (c.fixtures?.length ?? 0) - (c.round ?? 0)));
const relAll = (c, d) => c.sponsors.forEach((s) => adjustRel(s, d));

// needs = tagt gerade?  report = Berichte der Teilnehmer [wer, was]  motions = Beschlüsse
// Beschluss: like 1/0/−1 (kommt an / neutral / umstritten), run = wirkt sofort, base/kept = was bis zur nächsten Runde stimmen muss,
// goal = dieses Ziel in Worten, good/bad = Folge beim nächsten Mal
export const CIRCLES = {
  stab: {
    name: tr('Trainerstab', 'Coaching staff'), color: '#5cc46a', gives: tr('Vertrauen hilft der Entwicklung der Mannschaft', 'Trust helps the team develop'),
    needs: (c) => !!c.hired,
    report: (c) => [
      [c.hired.name, tr(`„Am nötigsten brauchen wir ${posName(weakSpot(c))}.“`, `"What we need most is ${posName(weakSpot(c))}."`)],
      [tr('Betreuung', 'Medical'), injured(c) ? tr(`„${injured(c)} ${injured(c) === 1 ? 'ist' : 'sind'} verletzt, der Eisschrank ist leer.“`, `"${injured(c)} injured, and the freezer is empty."`) : tr('„Alle gesund. Ich klopfe auf Holz.“', '"Everyone is fit. Touch wood."')],
      ...(hasGround(c) ? [[tr('Platzwart', 'Groundsman'), tr(`„Der Platz? ${conditionLabel(platz(c).cond)}.“`, `"The pitch? ${conditionLabel(platz(c).cond)}."`)]] : []),
    ],
    motions: {
      material: { label: tr('Neues Trainingsmaterial', 'New training gear'), cost: 'leibchen', like: 1, run: (c) => (team(c, 0.035), tr('Hütchen, Leibchen, neue Bälle. Der alte Medizinball kommt ins Museum.', 'Cones, bibs, new balls. The old medicine ball goes to the museum.')) },
      punkte: {
        label: tr('Ein Punkteziel bis zur nächsten Runde', 'A points target until the next meeting'), like: -1, need: (c) => ahead(c, 'stab') >= 2,
        base: (c, n) => points(c) + Math.max(1, Math.round(n * COUNCIL.points)), goal: (c, b, n) => tr(`${b - points(c)} Punkte aus ${n} Spielen`, `${b - points(c)} points from ${n} matches`),
        kept: (c, b) => points(c) >= b, good: (c) => (backing(c, 4), adjustMood(c, 0.04)), bad: (c) => happy(c, -6),
        run: () => tr('Der Trainer nickt langsam. Das kann alles heißen.', 'The manager nods slowly. That could mean anything.'),
      },
      kader: {
        label: tr('Der Kader wird größer', 'The squad gets bigger'), like: 1, need: (c) => humanClub(c).squad.length < maxSquad(c),
        base: (c) => humanClub(c).squad.length + 1, goal: (c, b) => tr(`mindestens ${b} Leute im Kader`, `at least ${b} people in the squad`),
        kept: (c, b) => humanClub(c).squad.length >= b, good: (c) => (happy(c, 6), team(c, 0.02)), bad: (c) => happy(c, -6),
        run: () => tr('Alle schauen dich an. Du hast es versprochen.', 'Everybody looks at you. You promised.'),
      },
      platz: {
        label: tr('Der Platz wird hergerichtet', 'The pitch gets sorted out'), like: 0, need: hasGround,
        base: () => 0.65, goal: (c, b) => tr(`Zustand des Platzes „${conditionLabel(b)}“ oder besser`, `pitch condition "${conditionLabel(b)}" or better`),
        kept: (c, b) => platz(c).cond >= b, good: (c) => (team(c, 0.015), adjustMood(c, 0.02)), bad: (c) => happy(c, -4),
        run: () => tr('Der Platzwart schreibt mit. Mit Kreide, auf dem Tisch.', 'The groundsman takes notes. In chalk, on the table.'),
      },
    },
  },
  scouts: {
    name: tr('Spielersuche', 'Player search'), color: '#5aa9e6', gives: tr('Vertrauen bringt mehr Treffer', 'Trust brings more finds'),
    needs: () => true,
    report: (c) => {
      const s = councils(c).search;
      return [
        [c.staff?.scout ? tr('Spielerbeobachter', 'Scout') : tr('Ein Ehemaliger, der jeden kennt', 'A former player who knows everyone'),
          s?.found ? tr(`„${s.found} ${s.found === 1 ? 'Name' : 'Namen'} habe ich seit dem letzten Mal gebracht.“`, `"I have brought ${s.found} ${s.found === 1 ? 'name' : 'names'} since last time."`)
            : s ? tr('„Bisher nichts. Aber ich habe viele Bratwürste gegessen.“', '"Nothing so far. But I have eaten a lot of sausages."')
              : tr('„Sagt mir, wen ihr sucht, dann fahre ich los.“', '"Tell me who you want and I will set off."')],
        ...(c.hired ? [[c.hired.name, tr(`„Ich würde ${posName(weakSpot(c))} suchen.“`, `"I would look for ${posName(weakSpot(c))}."`)]] : []),
      ];
    },
    form: true, // Suchauftrag statt Beschluss (holdSearch)
    motions: {},
  },
  stadt: {
    name: tr('Stadt und Ordnungsamt', 'Town hall and public order office'), color: '#e0b020', gives: tr('Vertrauen bringt höhere Zuschüsse', 'Trust brings bigger grants'),
    needs: () => true,
    report: (c) => [
      [tr('Ordnungsamt', 'Public order office'), tr(`„Stand der Beschwerden: ${neighborText(c.clubLife?.neighbors ?? 0)}.“`, `"State of the complaints: ${neighborText(c.clubLife?.neighbors ?? 0)}."`)],
      [tr('Sportamt', 'Sports office'), !hasGround(c) ? tr('„Einen eigenen Platz habt ihr ja nicht. Noch nicht.“', '"You have no ground of your own. Not yet."')
        : Number.isFinite(termLeft(c)) ? tr(`„Der Pachtvertrag läuft noch ${termLeft(c)} ${termLeft(c) === 1 ? 'Saison' : 'Saisons'}.“`, `"The lease has ${termLeft(c)} ${termLeft(c) === 1 ? 'season' : 'seasons'} left."`)
          : real(tr('„Der Platz gehört euch. Die Grundsteuer auch.“', '"The ground is yours. So is the property tax."'), tr('„Der Platz gehört euch für 99 Jahre. Der Erbbauzins auch.“', '"The ground is yours for 99 years. So is the ground rent."'))],
    ],
    motions: {
      ruhe: {
        label: tr('Nach 22 Uhr ist Ruhe', 'Quiet after 10 pm'), like: 1, need: (c) => (c.clubLife?.neighbors ?? 0) < 3,
        base: (c) => Math.min(3, (c.clubLife?.neighbors ?? 0) + 1), goal: (c, b) => tr(`Nachbarschaft: „${neighborText(b)}“`, `Neighbourhood: "${neighborText(b)}"`),
        kept: (c, b) => (c.clubLife?.neighbors ?? 0) >= b, good: (c) => grant(c, 'stadtRuhe'), bad: () => {},
        run: (c) => (neighbors(c, 1), adjustMood(c, -0.02), tr('Die Musikbox bekommt eine Zeitschaltuhr. In der Kabine wird gemurrt.', 'The jukebox gets a timer. There is grumbling in the dressing room.')),
      },
      kinder: {
        label: tr('Ein offener Nachmittag für Kinder', 'An open afternoon for children'), cost: 'kinder', like: 1,
        run: (c) => (youth(c, 0.02), neighbors(c, 1), tr('Vierzig Kinder, ein Tor, kein Schiedsrichter. Das Sportamt macht Fotos.', 'Forty children, one goal, no referee. The sports office takes pictures.')),
      },
      platz: {
        label: tr('Zuschuss gegen einen gepflegten Platz', 'A grant in return for a well-kept pitch'), like: 0, need: hasGround,
        base: () => 0.65, goal: (c, b) => tr(`Zustand des Platzes „${conditionLabel(b)}“ oder besser`, `pitch condition "${conditionLabel(b)}" or better`),
        kept: (c, b) => platz(c).cond >= b, good: (c) => grant(c, 'stadtPlatz'), bad: () => {},
        run: () => tr('Das Sportamt kommt nachsehen. Mit Gummistiefeln.', 'The sports office will come and check. In wellingtons.'),
      },
      parken: { label: tr('Neue Parkregeln am Spieltag', 'New matchday parking rules'), like: -1, run: (c) => (neighbors(c, 1), supporters(c, -1), tr('Die Nachbarn atmen auf, die Fans laufen weiter.', 'The neighbours breathe again, the fans walk further.')) },
    },
  },
  sponsoren: {
    name: tr('Runde der Sponsoren', 'Sponsors\' circle'), color: '#b48be0', gives: tr('Wirkt auf alle Sponsoren zugleich', 'Affects all sponsors at once'),
    needs: (c) => c.sponsors.length > 0,
    report: (c) => [...c.sponsors].sort((a, b) => (a.rel ?? 50) - (b.rel ?? 50)).slice(0, 3)
      .map((s) => [bossOf(s) || s.name, tr(`${s.name}: ${relLabel(s.rel ?? 50)}`, `${s.name}: ${relLabel(s.rel ?? 50)}`)]),
    motions: {
      buffet: { label: tr('Gutes Essen, ehrliche Zahlen', 'Good food, honest figures'), cost: 'buffet', like: 1, run: (c) => (relAll(c, 5), tr('Die Zahlen waren lang, das Buffet war gut. Man bleibt länger als geplant.', 'The figures were long, the buffet was good. People stay longer than planned.')) },
      siege: {
        label: tr('Siege versprechen', 'Promise wins'), like: 0, need: (c) => ahead(c, 'sponsoren') >= 2,
        base: (c, n) => wins(c) + Math.max(1, Math.round(n * 0.4)), goal: (c, b, n) => tr(`${b - wins(c)} ${b - wins(c) === 1 ? 'Sieg' : 'Siege'} aus ${n} Spielen`, `${b - wins(c)} ${b - wins(c) === 1 ? 'win' : 'wins'} from ${n} matches`),
        kept: (c, b) => wins(c) >= b, good: (c) => relAll(c, 8), bad: (c) => relAll(c, -6),
        run: () => tr('Ein Raunen geht durch den Raum. Jemand schreibt es auf.', 'A murmur goes through the room. Somebody writes it down.'),
      },
      jugend: { label: tr('Geld für die Jugend sammeln', 'Collect money for the youth teams'), like: -1, run: (c) => (relAll(c, -3), youth(c, 0.03), earn(c, tr('Spenden der Sponsoren', 'Donations from the sponsors'), 'spenden'), tr('Der Hut geht herum. Beim zweiten Mal gehen manche rauchen.', 'The hat goes round. The second time, some go out for a smoke.')) },
    },
  },
};
// Zuschuss der Stadt, höher bei gutem Verhältnis. Bei Profivereinen gibt es statt Geld Rückhalt.
function grant(c, k) {
  if ((c.level ?? 1) > 8) return backing(c, 3);
  return book(c, tr('Zuschuss der Stadt', 'Grant from the town'), Math.round((price(c, k) * (0.6 + councilTrust(c, 'stadt') / 125)) / 10) * 10);
}

// --- Sicherheitsrunde (Teil c) -----------------------------------------------------------------------------------------
// risk = Faktor auf das Risiko; run = wirkt sofort
export const GUARD = {
  ordner: { label: tr('Mehr Ordner einsetzen', 'Use more stewards'), cost: 'ordner', risk: 0.3, note: tr('senkt das Risiko am stärksten', 'lowers the risk the most') },
  anreise: { label: tr('Gäste mit Bussen bringen', 'Bus the away fans in'), cost: 'busse', risk: 0.55, note: tr('freut die Nachbarn', 'pleases the neighbours'), run: (c) => neighbors(c, 1) },
  dialog: { label: tr('Die Fanbetreuung redet mit beiden Seiten', 'Let the fan liaison talk to both sides'), risk: 0.75, note: tr('hebt die Stimmung', 'lifts the mood'), run: (c) => adjustMood(c, 0.02) },
};
// Großes Heimspiel: Derby oder Rivale; bei Profis dazu alle paar Wochen ein Spiel mit vielen Gästen.
export function bigHomeGame(c) {
  const f = humanFixture(c);
  if (!f || f.result || c.week?.breakWeek || f.home !== humanClub(c).id || (c.level ?? 1) < COUNCIL.guard.from) return false;
  return derbyThisWeek(c) || isRival(c, f.away) || ((c.level ?? 1) >= COUNCIL.guard.pro && deskRng(c, 907).chance(1 / COUNCIL.guard.gap));
}
export const guardOf = (c) => (c.councils?.guard?.season === c.season && c.councils.guard.round === c.round ? c.councils.guard : null);
export const guardOptions = (c) => Object.entries(GUARD).map(([id, g]) => ({ id, label: g.label, note: g.note, cost: g.cost ? price(c, g.cost) : 0, off: !eveningsLeft(c) || (g.cost ? c.cash < price(c, g.cost) : false) }));
export function holdGuard(c, id) {
  const g = guardOf(c);
  const o = guardOptions(c).find((x) => x.id === id);
  if (!g || g.pick || !o || o.off) return false;
  spendEvening(c);
  g.pick = id;
  if (GUARD[id].cost) pay(c, tr('Sicherheit am Spieltag', 'Matchday security'), GUARD[id].cost);
  GUARD[id].run?.(c);
  return true;
}
function guardAfter(c, g) {
  const rng = deskRng({ ...c, round: g.round }, 911);
  if (rng.chance(COUNCIL.guard.risk * (g.pick ? GUARD[g.pick].risk : 1))) {
    pay(c, tr('Verbandsstrafe: Ordnungsdienst', 'Association fine: stewarding'), 'pyro');
    neighbors(c, -1);
    backing(c, g.pick ? -1 : -4);
    return g.pick ? tr('Trotz aller Vorbereitung gab es Ärger am Einlass. Der Verband schickt eine Rechnung, aber niemand macht dir Vorwürfe.', 'For all the preparation there was trouble at the gate. The association sends a bill, but nobody blames you.')
      : tr('Pyrotechnik, ein Loch im Zaun und niemand zuständig. „Wo war der Präsident bei der Sicherheitsrunde?“, fragt die Polizei.', 'Flares, a hole in the fence and nobody in charge. "Where was the president at the security meeting?" the police ask.');
  }
  if (g.pick) backing(c, 2);
  return g.pick ? tr('Volles Haus, alles ruhig. Die Polizei bedankt sich für die gute Vorbereitung.', 'Full house, all quiet. The police say thank you for the good preparation.')
    : tr('Bei der Sicherheitsrunde fehlte der Verein. Es ging trotzdem gut.', 'The club missed the security meeting. It went well all the same.');
}

// --- Runden abhalten ---------------------------------------------------------------------------------------------------
const meets = (c, id) => councilEvery(c, id) > 0 && CIRCLES[id].needs(c);
export const dueCouncils = (c) => (deskOn(c, 'council') && !seasonOver(c) ? councils(c).due.filter((id) => CIRCLES[id].needs(c)) : []);
export const motionsOf = (c, id) => Object.entries(CIRCLES[id].motions).filter(([, m]) => !m.need || m.need(c))
  .map(([mid, m]) => ({ id: mid, label: m.label, like: m.like, cost: m.cost ? price(c, m.cost) : 0, goal: m.goal ? m.goal(c, m.base(c, ahead(c, id)), ahead(c, id)) : '', off: m.cost ? c.cash < price(c, m.cost) : false }));

// Den Beschluss vom letzten Mal prüfen.
function settleOpen(c, id) {
  const s = councils(c);
  const o = s.open[id];
  const m = o && CIRCLES[id].motions[o.motion];
  delete s.open[id];
  if (!m) return null;
  const ok = !!m.kept(c, o.base);
  bond(c, id, ok ? COUNCIL.trust.kept : COUNCIL.trust.broken);
  (ok ? m.good : m.bad)(c);
  word(c, ok);
  return ok ? tr(`Beschluss vom letzten Mal gehalten: „${m.label}.“`, `Last time's resolution was kept: "${m.label}."`) : tr(`Beschluss vom letzten Mal nicht gehalten: „${m.label}.“`, `Last time's resolution was not kept: "${m.label}."`);
}
function resolve(c, id, mid) {
  const m = CIRCLES[id].motions[mid];
  const n = ahead(c, id);
  if (m.cost) pay(c, `${CIRCLES[id].name}: ${m.label}`, m.cost);
  if (m.kept) councils(c).open[id] = { motion: mid, base: m.base(c, n), n };
  bond(c, id, (m.like ?? 0) * 3);
  return m.run(c);
}
function close(c, id, entry) {
  const s = councils(c);
  s.due = s.due.filter((x) => x !== id);
  s.next[id] = c.round - (entry.away ? 1 : 0) + (councilEvery(c, id) || COUNCIL.steps[1]); // verpasst: bemerkt erst in der Woche danach
  s.log[id] = { season: c.season, round: c.round, ...entry };
  return s.log[id];
}
const tracked = (c, fn) => {
  const before = snapshot(c);
  const was = marks(c);
  const lines = fn();
  return { lines: lines.filter(Boolean), effects: [...consequences(c, before), ...effects(c, was)] };
};

// Hingehen und beschließen.
export function holdCouncil(c, id, mid) {
  const o = dueCouncils(c).includes(id) && !CIRCLES[id].form && motionsOf(c, id).find((x) => x.id === mid);
  if (!o || o.off || !eveningsLeft(c)) return null;
  return close(c, id, { motion: mid, ...tracked(c, () => {
    spendEvening(c);
    bond(c, id, COUNCIL.trust.come);
    const cost = CIRCLES[id].motions[mid].cost;
    const old = settleOpen(c, id);
    if (cost && c.cash < price(c, cost)) return [old]; // kann nach der Prüfung knapp werden
    return [old, resolve(c, id, mid)];
  }) });
}
// Spielersuche: Position, Aufwand (0 klein, 1 gründlich) und wer am Ende entscheidet ('coach' | 'me').
export const searchCost = (c, effort) => (effort ? price(c, 'suche') : 0);
export function holdSearch(c, { pos, effort = 0, by = 'me' } = {}) {
  if (!dueCouncils(c).includes('scouts') || !eveningsLeft(c) || !posName(pos) || c.cash < searchCost(c, effort) || (by === 'coach' && !c.hired)) return null;
  return close(c, 'scouts', { motion: 'suche', ...tracked(c, () => {
    spendEvening(c);
    bond(c, 'scouts', COUNCIL.trust.come);
    if (effort) pay(c, tr('Spielersuche', 'Player search'), 'suche');
    if (by === 'coach') happy(c, COUNCIL.search.joy);
    councils(c).search = { pos, effort: effort ? 1 : 0, by, until: c.round + COUNCIL.search.weeks, found: 0 };
    return [tr(`Wir suchen ${posName(pos)}. ${by === 'coach' ? 'Der Trainer entscheidet, wer kommt.' : 'Du entscheidest, wer kommt.'}`, `Wanted: ${posName(pos)}. ${by === 'coach' ? 'The manager decides who joins.' : 'You decide who joins.'}`)];
  }) });
}
export const searchOf = (c) => (deskOn(c, 'council') && c.councils?.search?.until > c.round ? c.councils.search : null);

// Wie oft eine Runde tagt. Ein offener Beschluss wird noch zum alten Termin geprüft; wer eine Runde abschafft, lässt ihn fallen.
export function setEvery(c, id, weeks) {
  if (!deskOn(c, 'council') || !CIRCLES[id] || !COUNCIL.steps.includes(weeks) || councilEvery(c, id) === weeks) return false;
  const s = councils(c);
  s.every[id] = weeks;
  if (!weeks) {
    s.due = s.due.filter((x) => x !== id);
    if (s.open[id]) bond(c, id, COUNCIL.trust.broken);
    delete s.open[id];
  } else if (!s.open[id] && !s.due.includes(id)) s.next[id] = Math.max(c.round + 1, Math.min(s.next[id] ?? Infinity, c.round + weeks));
  return true;
}
// Nächster Termin in Wochen (null: tagt nicht oder erst nächste Saison).
export function councilIn(c, id) {
  const at = councils(c).next[id];
  return meets(c, id) && at !== undefined && at < (c.fixtures?.length ?? 0) ? Math.max(0, at - c.round) : null;
}

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 09:50' });

// Der Suchauftrag läuft: Vielleicht meldet sich der Scout mit einem Namen.
function searchWeek(c) {
  const s = searchOf(c);
  if (!s || c.week?.breakWeek) return;
  const rng = deskRng(c, 929);
  const S = COUNCIL.search;
  if (!rng.chance(S.chance[s.effort] * (0.5 + councilTrust(c, 'scouts') / 100) + (c.staff?.scout ? S.scout : 0))) return;
  const r = addRumor(c, rng, tr('Suchauftrag: „{first} passt genau auf das, was ihr sucht.“', 'Search order: "{first} is exactly what you are looking for."'), s.pos);
  if (!r) return;
  s.found++;
  const name = playerOf(c, r.idx).name;
  if (s.by !== 'coach' || !c.hired || humanClub(c).squad.length >= maxSquad(c)) return say(c, tr(`Der Suchauftrag hat etwas gebracht: ${name} steht auf der Gerüchteküche.`, `The search has turned something up: ${name} is on the rumour board.`));
  // Der Trainer darf selbst zugreifen; das kostet den Präsidenten keine Aktion.
  const keep = c.week.actions;
  c.week.actions = 1;
  const got = recruit(c, c.week.rumors.indexOf(r)) === 'joined';
  c.week.actions = keep;
  say(c, got ? tr(`${c.hired.name} hat zugegriffen: ${name} kommt über den Suchauftrag.`, `${c.hired.name} has struck: ${name} joins through the search.`) : tr(`${name} stand auf der Liste, hat ${c.hired.name} aber abgesagt.`, `${name} was on the list but turned ${c.hired.name} down.`));
}

export function startWeek(c) {
  if (!deskOn(c, 'council')) return;
  const s = councils(c);
  // Verpasste Runden: Die anderen haben ohne den Präsidenten beschlossen.
  for (const id of s.due) {
    if (!CIRCLES[id].needs(c)) continue;
    const rng = deskRng(c, 919 + Object.keys(CIRCLES).indexOf(id));
    const list = motionsOf(c, id).filter((m) => !m.off);
    const pick = list.length ? rng.pick(list) : null;
    close(c, id, { away: true, motion: pick?.id ?? null, ...tracked(c, () => {
      bond(c, id, COUNCIL.trust.away);
      backing(c, COUNCIL.missed.backing);
      if (id === 'stab') happy(c, COUNCIL.missed.coach);
      const old = settleOpen(c, id);
      if (pick) resolve(c, id, pick.id);
      return [old];
    }) });
    say(c, pick ? tr(`${CIRCLES[id].name}: Ohne dich beschlossen – „${pick.label}“${pick.cost ? ' (auf Kosten des Vereins)' : ''}.`, `${CIRCLES[id].name}: decided without you – "${pick.label}"${pick.cost ? ' (at the club\'s expense)' : ''}.`)
      : tr(`${CIRCLES[id].name}: Der Stuhl des Präsidenten blieb leer.`, `${CIRCLES[id].name}: the president's chair stayed empty.`));
  }
  s.due = [];
  if (seasonOver(c) || c.week?.breakWeek) return;
  for (const id of Object.keys(CIRCLES)) {
    if (!councilEvery(c, id)) s.trust[id] = Math.max(Math.min(councilTrust(c, id), COUNCIL.trust.floor), councilTrust(c, id) + COUNCIL.trust.never);
    if (!meets(c, id) || (s.next[id] ?? 0) > c.round) continue;
    if (s.due.length < COUNCIL.perWeek) s.due.push(id);
    else s.next[id] = c.round + 1;
  }
  searchWeek(c);
  if (deskOn(c, 'safety') && bigHomeGame(c)) s.guard = { season: c.season, round: c.round, pick: null, text: null };
}

export function finishRound(c) {
  if (!deskOn(c, 'council')) return;
  const s = councils(c);
  if (c.hired) grow(c, 'team', (COUNCIL.growth * (councilTrust(c, 'stab') - 50)) / 50 / Math.max(1, c.fixtures?.length ?? 1));
  const g = s.guard;
  if (g && !g.text && g.season === c.season && g.round === c.round - 1) {
    g.text = guardAfter(c, g);
    (c.pendingNews ??= []).push(g.text);
  }
  if (seasonOver(c)) for (const id of Object.keys(s.open)) (c.pendingNews ??= []).push(`${CIRCLES[id].name}: ${settleOpen(c, id)}`);
}
export function nextSeason(c) {
  if (c.councils) Object.assign(c.councils, { next: { ...COUNCIL.start }, open: {}, due: [], search: null, guard: null });
}
