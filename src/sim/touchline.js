// Liveticker mit Trainer: Ab und zu hält der Ticker an und will wissen, was du
// machst – Grundausrichtung, Reaktion aufs Gegentor, Halbzeitansprache, Wechsel,
// Schlussphase. Jede Antwort wirkt über die Zurufe bzw. die Grundausrichtung.
import { tr } from '../core/i18n.js';
import { matchMinutes, minute90 } from './minute.js';
import { enableManager, MENTALITIES, setMentality, shout } from './coach.js';
import { canSubNow, hurtPool, substitute, usableBench } from './squad.js';
import { bestForRole } from './position.js';
import { applySimple } from './commands.js';
import { ruleLine } from './subtalk.js';
import { benchAdvice, outAdvice } from './subadvice.js';
import { answerCard } from './coachfeed.js';
import { profilesOf } from './profiles.js';
import { halftimeTalk, praiseCandidates } from './halftalk.js';
import { swapLineup } from './lineup.js';
import { setOrder } from './plan.js';


const surname = (p) => p.name.split(' ').slice(-1)[0];
// Textvielfalt (ROADMAP 11.18 Punkt 9): Fragen und Antwortsätze haben mehrere Fassungen. Gewählt wird ohne den Zufall des
// Spiels (Startwert, Frage und Minute gestreut), damit kein Spielverlauf sich ändert. Liste von tr()-Paaren.
const vary = (tl, key, list) => {
  const h = [...key].reduce((a, ch) => (Math.imul(a ^ ch.charCodeAt(0), 0x9e3779b1) + 0x7f4a7c15) >>> 0, ((tl.m.seed ?? 1) * 2654435761 + Math.floor(tl.m.time)) >>> 0);
  return list[h % list.length];
};

// Platzverweis als Frage (ROADMAP 56, Textmodus): eigene Rote Karte → umstellen? Gegnerische → Überzahl nutzen? Nur eine Frage,
// die Antwort nutzt vorhandene Mittel (Grundhaltung, Zuruf). Schalter für den Vergleich.
export const RED_MOMENT = { on: true };

// Drei weitere Fragen (ROADMAP 56, Rest). Jede ist ein eigener Schalter, aus = wie vorher.
//   hurt   – Verletzter muss raus: Der Trainer sucht den Ersatz selbst aus (vorher automatisch). Die erste Antwort nimmt
//            denselben Mann wie die Automatik.
//   drinks – Trinkpause bei Hitze, je Halbzeit eine, bei der ersten Unterbrechung ab DRINKS. Zeitpunkt und Anlass nach der Empfehlung
//            der Medizinischen Kommission des DFB („Cooling Breaks um die 30. und die 75. Minute“, spätestens ab 30 °C,
//            https://assets.dfb.de/uploads/000/334/827/original_Empfehlung_Medizinische_Kommission_bei_Hitze.pdf). Hitze ist im Spiel ein
//            Wetter (career/weather.js, im Hochsommer 26–34 °C). Kraft bringt die Pause keine – das träfe beide Mannschaften gleich.
//   clock  – Zeitspiel: Wer kurz vor Schluss führt, kann Zeit von der Uhr nehmen (Ball halten, Tempo raus: commands.js SIMPLE.halten). Die
//            Spieluhr steht bei Unterbrechungen (match.js), darum bringt Trödeln beim Einwurf hier nichts; dafür erzählt der Ticker
//            davon (commentary.js). Echt brauchen führende Teams beim Einwurf rund 15 % länger als bei Gleichstand (Greve u. a. 2019, Gutachten
//            zum Aufsatz, https://doi.org/10.1371/journal.pone.0224150).
export const MOMENTS = { hurt: false, drinks: false, clock: false };
export const DRINKS = [30, 75];

export function createTouchline(m, team) {
  enableManager(m, team);
  m.ticker = true; // Wechsel fragt der Ticker selbst (subDecision), keine Wechselkarten des Co-Trainers (coachfeed.js)
  if (MOMENTS.hurt) m.askHurt = team; // squad.js lässt den Ersatz offen, bis die Frage beantwortet ist
  return { m, team, asked: new Set(), goalsSeen: 0, lastAsk: -99, open: null };
}

const diff = (tl) => tl.m.score[tl.team] - tl.m.score[1 - tl.team];
// Spielstand aus unserer Sicht (eigene Tore zuerst), wie man es an der Linie sagt: „wir führen 3:1".
const board = (tl) => tr(`${tl.m.score[tl.team]}:${tl.m.score[1 - tl.team]}`, `${tl.m.score[tl.team]}-${tl.m.score[1 - tl.team]}`);

// Nach jedem Simulationsschritt (mit den Ereignissen dieses Schritts) fragen:
// Steht eine Entscheidung an? Gibt sie zurück oder null.
export function checkDecision(tl, events) {
  const { m, team } = tl;
  if (tl.open || m.phase === 'ended' || m.phase === 'shootout') return null;
  const minute = minute90(m); // Schwellen auf 90 gerechnet, auch in der Halle
  const once = (id) => !tl.asked.has(id) && (tl.asked.add(id), true);
  const recent = m.time - tl.lastAsk < m.duration * 0.08;
  let d = null;

  // Entscheidungsmomente (Gameplay 2.0, Punkt 36): Elfmeter, Freistoß vor dem Tor, Gelb – sofort, vor allem anderen.
  const pen = events.some((e) => e.type === 'setpiece' && e.kind === 'penalty' && e.team === team) && m.setPiece?.type === 'penalty' && !m.setPiece.taken;
  const fk = events.some((e) => e.type === 'setpiece' && e.kind === 'freekick' && e.team === team) && m.setPiece?.type === 'freekick' && !m.setPiece.taken && m.wallIds?.length;
  const booked = events.map((e) => (e.type === 'card' && e.color === 'yellow' ? m.players.find((p) => p.id === e.playerId && p.team === team && p.state !== 'off') : null)).find(Boolean);
  const red = RED_MOMENT.on && events.map((e) => (e.type === 'card' && (e.color === 'red' || e.color === 'yellowred') ? m.players.find((p) => p.id === e.playerId) : null)).find(Boolean);
  const hurt = m.askHurt === team && m.players.find((p) => p.team === team && p.mustLeave && hurtPool(m, p).length > 1);
  const drink = MOMENTS.drinks && (m.pitch.heat ?? 1) > 1 && !m.extra && minute >= DRINKS[m.half - 1] && events.some((e) => e.type === 'setpiece');
  if (pen) d = penaltyDecision(tl);
  else if (fk) d = freeKickDecision(tl);
  else if (hurt) d = hurtDecision(tl, hurt);
  else if (red && minute < 88) d = redDecision(tl, red);
  else if (booked) d = yellowDecision(tl, booked);
  else if (minute >= 2 && once('start')) d = startDecision(tl);
  else if (events.some((e) => e.type === 'halftime') && once('halftime')) d = halftimeDecision(tl);
  else if (events.some((e) => e.type === 'goal' && e.team !== team) && !recent) d = concededDecision(tl);
  else if (drink && once(`drink${m.half}`)) d = drinkDecision(tl);
  else if (minute >= 55 && !recent && !tl.asked.has('sub2')) d = subDecision(tl);
  else if (minute >= 78 && !recent && once('finale')) d = finaleDecision(tl);
  else if (m.coachCard && m.coachCard.team === team && m.coachCard !== tl.lastCard) d = cardDecision(tl, m.coachCard);
  if (d) {
    tl.open = d;
    tl.lastAsk = m.time;
  }
  return d;
}

// Antwort anwenden. choice: Index der Option (Standard: 0).
export function answer(tl, choice = 0) {
  const d = tl.open;
  if (!d) return null;
  tl.open = null;
  const opt = d.options[Math.max(0, Math.min(d.options.length - 1, choice))];
  opt.apply?.(tl.m);
  return opt.line ?? null;
}

const call = (type) => (m) => shout(m, type, { force: true });

// --- Entscheidungsmomente (Punkt 36) ---------------------------------------------------------------------------------------
// Elfmeter: Wer schießt? Die drei besten Schützen auf dem Platz (wie setpieces.js pickTaker), dazu, wer nervös ist.
const penScore = (p) => p.attrs.shooting + p.attrs.technique * 0.5;
function penaltyDecision(tl) {
  const { m, team } = tl;
  // Der vorgesehene Schütze zuerst (Überspringen nimmt die erste Antwort und ändert dann nichts), dann die besten anderen.
  const cur = m.players.find((p) => p.id === m.setPiece.takerId);
  const rest = m.players.filter((p) => p !== cur && p.team === team && p.role !== 'gk' && p.state === 'normal').sort((a, b) => penScore(b) - penScore(a) || (a.id < b.id ? -1 : 1));
  const takers = [cur, ...rest].filter(Boolean).slice(0, 3);
  const note = (p) => {
    const bits = [`${tr('Schuss', 'shooting')} ${Math.round(p.attrs.shooting * 100)}`];
    if (profilesOf(p).includes('nervoes')) bits.push(tr('nervös', 'nervy'));
    if (profilesOf(p).includes('ruhepol')) bits.push(tr('eiskalt', 'ice-cold'));
    if (p.captain) bits.push(tr('Kapitän', 'captain'));
    return bits.join(', ');
  };
  return {
    id: 'penalty',
    question: vary(tl, 'pen', [tr('ELFMETER für uns! Wer schießt?', 'PENALTY to us! Who takes it?'), tr('Strafstoß! Der Ball liegt auf dem Punkt – wen schickst du hin?', 'Spot kick! The ball is on the spot – who do you send?')]),
    options: takers.map((p) => ({
      label: `${surname(p)} (${note(p)})`,
      line: tr(`Der Trainer zeigt auf ${surname(p)}. Er nimmt sich den Ball.`, `The manager points at ${surname(p)}. He picks up the ball.`),
      apply: (mm) => setPenaltyTaker(mm, p),
    })),
  };
}

// Schützen tauschen: Der Gewählte stellt sich an den Ball, der bisherige geht auf seinen Platz.
export function setPenaltyTaker(m, p) {
  const sp = m.setPiece;
  if (!sp || sp.type !== 'penalty' || sp.taken || !m.players.includes(p)) return false;
  const old = m.players.find((q) => q.id === sp.takerId);
  if (!old || old === p) return true;
  if (sp.lineup) swapLineup(m, old, p); // beide gehen zu Fuß (lineup.js)
  else {
    const a = { ...old.pos };
    old.pos = { ...p.pos };
    p.pos = a;
    p.facing = { ...old.facing };
  }
  old.setPieceAction = null;
  p.setPieceAction = 'penalty';
  sp.takerId = p.id;
  return true;
}

// Freistoß vor dem Tor (mit Mauer): direkt, Flanke oder kurz – ai.js freeKickChoice hält sich an m.fkPlan.
function freeKickDecision(tl) {
  const { m, team } = tl;
  const taker = m.players.find((p) => p.id === m.setPiece.takerId);
  const plan = (v) => (mm) => ((mm.fkPlan ??= [null, null])[team] = v);
  const who = taker ? surname(taker) : tr('Der Schütze', 'The taker');
  return {
    id: 'freekick',
    question: vary(tl, 'fk', [tr(`Freistoß vor dem Tor, ${who} steht am Ball. Was machen wir?`, `Free kick near goal, ${who} is over the ball. What do we do?`), tr(`Die Mauer steht. ${who} schaut rüber zur Bank – direkt oder rein damit?`, `The wall is set. ${who} looks over to the bench – shoot or put it in?`)]),
    options: [
      { label: tr(`${who} soll selbst entscheiden`, `Let ${who} decide`), line: tr('Der Trainer nickt nur – der Schütze weiß, was er tut.', 'The manager just nods – the taker knows what to do.') },
      { label: tr('Direkt aufs Tor', 'Shoot'), line: tr(`„Hau drauf!“ ${who} legt sich den Ball zurecht.`, `"Hit it!" ${who} sets the ball down.`), apply: plan('direkt') },
      { label: tr('Flanke in den Strafraum', 'Cross it in'), line: tr('Die Großen gehen mit nach vorne – der Ball kommt hoch rein.', 'The big lads go forward – the ball is coming in high.'), apply: plan('flanke') },
      { label: tr('Kurz ausführen', 'Play it short'), line: tr('Ein kurzer Pfiff, ein kurzer Pass – mal sehen, ob die Mauer schläft.', 'A quick whistle, a short pass – let us see if the wall is asleep.'), apply: plan('kurz') },
    ],
  };
}

// Gelb: Gelb-Rot droht. Runter nehmen, zurückhaltender spielen lassen oder weiter wie bisher.
function yellowDecision(tl, p) {
  const { m, team } = tl;
  // Erste Antwort = so weiter (Überspringen nimmt die erste).
  const opts = [{ label: tr('Weiterspielen wie bisher', 'Carry on as before'), line: tr(`${surname(p)} winkt ab. Er weiß, was er tut – hoffentlich.`, `${surname(p)} waves it off. He knows what he is doing – hopefully.`) }];
  opts.push({ label: tr('Drinlassen, aber vorsichtig', 'Keep him on, but careful'), line: tr(`Der Trainer zu ${surname(p)}: „Keine Grätsche mehr!“`, `The manager to ${surname(p)}: "No more slide tackles!"`), apply: () => (p.cautious = true) });
  const inP = canSubNow(m, team) ? benchAdvice(m, team, p)[0]?.player ?? usableBench(m, team)[0] : null;
  if (inP) opts.push({ label: tr(`Runter nehmen – ${surname(inP)} kommt`, `Take him off – ${surname(inP)} comes on`), line: tr(`${surname(p)} muss runter, bevor Gelb-Rot kommt. ${surname(inP)} ist drin.`, `${surname(p)} comes off before a second yellow. ${surname(inP)} is on.`), apply: (mm) => mm.players.includes(p) && usableBench(mm, team).includes(inP) && canSubNow(mm, team) && substitute(mm, p, inP) });
  return {
    id: `yellow:${p.id}`,
    question: vary(tl, 'gelb', [tr(`Gelb für ${surname(p)}. Gelb-Rot droht – was machst du?`, `Yellow for ${surname(p)}. A second yellow is looming – what do you do?`), tr(`${surname(p)} ist verwarnt. Noch ein Foul, und wir sind einer weniger.`, `${surname(p)} is on a booking. One more foul and we are a man down.`)]),
    options: opts,
  };
}

// Verletzt: Wer kommt rein? Zuerst der, den die Automatik nähme, dann die Vorschläge des Co-Trainers.
function hurtDecision(tl, p) {
  const { m, team } = tl;
  const pool = hurtPool(m, p);
  const auto = bestForRole(pool, p.role);
  const advice = benchAdvice(m, team, p).filter((a) => pool.includes(a.player));
  const list = [advice.find((a) => a.player === auto), ...advice.filter((a) => a.player !== auto)].slice(0, 4);
  return {
    id: `hurt:${p.id}`,
    question: vary(tl, 'hurt', [
      tr(`${surname(p)} kann nicht weiter. Wer kommt rein?`, `${surname(p)} can't carry on. Who comes on?`),
      tr(`Der Betreuer winkt ab: ${surname(p)} muss raus. Wen bringst du?`, `The physio shakes his head: ${surname(p)} has to come off. Who do you bring on?`),
    ]) + ` ${ruleLine(m, team)}`,
    options: list.map((a, i) => ({
      label: `${a.player.name}${i === 0 ? tr(' (Tipp)', ' (tip)') : ''} · ${pct(a.player)}${a.reasons.length ? ` · ${a.reasons.join(', ')}` : ''}`,
      line: tr(`${surname(p)} humpelt vom Platz, ${a.player.name} kommt für ihn.`, `${surname(p)} limps off, ${a.player.name} replaces him.`),
      apply: (mm) => substitute(mm, p, a.player, { forced: true }),
    })),
  };
}

// Trinkpause: ein paar Sekunden an der Linie, Zeit für eine Ansage. Die erste Antwort ändert nichts (Überspringen).
function drinkDecision(tl) {
  return {
    id: 'drinks',
    question: vary(tl, `drink${tl.m.half}`, [
      tr(`Trinkpause! Der Schiri schickt alle an die Linie, ${board(tl)}. Was gibst du ihnen mit?`, `Drinks break! The ref sends everyone to the touchline, ${board(tl)}. What do you tell them?`),
      tr(`Die Hitze steht auf dem Platz, der Schiri lässt trinken. ${board(tl)} – deine Ansage?`, `The heat sits on the pitch and the ref calls a drinks break. ${board(tl)} – your message?`),
    ]),
    options: [
      { label: tr('Nur trinken und durchatmen', 'Just drink and breathe'), line: tr('Trinkpause. Wasser über den Kopf, einmal durchatmen, weiter.', 'Drinks break. Water over the head, a deep breath, on we go.') },
      { label: tr('„Tempo raus, Kräfte sparen!“', '"Slow it down, save your legs!"'), line: tr('Trinkpause. „Lasst den Ball laufen, nicht euch!“', 'Drinks break. "Let the ball do the running, not you!"'), apply: (m) => setOrder(m, tl.team, 'tempo', 'ruhig') },
      { label: tr('„Die sind platt – geht drauf!“', '"They are shattered – press them!"'), line: tr('Trinkpause. „Schaut sie euch an, die können nicht mehr. Drauf da!“', 'Drinks break. "Look at them, they are done. Get at them!"'), apply: call('press') },
    ],
  };
}

function startDecision(tl) {
  const opp = tl.m.teams[1 - tl.team].name;
  const opt = (value, label, line) => ({ label, line, apply: (m) => setMentality(m, value) });
  return {
    id: 'start',
    question: vary(tl, 'start', [
      tr(`Anpfiff gegen ${opp}. Wie gehen wir es an?`, `Kick-off against ${opp}. How do we approach it?`),
      tr(`Gleich geht's los gegen ${opp}. Was gibst du den Jungs mit?`, `About to start against ${opp}. What do you tell the lads?`),
      tr(`${opp} steht bereit, der Schiri schaut auf die Uhr. Welche Marschroute?`, `${opp} are ready, the ref checks his watch. What's the plan?`),
      tr(`Letzte Worte vor dem Anpfiff gegen ${opp}?`, `Last words before kick-off against ${opp}?`),
    ]),
    options: [
      opt('normal', tr('Ganz normal – unser Spiel', 'As usual – our game'), vary(tl, 'start-n', [tr('Der Trainer lässt es laufen: „Macht euer Spiel!"', 'The manager keeps it simple: "Play your game!"'), tr('„Wie im Training, Jungs. Nicht mehr, nicht weniger."', '"Like in training, lads. No more, no less."'), tr('Der Trainer nickt nur und setzt sich auf die Bank.', 'The manager just nods and sits down on the bench.')])),
      opt('offensive', tr('Offensiv – von Anfang an drauf', 'Attacking – go for it from the start'), tr('Der Trainer schickt alle nach vorne: „Wir wollen das erste Tor!"', 'The manager sends everyone forward: "We want the first goal!"')),
      opt('defensive', tr('Defensiv – erst mal sicher stehen', 'Defensive – stay solid first'), vary(tl, 'start-d', [tr('Der Trainer mahnt: „Erst mal hinten sicher stehen."', 'The manager warns: "Stay solid at the back first."'), tr('„Die ersten zwanzig Minuten: null hinten. Dann sehen wir weiter."', '"First twenty minutes: nothing conceded. Then we\'ll see."'), tr('Der Trainer klopft dem Innenverteidiger auf die Schulter: „Du hältst den Laden zusammen."', 'The manager pats the centre-back on the shoulder: "You hold it all together."')])),
    ],
  };
}

function halftimeDecision(tl) {
  // Danach fragt der Ticker nach dem Ton in der Kabine (Punkt 37, halftalk.js).
  const opt = (value, label, line, extra) => ({ label, line, apply: (m) => (setMentality(m, value), extra?.(m), (tl.open = talkDecision(tl))) });
  return {
    id: 'halftime',
    question: diff(tl) > 0
      ? vary(tl, 'ht+', [
          tr(`Halbzeit, wir führen ${board(tl)}. Was sagst du in der Kabine?`, `Half-time, we lead ${board(tl)}. What do you say in the dressing room?`),
          tr(`${board(tl)} zur Pause. Die Jungs grinsen – zu früh?`, `${board(tl)} at the break. The lads are grinning – too early?`),
          tr(`Halbzeit, ${board(tl)}. In der Kabine ist gute Stimmung. Was jetzt?`, `Half-time, ${board(tl)}. Good mood in the dressing room. What now?`),
        ])
      : diff(tl) < 0
        ? vary(tl, 'ht-', [
            tr(`Halbzeit, ${board(tl)}. Was sagst du in der Kabine?`, `Half-time, ${board(tl)}. What do you say in the dressing room?`),
            tr(`${board(tl)} zur Pause. Alle schauen auf den Boden. Deine Worte?`, `${board(tl)} at the break. Everyone stares at the floor. Your words?`),
            tr(`Halbzeit, wir liegen ${board(tl)} hinten. Die Kabinentür ist zu – was jetzt?`, `Half-time, we trail ${board(tl)}. The door is shut – what now?`),
          ])
        : vary(tl, 'ht0', [
            tr(`Halbzeit, ${board(tl)}. Was sagst du in der Kabine?`, `Half-time, ${board(tl)}. What do you say in the dressing room?`),
            tr(`${board(tl)} zur Pause, alles offen. Was sagst du?`, `${board(tl)} at the break, all to play for. What do you say?`),
            tr(`Halbzeit, ${board(tl)}. Der Tee ist heiß, die Köpfe auch. Deine Ansage?`, `Half-time, ${board(tl)}. The tea is hot, so are the heads. Your call?`),
          ]),
    options: [
      opt(tl.m.mentality, tr('Weiter so', 'Keep it up'), vary(tl, 'ht-k', [tr('Kabinenansprache: „Weiter so, Jungs."', 'Team talk: "Keep it up, lads."'), tr('Kabinenansprache: „Genau so weitermachen. Keiner wird jetzt leichtsinnig."', 'Team talk: "Exactly the same again. Nobody gets careless now."'), tr('Der Trainer verteilt Tee und sagt nur: „Passt schon."', 'The manager hands out tea and just says: "That\'ll do."')])),
      opt('offensive', tr('Mehr nach vorne!', 'More going forward!'), vary(tl, 'ht-o', [tr('Kabinenansprache: „Jetzt mal Mut, raus da!"', 'Team talk: "Show some courage, get out there!"'), tr('Kabinenansprache: „Die wackeln. Wir gehen jetzt drauf!"', 'Team talk: "They\'re wobbling. We go for them now!"'), tr('Der Trainer malt drei Pfeile nach vorne auf die Taktiktafel.', 'The manager draws three arrows pointing forward on the tactics board.')])),
      opt('defensive', tr('Hinten dichtmachen', 'Shut up shop'), vary(tl, 'ht-d', [tr('Kabinenansprache: „Nichts mehr zulassen!"', 'Team talk: "Don\'t let anything in!"'), tr('Kabinenansprache: „Kompakt, eng, kein Risiko. Verstanden?"', 'Team talk: "Compact, tight, no risks. Understood?"'), tr('Der Trainer zeigt auf das eigene Tor: „Da kommt keiner mehr rein."', 'The manager points at our goal: "Nobody gets in there again."')])),
      opt(tl.m.mentality, tr('Anschreien (Pressing)', 'Give them a rollicking (press)'), tr('In der Kabine fliegt eine Trinkflasche. Die Jungs kommen wütend raus.', 'A water bottle flies across the dressing room. The lads come out fired up.'), call('press', 1.5)),
    ],
  };
}

// Halbzeitansprache (Punkt 37): ruhig, laut oder einen loben – die erste Antwort sagt nichts weiter (Überspringen).
function talkDecision(tl) {
  const { m, team } = tl;
  const say = (kind, id, label, line) => ({ label, line, apply: (mm) => { const lines = halftimeTalk(mm, team, kind, id); tl.talkLines = lines; } });
  const praise = praiseCandidates(m, team).map((p) => say('praise', p.id, tr(`${surname(p)} vor allen loben`, `Praise ${surname(p)} in front of everyone`), tr(`„${surname(p)}, so will ich das sehen!“ Die anderen nicken.`, `"${surname(p)}, that is what I want to see!" The others nod.`)));
  return {
    id: 'talk',
    question: vary(tl, 'talk', [tr('Und der Ton in der Kabine?', 'And the tone in the dressing room?'), tr('Wie sagst du es ihnen?', 'How do you tell them?')]),
    options: [
      { label: tr('Nichts weiter – Tee trinken', 'Nothing more – drink your tea'), line: tr('Der Trainer lässt die Jungs in Ruhe.', 'The manager leaves the lads alone.') },
      say('calm', null, tr('Ruhig reden', 'Talk calmly'), tr('Der Trainer spricht leise, einer nach dem anderen hört zu.', 'The manager speaks quietly; one by one they listen.')),
      say('loud', null, tr('Laut werden', 'Raise your voice'), tr('Die Kabinentür bebt. Draußen hört man jedes Wort.', 'The dressing-room door shakes. Every word can be heard outside.')),
      ...praise,
    ],
  };
}

function concededDecision(tl) {
  return {
    id: 'conceded',
    question: vary(tl, 'conc', [
      tr(`Gegentor, jetzt ${board(tl)}. Was rufst du rein?`, `Conceded, now ${board(tl)}. What do you shout?`),
      tr(`Drin. ${board(tl)}. Die Köpfe gehen runter – was rufst du?`, `It's in. ${board(tl)}. Heads drop – what do you shout?`),
      tr(`Der Ball liegt im eigenen Netz, ${board(tl)}. Deine Ansage von der Linie?`, `The ball is in our net, ${board(tl)}. Your call from the touchline?`),
    ]),
    options: [
      { label: tr('„Ruhig bleiben!"', '"Stay calm!"'), line: vary(tl, 'conc-r', [tr('Der Trainer klatscht in die Hände: „Ruhig bleiben, weiter!"', 'The manager claps his hands: "Stay calm, keep going!"'), tr('„Abhaken! Mund abputzen, weiter!"', '"Forget it! Wipe your mouths, go again!"'), tr('Der Trainer hebt beide Hände: „Ganz ruhig. Wir sind noch da."', 'The manager raises both hands: "Easy. We\'re still in this."')]) },
      { label: tr('„Rückt auf!"', '"Push up!"'), line: tr('Von der Seitenlinie: „Rückt auf!"', 'From the touchline: "Push up!"'), apply: call('forward') },
      { label: tr('„Geht drauf!"', '"Press them!"'), line: tr('Von der Seitenlinie: „Geht drauf, lasst die nicht spielen!"', 'From the touchline: "Press them, don\'t let them play!"'), apply: call('press') },
      { label: tr('„Über die Flügel!"', '"Use the wings!"'), line: tr('Von der Seitenlinie: „Über außen, über außen!"', 'From the touchline: "Out wide, out wide!"'), apply: call('wide') },
    ],
  };
}

// Wechsel (Punkt 35: als Gespräch): wer platt ist, was der Co-Trainer rät und warum, was die Regeln noch erlauben.
// Gewechselt wird sofort (der Ticker zeigt keine Unterbrechung an).
function subDecision(tl) {
  const { m, team } = tl;
  const onPitch = m.players.filter((p) => p.team === team && p.role !== 'gk');
  const tired = onPitch.reduce((x, y) => (y.stamina < x.stamina ? y : x), onPitch[0]);
  const bench = canSubNow(m, team) ? usableBench(m, team).slice(0, 3) : [];
  if (!tired || tired.stamina > 0.45 || !bench.length) return null;
  tl.asked.add(tl.asked.has('sub1') ? 'sub2' : 'sub1');
  const best = benchAdvice(m, team, tired)[0];
  if (best && !bench.includes(best.player)) bench[bench.length - 1] = best.player;
  const tip = best ? tr(` Der Co-Trainer würde ${best.player.name} bringen${best.reasons.length ? ` – ${best.reasons.join(', ')}` : ''}.`, ` Your assistant would bring on ${best.player.name}${best.reasons.length ? ` – ${best.reasons.join(', ')}` : ''}.`) : '';
  return {
    id: 'sub',
    question: tr(`${tired.name} pfeift aus dem letzten Loch. Wechseln?`, `${tired.name} is running on empty. Make a change?`) + tip + ` ${ruleLine(m, team)}`,
    options: [
      { label: tr('Nein, der beißt sich durch', 'No, he\'ll grit his teeth'), line: tr(`${surname(tired)} bleibt drin. Er winkt ab: „Geht schon."`, `${surname(tired)} stays on. He waves it off: "I'm fine."`) },
      ...bench.map((b) => ({
        label: b === best?.player ? tr(`${b.name} bringen (Tipp)`, `Bring on ${b.name} (tip)`) : tr(`${b.name} bringen`, `Bring on ${b.name}`),
        line: tr(`Wechsel: ${b.name} kommt für ${surname(tired)}.`, `Substitution: ${b.name} replaces ${surname(tired)}.`),
        apply: (mm) => {
          if (mm.players.includes(tired) && usableBench(mm, team).includes(b) && canSubNow(mm, team)) substitute(mm, tired, b);
        },
      })),
    ],
  };
}

// Selbst wechseln im Liveticker (vom Nutzer gewünscht 2026-11-20): jederzeit über den Knopf „Wechseln“. Zwei Schritte – wer raus,
// wer rein –, jeweils mit Kraft und dem Rat des Co-Trainers; die Regeln stehen dabei. Gewechselt wird sofort, wie bei der Wechselfrage.
const pct = (p) => `${Math.round(Math.max(0, Math.min(1, p.stamina)) * 100)} %`;
export function canManualSub(tl) {
  return !!tl && tl.m.phase !== 'ended' && tl.m.phase !== 'shootout' && canSubNow(tl.m, tl.team) && usableBench(tl.m, tl.team).length > 0;
}
export function manualSubDecision(tl) {
  const { m, team } = tl;
  if (!canManualSub(tl)) return null;
  const outs = outAdvice(m, team).slice(0, 6);
  const cancel = { label: tr('Abbrechen', 'Cancel'), line: null };
  const d = {
    id: 'manual-sub-out',
    question: tr(`Wen rausnehmen? ${ruleLine(m, team)}`, `Who comes off? ${ruleLine(m, team)}`),
    options: [
      ...outs.map((a) => ({
        label: `${a.player.name} · ${pct(a.player)}${a.reasons.length ? ` · ${a.reasons.join(', ')}` : ''}`,
        line: null,
        apply: () => {
          tl.open = manualInDecision(tl, a.player);
        },
      })),
      cancel,
    ],
  };
  tl.open = d;
  return d;
}
function manualInDecision(tl, out) {
  const { m, team } = tl;
  const ins = benchAdvice(m, team, out).slice(0, 6);
  return {
    id: 'manual-sub-in',
    question: tr(`Wer kommt für ${out.name}?`, `Who replaces ${out.name}?`),
    options: [
      ...ins.map((a, i) => ({
        label: `${a.player.name}${i === 0 ? tr(' (Tipp)', ' (tip)') : ''} · ${pct(a.player)}${a.reasons.length ? ` · ${a.reasons.join(', ')}` : ''}`,
        line: tr(`Wechsel: ${a.player.name} kommt für ${surname(out)}.`, `Substitution: ${a.player.name} replaces ${surname(out)}.`),
        apply: (mm) => {
          if (mm.players.includes(out) && usableBench(mm, team).includes(a.player) && canSubNow(mm, team)) substitute(mm, out, a.player);
        },
      })),
      { label: tr('Zurück', 'Back'), line: null, apply: () => manualSubDecision(tl) },
    ],
  };
}

function finaleDecision(tl) {
  const d = diff(tl);
  const opt = (value, label, line, extra) => ({ label, line, apply: (m) => (setMentality(m, value), extra?.(m)) });
  // Restzeit in Minuten der Anzeige (90 → zehn, Halle 40 → vier).
  const left = Math.round((matchMinutes(tl.m) * 10) / 90);
  const [de, en] = { 4: ['vier', 'Four'], 10: ['zehn', 'Ten'] }[left] ?? [String(left), String(left)];
  return {
    id: 'finale',
    question: d > 0
      ? tr(`Noch ${de} Minuten, wir führen ${board(tl)}. Wie bringen wir das über die Zeit?`, `${en} minutes left, we lead ${board(tl)}. How do we see it out?`)
      : d < 0
        ? tr(`Noch ${de} Minuten, wir liegen ${board(tl)} hinten. Alles oder nichts?`, `${en} minutes left, we trail ${board(tl)}. All or nothing?`)
        : tr(`Noch ${de} Minuten, ${board(tl)}. Alles oder nichts?`, `${en} minutes left, ${board(tl)}. All or nothing?`),
    options: d > 0
      ? [
          opt('defensive', tr('Hinten dicht – Bus parken', 'Park the bus'), tr('Der Trainer zeigt nach hinten: „Alle zurück!"', 'The manager points backwards: "Everyone back!"')),
          opt(tl.m.mentality, tr('Weiter so – Konter fahren', 'Keep going – hit them on the break'), tr('Von der Seitenlinie: „Weiter so, auf Konter lauern!"', 'From the touchline: "Keep going, wait for the break!"'), call('wide')),
          ...(MOMENTS.clock ? [opt(tl.m.mentality, tr('Zeit von der Uhr nehmen – Ball halten', 'Run the clock down – keep the ball'), tr('Der Trainer drückt beide Hände nach unten: „Ruhig! Ball halten, Zeit runter!“', 'The manager pushes both palms down: "Easy! Keep it, run it down!"'), (m) => applySimple(m, tl.team, 'halten'))] : []),
          opt('offensive', tr('Den Deckel draufmachen – noch ein Tor!', 'Finish them off – one more goal!'), tr('Der Trainer will mehr: „Macht den Sack zu!"', 'The manager wants more: "Kill the game off!"')),
        ]
      : [
          opt('offensive', tr('Alles nach vorne!', 'Everyone forward!'), tr('Schlussoffensive! Sogar der Libero geht mit nach vorne.', 'All-out attack! Even the sweeper joins in.'), (m) => (call('press')(m), call('forward')(m))),
          opt(tl.m.mentality, tr('Geduld – die Chance kommt', 'Patience – the chance will come'), tr('Der Trainer bleibt ruhig auf der Bank sitzen.', 'The manager stays calmly on the bench.')),
          opt('defensive', tr(d === 0 ? 'Den Punkt sichern' : 'Nicht noch höher verlieren', d === 0 ? 'Settle for the point' : 'Avoid a heavier defeat'), tr('Der Trainer macht die Geste fürs Zurückziehen.', 'The manager signals to drop back.')),
        ],
  };
}

function redDecision(tl, p) {
  const own = p.team === tl.team;
  const opt = (value, label, line, extra) => ({ label, line, apply: (m) => (setMentality(m, value), extra?.(m)) });
  const keep = tl.m.mentality ?? 'normal';
  if (own) return {
    id: 'red-own',
    question: vary(tl, 'red-own', [
      tr(`Rot für ${surname(p)}! Wir sind nur noch zu zehnt, ${board(tl)}. Wie reagierst du?`, `Red for ${surname(p)}! We're down a man, ${board(tl)}. How do you react?`),
      tr(`${surname(p)} muss runter. Einer weniger bei ${board(tl)} – was jetzt?`, `${surname(p)} is sent off. One man short at ${board(tl)} – what now?`),
    ]),
    options: [
      opt('defensive', tr('Kompakt stehen', 'Stay compact'), tr('Der Trainer zieht die Reihen zusammen: „Eng stehen, jeder läuft einen Meter mehr!"', 'The manager pulls the lines together: "Stay tight, everyone runs an extra yard!"')),
      opt(keep, tr('Nichts ändern', 'No change'), tr('Der Trainer bleibt ruhig: „Weiter wie bisher, wir schaffen das auch zu zehnt."', 'The manager stays calm: "Carry on, we can do this with ten."')),
      opt('offensive', tr('Jetzt erst recht!', 'Now more than ever!'), tr('Von der Seitenlinie: „Jetzt erst recht! Zeigt es denen!"', 'From the touchline: "Now more than ever! Show them!"'), call('press')),
    ],
  };
  return {
    id: 'red-opp',
    question: vary(tl, 'red-opp', [
      tr(`Rot für ${surname(p)} beim Gegner! Überzahl bei ${board(tl)}. Was machst du daraus?`, `Red for ${surname(p)} on their side! We have an extra man at ${board(tl)}. What do you make of it?`),
      tr(`Die sind nur noch zu zehnt, ${board(tl)}. Deine Ansage?`, `They're down to ten, ${board(tl)}. Your call?`),
    ]),
    options: [
      opt('offensive', tr('Druck machen!', 'Turn up the pressure!'), tr('Der Trainer winkt alle nach vorne: „Jetzt laufen die sich tot!"', 'The manager waves everyone forward: "Now run them into the ground!"'), call('forward')),
      opt(keep, tr('Ball laufen lassen', 'Let the ball do the work'), tr('Von der Seitenlinie: „Geduld! Ball laufen lassen, die müssen mehr rennen."', 'From the touchline: "Patience! Pass it around, they have to run more."')),
      opt(keep, tr('Über die Flügel', 'Use the wings'), tr('Von der Seitenlinie: „Breit machen, über außen!"', 'From the touchline: "Spread out, go wide!"'), call('wide')),
    ],
  };
}

// Lagekarte des Co-Trainers (coachfeed.js) als Ticker-Frage.
function cardDecision(tl, card) {
  tl.lastCard = card;
  return {
    id: `card:${card.type}`,
    question: `${card.title}. ${card.text}`,
    options: [
      ...card.options.map((o, i) => ({ label: o.label, line: tr(`Von der Seitenlinie: „${o.label}!“`, `From the touchline: “${o.label}!”`), apply: (m) => answerCard(m, tl.team, i) })),
      { label: tr('Nichts ändern', 'No change'), line: tr('Der Trainer schaut sich das noch an.', 'The manager keeps watching.'), apply: (m) => answerCard(m, tl.team, null) },
    ],
  };
}

// createMatch setzt m.mentality auf true (Schalter), erst eine Ansage macht daraus eine Ausrichtung.
export const mentalityLabel = (m) => MENTALITIES[m.mentality] ?? MENTALITIES.normal;
