// Andere Vereine werben um deine Spieler – und ganz selten holt ein Profiverein einen.
//
// Abwerbeversuch: Wer bei dir wenig spielt, grummelt oder zu den Besten gehört, bekommt ein
// Angebot – oft vom Derby-Rivalen. Du erfährst es unter der Woche und entscheidest bis Sonntag:
// reden, Einsatz versprechen (gebrochene Versprechen haben Folgen, siehe advanceArcs),
// Fahrgeld aus der Kasse oder ziehen lassen. Wer geht, spielt danach beim anderen Verein
// (Ex-Spieler-Geschichten, Derby-Brisanz). Wechseln darf er nur in einer Wechselperiode: Außerhalb wird die Zusage
// vorgemerkt und kommt zur nächsten Periode als Angebot des Vereins (transfers.js planDeparture).
//
// Profivertrag: Für Amateure praktisch ausgeschlossen. Recherche: Von allen Kindern, die mit
// Fußball anfangen, wird etwa jedes zehntausendste Profi (0,01 %); selbst von U19-Spielern aus
// Nachwuchsleistungszentren schaffen es nur 3,5 % in einen Profikader. Die DFL zahlte in einem
// Jahr an 107 Amateurvereine Ausbildungsentschädigung – bei rund 24.000 Vereinen etwa einmal in
// 200 Jahren je Verein, Jugendjahre eingerechnet. Hier: nur Spieler bis 21 Jahre mit
// Ausnahmestärke (ab 68 – das oberste Prozent der jungen Amateure). Nachgemessen mit einem
// aktiven Bot-Manager, der gezielt starke junge Spieler holt: ohne Hürde 0,17 erwartete Fälle
// je Saison (3 Profis in 40 Saisons) – viel zu oft. Mit PRO_GATE etwa einmal in 100 Saisons
// für einen aktiven Verein, bei passivem Spiel praktisch nie. Der Profiverein zahlt eine Ausbildungsentschädigung
// nach dem Muster der DFL-Regel: 5.400 € je Ausbildungsjahr im Alter von 12 bis 21 Jahren beim
// Verein. Profivereine tragen ausgedachte Namen.
import { tr } from '../core/i18n.js';
import { book } from './finances.js';
import { clubById, humanClub, playerOf, releasePlayer, table } from './career.js';
import { adjustForm, adjustMood } from './events.js';
import { canLose, first, joinRival, leaveTeam, outcome, sitOut } from './outcomes.js';
import { isCoach } from './personal.js';
import { chronicle } from './sagas.js';
import { aboveLeague } from './development.js';
import { BONUS, isStar } from './bonuses.js';
import { busyFor } from './teenlife.js';
import { ensureNeighbors, inTransfers, planDeparture, tstate } from './transfers.js';
import { leagueTitle } from './verband.js';
import { windowAt } from './transferrules.js';

const POACH_GATE = 0.6; // so oft wird überhaupt ein Kandidat gesucht (je Ereigniswoche)
export const PRO_MIN_RATING = 68;
export const PRO_MAX_AGE = 21;
export const PRO_GATE = 0.06; // gemessen, siehe oben: 0,17 × 0,06 ≈ 0,01 je Saison bei aktivem Spiel
export const COMPENSATION_PER_YEAR = 5400;

// Reihenfolge = Stufe des Leistungszentrums (nlz.js): die ersten vier „Bundesliga", dann 2. und 3. Liga.
export const PRO_CLUBS_DE = ['FC Rheinstadt 1899', 'SV Hanseatica Nordhafen', 'Sportverein Elbtal 1904', 'Union Weserland', '1. FC Südbergen', 'Viktoria Lindenhof 07', 'Eintracht Bergmark', 'Athletik-Club Moorhausen', 'Fortuna Sternfeld 1911', 'Rot-Weiß Kaltenbach'];
export const PRO_CLUBS_EN = ['Rhine City 1899', 'North Harbour Hanseatic', 'Elbvale 1904', 'Weserland United', 'Southfell Athletic', 'Lindenhof Villa 07', 'Bergmark Albion', 'Moorhouse Athletic', 'Starfield Wanderers 1911', 'Coldbrook Rangers'];
export const PRO_CLUBS = tr(PRO_CLUBS_DE, PRO_CLUBS_EN);
// Platz eines Profivereins in der Liste – auch für Namen aus einem Spielstand in der anderen Sprache.
export const proClubIndex = (club) => Math.max(PRO_CLUBS_DE.indexOf(club), PRO_CLUBS_EN.indexOf(club));

const euro = (v) => v.toLocaleString('de-DE');

// Wer kommt für ein Angebot in Frage – und warum?
function poachCandidates(c) {
  const club = humanClub(c);
  const played = table(c).find((r) => r.club.human)?.played ?? 0;
  const ratings = club.squad.map((i) => playerOf(c, i).rating).sort((a, b) => b - a);
  const top = ratings[1] ?? ratings[0] ?? 0;
  const out = [];
  for (const idx of club.squad) {
    const rec = c.players[idx];
    if (!rec || isCoach(c, idx) || rec.injuryWeeks > 0 || c.flags?.poached?.[idx] === c.season || inTransfers(c, idx)) continue; // Transfermarkt: wer auf der Liste steht oder ein Angebot hat, läuft dort
    const p = playerOf(c, idx);
    if (rec.grumpy > 0) out.push({ idx, why: 'grumpy', w: 2 });
    else if (played >= 3 && (rec.playShare ?? rec.apps) + 0.5 * (rec.apps2 ?? 0) <= played * 0.45) out.push({ idx, why: 'bench', w: 2 }); // Spielzeit, nicht Einsätze; Einsätze in der Zweiten zählen halb (reserve.js)
    else if (aboveLeague(c, p.rating) > 0 && (rec.form ?? 0) >= 0) out.push({ idx, why: 'above', w: 1.5 * aboveLeague(c, p.rating) }); // Stärkemodell 3: zu gut für die Liga
    else if (isStar(c, idx)) out.push({ idx, why: 'star', w: 1.2 * BONUS.starPoach }); // Star der Liga (bonuses.js): alle wollen ihn
    else if (p.rating >= top && (rec.form ?? 0) >= 0) out.push({ idx, why: 'star', w: 1.2 });
  }
  return out;
}

// Ein Verein aus der Liga darüber (Nachbarligen im Transfermarkt), für Spieler, die über ihrer Liga stehen.
export function higherSuitor(c, rng) {
  ensureNeighbors(c);
  const up = tstate(c).neighbors.filter((n) => n.level > (c.level ?? 1));
  return up.length ? up[Math.floor(rng.next() * up.length)] : null;
}
const leagueOf = (c, id) => { const n = tstate(c).neighbors.find((x) => x.id === id); return n ? ` (${leagueTitle(c, n.level)})` : ''; };

// Wer wirbt? Oft der Derby-Rivale, sonst ein Verein aus der Liga – lieber einer von oben.
function suitor(c, rng) {
  const rival = c.flags?.derbyRival;
  if (rival && clubById(c, rival) && rng.chance(0.5)) return rival;
  const rows = table(c).filter((r) => !r.club.human);
  if (!rows.length) return null;
  const pick = rows[Math.floor(rng.next() * Math.min(rows.length, 3))]; // eher die oberen drei
  return pick.club.id;
}

const STRIKE_GATE = 0.5; // Spielwert: so oft wird aus dem Frust ein Streik (je Ereigniswoche)
const MOVE_WISH_GATE = 0.3; // Spielwert: so oft meldet sich ein Kandidat (je Ereigniswoche)
const wish = (c, idx) => ((c.flags.moveWish ??= {})[idx] = c.season);
const mark = (c, idx) => ((c.flags.poached ??= {})[idx] = c.season);
// 'now' = gewechselt (Wechselperiode), 'later' = vorgemerkt bis zur nächsten, false = bleibt.
const leaveFor = (c, ctx) => {
  mark(c, ctx.s);
  if (!clubById(c, ctx.club)) return planDeparture(c, ctx.s, ctx.club) ? 'later' : false; // Verein einer anderen Liga: Angebot zur nächsten Periode
  if (windowAt(c)) return joinRival(c, ctx.s, ctx.club) ? 'now' : false;
  return planDeparture(c, ctx.s, ctx.club) ? 'later' : false;
};
const WINDOW_TAIL = () => tr(' Wechseln darf er erst in der nächsten Wechselperiode – bis dahin spielt er noch für dich.', ' He can only move in the next transfer period – until then he still plays for you.');
// Text je nach Ausgang: now/later sind Texte, stay der Text, wenn er doch bleibt.
const leave = (c, ctx, now, later, stay) => {
  const how = leaveFor(c, ctx);
  return how === 'now' ? now() : how === 'later' ? later() + WINDOW_TAIL() : stay;
};
const struck = (c, ctx) => {
  const w = c.players[ctx.s]?.wantsOut;
  if (w) w.struck = true;
};
// Abmelden ohne Freigabe: Er geht, ihr bekommt keine Ausbildungsentschädigung.
function goWithout(c, ctx, pre) {
  struck(c, ctx);
  const n = first(c, ctx.s);
  const club = clubName(c, ctx);
  if (!leaveTeam(c, ctx.s)) return pre + tr('Er droht, sich abzumelden – tut es dann aber doch nicht.', 'He threatens to deregister – but in the end he does not.');
  adjustMood(c, -0.02);
  chronicle(c, tr(`${n} meldet sich ohne Freigabe ab und wechselt zu ${club}.`, `${n} deregisters without a release and moves to ${club}.`), 'spieler_weg', { [`p${ctx.s}`]: playerOf(c, ctx.s).name });
  return pre + tr(`${n} meldet sich ohne Freigabe ab und geht zu ${club}. Dort muss er eine Wartefrist absitzen – ihr bekommt keinen Cent.`, `${n} deregisters without a release and goes to ${club}. He has to sit out a waiting period there – you do not get a penny.`);
}
const anyClubName = (c, id) => clubById(c, id)?.name ?? tstate(c).neighbors.find((n) => n.id === id)?.name ?? '?';
const clubName = (c, ctx) => anyClubName(c, ctx.club);

export const POACH_EVENTS = {
  abwerbeversuch: {
    weight: 30,
    needs(c, rng) {
      if (!rng.chance(POACH_GATE)) return null;
      const cands = poachCandidates(c);
      if (!cands.length || !canLose(c)) return null;
      let r = rng.next() * cands.reduce((s, x) => s + x.w, 0);
      const hit = cands.find((x) => (r -= x.w) < 0) ?? cands[0];
      const club = (hit.why === 'above' ? higherSuitor(c, rng)?.id : null) ?? suitor(c, rng);
      return club ? { s: hit.idx, why: hit.why, club } : null;
    },
    text(c, ctx) {
      const n = first(c, ctx.s);
      const club = anyClubName(c, ctx.club);
      const rival = ctx.club === c.flags?.derbyRival;
      const tail = rival ? tr(' Ausgerechnet der Derby-Rivale.', ' Your derby rivals, of all clubs.') : '';
      if (ctx.why === 'bench') return tr(`${n} hat ein Angebot von ${club}: „Bei uns spielst du jeden Sonntag." Bei dir sitzt er oft draußen. Bis Sonntag will er sich entscheiden.${tail}`, `${n} has an offer from ${club}: "With us you play every Sunday." With you he is often on the bench. He wants to decide by Sunday.${tail}`);
      if (ctx.why === 'above') return tr(`${club}${leagueOf(c, ctx.club)} hat ${n} beobachtet: „Der ist zu gut für eure Liga." Sie wollen ihn holen. Bis Sonntag will er sich entscheiden.${tail}`, `${club}${leagueOf(c, ctx.club)} have been watching ${n}: "He is too good for your league." They want to sign him. He wants to decide by Sunday.${tail}`);
      if (ctx.why === 'grumpy') return tr(`${n} grummelt ohnehin schon – und jetzt hat ${club} angerufen. Er überlegt ernsthaft zu wechseln.${tail}`, `${n} is already sulking – and now ${club} have called. He is seriously thinking about switching.${tail}`);
      return tr(`${club} wirbt um ${n}: Der Trainer drüben hat ihn beim letzten Duell beobachtet. Er fühlt sich geschmeichelt.${tail}`, `${club} are courting ${n}: their manager watched him in the last meeting. He is flattered.${tail}`);
    },
    options: [
      {
        label: tr('Unter vier Augen reden', 'Have a word in private'),
        effect: outcome([
          { w: (c, ctx) => (ctx.why === 'star' ? 3 : 2) + 2 * (c.mood ?? 0) - (ctx.why === 'above' ? 1 : 0), run: (c, ctx) => (mark(c, ctx.s), adjustForm(c, ctx.s, 0.3), tr(`${first(c, ctx.s)} bleibt: „Hier sind meine Jungs." Er geht mit Schwung in die Woche.`, `${first(c, ctx.s)} stays: "My lads are here." He goes into the week with fresh energy.`)) },
          { w: 1, run: (c, ctx) => (mark(c, ctx.s), (c.players[ctx.s].grumpy = 1), tr(`${first(c, ctx.s)} bleibt – aber überzeugt klingt anders.`, `${first(c, ctx.s)} stays – but he does not sound convinced.`)) },
          { w: (c, ctx) => (canLose(c) ? (ctx.why === 'grumpy' ? 2 : 1) : 0), run: (c, ctx) => leave(c, ctx, () => tr(`Das Gespräch hilft nicht. ${first(c, ctx.s)} wechselt zu ${clubName(c, ctx)}.`, `The talk does not help. ${first(c, ctx.s)} joins ${clubName(c, ctx)}.`), () => tr(`Das Gespräch hilft nicht. ${first(c, ctx.s)} sagt ${clubName(c, ctx)} zu.`, `The talk does not help. ${first(c, ctx.s)} says yes to ${clubName(c, ctx)}.`), tr('Er bleibt. Vorerst.', 'He stays. For now.')) },
        ]),
      },
      {
        label: tr('Einsatz am Sonntag versprechen', 'Promise him a game on Sunday'),
        effect: outcome([
          { w: (c, ctx) => (ctx.why === 'star' ? 2 : 5), run: (c, ctx) => (mark(c, ctx.s), (c.flags.promise = { idx: ctx.s, round: c.round }), tr(`${first(c, ctx.s)} sagt ${clubName(c, ctx)} ab. Jetzt musst du dein Versprechen halten.`, `${first(c, ctx.s)} turns down ${clubName(c, ctx)}. Now you have to keep your promise.`)) },
          { w: 1, run: (c, ctx) => (mark(c, ctx.s), (c.flags.promise = { idx: ctx.s, round: c.round }), adjustMood(c, -0.04), tr('Er bleibt. Aber das spricht sich rum – jetzt wollen noch zwei andere ein Versprechen.', 'He stays. But word gets round – now two others want a promise too.')) },
          { w: (c) => (canLose(c) ? 0.7 : 0), run: (c, ctx) => leave(c, ctx, () => tr(`${first(c, ctx.s)} glaubt dir nicht und unterschreibt drüben.`, `${first(c, ctx.s)} does not believe you and signs over there.`), () => tr(`${first(c, ctx.s)} glaubt dir nicht und sagt drüben zu.`, `${first(c, ctx.s)} does not believe you and says yes over there.`), tr('Er bleibt. Vorerst.', 'He stays. For now.')) },
        ]),
      },
      {
        label: tr('Fahrgeld aus der Kasse (30 €)', 'Petrol money from the kitty (€30)'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (mark(c, ctx.s), book(c, tr(`Fahrgeld ${first(c, ctx.s)}`, `Petrol money ${first(c, ctx.s)}`), -30), tr(`${first(c, ctx.s)} bleibt. „Für die Spritkosten – okay."`, `${first(c, ctx.s)} stays. "For the petrol – fair enough."`)) },
          { w: 1, run: (c, ctx) => (mark(c, ctx.s), book(c, tr(`Fahrgeld ${first(c, ctx.s)}`, `Petrol money ${first(c, ctx.s)}`), -30), adjustMood(c, -0.03), tr('Er bleibt – aber in der Kabine wird gefragt, wer sonst noch Fahrgeld bekommt.', 'He stays – but in the dressing room people are asking who else gets petrol money.')) },
          { w: (c) => (canLose(c) ? 1 : 0), run: (c, ctx) => (book(c, tr(`Fahrgeld ${first(c, ctx.s)}`, `Petrol money ${first(c, ctx.s)}`), -30), leave(c, ctx, () => tr(`${first(c, ctx.s)} nimmt das Geld – und wechselt trotzdem. Die 30 € sind weg.`, `${first(c, ctx.s)} takes the money – and switches anyway. The €30 is gone.`), () => tr(`${first(c, ctx.s)} nimmt das Geld – und sagt trotzdem drüben zu. Die 30 € sind weg.`, `${first(c, ctx.s)} takes the money – and says yes over there anyway. The €30 is gone.`), tr('Er bleibt.', 'He stays.'))) },
        ]),
      },
      {
        label: tr('Ziehen lassen', 'Let him go'),
        effect: outcome([
          { w: (c) => (canLose(c) ? 4 : 0), run: (c, ctx) => leave(c, ctx, () => (adjustMood(c, -0.02), tr(`${first(c, ctx.s)} wechselt zu ${clubName(c, ctx)}. Das nächste Duell wird pikant.`, `${first(c, ctx.s)} joins ${clubName(c, ctx)}. The next meeting will be spicy.`)), () => (adjustMood(c, -0.02), tr(`${first(c, ctx.s)} sagt ${clubName(c, ctx)} zu.`, `${first(c, ctx.s)} says yes to ${clubName(c, ctx)}.`)), tr('Er bleibt.', 'He stays.')) },
          { w: 1, run: (c, ctx) => (mark(c, ctx.s), tr(`Am Ende war es nur Gerede: ${first(c, ctx.s)} bleibt.`, `In the end it was just talk: ${first(c, ctx.s)} stays.`)) },
        ]),
      },
    ],
  },

  // Stärkemodell 3: Wer deutlich über seiner Liga steht, will selbst höher spielen (Nutzerentscheid: Hinweis, Abwerben und Wechselwunsch).
  wechselwunsch: {
    weight: 12,
    needs(c, rng) {
      if ((c.strength ?? 1) < 3 || !rng.chance(MOVE_WISH_GATE)) return null;
      const cands = humanClub(c).squad.filter((idx) => {
        const rec = c.players[idx];
        if (!rec || isCoach(c, idx) || c.flags?.moveWish?.[idx] === c.season || c.flags?.poached?.[idx] === c.season || inTransfers(c, idx)) return false;
        const p = playerOf(c, idx);
        const over = aboveLeague(c, p.rating);
        return over >= 2 || (over >= 1 && p.age <= 23);
      });
      if (!cands.length) return null;
      return { s: cands[Math.floor(rng.next() * cands.length)] };
    },
    text: (c, ctx) => tr(`${first(c, ctx.s)} kommt nach dem Training zu dir: „Ich will höher spielen. In der Liga lerne ich nichts mehr dazu."`, `${first(c, ctx.s)} comes to see you after training: "I want to play at a higher level. I am not learning anything more in this league."`),
    options: [
      {
        label: tr('Freigeben, wenn ein höherer Verein anfragt', 'Release him if a higher club asks'),
        effect: (c, ctx, rng) => {
          wish(c, ctx.s);
          const up = canLose(c) ? higherSuitor(c, rng ?? { next: () => 0 }) : null;
          if (up && planDeparture(c, ctx.s, up.id)) return tr(`${first(c, ctx.s)} bedankt sich. ${up.name} hat schon Interesse – zur nächsten Wechselperiode kommt die Anfrage.`, `${first(c, ctx.s)} thanks you. ${up.name} are already interested – the request will come in the next transfer period.`);
          return tr(`${first(c, ctx.s)} bedankt sich. Noch hat kein höherer Verein angefragt – er hält die Augen offen.`, `${first(c, ctx.s)} thanks you. No higher club has asked yet – he is keeping his eyes open.`);
        },
      },
      {
        label: tr('„Wir gehen gemeinsam nach oben."', '"We are going up together."'),
        effect: outcome([
          { w: (c) => 2 + 2 * (c.mood ?? 0), run: (c, ctx) => (wish(c, ctx.s), adjustForm(c, ctx.s, 0.2), tr(`${first(c, ctx.s)} nickt: „Dann aber richtig." Er zieht im Training an.`, `${first(c, ctx.s)} nods: "Then let us do it properly." He steps it up in training.`)) },
          { w: 2, run: (c, ctx) => (wish(c, ctx.s), (c.players[ctx.s].grumpy = 1), tr(`${first(c, ctx.s)} bleibt – aber er glaubt nicht so recht daran.`, `${first(c, ctx.s)} stays – but he does not really believe it.`)) },
        ]),
      },
      {
        label: tr('„Du bleibst hier."', '"You are staying here."'),
        effect: (c, ctx, rng) => (wish(c, ctx.s), (c.players[ctx.s].wantsOut = { club: higherSuitor(c, rng ?? { next: () => 0 })?.id ?? null, season: c.season, round: c.round ?? 0 }), (c.players[ctx.s].grumpy = 3), adjustForm(c, ctx.s, -0.3), adjustMood(c, -0.02), tr(`${first(c, ctx.s)} geht wortlos. In der Kabine ist er seitdem auffällig still.`, `${first(c, ctx.s)} walks off without a word. He has been noticeably quiet in the dressing room since.`)),
      },
    ],
  },

  // Wechselstreik (Nutzerwunsch, Vorbild Dembélé beim BVB im August 2017: unentschuldigt vom Training ferngeblieben, um den
  // abgelehnten Wechsel zu erzwingen; der Verein suspendierte ihn, am Ende wurde er verkauft). Wer einen Wechsel verweigert
  // bekommt (Angebot abgelehnt oder „Du bleibst hier“), bleibt in den Wochen danach manchmal einfach weg.
  // Amateure können sich auch ohne Freigabe abmelden – dann gilt eine Wartefrist beim neuen Verein (z. B. Spielrecht erst ab
  // 1. November bei Abmeldung im Sommer, FVM; drei Monate, SFV). Der abgebende Verein bekommt dann nichts.
  wechselstreik: {
    weight: 20,
    needs(c, rng) {
      const cands = humanClub(c).squad.filter((idx) => {
        const r = c.players[idx];
        const w = r?.wantsOut;
        if (!w || w.struck || isCoach(c, idx) || inTransfers(c, idx) || !(r.grumpy > 0)) return false;
        return c.season > w.season || (c.round ?? 0) - w.round >= 1;
      });
      if (!cands.length || !rng.chance(STRIKE_GATE)) return null;
      const s = cands[Math.floor(rng.next() * cands.length)];
      const want = c.players[s].wantsOut;
      const club = want.club && (clubById(c, want.club) || tstate(c).neighbors.some((n) => n.id === want.club)) ? want.club : higherSuitor(c, rng)?.id ?? suitor(c, rng);
      return club ? { s, club } : null;
    },
    text: (c, ctx) => tr(`${first(c, ctx.s)} erscheint nicht zum Training, das Handy ist aus. Über einen Mitspieler lässt er ausrichten: Er kommt erst wieder, wenn ihr ihn zu ${clubName(c, ctx)} gehen lasst.`, `${first(c, ctx.s)} does not turn up to training and his phone is off. Through a team-mate he lets you know: he will not be back until you let him go to ${clubName(c, ctx)}.`),
    options: [
      {
        label: tr('Suspendieren – so nicht', 'Suspend him – not like this'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (struck(c, ctx), sitOut(c, ctx.s), busyFor(c, ctx.s, 4, 2), adjustMood(c, 0.03), (c.players[ctx.s].grumpy = 1), tr(`Zwei Wochen suspendiert. Die Mannschaft steht hinter dir. ${first(c, ctx.s)} kommt danach kleinlaut zurück und entschuldigt sich in der Kabine.`, `Suspended for two weeks. The team backs you. ${first(c, ctx.s)} comes back sheepishly afterwards and apologises in the dressing room.`)) },
          { w: (c) => (canLose(c) ? 1 : 0), run: (c, ctx) => goWithout(c, ctx, tr('Die Suspendierung beeindruckt ihn nicht. ', 'The suspension does not impress him. ')) },
        ]),
      },
      {
        label: tr('Nachgeben und freigeben', 'Give in and release him'),
        effect: (c, ctx) => (struck(c, ctx), adjustMood(c, -0.03), leave(c, ctx, () => tr(`${first(c, ctx.s)} wechselt zu ${clubName(c, ctx)}. In der Kabine sagt einer: „Streiken lohnt sich also."`, `${first(c, ctx.s)} joins ${clubName(c, ctx)}. In the dressing room someone says: "So striking pays off."`), () => tr(`Du gibst ihn frei. ${clubName(c, ctx)} fragt zur nächsten Wechselperiode offiziell an.`, `You release him. ${clubName(c, ctx)} will ask officially in the next transfer period.`), tr('Er bleibt am Ende doch.', 'In the end he stays after all.'))),
      },
      {
        label: tr('Hart bleiben – ohne Freigabe kein Wechsel', 'Stand firm – no release, no move'),
        effect: outcome([
          { w: (c) => (canLose(c) ? 1 : 0), run: (c, ctx) => goWithout(c, ctx, '') },
          { w: 1, run: (c, ctx) => (struck(c, ctx), busyFor(c, ctx.s, 4, 99), (c.players[ctx.s].grumpy = 3), adjustMood(c, -0.04), tr(`${first(c, ctx.s)} bleibt gemeldet, aber er kommt nicht mehr. Für dich ist er diese Saison praktisch weg.`, `${first(c, ctx.s)} stays registered, but he no longer turns up. For you he is as good as gone this season.`)) },
        ]),
      },
    ],
  },

  profivertrag: {
    weight: 1000, // wenn es passiert, ist es das Thema der Woche
    needs(c, rng) {
      if (!rng.chance(PRO_GATE)) return null; // Profi-Scouts verirren sich kaum in die Kreisliga
      const rounds = Math.max(1, c.fixtures?.length ?? 14);
      for (const idx of humanClub(c).squad) {
        const p = playerOf(c, idx);
        const rec = c.players[idx];
        if (!rec || isCoach(c, idx) || rec.injuryWeeks > 0 || p.age > PRO_MAX_AGE || p.rating < PRO_MIN_RATING) continue;
        // Je Saison: ab 68 rund 10 %, je Punkt mehr 5 % dazu, höchstens 50 %. Pro Woche verteilt
        // (Ereigniswochen kommen mit 65 % – das gleicht der Nenner aus).
        if (!rng.chance(proSeasonChance(p) / rounds / 0.65)) continue;
        const club = PRO_CLUBS[(c.seed + c.season * 7 + idx) % PRO_CLUBS.length];
        return { s: idx, club, amount: compensation(c, idx) };
      }
      return null;
    },
    text: (c, ctx) =>
      tr(
        `Das gibt es im Kreis vielleicht alle paar Jahrzehnte einmal: ${playerOf(c, ctx.s).name} (${playerOf(c, ctx.s).age}) unterschreibt bei ${ctx.club} seinen ersten Profivertrag! Für seine Ausbildungsjahre bei euch zahlt ${ctx.club} eine Ausbildungsentschädigung von ${euro(ctx.amount)} €.`,
        `This happens in the district maybe once every few decades: ${playerOf(c, ctx.s).name} (${playerOf(c, ctx.s).age}) signs his first professional contract with ${ctx.club}! For his development years with you, ${ctx.club} pay training compensation of €${euro(ctx.amount)}.`,
      ),
    options: [
      { label: tr('Abschiedsfeier im Vereinsheim (60 €)', 'Farewell party at the clubhouse (€60)'), effect: (c, ctx) => (turnPro(c, ctx), book(c, tr(`Abschiedsfeier ${first(c, ctx.s)}`, `Farewell party ${first(c, ctx.s)}`), -60), adjustMood(c, 0.15), tr('Die halbe Stadt kommt. Er verspricht, im Sommer mal zum Training vorbeizuschauen.', 'Half the town turns up. He promises to drop by training in the summer.')) },
      { label: tr('Trikot einrahmen und im Vereinsheim aufhängen', 'Frame his shirt and hang it in the clubhouse'), effect: (c, ctx) => (turnPro(c, ctx), adjustMood(c, 0.1), tr('Das Trikot hängt jetzt neben dem Wimpel von 1987. Jeder Neue wird davor gestellt.', 'The shirt now hangs next to the pennant from 1987. Every new player gets shown it.')) },
      { label: tr('Kurz gratulieren – Sonntag ist Spiel', 'Quick congratulations – there is a game on Sunday'), effect: (c, ctx) => (turnPro(c, ctx), adjustMood(c, 0.05), tr('„Mach uns stolz." Dann geht es weiter, Kreisliga wartet nicht.', '"Make us proud." Then it is back to business – the district league waits for no one.')) },
    ],
  },
};

export function proSeasonChance(p) {
  if (p.age > PRO_MAX_AGE || p.rating < PRO_MIN_RATING) return 0;
  return Math.min(0.5, 0.1 + (p.rating - PRO_MIN_RATING) * 0.05) * (p.age <= 19 ? 1.2 : 1);
}

// Ausbildungsjahre beim Verein im Alter von 12 bis 21 (mindestens eins) × 5.400 €.
export function compensation(c, idx) {
  const p = playerOf(c, idx);
  const seasons = (c.players[idx]?.seasons?.length ?? 0) + 1;
  const from = Math.max(12, p.age - seasons + 1);
  const to = Math.min(21, p.age);
  return Math.max(1, to - from + 1) * COMPENSATION_PER_YEAR;
}

// Wechsel zum Profiverein: verlässt den Kader auch bei knapper Besetzung (Aushilfen füllen auf),
// Geld in die Kasse, Eintrag in die Vereinschronik; als Ehemaliger bleibt er „Profi bei …".
function turnPro(c, ctx) {
  const name = playerOf(c, ctx.s).name;
  if (!releasePlayer(c, ctx.s, { force: true })) return false;
  if (c.formers?.[ctx.s]) c.formers[ctx.s].pro = ctx.club;
  book(c, tr(`Ausbildungsentschädigung ${ctx.club}`, `Training compensation ${ctx.club}`), ctx.amount);
  chronicle(c, tr(`${name} wird Profi bei ${ctx.club}. Ausbildungsentschädigung: ${euro(ctx.amount)} €.`, `${name} turns professional with ${ctx.club}. Training compensation: €${euro(ctx.amount)}.`), 'profi', { [`p${ctx.s}`]: name });
  return true;
}
