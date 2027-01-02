// Die Lage im Amt (PM-05, ROADMAP 90 b): höchstens fünf Zeilen, die oben im Büro sagen, was gerade wichtig ist. Nur Anzeige: Alles kommt aus
// dem Spielstand, hier entsteht keine eigene Regel. Die Oberfläche (ui/clubhouse/desk.js) malt nur, was situation() liefert.
//   '!' droht, mit Frist oder Folge   '•' zu entscheiden   '~' läuft oder bahnt sich an   '↺' wirkt noch nach
// Jede Zeile: { sign, text, tab, part } – tab und part sind das Sprungziel (Clubhouse.js, partFocus).
import { num, tr } from '../core/i18n.js';
import { ASSEMBLY, assembly, assemblyDue, OATHS, OFFICES } from './assembly.js';
import { CABINET, cabinet } from './cabinet.js';
import { humanClub, seasonOver, table } from './career.js';
import { forecast } from './clubbudget.js';
import { coachTalk, lastYear } from './coachtalk.js';
import { dueCouncils, guardOf, searchOf } from './councils.js';
import { CASH_RULE, deductionOf } from './debt.js';
import { desk, deskOn, eveningsLeft, openItems, openTales } from './desk.js';
import { MATTERS } from './deskmatters.js';
import { aftermath, campaignLeft, electionDue, forecast as poll, rivalOf } from './election.js';
import { expiring } from './contracts.js';
import { facilities, FACILITIES } from './facilities.js';
import { planOf, planYear, VISIONS } from './futureplan.js';
import { licenseNeeds, promotionBlock } from './license.js';
import { hasGround, landState, MIN_TERM, termLeft } from './platz.js';
import { vacant } from './president.js';
import { board, firedState, TRUST, weight } from './pressure.js';
import { pressOpen } from './pressroom.js';
import { zones } from './realleagues.js';
import { onTable } from './sponsors.js';
import { topic } from './wear.js';

export const MOST = { '!': 2, '•': 2, '~': 1, '↺': 1 };
export const LINES = 5;
const COACH_LOW = 20; // ab dieser Zufriedenheit steht der Trainer hier (bei 0 wirft er hin, president.js)
const GROWTH_SEEN = 0.03; // so viel muss der Schreibtisch am Lernen ändern, damit es hier steht
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);
const euro = (v) => tr(`${num(v)} €`, `€${num(v)}`);

function threats(c) {
  const out = [];
  const add = (text, tab, part) => out.push({ text, tab, part });
  if (weight(c)) {
    const b = board(c);
    const v = Math.round(b.trust);
    const again = b.votes.some((s) => (c.season ?? 1) - s < TRUST.voteMemory);
    if (v < TRUST.warn && !rivalOf(c)) { // vor einer Wahl gibt es keinen Antrag
      const when = v < TRUST.ultimatum ? tr('Nach dem nächsten Spiel', 'After the next game') : tr(`Unter ${TRUST.ultimatum}`, `Below ${TRUST.ultimatum}`);
      add(again ? tr(`Rückhalt ${v} von 100. ${when} kommt der zweite Antrag gegen dich, und der kostet dich das Amt.`, `Backing ${v} out of 100. ${when} the second motion against you follows, and that one costs you the office.`)
        : tr(`Rückhalt ${v} von 100. ${when} stellen die Mitglieder einen Antrag gegen dich.`, `Backing ${v} out of 100. ${when} the members table a motion against you.`), 'me', 'trust');
    }
  }
  const r = rivalOf(c);
  if (r) {
    const pct = Math.round(poll(c));
    const n = campaignLeft(c);
    const when = electionDue(c) ? tr('in der Versammlung', 'at the annual meeting') : tr('im Sommer', 'in the summer');
    add(tr(`${r.name} tritt ${when} gegen dich an. Stand heute etwa ${pct} % für dich${n ? `, noch ${count(n, 'ein Abend', 'Abende')} Wahlkampf` : ''}.`, `${r.name} is running against you ${when}. About ${pct} % for you as it stands${n ? `, ${count(n, 'one evening', 'evenings')} of campaigning left` : ''}.`), 'me', 'election');
  }
  const h = c.hired;
  if (h && h.happy <= COACH_LOW) add(tr(`Trainer ${h.name} ist kurz davor, hinzuwerfen.`, `Manager ${h.name} is close to walking out.`), 'me', 'coach');
  for (const { id, o } of cabinet(c)) if (o.loyal < CABINET.warn) add(tr(`${o.name} (${OFFICES[id].name}) ist kurz davor, das Amt niederzulegen.`, `${o.name} (${OFFICES[id].name}) is close to resigning.`), 'me', 'cabinet');
  const weeks = c.debt?.minusWeeks ?? 0;
  if (c.cash < 0 && weeks) {
    const left = CASH_RULE.weeks - (weeks % CASH_RULE.weeks);
    add(tr(`Kasse im Minus. ${left === 1 ? 'Nächste Woche' : `In ${left} Wochen`} kostet das ${CASH_RULE.debtPoints} Punkte.`, `The till is in the red. ${left === 1 ? 'Next week' : `In ${left} weeks`} that costs ${CASH_RULE.debtPoints} points.`), 'cash', 'cash');
  } else if (deskOn(c, 'budget') && !seasonOver(c) && forecast(c) < 0) {
    add(tr(`Geht es so weiter, fehlen am Saisonende ${euro(-forecast(c))}.`, `At this rate we will be ${euro(-forecast(c))} short at the end of the season.`), 'me', 'budget');
  }
  const level = c.level ?? 1;
  if (!seasonOver(c) && c.round * 2 >= (c.fixtures?.length ?? 0) && promotionBlock(c) === 'license' && table(c).findIndex((r) => r.club.human) < zones(c).up) {
    const need = licenseNeeds(c, level + 1).find((x) => !x.ok);
    if (need) add(tr(`Aufstiegsplatz, aber keine Lizenz. Es fehlt: ${need.label}.`, `In a promotion spot, but no licence. Missing: ${need.label}.`), 'cash', 'anlage');
  }
  const term = hasGround(c) && landState(c) !== 'eigen' ? termLeft(c) : Infinity;
  if (term < MIN_TERM) {
    const when = term <= 1 ? tr('nach dieser Saison', 'after this season') : tr('nach der nächsten Saison', 'after next season');
    add(tr(`Der Pachtvertrag endet ${when}. Bis zur Verlängerung wird nicht gebaut.`, `The lease ends ${when}. Nothing gets built until it is renewed.`), 'cash', 'anlage');
  }
  return out;
}

function decisions(c) {
  const out = [];
  const add = (text, tab, part) => out.push({ text, tab, part });
  if (vacant(c)) add(tr('Die Trainerstelle ist frei. Solange stellt der Kapitän auf.', 'The manager\'s post is vacant. Until then the captain picks the team.'), 'me', 'coach');
  const free = eveningsLeft(c);
  if (free && !seasonOver(c)) {
    const n = openItems(c).length;
    const rounds = dueCouncils(c).length + (deskOn(c, 'council') && guardOf(c) && !guardOf(c).pick ? 1 : 0);
    const press = pressOpen(c);
    const parts = [
      n && count(n, tr('ein Anliegen', 'one matter'), tr('Anliegen', 'matters')),
      rounds && count(rounds, tr('eine Runde', 'one meeting'), tr('Runden', 'meetings')),
      press && tr('Fragen der Presse', 'questions from the press'),
    ].filter(Boolean);
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} ${tr('und', 'and')} ${parts.at(-1)}` : parts[0];
    if (list) add(tr(`Diese Woche: ${list}, dafür ${count(free, 'ein freier Abend', 'freie Abende')}.`, `This week: ${list}, with ${count(free, 'one free evening', 'free evenings')}.`), 'me', n ? 'desk' : rounds ? 'councils' : 'press');
  }
  const a = aftermath(c);
  if (a) add(tr(`Die Wahl ist gewonnen. Was wird aus ${a.rival.name}?`, `The election is won. What about ${a.rival.name}?`), 'me', 'election');
  if (assemblyDue(c)) {
    const left = ASSEMBLY.until - c.round;
    add(tr(`Mitgliederversammlung ${left ? `bis Spieltag ${ASSEMBLY.until}` : 'noch diese Woche'}. Wer sie ausfallen lässt, verliert Rückhalt.`, `Annual meeting ${left ? `by matchday ${ASSEMBLY.until}` : 'due this week'}. Skipping it costs you backing.`), 'me', 'assembly');
  }
  const fix = topic(c);
  if (fix) add(fix.bad ? tr(`Marode: ${fix.name}. Es wirkt nur noch halb. Sanieren kostet ${euro(fix.cost)}.`, `Run-down: ${fix.name}. It only half works. Renovating costs ${euro(fix.cost)}.`) : tr(`Abgenutzt: ${fix.name}. Sanieren kostet ${euro(fix.cost)}.`, `Worn: ${fix.name}. Renovating costs ${euro(fix.cost)}.`), 'cash', 'anlage');
  const offers = (c.offers ?? []).filter((o) => onTable(c, o)).length;
  if (offers) {
    add(c.round === 0 ? tr(`${count(offers, 'Ein Sponsorenangebot', 'Sponsorenangebote')}, nur bis zum ersten Spieltag.`, `${count(offers, 'One sponsorship offer', 'sponsorship offers')}, only until the first matchday.`)
      : tr(`${count(offers, 'Ein Sponsor wartet', 'Sponsoren warten')} auf deine Antwort.`, `${count(offers, 'One sponsor is', 'sponsors are')} waiting for your answer.`), 'cash', 'cash');
  }
  if (deskOn(c, 'talk') && lastYear(c) && !coachTalk(c) && !seasonOver(c)) add(tr(`Der Vertrag mit ${c.hired.name} endet nach dieser Saison.`, `The contract with ${c.hired.name} ends after this season.`), 'me', 'coach');
  const players = seasonOver(c) ? 0 : expiring(c).length;
  if (players && c.round * 2 >= (c.fixtures?.length ?? 0)) add(tr(`${count(players, 'Ein Spielervertrag läuft', 'Spielerverträge laufen')} im Sommer aus.`, `${count(players, 'One player contract ends', 'player contracts end')} in the summer.`), 'squad', null);
  return out;
}

function running(c) {
  const out = [];
  const add = (text, tab, part) => out.push({ text, tab, part });
  for (const t of openTales(c)) add(tr(`Die Sache „${t}“ ist noch nicht ausgestanden.`, `The matter "${t}" is not over yet.`), 'me', 'desk');
  const b = facilities(c).building;
  if (b && FACILITIES[b.id]) add(tr(`Im Bau: ${FACILITIES[b.id].name}, noch ${count(b.weeks, 'eine Woche', 'Wochen')}.`, `Being built: ${FACILITIES[b.id].name}, ${count(b.weeks, 'one week', 'weeks')} to go.`), 'cash', 'anlage');
  const o = deskOn(c, 'assembly') ? assembly(c).oath : null;
  if (o?.season === c.season && OATHS[o.id]) add(tr(`Dein Versprechen: „${OATHS[o.id].label(c)}“. Abgerechnet wird am Saisonende.`, `Your promise: "${OATHS[o.id].label(c)}". It is settled at the end of the season.`), 'me', 'assembly');
  const p = planOf(c);
  if (p) add(tr(`Zukunftsplan „${VISIONS[p.id].name}“, Jahr ${planYear(c)} von ${p.years}: ${VISIONS[p.id].goal(c)}.`, `Plan "${VISIONS[p.id].name}", year ${planYear(c)} of ${p.years}: ${VISIONS[p.id].goal(c)}.`), 'me', 'plan');
  const s = searchOf(c);
  if (s) add(tr(`Der Suchauftrag läuft noch bis Spieltag ${s.until}.`, `The search runs until matchday ${s.until}.`), 'me', 'councils');
  return out;
}

function echoes(c) {
  const d = desk(c);
  const first = [];
  const out = [];
  const points = deductionOf(c, humanClub(c).id);
  if (points) first.push({ text: tr(`${count(points, 'Ein Punkt', 'Punkte')} Abzug in dieser Saison, wegen der Kasse.`, `${count(points, 'One point', 'points')} deducted this season because of the till.`), tab: 'cash', part: 'cash' });
  if (d.last.length) first.push({ text: tr(`Letzte Woche ${d.last.length === 1 ? 'blieb ein Anliegen' : `blieben ${d.last.length} Anliegen`} liegen, mit Folgen.`, `${count(d.last.length, 'One matter was', 'matters were')} left undone last week, with consequences.`), tab: 'me', part: 'desk' });
  for (const [key, who] of [['youth', tr('Die Jugend', 'The youth teams')], ['team', tr('Die Mannschaft', 'The team')]]) {
    const g = d.growth[key];
    if (Math.abs(g) < GROWTH_SEEN) continue;
    const pct = Math.round(Math.abs(g) * 100);
    out.push({ text: tr(`${who} lernt diese Saison ${pct} % ${g > 0 ? 'schneller' : 'langsamer'}, durch deine Entscheidungen.`, `${who} ${key === 'youth' ? 'learn' : 'learns'} ${pct}% ${g > 0 ? 'faster' : 'slower'} this season because of your decisions.`), tab: 'me', part: 'desk' });
  }
  for (const [id, week] of Object.entries(d.seen)) {
    const until = Math.floor(week / 100);
    if (until <= c.season || !MATTERS[id] || MATTERS[id].tale) continue; // Geschichten ruhen nur, da wirkt nichts nach
    out.push({ text: tr(`„${MATTERS[id].title}“ hast du bis Saison ${until} geregelt.`, `"${MATTERS[id].title}" is settled until season ${until}.`), tab: 'me', part: 'desk' });
  }
  return first.length ? first : out;
}

// Die Zeilen für heute, das Dringendste zuerst. Was nebenbei läuft oder nachwirkt, wechselt von Woche zu Woche.
export function situation(c) {
  if (!deskOn(c, 'situation')) return [];
  if (firedState(c)) return [{ sign: '!', text: tr('Du bist abgewählt. Andere Vereine warten auf deine Antwort.', 'You have been voted out. Other clubs are waiting for your answer.'), tab: 'home', part: null }];
  const turn = (list) => (list.length ? [list[(c.round ?? 0) % list.length]] : []);
  return [['!', threats(c)], ['•', decisions(c)], ['~', turn(running(c))], ['↺', turn(echoes(c))]]
    .flatMap(([sign, list]) => list.slice(0, MOST[sign]).map((line) => ({ sign, ...line })))
    .slice(0, LINES);
}
