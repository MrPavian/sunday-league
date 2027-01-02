// Mitgliederversammlung des Präsidenten (ROADMAP 84 d): einmal je Saison bis zum dritten Spieltag. Tagesordnung: Bericht (Versprechen
// vom letzten Jahr gehalten?), Beitrag, ein Versprechen für die neue Saison, zwei Ämter, dann die Abstimmung. Ersetzt für den Präsidenten
// das kurze Ereignis „mitgliederversammlung“ (clublife.js). Wer sie nicht einberuft, verliert Rückhalt. Alle Zahlen sind Spielwerte.
// Mit DESK.cabinet kommt die Kasse als drittes Amt dazu, und die Leute haben eine Meinung (cabinet.js).
//
// Zustand: c.assembly = { held: Saison, result: { pct, lines }, oath: { id, season, base, kept }, offices: { vize, jugend: { name, kind, until } } }
import { tr } from '../core/i18n.js';
import { real } from './etat.js';
import { personIdentity } from '../data/origins.js';
import { goalName } from './board.js';
import { CABINET, cabinetOn, incumbent, nature, personId, remember } from './cabinet.js';
import { humanClub, seasonOver } from './career.js';
import { clubLife, feeDelta } from './clublife.js';
import { deskOn, deskRng } from './desk.js';
import { backing, grow, supporters } from './deskmatters.js';
import { election, electionDue, holdElection, newcomer } from './election.js';
import { adjustMood } from './events.js';
import { hasGround, platz } from './platz.js';
import { board, weight } from './pressure.js';
import { planVote, startPlan } from './futureplan.js';
import { familiar } from './known.js';
import { annal, chronicle } from './sagas.js';
import { named, word } from './standing.js';

export const ASSEMBLY = {
  until: 3, // spätestens an diesem Spieltag
  missed: { trust: -6, mood: -0.03 },
  term: 2, // Amtszeit in Saisons
  kept: { pct: 12, trust: 8, fans: 1 },
  word: 5, // „Hält Wort“ (standing.js): So viel mehr Zustimmung bringt der Name
  broken: { pct: -16, trust: -6 },
  fee: { '-1': 7, 0: 0, 1: -9 }, // was der Beitrag bei der Abstimmung ausmacht
  good: { from: 75, trust: 5, mood: 0.04 },
  fair: { from: 50, trust: 3 },
  poor: { trust: -7, mood: -0.03 },
  youth: { lizenz: 0.06, herz: 0.03 },
  members: 2, // Werbetalent in der Kasse: neue Leute im Förderverein je Saison
  discount: 0.9, // gewiefte Kasse: Preis der Anliegen am Schreibtisch
};

const built = (c) => Object.keys(c.facilities?.built ?? {}).length;
const talents = (c) => [...(c.youth?.prospects ?? [])];

// Versprechen: need = passt es gerade?  base = Merker beim Versprechen  kept = gehalten? (nach dem Saisonwechsel, s = Saisonbilanz)
export const OATHS = {
  ziel: { label: (c) => tr(`Wir schaffen das Saisonziel: ${goalName(c, c.goal.type)}`, `We will reach the season target: ${goalName(c, c.goal.type)}`), need: (c) => c.goal?.season === c.season, base: (c) => c.goal.target, kept: (c, b, s) => s.pos <= b },
  kasse: { label: () => tr('Am Saisonende ist mehr in der Kasse als heute', 'There will be more in the kitty at the end of the season than today'), base: (c) => c.cash, kept: (c, b) => c.cash > b },
  platz: { label: () => tr('Der Platz ist das ganze Jahr in Ordnung', 'The pitch will be in good order all year'), need: hasGround, base: () => 0.6, kept: (c, b) => (platz(c).lastAvg ?? 1) >= b },
  nachbarn: { label: () => tr('Am Saisonende grüßen uns die Nachbarn wieder', 'By the end of the season the neighbours will say hello again'), need: (c) => clubLife(c).neighbors < 2, base: (c) => Math.min(2, clubLife(c).neighbors + 1), kept: (c, b) => clubLife(c).neighbors >= b },
  ausbau: { label: () => tr('Diese Saison wird gebaut', 'We will build something this season'), base: built, kept: (c, b) => built(c) > b },
  jugend: { label: () => tr('Ein eigenes Talent schafft den Sprung in die Erste', 'One of our own talents will make the first team'), need: (c) => talents(c).length > 0, base: talents, kept: (c, b) => b.some((i) => humanClub(c).squad.includes(i)) },
};

// Ämter: je zwei Kandidaturen mit unterschiedlicher Stärke. Die Kasse gibt es nur mit DESK.cabinet.
export const OFFICES = {
  vize: {
    name: tr('Zweiter Vorsitz', 'Vice president'),
    kinds: {
      organisator: { name: tr('Organisationstalent', 'born organiser'), note: tr('ein Abend mehr je Woche', 'one more evening a week') },
      kennt: { name: tr('kennt jeden im Ort', 'knows everyone in town'), note: tr('regelt manches nebenbei, das liegen bleibt', 'settles some of what is left undone') },
    },
  },
  kasse: {
    name: tr('Kasse', 'Treasurer'),
    kinds: {
      sparsam: { name: tr('kennt jeden Rabatt', 'knows every discount'), note: tr('Anliegen auf dem Schreibtisch kosten ein Zehntel weniger', 'matters on the desk cost a tenth less') },
      werber: { name: tr('kann Leute begeistern', 'wins people over'), note: tr('bringt jede Saison zwei neue Leute in den Förderverein', 'brings two new people into the supporters\' club every season') },
    },
  },
  jugend: {
    name: tr('Jugendleitung', 'Head of youth'),
    kinds: {
      lizenz: { name: tr('mit Trainerschein', 'with a coaching licence'), note: tr('Talente entwickeln sich spürbar besser', 'talents develop noticeably better') },
      herz: { name: tr('mit großem Herz', 'with a big heart'), note: tr('Talente entwickeln sich etwas besser, die Eltern helfen mit', 'talents develop a little better, the parents lend a hand') },
    },
  },
};

export const officeIds = (c) => Object.keys(OFFICES).filter((id) => id !== 'kasse' || cabinetOn(c));
export const assembly = (c) => (c.assembly ??= { held: 0, result: null, oath: null, offices: {} });
// Wer ein Amt gerade innehat (null = unbesetzt oder abgelaufen).
export const officeOf = (c, id) => {
  const o = c.assembly?.offices?.[id];
  return deskOn(c, 'assembly') && o && o.until >= c.season ? o : null;
};
export const assemblyDue = (c) => deskOn(c, 'assembly') && !seasonOver(c) && c.round <= ASSEMBLY.until && assembly(c).held !== c.season;
export const oathsFor = (c) => Object.keys(OATHS).filter((id) => !OATHS[id].need || OATHS[id].need(c));
const seasonRng = (c, salt) => deskRng({ seed: c.seed, season: c.season, round: 0 }, salt); // dieselben Leute an allen drei Spieltagen

export function candidates(c, id) {
  if (officeOf(c, id) || !officeIds(c).includes(id)) return [];
  const rng = seasonRng(c, { vize: 311, jugend: 331, kasse: 337 }[id]);
  const list = Object.keys(OFFICES[id].kinds).map((kind) => {
    const age = Math.round(rng.range(34, 68));
    const { name, origin } = personIdentity(rng, age);
    return { kind, name, ...(cabinetOn(c) && { age, origin }) };
  });
  if (!cabinetOn(c)) return list;
  const old = incumbent(c, id);
  const now = list.map((k) => (old?.kind === k.kind ? { ...old, age: old.age + c.season - old.since, again: true } : { ...k, ...nature(c, k.name) }));
  const f = newcomer(c, id); // hat gegen dich kandidiert und danach die Hand genommen (election.js)
  const p = f ? null : familiar(c, id); // hat hier gespielt (known.js)
  const free = now[0].again ? 1 : 0;
  if (p) return now.map((k, i) => (i === free ? { kind: k.kind, ...p } : k));
  return f ? now.map((k, i) => (i === free ? { kind: k.kind, name: f.name, age: f.age + c.season - f.season, origin: f.origin, wants: f.wants, manner: f.manner, ran: true, asked: !f.runs } : k)) : now;
}
// Das Ergebnis der Ämterwahl: Wer bleibt, behält seine Treue; wer gegen den Willen geht, vergisst es nicht (cabinet.js).
function elect(c, id, who) {
  const a = assembly(c);
  const term = { since: c.season, until: c.season + ASSEMBLY.term - 1 };
  if (!cabinetOn(c)) return (a.offices[id] = { ...who, ...term });
  const old = incumbent(c, id);
  if (old && !who.again) remember(c, id, old, 'abgewaehlt');
  const { again, ran, asked, plays, ...person } = who;
  if (ran) delete election(c).friend;
  if (person.home && !again) annal(c, tr(`${person.name} hat hier als Kind angefangen und übernimmt jetzt ein Amt: ${OFFICES[id].name}.`, `${person.name} started here as a child and now takes office: ${OFFICES[id].name}.`), 'eigenes_amt', { [`p${person.idx}`]: person.name });
  return (a.offices[id] = again ? { ...person, ...term } : { ...person, ...term, who: person.idx != null ? `p${person.idx}` : personId(c), loyal: CABINET.start });
}

// Zustimmung in Prozent, ohne den Rest Zufall: worauf sie beruht, zeigt die Oberfläche als Tendenz.
export function mood(c, fee = 0) {
  const o = assembly(c).oath;
  const last = o && o.season === c.season - 1 ? o.kept : null;
  return 50 + (weight(c) ? (board(c).trust - 50) * 0.6 : 8) + (c.mood ?? 0) * 14 + Math.min(6, clubLife(c).supporters) + (last === true ? ASSEMBLY.kept.pct : last === false ? ASSEMBLY.broken.pct : 0) + ASSEMBLY.fee[fee] + planVote(c) + (named(c, 'haelt_wort') ? ASSEMBLY.word : 0);
}

// Was die Ämter einmal je Saison bewirken.
function duties(c) {
  if (officeOf(c, 'jugend')) grow(c, 'youth', ASSEMBLY.youth[officeOf(c, 'jugend').kind]);
  if (officeIds(c).includes('kasse') && officeOf(c, 'kasse')?.kind === 'werber') supporters(c, ASSEMBLY.members);
}

// Versammlung abhalten. pick = { fee: -1|0|1 (Änderung), oath, vize, kasse, jugend, plan, years } – die Ämter mit der Art der Kandidatur.
export function holdAssembly(c, pick = {}) {
  if (!assemblyDue(c)) return null;
  const a = assembly(c);
  const poll = electionDue(c) ? holdElection(c) : null; // zuerst die Wahl: Wer verliert, leitet den Rest nicht mehr (election.js)
  if (poll?.lost) {
    Object.assign(a, { held: c.season, oath: null, result: { season: c.season, pct: poll.pct, lines: poll.lines } });
    return a.result;
  }
  const lines = [...(poll?.lines ?? [])];
  const fee = Math.max(-1, Math.min(1, feeDelta(c) + (pick.fee ?? 0))) - feeDelta(c);
  const pct = Math.round(Math.max(12, Math.min(98, mood(c, fee) + seasonRng(c, 353).range(-6, 6))));
  const last = a.oath && a.oath.season === c.season - 1 ? a.oath : null;
  if (last) {
    backing(c, last.kept ? ASSEMBLY.kept.trust : ASSEMBLY.broken.trust);
    if (last.kept) supporters(c, ASSEMBLY.kept.fans);
    lines.push(last.kept ? tr('Das Versprechen vom letzten Jahr ist gehalten. Beifall.', 'Last year\'s promise was kept. Applause.') : tr('Das Versprechen vom letzten Jahr ist nicht gehalten. Es wird still im Saal.', 'Last year\'s promise was not kept. The room goes quiet.'));
  }
  if (fee) {
    clubLife(c).fee = feeDelta(c) + fee;
    adjustMood(c, fee > 0 ? -0.05 : 0.05);
    lines.push(fee > 0 ? real(tr('Der Beitrag steigt um 1 € je Spieler und Spieltag.', 'The fee goes up by €1 per player and matchday.'), tr('Der Beitrag steigt um ein Fünftel.', 'The fee goes up by a fifth.')) : real(tr('Der Beitrag sinkt um 1 € je Spieler und Spieltag.', 'The fee goes down by €1 per player and matchday.'), tr('Der Beitrag sinkt um ein Fünftel.', 'The fee goes down by a fifth.')));
  }
  a.oath = pick.oath && oathsFor(c).includes(pick.oath) ? { id: pick.oath, season: c.season, base: OATHS[pick.oath].base(c), kept: null } : null;
  if (a.oath) lines.push(tr(`Versprochen: „${OATHS[a.oath.id].label(c)}.“`, `Promised: "${OATHS[a.oath.id].label(c)}."`));
  lines.push(...[startPlan(c, pick.plan, Number(pick.years ?? 3))].filter(Boolean)); // Zukunftsplan (futureplan.js)
  // Erst alle Kandidaturen, dann die Wahl: Wer ein Amt bekommt, verschiebt sonst die Liste für das nächste (known.js).
  for (const [id, who] of Object.keys(OFFICES).map((x) => [x, candidates(c, x).find((k) => k.kind === pick[x])])) {
    if (!who) continue;
    elect(c, id, who);
    lines.push(tr(`${OFFICES[id].name}: ${who.name}, ${OFFICES[id].kinds[who.kind].name}.`, `${OFFICES[id].name}: ${who.name}, ${OFFICES[id].kinds[who.kind].name}.`));
  }
  a.held = c.season;
  duties(c);
  const v = pct >= ASSEMBLY.good.from ? ASSEMBLY.good : pct >= ASSEMBLY.fair.from ? ASSEMBLY.fair : ASSEMBLY.poor;
  backing(c, v.trust);
  if (v.mood) adjustMood(c, v.mood);
  lines.push(v === ASSEMBLY.good
    ? tr(`Entlastung mit ${pct} %. Danach Schnitzel für alle.`, `Approved with ${pct} %. Schnitzel for everyone afterwards.`)
    : v === ASSEMBLY.fair ? tr(`Entlastung mit ${pct} %. Es gab Rückfragen, vor allem von hinten links.`, `Approved with ${pct} %. There were questions, mostly from the back left.`)
      : poll?.pct ? tr(`Entlastung mit nur ${pct} %: ein Denkzettel, trotz gewonnener Wahl.`, `Approved with only ${pct} %: a warning shot, despite winning the election.`)
      : tr(`Nur ${pct} % Zustimmung: ein Denkzettel. Im Amt bleibst du, denn niemand sonst wollte.`, `Only ${pct} % in favour: a warning shot. You stay in office, because nobody else wanted it.`));
  a.result = { season: c.season, pct, lines };
  chronicle(c, tr(`Mitgliederversammlung: ${pct} % für den Präsidenten.`, `Annual meeting: ${pct} % for the president.`), 'versammlung');
  return a.result;
}

const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 09:40' });

export function startWeek(c) {
  if (!deskOn(c, 'assembly') || c.round !== ASSEMBLY.until + 1 || assembly(c).held === c.season) return;
  // Nicht einberufen: Die Mitglieder merken es.
  assembly(c).held = c.season;
  assembly(c).oath = null;
  assembly(c).result = null;
  backing(c, ASSEMBLY.missed.trust);
  adjustMood(c, ASSEMBLY.missed.mood);
  duties(c);
  say(c, tr('Keine Mitgliederversammlung in diesem Jahr. Am Stammtisch wird gefragt, was der Präsident zu verbergen hat.', 'No annual meeting this year. At the regulars\' table they ask what the president has to hide.'));
}

export function nextSeason(c, summary) {
  const o = c.assembly?.oath;
  if (!o || o.kept !== null || o.season !== c.season - 1 || !OATHS[o.id]) return;
  o.kept = !!OATHS[o.id].kept(c, o.base, summary);
  word(c, o.kept);
  const what = o.id === 'ziel' ? tr('Wir schaffen das Saisonziel', 'We will reach the season target') : OATHS[o.id].label(c); // c.goal ist schon das neue Ziel
  annal(c, o.kept ? tr(`Versprechen gehalten: „${what}.“`, `Promise kept: "${what}."`) : tr(`Versprechen gebrochen: „${what}.“`, `Promise broken: "${what}."`), o.kept ? 'versprechen_gehalten' : 'versprechen_gebrochen');
}
