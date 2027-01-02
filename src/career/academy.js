// Jugendabteilung mit Jahrgängen: E-, D-, C- und B-Jugend. Kinder haben Talent
// (das man nur so genau sieht, wie der Jugendtrainer gut ist) und Spaß am
// Fußball. Zu viel Drill vergrault sie, zu wenig lässt Talent liegen. Mit 16
// wechseln sie in die A-Jugend und werden zu richtigen Spielern.
import { createRng } from '../core/rng.js';
import { tr } from '../core/i18n.js';
import { girlName, lastName, personName } from '../data/origins.js';
import { addFromYouth } from './women.js';
import { generatePlayer, ratePlayer } from '../sim/generator.js';
import { book } from './finances.js';
import { addCustomPlayer, humanClub, maxSquad, playerOf, youthNiveau } from './career.js';
import { adjustMood } from './events.js';
import { outcome } from './outcomes.js';
import { adjustEnergy, childAge, kidName } from './personal.js';
import { chronicle } from './sagas.js';
import { bloomGrowth, looksStrength, missesTraining, parentJoy, persona, physEdge, quitExtra } from './kidpersona.js';
import { pateCandidates, pateOf, reifeOf, trainingUp } from './bridge.js';
import { promoteProspect } from './youth.js';
import { ageBand, NLZ_RATES, nlzClub, nlzCompensation, nlzTier, passesTrial, scoutsNotice, yearsAtClub } from './nlz.js';
import { resultLabel, seasonYouthResults, tournamentOdds, stuetzpunktGrowth, weeklyYouthMatches } from './youthleague.js';
import { coachQuality, FOCUS_FIT, initTeams, seasonTeams, setTeamFocus, weeklyTeams } from './youthteams.js';

export const TEAMS = [
  { id: 'E', name: tr('E-Jugend', 'U11s'), ages: [8, 10] },
  { id: 'D', name: tr('D-Jugend', 'U13s'), ages: [11, 12] },
  { id: 'C', name: tr('C-Jugend', 'U15s'), ages: [13, 14] },
  { id: 'B', name: tr('B-Jugend', 'U17s'), ages: [15, 15] },
];
export const teamOfAge = (age) => TEAMS.find((t) => age >= t.ages[0] && age <= t.ages[1]) ?? null;
const GIRL_NAMES = ['Lena', 'Mia', 'Emma', 'Hannah', 'Lea', 'Sophie', 'Ela', 'Zoe', 'Ida', 'Merve'];

export const FOCUS = {
  spass: { name: tr('Spaß & Spiel', 'Fun & games'), desc: tr('Kleine Spiele, viel lachen. Kaum Fortschritt, aber keiner hört auf.', 'Small games, lots of laughing. Barely any progress, but nobody quits.'), growth: 0.004, joy: 0.05 },
  technik: { name: tr('Technik', 'Technique'), desc: tr('Ballgefühl, Passen, Annehmen. Gute Entwicklung, etwas zäh.', 'Touch, passing, first touch. Good development, a bit dull.'), growth: 0.012, joy: -0.02 },
  kondition: { name: tr('Kondition', 'Fitness'), desc: tr('Laufen, laufen, laufen. Bringt was, macht aber keinen Spaß.', 'Running, running, running. Does something, but no fun at all.'), growth: 0.009, joy: -0.05 },
  taktik: { name: tr('Spielverständnis', 'Game sense'), desc: tr('Laufwege, Abstände, wann passen, wann dribbeln. Für Ältere wertvoll, für die Kleinen zu abstrakt.', 'Runs, spacing, when to pass and when to dribble. Valuable for older kids, too abstract for the little ones.'), growth: 0.011, joy: -0.01 },
  turnier: { name: tr('Turniervorbereitung', 'Tournament prep'), desc: tr('Spielzüge und Ehrgeiz. Gut für die Besten, Frust für die anderen.', 'Set moves and ambition. Great for the best, frustrating for the rest.'), growth: 0.008, joy: -0.01, elite: true },
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Neues Kind für die Jugend (Schnuppertraining, Talentsichtung, Nachbarschaft).
function makeKid(c, rng, age, bonus = 0) {
  const girl = rng.chance(0.25);
  const q = c.youth.coach.quality;
  return {
    id: `k${c.season}-${Math.floor(rng.next() * 1e9)}`,
    name: girl ? `${girlName(rng, GIRL_NAMES)} ${lastName(rng)}` : personName(rng, age),
    girl,
    age,
    position: rng.pick(['def', 'mid', 'mid', 'fwd', 'gk']),
    talent: clamp01(rng.range(0.15, 0.75) + rng.gauss() * 0.08 + bonus + q * 0.05),
    joy: rng.range(0.55, 0.9),
    parent: rng.chance(0.15) ? 'ehrgeizig' : rng.chance(0.1) ? 'engagiert' : null,
    since: c.season ?? 1,
  };
}
// Neues Kind mit Persönlichkeit (Entwicklung, Schule, Eltern).
const newKid = (c, rng, age, bonus) => persona(makeKid(c, rng, age, bonus));

export function initAcademy(c) {
  c.youth.kids ??= [];
  c.youth.results ??= [];
  if (c.youth.kidsInit) return c.youth;
  c.youth.kidsInit = true;
  const rng = createRng((c.seed * 53 + 11) >>> 0);
  for (let i = 0; i < 11; i++) c.youth.kids.push(newKid(c, rng, 8 + (i % 8)));
  return c.youth;
}

// Die eigenen Kinder des Spielertrainers spielen ab 6 mit (sie stehen in coach.children), bis sie aufhören (privat.js priv_kind_schluss).
export function ownKids(c) {
  return (c.coach?.children ?? [])
    .filter((ch) => !ch.stopped && childAge(c, ch) >= 6 && childAge(c, ch) < 16)
    .map((ch) => {
      ch.talent ??= clamp01(0.35 + ((ch.name.length * 37) % 40) / 100);
      ch.joy ??= 0.85;
      return { own: true, ref: ch, name: kidName(c, ch), girl: ch.sex === 'w', age: childAge(c, ch), talent: ch.talent, joy: ch.joy, position: 'mid' };
    });
}

// Was der Jugendtrainer über das Talent sagt – je besser er ist, desto genauer.
export function talentGuess(c, kid) {
  const q = c.youth.coach.quality;
  const noise = ((kid.name.length * 13 + kid.age * 7) % 21) / 100 - 0.1;
  // Ein schwacher Trainer sieht vor allem Größe und Tempo – Frühentwickler wirken besser, als sie sind.
  const est = clamp01(kid.talent + physEdge(kid) * (1 - q) + noise * (1.4 - q * 1.2));
  return Math.max(1, Math.min(5, Math.round(est * 5)));
}

// Schwerpunkt je Mannschaft (bleibt, bis du ihn änderst). Ohne Team: für alle (alte Aufrufe).
export function setYouthFocus(c, id, team = null) {
  if (!FOCUS[id]) return false;
  initTeams(c);
  if (team) return setTeamFocus(c, team, id);
  for (const t of Object.keys(c.youth.teams)) setTeamFocus(c, t, id);
  return true;
}

// Jede Woche: Training nach Schwerpunkt, Spaß steigt oder sinkt.
export function weeklyAcademy(c) {
  if (!c.youth?.kids) return;
  const teams = initTeams(c);
  const all = [...c.youth.kids, ...ownKids(c)];
  for (const id of Object.keys(teams)) {
    const t = teams[id];
    const kids = all.filter((k) => teamOfAge(k.age)?.id === id);
    if (!kids.length) continue;
    const f = FOCUS[t.focus] ?? FOCUS.spass;
    const fit = FOCUS_FIT[id][t.focus] ?? 1;
    const q = coachQuality(c, id) + c.youth.coach.quality * 0.1; // der Jugendleiter hilft ein bisschen mit
    // Wer spielt bei Turnieren? Was man sieht: Größe und Tempo zählen mit (relativer Alterseffekt).
    const top = [...kids].sort((a, b) => looksStrength(b) - looksStrength(a)).slice(0, Math.ceil(kids.length / 3));
    for (const k of kids) {
      const target = k.own ? k.ref : k;
      if (!k.own) persona(k);
      let joy = t.coach ? f.joy : -0.03; // ohne Trainer fällt Training aus oder wird zusammengelegt
      if (t.coach && fit < 0.7) joy -= 0.02; // zu früh: Kondition oder Taktik für die Kleinen
      if (f.elite) joy += top.includes(k) ? 0.04 : -0.04;
      // Spätentwickler sitzen bei schwachen Trainern draußen – ein guter Trainer lässt alle spielen.
      if (k.bloom === 'spaet' && k.age <= 13 && q < 0.5) joy -= 0.01;
      joy += parentJoy(k, t.focus, c.week?.weather?.id);
      target.joy = clamp01(target.joy + joy);
      if (missesTraining(k, c.round)) continue; // Klassenarbeit: kein Training diese Woche
      const growth = (t.coach ? f.growth * fit : FOCUS.spass.growth * 0.3) * bloomGrowth(k);
      target.talent = clamp01(target.talent + growth * (0.5 + q) * (0.4 + target.joy) + stuetzpunktGrowth(k));
    }
  }
  weeklyTeams(c, adjustEnergy);
}

// Saisonwechsel: ein Jahr älter, wer 16 wird, geht in die A-Jugend, wer keine
// Lust mehr hat, hört auf, und im Sommer kommen neue Kinder zum Schnuppertraining.
export function seasonAcademy(c) {
  initAcademy(c);
  const y = c.youth;
  const rng = createRng((c.seed * 71 + c.season * 389) >>> 0);
  const notes = [];
  // Saisonbilanz der Jugendteams
  // Mit Ligabetrieb: Platz aus der echten Tabelle. Sonst (alter Spielstand mitten in der Saison) geschätzt.
  const real = seasonYouthResults(c);
  const results = real ?? [];
  for (const t of real ? [] : TEAMS) {
    const kids = [...y.kids, ...ownKids(c)].filter((k) => teamOfAge(k.age)?.id === t.id);
    if (!kids.length) continue;
    const avg = kids.reduce((s, k) => s + looksStrength(k), 0) / kids.length; // in der Jugend gewinnen oft die Großen
    const pos = Math.max(1, Math.min(8, Math.round(8.5 - avg * 9 + rng.range(-1.5, 1.5) - coachQuality(c, t.id) * 2)));
    results.push({ team: t.id, pos });
    if (pos === 1) chronicle(c, tr(`Die ${t.name} wird Kreismeister!`, `The ${t.name} become district champions!`), 'titel_klein');
  }
  if (real) for (const r of real) if (r.pos === 1) chronicle(c, tr(`Die ${TEAMS.find((t) => t.id === r.team).name} wird Kreismeister!`, `The ${TEAMS.find((t) => t.id === r.team).name} become district champions!`), 'titel_klein');
  if (results.length) {
    y.results.push({ season: c.season, results });
    notes.push(tr(`Jugend: ${results.map(resultLabel).join(', ')}.`, `Youth: ${results.map(resultLabel).join(', ')}.`));
  }
  // Trainer: manche hören auf; Teams ohne Trainer werden abgemeldet (ein Teil der Kinder hört auf).
  notes.push(...seasonTeams(c, rng, (id) => y.kids.filter((k) => teamOfAge(k.age)?.id === id)));
  // Aufhören: wer den Spaß verloren hat (und ab und zu einfach so)
  const quit = y.kids.filter((k) => k.quit || k.joy < 0.3 || rng.chance(0.06 + quitExtra(persona(k))));
  if (quit.length) notes.push(tr(`Aufgehört: ${quit.map((k) => k.name.split(' ')[0]).join(', ')}${quit.some((k) => k.joy < 0.3) ? ' – zu viel Drill, zu wenig Spaß' : ''}.`, `Quit: ${quit.map((k) => k.name.split(' ')[0]).join(', ')}${quit.some((k) => k.joy < 0.3) ? ' – too much drilling, not enough fun' : ''}.`));
  y.kids = y.kids.filter((k) => !quit.includes(k));
  for (const k of y.kids) k.age++;
  // 16 → A-Jugend (Mädchen ins Frauenteam, wenn es eins gibt)
  const grads = y.kids.filter((k) => k.age >= 16);
  y.kids = y.kids.filter((k) => k.age < 16);
  for (const k of grads) {
    if (k.girl) {
      if (c.saga?.frauen) {
        c.saga.frauen.strength = Math.min(0.9, c.saga.frauen.strength + k.talent * 0.05);
        addFromYouth(c, { name: k.name, talent: k.talent, age: k.age }); // als echte Spielerin in den Kader (women.js)
        notes.push(tr(`${k.name} wechselt aus der Jugend ins Frauenteam.`, `${k.name} moves up from the youth section to the women's team.`));
      }
      continue;
    }
    const idx = graduate(c, k, rng);
    notes.push(tr(`${playerOf(c, idx).name} kommt aus der eigenen B-Jugend in die A-Jugend (Stärke ${playerOf(c, idx).rating}).`, `${playerOf(c, idx).name} comes up from the club's own U17s to the U19s (strength ${playerOf(c, idx).rating}).`));
  }
  // Schnuppertraining im Sommer: 3–5 Neue, mit gutem Trainer und Talentsichtung mehr Talent
  const count = 3 + (y.coach.quality >= 0.6 ? 1 : 0) + (c.flags?.talentScout ? 1 : 0);
  for (let i = 0; i < count; i++) y.kids.push(newKid(c, rng, rng.int(8, 10), c.flags?.talentScout ? 0.08 : 0));
  if (c.flags) c.flags.talentScout = false;
  notes.push(tr(`Schnuppertraining: ${count} neue Kinder in der E-Jugend.`, `Taster training: ${count} new kids in the U11s.`));
  return notes;
}

// Aus dem Kind wird ein Spieler mit 16 – Talent entscheidet über die Stufe.
export function graduate(c, k, rng) {
  const tier = k.talent >= 0.9 ? 'dorfstar' : k.talent >= 0.72 ? 'stark' : k.talent >= 0.5 ? 'gut' : 'ok';
  const p = generatePlayer(rng, { role: k.position, tier });
  const player = { ...p, name: k.name, age: 16 - ((c.season ?? 1) - 1), profession: 'Schüler', position: k.position, backstory: tr('Aus der eigenen Jugend, seit der E-Jugend im Verein.', 'Came up through the club, at the youth section since the U11s.'), custom: 'youth' };
  player.rating = ratePlayer(player);
  player.niv = youthNiveau(c); // Niveau des Vereins (career.js youthNiveau)
  const idx = addCustomPlayer(c, player);
  c.players[idx] = { apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0, kidTalent: k.talent }; // Tendenz fürs Talent (development.js talentOf)
  c.youth.prospects.push(idx);
  return idx;
}

// --- Ereignisse rund um die Jugend -------------------------------------------------
const kidPick = (c, rng, filter = () => true) => {
  const list = (c.youth?.kids ?? []).filter(filter);
  return list.length ? { k: rng.pick(list).id } : null;
};
const kidById = (c, id) => c.youth.kids.find((k) => k.id === id);
const kn = (c, ctx) => kidById(c, ctx.k)?.name.split(' ')[0] ?? tr('Das Kind', 'The kid');
const joy = (c, ctx, d) => {
  const k = kidById(c, ctx.k);
  if (k) k.joy = clamp01(k.joy + d);
};
const tal = (c, ctx, d) => {
  const k = kidById(c, ctx.k);
  if (k) k.talent = clamp01(k.talent + d);
};
const drop = (c, ctx) => (c.youth.kids = c.youth.kids.filter((k) => k.id !== ctx.k));

// Turniertag: Spaß für das Team, ggf. Pokal in die Chronik.
function cupDay(c, ctx, dj, dt, energy, text, won = false) {
  c.youth.cupSeason = c.season;
  for (const k of c.youth.kids) if (teamOfAge(k.age)?.id === ctx.team) {
    k.joy = clamp01(k.joy + dj);
    k.talent = clamp01(k.talent + dt);
  }
  if (energy) adjustEnergy(c, energy); // du fährst mit
  book(c, tr('Startgeld Jugendturnier', 'Youth tournament entry'), -20);
  if (won) {
    chronicle(c, tr(`Die ${TEAMS.find((t) => t.id === ctx.team).name} gewinnt das Pfingstturnier beim ${ctx.host}.`, `The ${TEAMS.find((t) => t.id === ctx.team).name} win the Whitsun tournament at ${ctx.host}.`), 'titel_klein');
    c.youth.cups = [...(c.youth.cups ?? []), { season: c.season, team: ctx.team, host: ctx.host }];
  }
  return text;
}

const euro = (v) => v.toLocaleString('de-DE');
const reife = (c, idx, d) => {
  const rec = c.players[idx];
  if (rec) rec.reife = Math.max(0, Math.min(1, (rec.reife ?? 0) + d));
};
const formNudge = (c, idx, d) => {
  const rec = c.players[idx];
  if (rec) rec.form = Math.max(-1, Math.min(1, (rec.form ?? 0) + d));
};
// Gemessen: so kommt etwa alle sieben Spielzeiten eine NLZ-Anfrage, gut die Hälfte endet mit
// einem Wechsel (Überschlag echt: rund 5.600 NLZ-Spieler, ~24.000 Vereine → 0,03–0,06 Wechsel
// je Verein und Jahr).
export const NLZ_GATE = 0.25;
const seen = (c, ctx) => {
  const k = kidById(c, ctx.k);
  if (k) k.nlzSeen = true; // ein Verein fragt nicht zweimal
};

// Probetraining im NLZ: Dort zählt echtes Talent, nicht Größe. Bestanden → Wechsel, die
// Ausbildungsentschädigung kommt (sie steht dem Verein zu, egal was du davon hältst).
function nlzTrial(c, ctx, rng, withYou, pre = '') {
  const k = kidById(c, ctx.k);
  if (!k) return tr('Das Kind ist schon weg.', 'The kid has already gone.');
  seen(c, ctx);
  const nm = k.name.split(' ')[0]; // nach dem Wechsel ist das Kind nicht mehr in der Liste
  if (withYou) adjustEnergy(c, -3);
  if (!passesTrial(k)) {
    joy(c, ctx, withYou ? 0.05 : -0.1);
    return pre + (withYou
      ? tr(`Probetraining beim ${ctx.club}: „Noch nicht so weit." Auf der Rückfahrt kauft ihr Pommes, und ${nm} ist fast erleichtert.`, `Trial at ${ctx.club}: "Not ready yet." On the drive home you buy chips and ${nm} is almost relieved.`)
      : tr(`Probetraining beim ${ctx.club}: abgelehnt. ${nm} ist am Boden zerstört.`, `Trial at ${ctx.club}: rejected. ${nm} is devastated.`));
  }
  // Bestanden. Ganz selten will das Kind trotzdem nicht weg.
  if (rng.chance(withYou ? 0.1 : 0.2)) {
    joy(c, ctx, 0.15);
    return pre + tr(`Bestanden – aber ${nm} sagt nein: „Hier sind meine Freunde." Bleibt.`, `Passed – but ${nm} says no: "My friends are here." Stays.`);
  }
  book(c, tr(`Ausbildungsentschädigung ${ctx.club} (${k.name})`, `Training compensation ${ctx.club} (${k.name})`), ctx.amount);
  chronicle(c, tr(`${k.name} (${k.age}) wechselt aus der eigenen Jugend ins Leistungszentrum des ${ctx.club}.`, `${k.name} (${k.age}) moves from the club's youth section to the ${ctx.club} academy.`), 'nlz');
  c.youth.nlz = [...(c.youth.nlz ?? []), { name: k.name, club: ctx.club, season: c.season, age: k.age, amount: ctx.amount, kid: { ...k } }]; // kid: für eine Rückkehr (teenlife.js)
  drop(c, ctx);
  adjustMood(c, withYou ? 0.05 : 0.03);
  return pre + tr(`Bestanden! ${nm} wechselt zum ${ctx.club}. ${euro(ctx.amount)} € Ausbildungsentschädigung gehen an den Verein – und alle sind stolz.`, `Passed! ${nm} moves to ${ctx.club}. €${euro(ctx.amount)} in training compensation comes to the club – and everyone is proud.`);
}

export const ACADEMY_EVENTS = {
  ehrgeiziger_vater: {
    weight: 1.5,
    needs: (c, rng) => kidPick(c, rng, (k) => k.parent === 'ehrgeizig'),
    text: (c, ctx) => tr(`Der Vater von ${kn(c, ctx)} brüllt beim Jugendspiel so laut am Rand, dass der Schiri das Spiel unterbricht. ${kn(c, ctx)} weint in der Kabine.`, `${kn(c, ctx)}'s dad bellows so loudly from the touchline during the youth match that the ref stops play. ${kn(c, ctx)} cries in the dressing room.`),
    options: [
      {
        label: tr('Klares Gespräch mit dem Vater', 'A firm word with the father'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (joy(c, ctx, 0.15), (kidById(c, ctx.k).parent = null), tr('Er sieht es ein. Ab jetzt steht er still am Rand – mit verschränkten Armen, aber still.', 'He takes it on board. From now on he stands quietly on the touchline – arms folded, but quiet.')) },
          { w: 1.5, run: (c, ctx) => (joy(c, ctx, -0.1), tr('Er fühlt sich angegriffen: „Ich will doch nur das Beste für ihn."', 'He feels got at: "I just want what\'s best for him."')) },
          { w: 1, run: (c, ctx) => (drop(c, ctx), tr(`Der Vater meldet ${kn(c, ctx)} ab – beim großen Stadtverein. „Da wird wenigstens gefördert."`, `The father pulls ${kn(c, ctx)} out – off to the big city club. "At least they get proper coaching there."`)) },
          { w: 1, run: (c, ctx) => ((kidById(c, ctx.k).parent = 'engagiert'), book(c, tr('Spende vom geläuterten Vater', 'Donation from the reformed father'), 40), tr('Nach dem Gespräch wird er zum Helfer: Er fährt jetzt jedes Auswärtsspiel und spendet 40 € für Bälle.', 'After the talk he turns into a helper: he now drives to every away game and donates (€40) for balls.')) },
        ]),
      },
      {
        label: tr('Platzverbot für Eltern beim nächsten Spiel', 'Ban parents from the touchline next match'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (joy(c, ctx, 0.2), adjustMood(c, 0.02), tr('Ohne Eltern am Rand spielen die Kinder befreit auf. Bestes Spiel der Saison.', 'Without parents on the touchline the kids play with total freedom. Best game of the season.')) },
          { w: 2, run: (c) => (adjustMood(c, -0.03), tr('Mehrere Eltern beschweren sich beim Vorstand. „Kollektivstrafe!"', 'Several parents complain to the committee. "Collective punishment!"')) },
          { w: 1, run: (c, ctx) => (drop(c, ctx), tr('Der Vater nimmt es persönlich. Sein Kind kommt nicht mehr.', 'The father takes it personally. His kid stops coming.')) },
        ]),
      },
      {
        label: tr('Lassen, der beruhigt sich', 'Leave it, he\'ll calm down'),
        effect: outcome([
          { w: 3, run: (c, ctx) => joy(c, ctx, -0.15) ?? tr(`${kn(c, ctx)} hat immer weniger Lust auf Fußball.`, `${kn(c, ctx)} is losing the taste for football.`) },
          { w: 1, run: () => tr('Nächste Woche ist er tatsächlich leiser.', 'Next week he\'s actually quieter.') },
          { w: 1, run: (c, ctx) => (tal(c, ctx, 0.04), joy(c, ctx, -0.2), tr(`Der Druck macht ${kn(c, ctx)} besser – und unglücklicher.`, `The pressure makes ${kn(c, ctx)} better – and more miserable.`)) },
        ]),
      },
    ],
  },

  // Punkt 4: NLZ-Anfrage mit echter Ausbildungsentschädigung (DFB-Jugendordnung ab 2024/25).
  nlz_anfrage: {
    weight: 30,
    needs: (c, rng) => {
      if (!rng.chance(NLZ_GATE)) return null; // Scouts sind nicht jede Woche da
      const pick = kidPick(c, rng, (k) => scoutsNotice(persona(k)));
      if (!pick) return null;
      const k = kidById(c, pick.k);
      const club = nlzClub(k, rng);
      return { k: k.id, club, amount: nlzCompensation(k, club, c.season), years: yearsAtClub(k, c.season) };
    },
    text: (c, ctx) => {
      const k = kidById(c, ctx.k);
      const where = k.stuetzpunkt ? tr('am DFB-Stützpunkt', 'at the DFB centre') : tr('beim Jugendspiel', 'at a youth match');
      return tr(
        `Ein Scout vom Leistungszentrum des ${ctx.club} (${NLZ_RATES[nlzTier(ctx.club)].label}) hat ${kn(c, ctx)} (${k.age}) ${where} gesehen und lädt zum Probetraining ein. Bei einem Wechsel stünden euch ${euro(ctx.amount)} € Ausbildungsentschädigung zu (${ctx.years} Spieljahre bei euch).`,
        `A scout from the ${ctx.club} academy (${NLZ_RATES[nlzTier(ctx.club)].label}) saw ${kn(c, ctx)} (${k.age}) ${where} and invites them to a trial. A move would bring you €${euro(ctx.amount)} in training compensation (${ctx.years} seasons with you).`,
      );
    },
    options: [
      {
        label: tr('Unterstützen – du fährst mit zum Probetraining', 'Support it – you go along to the trial'),
        effect: (c, ctx, rng) => nlzTrial(c, ctx, rng, true),
      },
      {
        label: tr('Den Eltern die Entscheidung lassen', 'Leave the decision to the parents'),
        effect: (c, ctx, rng) => nlzTrial(c, ctx, rng, false),
      },
      {
        label: tr('Abraten – hier wächst er/sie in Ruhe', 'Advise against it – he/she can grow up here in peace'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (seen(c, ctx), joy(c, ctx, 0.05), tr('Die Eltern sind einverstanden. Talent bleibt im Dorf – vorerst.', 'The parents agree. The talent stays in the village – for now.')) },
          { w: 1, run: (c, ctx, rng) => nlzTrial(c, ctx, rng, false, tr('Die Eltern wollen es trotzdem probieren. ', 'The parents want to try anyway. ')) },
          { w: 1, run: (c, ctx) => (seen(c, ctx), tal(c, ctx, -0.03), joy(c, ctx, -0.1), tr(`${kn(c, ctx)} bleibt, fragt sich aber, was gewesen wäre.`, `${kn(c, ctx)} stays, but wonders what might have been.`)) },
        ]),
      },
    ],
  },

  kuchenbasar: {
    weight: 1.5,
    needs: (c) => ((c.youth?.kids ?? []).length >= 5 ? {} : null),
    text: () => tr('Die Jugendeltern wollen einen Kuchenbasar am Heimspieltag machen – für neue Trikots der E-Jugend.', 'The youth parents want to hold a cake sale on home matchday – to fund new shirts for the U11s.'),
    options: [
      {
        label: tr('Klar, ich backe auch was', 'Sure, I\'ll bake something too'),
        effect: outcome([
          { w: 3, run: (c, ctx, rng) => { const n = rng.int(60, 130); book(c, tr('Kuchenbasar der Jugend', 'Youth cake sale'), n); adjustMood(c, 0.04); return tr(`${n} € für die Jugend! Dein Marmorkuchen war als Erstes weg.`, `(€${n}) for the youth section! Your marble cake sold out first.`); } },
          { w: 1, run: (c) => (book(c, tr('Kuchenbasar der Jugend', 'Youth cake sale'), 35), tr('Regen. Nur 35 €, aber viel Kuchen für die Kabine.', 'Rain. Only (€35), but plenty of cake left for the dressing room.')) },
          { w: 1, run: (c) => (book(c, tr('Kuchenbasar der Jugend', 'Youth cake sale'), 90), adjustEnergy(c, -4), tr('Du stehst vier Stunden am Stand. 90 € – und du kannst keinen Kuchen mehr sehen.', 'You stand at the stall for four hours. (€90) – and you never want to see cake again.')) },
        ]),
      },
      { label: tr('Macht mal, ich hab keine Zeit', 'You do it, I\'ve no time'), effect: outcome([{ w: 3, run: (c, ctx, rng) => (book(c, tr('Kuchenbasar der Jugend', 'Youth cake sale'), rng.int(40, 80)), tr('Die Eltern ziehen es ohne dich durch. Klappt auch.', 'The parents pull it off without you. Works fine too.')) }, { w: 1, run: (c) => (adjustMood(c, -0.02), tr('Ein paar Eltern finden, der Trainer sollte sich auch mal zeigen.', 'A few parents think the manager should show his face sometimes.')) }]) },
    ],
  },

  fahrgemeinschaft: {
    weight: 1.2,
    needs: (c) => ((c.youth?.kids ?? []).length >= 6 ? {} : null),
    text: () => tr('Auswärtsspiel der D-Jugend, 40 km weg – und nur zwei Eltern haben Zeit zu fahren. Es fehlen drei Plätze.', 'The U13s have an away game, 40km off – and only two parents have time to drive. Three seats short.'),
    options: [
      {
        label: tr('Ich fahre selbst', 'I\'ll drive myself'),
        effect: outcome([
          { w: 3, run: (c) => (adjustEnergy(c, -4), adjustMood(c, 0.03), tr('Neun Kinder, zwei Autos, eine Schlager-Playlist. Die Kinder lieben dich.', 'Nine kids, two cars, one cheesy pop playlist. The kids love you.')) },
          { w: 1, run: (c) => (adjustEnergy(c, -6), tr('Auf der Rückfahrt wird einem Kind schlecht. Du reinigst die Rückbank bis Mitternacht.', 'On the way back a kid feels sick. You\'re cleaning the back seat until midnight.')) },
          { w: 1, run: (c) => { for (const k of c.youth.kids) k.joy = clamp01(k.joy + 0.05); adjustEnergy(c, -4); return tr('Ihr gewinnt 5:1. Auf der Heimfahrt singen alle – sogar du.', 'You win 5-1. On the drive home everyone sings – even you.'); } },
        ]),
      },
      { label: tr('Kleinbus vom Autohaus leihen (25 €)', 'Borrow a minibus from the dealership (€25)'), effect: outcome([{ w: 3, run: (c) => (book(c, tr('Kleinbus für die Jugend', 'Minibus for the youth section'), -25), tr('Stilvoll im Vereinsbus. Die Kinder fühlen sich wie Profis.', 'Travelling in style in the club bus. The kids feel like pros.')) }, { w: 1, run: (c) => (book(c, tr('Kleinbus gratis vom Sponsor', 'Free minibus from the sponsor'), 0), tr('Der Autohändler verlangt nichts. „Für die Jugend immer."', 'The dealer won\'t take a penny. "Always happy to help the youth section."')) }]) },
      {
        label: tr('Dann fahren wir mit weniger Kindern', 'Then we\'ll take fewer kids'),
        effect: outcome([
          { w: 2, run: () => tr('Sieben Kinder fahren, zwei bleiben zu Hause. Die sind traurig.', 'Seven kids go, two stay home. They\'re gutted.') },
          { w: 1, run: (c, ctx, rng) => { const k = rng.pick(c.youth.kids); k.joy = clamp01(k.joy - 0.2); return tr(`${k.name.split(' ')[0]} muss zu Hause bleiben – zum dritten Mal. Er/sie hat keine Lust mehr.`, `${k.name.split(' ')[0]} has to stay home – for the third time. Losing all enthusiasm.`); } },
          { w: 1, run: () => tr('Ihr tretet mit einem weniger an und gewinnt trotzdem. Kinder sind unglaublich.', 'You take the field a man short and win anyway. Kids are incredible.') },
        ]),
      },
    ],
  },

  abwerbung: {
    weight: 1.8,
    needs: (c, rng) => {
      const prospects = (c.youth?.prospects ?? []).filter((idx) => playerOf(c, idx).rating >= 42 && !playerOf(c, idx).custom);
      if (prospects.length && rng.chance(0.4)) return { p: rng.pick(prospects), club: c.flags?.derbyRival ?? null };
      const k = kidPick(c, rng, (x) => x.talent >= 0.55 && x.age >= 10);
      return k ? { ...k, club: c.flags?.derbyRival ?? null } : null;
    },
    text: (c, ctx) => {
      const who = ctx.p != null ? tr(`${playerOf(c, ctx.p).name} (A-Jugend)`, `${playerOf(c, ctx.p).name} (U19s)`) : `${kidById(c, ctx.k).name} (${kidById(c, ctx.k).age})`;
      const rival = ctx.club ? c.clubs.find((x) => x.id === ctx.club)?.name ?? tr('der Derby-Rivale', 'the derby rival') : tr('ein Nachbarverein', 'a neighbouring club');
      return tr(`Alarm: ${rival} will ${who} abwerben. Die Eltern haben schon ein Probetraining ausgemacht.`, `Alert: ${rival} want to poach ${who}. The parents have already arranged a trial.`);
    },
    options: [
      {
        label: tr('Mit der Familie reden – hier ist sein/ihr Zuhause', 'Talk to the family – this is his/her home'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (ctx.k && joy(c, ctx, 0.1), tr('Die Familie bleibt. „Wir wussten nicht, dass er euch so wichtig ist."', 'The family stays. "We didn\'t know you cared about him this much."')) },
          { w: 1.5, run: (c, ctx) => loseYouth(c, ctx, tr('Das Gespräch war nett, aber die Entscheidung stand schon fest. Weg.', 'The talk was nice, but the decision was already made. Gone.')) },
          { w: 1, run: (c, ctx) => (ctx.k && tal(c, ctx, 0.03), adjustEnergy(c, -3), tr('Drei Abende Gespräche. Am Ende bleibt er – und trainiert motivierter als je zuvor.', 'Three evenings of talks. In the end he stays – and trains harder than ever.')) },
          { w: 0.7, run: (c) => (adjustMood(c, 0.04), tr('Als die Kabine davon hört, schreiben alle Spieler der ersten Mannschaft eine Nachricht an das Kind. Es bleibt.', 'When the dressing room hears about it, every first-team player sends the kid a message. It stays.')) },
        ]),
      },
      {
        label: tr('Gegenangebot: Förderung (neue Schuhe & Extratraining, 40 €)', 'Counter-offer: support package (new boots & extra training, €40)'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (book(c, tr('Jugendförderung gegen Abwerbung', 'Youth support against poaching'), -40), ctx.k && joy(c, ctx, 0.15), ctx.k && tal(c, ctx, 0.03), tr('Er bleibt – mit neuen Schuhen und einem Extratraining pro Woche beim Co-Trainer.', 'He stays – with new boots and an extra training session a week with the assistant manager.')) },
          { w: 1, run: (c, ctx) => (book(c, tr('Jugendförderung gegen Abwerbung', 'Youth support against poaching'), -40), loseYouth(c, ctx, tr('Er nimmt die Schuhe – und wechselt trotzdem.', 'He takes the boots – and switches anyway.'))) },
          { w: 1, run: (c) => (book(c, tr('Jugendförderung gegen Abwerbung', 'Youth support against poaching'), -40), adjustMood(c, -0.03), tr('Er bleibt. Aber jetzt wollen alle Jugendeltern neue Schuhe.', 'He stays. But now every youth parent wants new boots too.')) },
        ]),
      },
      {
        label: tr('Ziehen lassen', 'Let him go'),
        effect: outcome([
          { w: 3, run: (c, ctx) => loseYouth(c, ctx, tr('Er ist weg. Beim nächsten Jugendderby spielt er gegen euch.', 'He\'s gone. At the next youth derby he plays against you.')) },
          { w: 1, run: (c, ctx) => (ctx.k && joy(c, ctx, 0.05), tr('Das Probetraining war ein Reinfall. Er kommt kleinlaut zurück.', 'The trial was a flop. He comes back with his tail between his legs.')) },
          { w: 1, run: (c, ctx) => (book(c, tr('Ablöse Jugend (Trikotsatz)', 'Youth transfer fee (kit set)'), 30), loseYouth(c, ctx, tr('Er geht, aber der andere Verein spendet als Wiedergutmachung einen Trikotsatz – 30 € gespart.', 'He leaves, but the other club donates a kit set by way of apology – (€30) saved.'))) },
        ]),
      },
    ],
  },

  // Punkt 2: Persönlichkeit – Spätzünder, Zeugnis, keiner holt ab.
  spaetzuender: {
    weight: 1.2,
    needs: (c, rng) => kidPick(c, rng, (k) => !k.girl && persona(k).bloom === 'spaet' && k.age >= 10 && k.age <= 13),
    text: (c, ctx) => tr(`${kn(c, ctx)} ist der Kleinste im Jahrgang und sitzt beim Turnier wieder nur draußen. Nach dem Spiel, leise: „Ich bin eh zu klein. Ich glaub, ich hör auf."`, `${kn(c, ctx)} is the smallest in the age group and sat out the tournament again. Afterwards, quietly: "I'm too small anyway. I think I'll quit."`),
    options: [
      {
        label: tr('Bio-Banding: Training nach Größe statt Jahrgang (Kraft)', 'Bio-banding: train by size, not by age (energy)'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (adjustEnergy(c, -3), joy(c, ctx, 0.2), tal(c, ctx, 0.02), tr(`Einmal die Woche spielen die Kleinen unter sich. ${kn(c, ctx)} dribbelt plötzlich alle aus und lacht wieder.`, `Once a week the small ones play among themselves. Suddenly ${kn(c, ctx)} is dribbling past everyone and laughing again.`)) },
          { w: 1, run: (c, ctx) => (adjustEnergy(c, -3), joy(c, ctx, 0.1), adjustMood(c, -0.01), tr('Die Eltern der Großen meckern: „Warum trainiert mein Sohn jetzt mit Jüngeren?" Aber es hilft.', 'The big kids\' parents moan: "Why is my son training with younger ones now?" But it helps.')) },
        ]),
      },
      {
        label: tr('Ihm erzählen, dass die Spätzünder oft die Besten werden', 'Tell him late bloomers often end up the best'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (joy(c, ctx, 0.15), tr(`„Echt? Der war auch so klein?" ${kn(c, ctx)} bleibt – und misst sich jetzt jede Woche am Türrahmen.`, `"Really? He was that small too?" ${kn(c, ctx)} stays – and now measures himself on the door frame every week.`)) },
          { w: 1, run: (c, ctx) => (joy(c, ctx, 0.05), tr(`${kn(c, ctx)} nickt, sagt nichts. Kommt aber nächste Woche wieder.`, `${kn(c, ctx)} nods and says nothing. But turns up again next week.`)) },
        ]),
      },
      {
        label: tr('Beim nächsten Spiel von Anfang an bringen', 'Start him in the next game'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (joy(c, ctx, 0.15), tr(`${kn(c, ctx)} spielt durch. Verliert jeden Zweikampf, gewinnt aber das Spiel mit einem Pass, den sonst keiner sieht.`, `${kn(c, ctx)} plays the whole game. Loses every duel, but wins the match with a pass nobody else sees.`)) },
          { w: 1, run: (c, ctx) => (joy(c, ctx, -0.05), adjustMood(c, -0.01), tr('Die Jugend verliert hoch. Ein ehrgeiziger Vater: „Wer stellt hier eigentlich auf?"', 'The youth team gets thrashed. A pushy dad: "Who picks this team?"')) },
        ]),
      },
      {
        label: tr('Da muss er durch', 'He has to get through it'),
        effect: outcome([
          { w: 1, run: (c, ctx) => (drop(c, ctx), tr(`${kn(c, ctx)} kommt nicht mehr. Drei Jahre später ist er einen Kopf größer – und spielt Handball.`, `${kn(c, ctx)} stops coming. Three years later he is a head taller – and plays handball.`)) },
          { w: 1, run: (c, ctx) => (joy(c, ctx, -0.1), tr(`${kn(c, ctx)} bleibt. Aber das Lachen ist weg.`, `${kn(c, ctx)} stays. But the laughter is gone.`)) },
        ]),
      },
    ],
  },
  zeugnis: {
    weight: 1.2,
    needs: (c, rng) => kidPick(c, rng, (k) => !k.girl && persona(k).school === 'stress' && k.age >= 10 && !((k.banUntil ?? -1) > c.round)),
    text: (c, ctx) => tr(`Zeugnistag. Die Mutter von ${kn(c, ctx)} ruft an: „Eine Fünf in Mathe. Bis die besser ist, ist Schluss mit Fußball."`, `Report day. ${kn(c, ctx)}'s mother calls: "An F in maths. No football until that improves."`),
    options: [
      {
        label: tr('Nachhilfe im Verein organisieren (Kraft)', 'Organise tutoring at the club (energy)'),
        effect: outcome([
          { w: 3, run: (c, ctx) => { adjustEnergy(c, -3); joy(c, ctx, 0.1); const k = kidById(c, ctx.k); if (k) k.school = 'locker'; return tr(`Ein pensionierter Lehrer aus dem Vorstand übernimmt, dienstags vor dem Training. Die Mutter ist beeindruckt: ${kn(c, ctx)} darf weiterspielen.`, `A retired teacher from the committee takes it on, Tuesdays before training. The mother is impressed: ${kn(c, ctx)} can keep playing.`); } },
          { w: 1, run: (c, ctx) => { adjustEnergy(c, -3); const k = kidById(c, ctx.k); if (k) k.banUntil = c.round + 3; return tr(`Die Nachhilfe hilft – aber drei Wochen Pause will die Mutter trotzdem.`, `The tutoring helps – but the mother still wants three weeks off.`); } },
        ]),
      },
      {
        label: tr('Mit der Mutter reden: Fußball ist sein Ausgleich', 'Talk to the mother: football is his outlet'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (joy(c, ctx, 0.05), tr('Kompromiss: Training nur noch einmal die Woche, aber er darf spielen.', 'Compromise: training only once a week, but he can play.')) },
          { w: 2, run: (c, ctx) => { const k = kidById(c, ctx.k); if (k) k.banUntil = c.round + 6; joy(c, ctx, -0.1); return tr('„Schule geht vor." Sechs Wochen Fußballverbot.', '"School comes first." Six weeks without football.'); } },
        ]),
      },
      {
        label: tr('Akzeptieren – Schule geht vor', 'Accept it – school comes first'),
        effect: outcome([
          { w: 3, run: (c, ctx) => { const k = kidById(c, ctx.k); if (k) k.banUntil = c.round + 6; joy(c, ctx, -0.05); return tr(`${kn(c, ctx)} fehlt sechs Wochen. Die Mutter bedankt sich für das Verständnis.`, `${kn(c, ctx)} misses six weeks. The mother thanks you for understanding.`); } },
          { w: 1, run: (c, ctx) => (drop(c, ctx), tr(`${kn(c, ctx)} kommt danach nicht wieder. Jetzt ist es Gitarre.`, `${kn(c, ctx)} never comes back afterwards. It's guitar now.`)) },
        ]),
      },
    ],
  },
  keiner_holt_ab: {
    weight: 1,
    needs: (c, rng) => kidPick(c, rng, (k) => !k.girl && persona(k).parent === 'desinteressiert'),
    text: (c, ctx) => tr(`Halb neun, das Training ist seit einer Stunde vorbei. ${kn(c, ctx)} sitzt allein auf der Bank vorm Vereinsheim. Zu Hause geht keiner ans Telefon.`, `Half eight, training finished an hour ago. ${kn(c, ctx)} is sitting alone on the bench outside the clubhouse. Nobody answers the phone at home.`),
    options: [
      {
        label: tr('Selbst heimfahren', 'Drive him home yourself'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (adjustEnergy(c, -2), joy(c, ctx, 0.15), tr(`Im Auto erzählt ${kn(c, ctx)} mehr als in einem ganzen Jahr. Der Verein ist für ihn mehr als Fußball.`, `In the car ${kn(c, ctx)} talks more than in a whole year. The club is more than football to him.`)) },
          { w: 1, run: (c, ctx) => (adjustEnergy(c, -2), joy(c, ctx, 0.05), tr('Zu Hause brennt Licht, aber keiner macht auf. Du wartest, bis er drin ist.', 'There are lights on at home, but nobody answers. You wait until he is inside.')) },
        ]),
      },
      {
        label: tr('Fahrgemeinschaft mit anderen Eltern einrichten', 'Set up a lift share with other parents'),
        effect: outcome([
          { w: 2, run: (c, ctx) => { const k = kidById(c, ctx.k); if (k) k.parent = null; joy(c, ctx, 0.1); return tr(`Die Eltern von zwei Mitspielern nehmen ${kn(c, ctx)} jetzt immer mit.`, `Two teammates' parents now always take ${kn(c, ctx)} along.`); } },
          { w: 1, run: (c) => (adjustMood(c, -0.01), tr('„Wir sind doch kein Taxiunternehmen." Keiner will.', '"We\'re not a taxi firm." Nobody is willing.')) },
        ]),
      },
      {
        label: tr('Der Jugendtrainer soll das klären', 'Let the youth coach sort it out'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (joy(c, ctx, -0.05), tr('Er wartet noch eine halbe Stunde, dann kommt der große Bruder mit dem Roller.', 'He waits another half hour, then the big brother turns up on a scooter.')) },
          { w: 1, run: (c, ctx) => (joy(c, ctx, -0.1), tr(`Beim nächsten Training fehlt ${kn(c, ctx)}. „Hat sich nicht gelohnt", sagt er später.`, `${kn(c, ctx)} misses the next session. "Wasn't worth it," he says later.`)) },
        ]),
      },
    ],
  },
  // Punkt 3: Turniere. Einladung zum Pfingstturnier oder selbst eins ausrichten (einmal je Saison).
  pfingstturnier: {
    weight: 1.5,
    needs: (c, rng) => {
      if (c.youth?.cupSeason === c.season || c.round < 5) return null;
      const yt = initTeams(c);
      const teams = TEAMS.filter((t) => yt[t.id]?.coach && c.youth.kids.some((k) => teamOfAge(k.age)?.id === t.id));
      if (!teams.length) return null;
      const t = rng.pick(teams);
      return { team: t.id, host: rng.pick(tr(['TuS Mühlbach', 'SpVgg Hollerbach', 'SV Rot-Weiß Oberdorf', 'TSV Eichenau', 'FC Bergheide'], ['Millbrook Youth', 'Hollerbach Colts', 'Oberdorf Red Star', 'Oakbridge Town Youth', 'Heathhill FC'])) };
    },
    text: (c, ctx) => tr(`Einladung: Pfingstturnier beim ${ctx.host} für die ${TEAMS.find((t) => t.id === ctx.team).name}. Zwölf Mannschaften, Startgeld 20 €, Bratwurst inklusive.`, `Invitation: Whitsun tournament at ${ctx.host} for the ${TEAMS.find((t) => t.id === ctx.team).name}. Twelve teams, €20 entry, bratwurst included.`),
    options: [
      {
        label: tr('Anmelden (20 €, du fährst mit)', 'Enter (€20, you go along)'),
        effect: outcome([
          { w: (c, ctx) => tournamentOdds(c, ctx.team), run: (c, ctx) => cupDay(c, ctx, 0.15, 0.03, -2, tr(`Turniersieg! Die ${TEAMS.find((t) => t.id === ctx.team).name} gewinnt das Pfingstturnier beim ${ctx.host}. Der Pokal ist größer als der Torwart.`, `Tournament win! The ${TEAMS.find((t) => t.id === ctx.team).name} win the Whitsun tournament at ${ctx.host}. The trophy is bigger than the goalkeeper.`), true) },
          { w: 0.35, run: (c, ctx) => cupDay(c, ctx, 0.08, 0, -2, tr('Halbfinale, dann Siebenmeterschießen verloren. Auf der Heimfahrt reden alle nur vom Elfer, der an die Latte ging.', 'Semi-final, then lost on penalties. On the way home all anyone talks about is the one that hit the bar.')) },
          { w: (c, ctx) => Math.max(0.1, 0.65 - tournamentOdds(c, ctx.team)), run: (c, ctx) => cupDay(c, ctx, 0.03, 0, -2, tr('In der Gruppe ausgeschieden. Aber die Bratwurst war gut, und abends haben alle zusammen gekickt.', 'Out in the group stage. But the bratwurst was good and in the evening everyone had a kickabout together.')) },
        ]),
      },
      {
        label: tr('Anmelden, der Trainer fährt', 'Enter, the coach takes them'),
        effect: outcome([
          { w: (c, ctx) => tournamentOdds(c, ctx.team) * 0.8, run: (c, ctx) => cupDay(c, ctx, 0.12, 0.02, 0, tr(`Ohne dich gewonnen! Die ${TEAMS.find((t) => t.id === ctx.team).name} schickt ein Foto mit Pokal in die Handy-Gruppe.`, `They won without you! The ${TEAMS.find((t) => t.id === ctx.team).name} send a photo with the trophy to the group chat.`), true) },
          { w: (c, ctx) => 1 - tournamentOdds(c, ctx.team) * 0.8, run: (c, ctx) => cupDay(c, ctx, 0.05, 0, 0, tr('Mittelfeld. Der Trainer schreibt: „Schöner Tag, Kinder platt."', 'Mid-table. The coach writes: "Lovely day, kids shattered."')) },
        ]),
      },
      {
        label: tr('Absagen – zu viel los', 'Decline – too much going on'),
        effect: outcome([
          { w: 2, run: (c) => ((c.youth.cupSeason = c.season), tr('Abgesagt. Ein paar Kinder sind enttäuscht.', 'Declined. A few kids are disappointed.')) },
          { w: 1, run: (c, ctx) => { c.youth.cupSeason = c.season; for (const k of c.youth.kids) if (teamOfAge(k.age)?.id === ctx.team) k.joy = clamp01(k.joy - 0.05); return tr('Die Eltern organisieren eine Fahrgemeinschaft – ohne Verein. Peinlich.', 'The parents organise a lift share – without the club. Embarrassing.'); } },
        ]),
      },
    ],
  },
  eigenes_turnier: {
    weight: 0.8,
    needs: (c) => (c.youth?.hostSeason !== c.season && c.round >= 3 && c.youth.kids.length >= 6 ? {} : null),
    text: () => tr('Die Jugendeltern fragen: Sollen wir dieses Jahr selbst ein Jugendturnier ausrichten? Sechs Plätze, Kuchen, Grill, Tombola.', 'The youth parents ask: shall we host our own youth tournament this year? Six pitches, cake, barbecue, raffle.'),
    options: [
      {
        label: tr('Ja – du organisierst mit (viel Kraft)', 'Yes – you help organise (lots of energy)'),
        effect: outcome([
          { w: 3, run: (c, ctx, rng) => { c.youth.hostSeason = c.season; adjustEnergy(c, -6); const n = rng.int(120, 220); book(c, tr('Jugendturnier: Startgelder, Kuchen, Grill', 'Youth tournament: entry fees, cake, barbecue'), n); for (const k of c.youth.kids) k.joy = clamp01(k.joy + 0.08); adjustMood(c, 0.03); chronicle(c, tr('Der Verein richtet sein erstes eigenes Jugendturnier aus.', 'The club hosts its own youth tournament.'), 'meilenstein'); return tr(`Ein voller Erfolg: 24 Mannschaften, ${n} € Gewinn, und abends sitzen Erste und Jugend zusammen am Grill.`, `A huge success: 24 teams, €${n} profit, and in the evening the first team and the kids sit together at the barbecue.`); } },
          { w: 1, run: (c, ctx, rng) => { c.youth.hostSeason = c.season; adjustEnergy(c, -8); book(c, tr('Jugendturnier: Startgelder, Kuchen, Grill', 'Youth tournament: entry fees, cake, barbecue'), rng.int(30, 70)); return tr('Gewitter um zwei, alle unter dem Vordach. Wenig Gewinn, aber die Kinder fanden es super.', 'Thunderstorm at two, everyone under the awning. Little profit, but the kids loved it.'); } },
        ]),
      },
      {
        label: tr('Ja – die Eltern machen das', 'Yes – the parents do it'),
        effect: outcome([
          { w: 2, run: (c, ctx, rng) => { c.youth.hostSeason = c.season; const n = rng.int(60, 140); book(c, tr('Jugendturnier der Eltern', 'Parents\' youth tournament'), n); for (const k of c.youth.kids) k.joy = clamp01(k.joy + 0.05); return tr(`Die Eltern ziehen es durch. ${n} € für die Jugendkasse.`, `The parents pull it off. €${n} for the youth fund.`); } },
          { w: 1, run: (c) => { c.youth.hostSeason = c.season; adjustMood(c, -0.02); return tr('Streit im Orga-Team, wer die Kasse macht. Das Turnier findet statt, die Stimmung leidet.', 'Row in the organising team over who handles the cash. The tournament happens, the mood suffers.'); } },
        ]),
      },
      { label: tr('Nein, dieses Jahr nicht', 'No, not this year'), effect: outcome([{ w: 1, run: (c) => ((c.youth.hostSeason = c.season), tr('Vielleicht nächstes Jahr.', 'Maybe next year.')) }]) },
    ],
  },
  // Punkt 5: Brücke A-Jugend → Erste.
  mittraining_graetsche: {
    weight: 1.5,
    needs: (c, rng) => {
      const up = trainingUp(c);
      const olds = humanClub(c).squad.filter((i) => playerOf(c, i).age >= 30 && c.coach?.idx !== i);
      if (!up.length || !olds.length) return null;
      return { p: rng.pick(up), o: rng.pick(olds) };
    },
    text: (c, ctx) => tr(`Mittwochstraining: ${playerOf(c, ctx.o).name} grätscht den A-Jugendlichen ${playerOf(c, ctx.p).name} im Abschlussspiel um. „Willkommen bei den Herren, Junge."`, `Wednesday training: ${playerOf(c, ctx.o).name} scythes down U19 player ${playerOf(c, ctx.p).name} in the practice match. "Welcome to men's football, lad."`),
    options: [
      {
        label: tr('Ansage an den Alten', 'Have a word with the veteran'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (formNudge(c, ctx.o, -0.1), reife(c, ctx.p, 0.05), tr(`${playerOf(c, ctx.o).name.split(' ')[0]} brummt, entschuldigt sich aber. Der Junge merkt: Der Trainer steht hinter ihm.`, `${playerOf(c, ctx.o).name.split(' ')[0]} grumbles but apologises. The lad notices: the manager has his back.`)) },
          { w: 1, run: (c, ctx) => (formNudge(c, ctx.o, -0.2), adjustMood(c, -0.02), tr('„Früher hat man das ausgehalten." Der Alte ist eingeschnappt, in der Kabine wird getuschelt.', '"In my day you just took it." The veteran sulks; there is whispering in the dressing room.')) },
        ]),
      },
      {
        label: tr('Gehört dazu – weiter', 'Part of the game – carry on'),
        effect: outcome([
          { w: 3, run: (c, ctx) => (reife(c, ctx.p, 0.15), tr(`${playerOf(c, ctx.p).name.split(' ')[0]} steht auf, klopft sich ab – und tunnelt den Alten in der nächsten Szene. Respekt.`, `${playerOf(c, ctx.p).name.split(' ')[0]} gets up, dusts himself off – and nutmegs the veteran in the next move. Respect.`)) },
          { w: 1, run: (c, ctx) => (reife(c, ctx.p, -0.25), tr(`${playerOf(c, ctx.p).name.split(' ')[0]} humpelt raus. Eingeschüchtert – beim Mittrainieren hält er sich jetzt zurück.`, `${playerOf(c, ctx.p).name.split(' ')[0]} limps off. Intimidated – he now holds back when training with the first team.`)) },
        ]),
      },
      {
        label: tr('Den Alten zum Paten machen', 'Make the veteran his mentor'),
        effect: outcome([
          { w: 2, if: (c, ctx) => pateCandidates(c).includes(ctx.o) && pateOf(c, ctx.p) == null, run: (c, ctx) => ((c.youth.paten[ctx.p] = ctx.o), reife(c, ctx.p, 0.1), tr(`„Dann pass ich halt auf ihn auf." ${playerOf(c, ctx.o).name.split(' ')[0]} ist ab jetzt Pate – und grätscht nur noch die anderen um.`, `"Fine, I'll look after him then." ${playerOf(c, ctx.o).name.split(' ')[0]} is now his mentor – and only scythes down the others.`)) },
          { w: 1, run: (c, ctx) => (formNudge(c, ctx.o, -0.05), tr('„Ich bin doch kein Kindermädchen." Er will nicht.', '"I am not a babysitter." He does not want to.')) },
        ]),
      },
    ],
  },
  pate_meint: {
    weight: 1.2,
    needs: (c, rng) => {
      const pairs = Object.entries(c.youth?.paten ?? {}).map(([p, m]) => ({ p: Number(p), m })).filter(({ p }) => reifeOf(c, p) >= 0.5);
      return pairs.length ? rng.pick(pairs) : null;
    },
    text: (c, ctx) => tr(`Nach dem Training kommt ${playerOf(c, ctx.m).name} zu dir: „${playerOf(c, ctx.p).name.split(' ')[0]} ist so weit. Zieh ihn hoch, sonst holt ihn der Nachbar."`, `After training ${playerOf(c, ctx.m).name} comes over: "${playerOf(c, ctx.p).name.split(' ')[0]} is ready. Promote him, or the neighbours will grab him."`),
    options: [
      {
        label: tr('Hochziehen – jetzt', 'Promote him – now'),
        effect: outcome([
          { w: 1, if: (c) => humanClub(c).squad.length < maxSquad(c), run: (c, ctx) => (promoteProspect(c, ctx.p, maxSquad(c)), adjustMood(c, 0.02), tr(`${playerOf(c, ctx.p).name} ist ab sofort im Kader. Der Pate gibt in der Kabine einen aus.`, `${playerOf(c, ctx.p).name} is in the squad from now on. The mentor buys a round in the dressing room.`)) },
          { w: 1, run: () => tr('Der Kader ist voll – erst muss jemand Platz machen.', 'The squad is full – someone has to make room first.') },
        ]),
      },
      {
        label: tr('Noch ein bisschen – er soll weiter mittrainieren', 'A bit longer – keep him training with us'),
        effect: outcome([
          { w: 2, run: (c, ctx) => (reife(c, ctx.p, 0.1), tr('„Na gut. Aber nicht zu lange." Der Junge legt im Training noch eine Schippe drauf.', '"Alright. But not too long." The lad steps it up another notch in training.')) },
          { w: 1, run: (c, ctx) => (formNudge(c, ctx.m, -0.05), tr('Der Pate ist enttäuscht: „Du wirst schon sehen."', 'The mentor is disappointed: "You\'ll see."')) },
        ]),
      },
    ],
  },
  talentsichtung: {
    weight: 1,
    needs: (c) => (!c.flags?.talentScout && c.round >= 2 ? {} : null),
    text: () => tr('Die Grundschule fragt, ob der Verein eine Fußball-AG anbietet. Einmal die Woche, nach dem Unterricht.', 'The primary school asks if the club can run a football club. Once a week, after lessons.'),
    options: [
      {
        label: tr('Machen wir – ich komme selbst', 'Let\'s do it – I\'ll run it myself'),
        effect: outcome([
          { w: 3, run: (c) => ((c.flags.talentScout = true), adjustEnergy(c, -5), tr('Die AG ist voll. Im Sommer kommen mehr Kinder zum Schnuppertraining – und bessere.', 'The club is full. In summer more kids come to taster training – and better ones.')) },
          { w: 1, run: (c) => ((c.flags.talentScout = true), adjustEnergy(c, -8), book(c, tr('Zuschuss der Schule', 'Grant from the school'), 50), tr('Die Schule zahlt sogar 50 € Zuschuss. Anstrengend, aber es lohnt sich.', 'The school even chips in (€50). Exhausting, but worth it.')) },
          { w: 1, run: (c) => (adjustEnergy(c, -5), tr('Nach drei Wochen kommt keiner mehr. Die Kinder spielen lieber am Handy.', 'After three weeks nobody shows up any more. The kids would rather be on their phones.')) },
        ]),
      },
      { label: tr('Der Jugendtrainer soll das machen', 'Let the youth coach handle it'), effect: outcome([{ w: 2, run: (c) => ((c.flags.talentScout = true), tr('Er macht es gern. Die Kinder finden ihn toll.', 'He\'s happy to. The kids think he\'s great.')) }, { w: 1, run: (c) => ((c.youth.coach.quality = Math.max(0.1, c.youth.coach.quality - 0.05)), tr('Er übernimmt sich und ist völlig überlastet.', 'He takes on too much and is completely overloaded.')) }, { w: 1, run: (c) => ((c.flags.talentScout = true), (c.youth.coach.quality = Math.min(1, c.youth.coach.quality + 0.05)), tr('Die AG macht ihn sogar besser – er macht jetzt einen Trainerschein.', 'Running the club even makes him better – he\'s now doing a coaching badge.')) }]) },
      { label: tr('Keine Kapazität', 'No capacity for it'), effect: outcome([{ w: 3, run: () => tr('Die Schule fragt den Nachbarverein.', 'The school asks the neighbouring club instead.') }, { w: 1, run: () => tr('Ein Elternteil bietet an, es zu machen. Vielleicht nächstes Jahr.', 'A parent offers to run it. Maybe next year.') }]) },
    ],
  },
};

// --- Abwerben: in beide Richtungen ------------------------------------------------
const RIVAL_YOUTH = tr(['JSG Kanalbezirk', 'SV Blau-Weiß (Jugend)', 'FC Viktoria Oststadt', 'Kicker vom Kanal (Jugend)', 'TuS Grünwald'], ['Canal District Juniors', 'Canal District Blues (Youth)', 'Eastgate Victoria', 'Canal Street Kickers (Youth)', 'Greenwood Town']);

// Jede Saison: drei Talente bei anderen Vereinen, von denen man hört.
export function scoutList(c) {
  const y = c.youth;
  if (y.scoutSeason !== c.season) {
    const rng = createRng((c.seed * 29 + c.season * 211 + 3) >>> 0);
    y.scoutSeason = c.season;
    y.scouted = Array.from({ length: 3 }, () => ({ ...newKid(c, rng, rng.int(10, 15), 0.12), club: rng.pick(RIVAL_YOUTH), status: 'open' }));
  }
  return y.scouted;
}

export const poachChance = (c, kid) => Math.max(0.1, Math.min(0.8, 0.3 + c.youth.coach.quality * 0.3 + (c.mood ?? 0) * 0.15 + (c.flags?.talentScout ? 0.1 : 0) - kid.talent * 0.25));

export function poachKid(c, id) {
  const kid = scoutList(c).find((k) => k.id === id);
  if (!kid || kid.status !== 'open' || !c.week || c.week.poached) return null;
  c.week.poached = true;
  adjustEnergy(c, -3);
  const rng = createRng((c.seed * 17 + c.round * 7 + id.length) >>> 0);
  if (rng.chance(poachChance(c, kid))) {
    kid.status = 'joined';
    const { club, status, ...rest } = kid;
    c.youth.kids.push({ ...rest, joy: Math.min(1, kid.joy + 0.1) });
    kid.reply = tr(`${kid.name.split(' ')[0]} wechselt zu euch! Die Eltern fanden das Training bei ${club} „viel zu verbissen".`, `${kid.name.split(' ')[0]} is switching to you! The parents found training at ${club} "far too intense".`);
    return 'joined';
  }
  kid.status = 'declined';
  if (rng.chance(0.3)) {
    book(c, tr('Beschwerde beim Kreis: Abwerbung', 'Complaint to the league: poaching'), -20);
    kid.reply = tr(`Abgeblitzt – und ${kid.club} beschwert sich beim Kreis. 20 € Verwaltungsstrafe.`, `Rebuffed – and ${kid.club} complains to the league. (€20) administrative fine.`);
  } else kid.reply = tr('Die Eltern bleiben beim alten Verein. „Da sind seine Freunde."', 'The parents stay with the old club. "That\'s where his friends are."');
  return 'declined';
}

// Andere wollen deine Talente – der Derby-Rivale genauso wie der Nachbarverein.

function loseYouth(c, ctx, text) {
  if (ctx.p != null) {
    c.youth.prospects = c.youth.prospects.filter((i) => i !== ctx.p);
    const rival = ctx.club && c.clubs.find((x) => x.id === ctx.club);
    if (rival) rival.squad.push(ctx.p);
    else delete c.players[ctx.p];
  } else drop(c, ctx);
  return text;
}
