// Gespräch mit dem eingestellten Trainer (ROADMAP 84 c): einmal je Woche, kostet einen Abend (desk.js). Themen: Lage der Mannschaft,
// Wunschspieler (versprechen oder ehrlich absagen), Vertrag, öffentliche Rückendeckung, Klartext. Mit dem Schreibtisch hat jeder Trainer
// einen Vertrag auf Zeit; läuft er aus, geht er. Alle Zahlen sind Spielwerte.
//
// Zustand: c.hired.until (letzte Saison des Vertrags), .wish { pos, had, by }, .backed { left, pts };
//          c.desk.coach = { season, round, topic, ask, lines: [{ who: 'you' | 'coach', t }] }
import { tr } from '../core/i18n.js';
import { goalName } from './board.js';
import { humanClub, playerOf, seasonOver, table } from './career.js';
import { desk, deskOn, deskRng, effects, eveningsLeft, marks, spendEvening } from './desk.js';
import { backing, happy } from './deskmatters.js';
import { adjustMood, moodLabel } from './events.js';
import { releaseHired } from './president.js';
import { lastPoints } from './pressure.js';
import { chronicle } from './sagas.js';
import { word } from './standing.js';

export const COACH_TALK = {
  report: 2, // Zufriedenheit, wenn man sich für die Lage interessiert
  wish: { yes: 6, no: -3, kept: 12, broken: -14, weeks: 7 },
  raise: { base: 0.05, unhappy: 0.1, success: 0.08, longer: 0.04 }, // Aufschlag beim Verlängern
  refuse: 30, // darunter verlängert er nicht
  extend: 8,
  back: { happy: 14, mood: 0.02, games: 3, bad: 1, good: 6, hit: -6, gain: 3 },
  push: { happy: -9, mood: 0.05, fail: -0.03, chance: 0.55 },
  warn: 6, // so viele Spieltage vor dem Ende erinnert er an den Vertrag
};
const NEED = { gk: 1, def: 4, mid: 4, fwd: 2 }; // so viele Leute je Mannschaftsteil zählen für die Schwachstelle
const POS_NAME = { gk: tr('einen Torwart', 'a goalkeeper'), def: tr('einen Verteidiger', 'a defender'), mid: tr('einen Mittelfeldspieler', 'a midfielder'), fwd: tr('einen Stürmer', 'a striker') };
export const posName = (pos) => POS_NAME[pos];

// Schwächster Mannschaftsteil: Mittel der Besten, fehlende Leute zählen als sehr schwach.
export function weakSpot(c) {
  const squad = humanClub(c).squad.map((i) => playerOf(c, i));
  const small = squad.length < 12 ? 0.5 : 1; // kleine Plätze: halbe Besetzung
  return Object.entries(NEED)
    .map(([pos, k]) => {
      const n = Math.max(1, Math.round(k * small));
      const r = squad.filter((p) => p.position === pos).map((p) => p.rating).sort((a, b) => b - a).slice(0, n);
      while (r.length < n) r.push(20);
      return { pos, v: r.reduce((s, x) => s + x, 0) / n };
    })
    .sort((a, b) => a.v - b.v)[0].pos;
}

export const contractEnd = (c) => c.hired?.until ?? (c.hired ? Math.max(c.hired.since + 1, c.season ?? 1) : null);
export const lastYear = (c) => !!c.hired && contractEnd(c) <= (c.season ?? 1);
// Was er für eine Verlängerung haben will.
export function demand(c, years) {
  const R = COACH_TALK.raise;
  const pos = table(c).findIndex((r) => r.club.human) + 1;
  const good = c.round >= 4 && c.goal?.season === c.season && pos <= c.goal.target;
  const k = 1 + R.base + (c.hired.happy < 50 ? R.unhappy : 0) + (good ? R.success : 0) + (years > 1 ? R.longer : 0);
  return Math.max(c.hired.salary + 1, Math.round(c.hired.salary * k));
}

const today = (c) => (c.desk?.coach?.season === c.season && c.desk.coach.round === c.round ? c.desk.coach : null);
export const coachTalk = today;
export const canTalk = (c) => deskOn(c, 'talk') && !!c.hired && !today(c) && eveningsLeft(c) > 0 && !seasonOver(c);

export const TOPICS = {
  lage: { label: tr('„Wie steht es um die Mannschaft?“', '"How is the team doing?"'), note: tr('Er erzählt, wo es klemmt', 'He tells you where it hurts') },
  wunsch: { label: tr('„Wen brauchst du noch?“', '"Who else do you need?"'), note: tr('Ein Wunsch, den man erfüllen kann oder nicht', 'A wish you can grant or not'), if: (c) => !c.hired.wish },
  vertrag: { label: tr('„Reden wir über deinen Vertrag.“', '"Let us talk about your contract."'), note: tr('Verlängern, solange er noch will', 'Extend while he still wants to'), if: (c) => contractEnd(c) - c.season <= 1 },
  ruecken: { label: tr('„Ich stelle mich öffentlich hinter dich.“', '"I will back you in public."'), note: tr('Freut ihn. Bleiben die Punkte aus, fällt es auf dich zurück', 'He will like it. If the points do not come, it falls back on you'), if: (c) => !c.hired.backed },
  klartext: { label: tr('„So geht es nicht weiter.“', '"It cannot go on like this."'), note: tr('Kann die Mannschaft wecken oder die Tür zuschlagen', 'May wake up the team or slam the door') },
};
export const topicsFor = (c) => Object.keys(TOPICS).filter((id) => !TOPICS[id].if || TOPICS[id].if(c));

function report(c) {
  const pos = table(c).findIndex((r) => r.club.human) + 1;
  const g = c.goal?.season === c.season ? c.goal : null;
  const hurt = humanClub(c).squad.filter((i) => c.players[i]?.injuryWeeks > 0).length;
  const lines = [
    !g || c.round < 2 ? tr('Für ein Urteil ist es noch zu früh.', 'It is too early to judge.') : pos <= g.target ? tr(`Platz ${pos}, wir liegen im Plan („${goalName(c, g.type)}“).`, `Place ${pos}, we are on track ("${goalName(c, g.type)}").`) : tr(`Platz ${pos}. Für „${goalName(c, g.type)}“ reicht das nicht.`, `Place ${pos}. That is not enough for "${goalName(c, g.type)}".`),
    tr(`Die Stimmung ist ${moodLabel(c.mood ?? 0)}.`, `Morale is ${moodLabel(c.mood ?? 0)}.`),
    hurt ? tr(`${hurt} ${hurt === 1 ? 'Mann ist' : 'Leute sind'} verletzt.`, `${hurt} ${hurt === 1 ? 'man is' : 'men are'} injured.`) : tr('Verletzt ist zum Glück keiner.', 'Nobody is injured, luckily.'),
    tr(`Wenn ich mir etwas wünschen dürfte: ${POS_NAME[weakSpot(c)]}.`, `If I could have one thing: ${POS_NAME[weakSpot(c)]}.`),
  ];
  return lines.join(' ');
}

export function talkCoach(c, topic) {
  if (!canTalk(c) || !topicsFor(c).includes(topic)) return null;
  const h = c.hired;
  const rng = deskRng(c, 211);
  const was = marks(c);
  const t = (desk(c).coach = { season: c.season, round: c.round, topic, ask: null, lines: [{ who: 'you', t: TOPICS[topic].label.replace(/[„“"]/g, '') }] });
  spendEvening(c);
  const answer = (text) => t.lines.push({ who: 'coach', t: text });
  if (topic === 'lage') {
    happy(c, COACH_TALK.report);
    answer(report(c));
  } else if (topic === 'wunsch') {
    t.pos = weakSpot(c);
    t.ask = 'wunsch';
    answer(tr(`Ganz ehrlich? Ich brauche ${POS_NAME[t.pos]}. Lieber heute als morgen.`, `Honestly? I need ${POS_NAME[t.pos]}. Today rather than tomorrow.`));
  } else if (topic === 'vertrag') {
    if (h.happy < COACH_TALK.refuse) answer(tr('Im Moment? Nein. Erst muss sich hier etwas ändern.', 'Right now? No. Something has to change here first.'));
    else {
      t.ask = 'vertrag';
      answer(tr('Ich bin gern hier. Aber umsonst mache ich es nicht.', 'I like it here. But I am not doing it for free.'));
    }
  } else if (topic === 'ruecken') {
    const B = COACH_TALK.back;
    happy(c, B.happy);
    adjustMood(c, B.mood);
    h.backed = { left: B.games, pts: 0 };
    answer(tr('Das vergesse ich dir nicht. Jetzt müssen wir nur noch gewinnen.', 'I will not forget that. Now all we have to do is win.'));
  } else {
    const P = COACH_TALK.push;
    happy(c, P.happy);
    const hit = rng.chance(P.chance);
    adjustMood(c, hit ? P.mood : P.fail);
    answer(hit ? tr('Autsch. Aber du hast recht. Morgen wird anders trainiert.', 'Ouch. But you are right. Training will be different tomorrow.') : tr('Dann stell du doch auf! (Die Tür fällt ins Schloss.)', 'Then you pick the team! (The door slams.)'));
  }
  t.effects = effects(c, was);
  return t;
}

// Antwort auf eine offene Frage: Wunsch versprechen (yes/no) oder Vertrag (1, 2 Jahre oder no).
export function answerCoach(c, value) {
  const t = today(c);
  const h = c.hired;
  if (!t?.ask || !h) return null;
  const was = marks(c);
  const say = (you, coach) => t.lines.push({ who: 'you', t: you }, { who: 'coach', t: coach });
  const W = COACH_TALK.wish;
  if (t.ask === 'wunsch') {
    if (value === 'yes') {
      h.wish = { pos: t.pos, had: [...humanClub(c).squad], season: c.season, by: c.round + W.weeks };
      happy(c, W.yes);
      say(tr('Den bekommst du.', 'You will get one.'), tr(`Bis zum ${Math.min(c.fixtures.length, h.wish.by)}. Spieltag? Ich schreibe es mir auf.`, `By matchday ${Math.min(c.fixtures.length, h.wish.by)}? I am writing that down.`));
    } else {
      happy(c, W.no);
      say(tr('Das ist zurzeit nicht drin.', 'That is not possible at the moment.'), tr('Danke für die ehrliche Antwort.', 'Thanks for being honest.'));
    }
  } else if (value === 'no') say(tr('Ich denke darüber nach.', 'I will think about it.'), tr('Denk nicht zu lange.', 'Do not think too long.'));
  else {
    const years = Number(value) === 2 ? 2 : 1;
    h.salary = demand(c, years);
    h.until = contractEnd(c) + years;
    happy(c, COACH_TALK.extend);
    say(tr(`Dann machen wir das: ${years === 1 ? 'ein Jahr' : 'zwei Jahre'} mehr.`, `Then let us do it: ${years === 1 ? 'one more year' : 'two more years'}.`), tr('Hand drauf.', 'Shake on it.'));
    chronicle(c, tr(`${h.name} verlängert als Trainer.`, `${h.name} extends as manager.`), 'trainer_vertrag', { [`h${h.id}`]: h.name });
  }
  t.ask = null;
  t.effects = effects(c, was);
  return t;
}

const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 09:35' });

export function startWeek(c) {
  const h = c.hired;
  if (!deskOn(c, 'talk') || !h) return;
  h.until ??= contractEnd(c);
  if (lastYear(c) && c.fixtures.length - c.round === COACH_TALK.warn) say(c, tr(`${h.name}: „Mein Vertrag läuft im Sommer aus. Reden wir?“`, `${h.name}: "My contract is up in the summer. Shall we talk?"`));
}

export function finishRound(c) {
  const h = c.hired;
  if (!deskOn(c, 'talk') || !h) return;
  const W = COACH_TALK.wish;
  if (h.wish) {
    const came = humanClub(c).squad.find((i) => !h.wish.had.includes(i) && playerOf(c, i).position === h.wish.pos);
    if (came != null) {
      happy(c, W.kept);
      word(c, true);
      say(c, tr(`${h.name}: „${playerOf(c, came).name} ist genau der, den ich gebraucht habe. Danke, Präsident.“`, `${h.name}: "${playerOf(c, came).name} is exactly who I needed. Thank you, president."`));
      h.wish = null;
    } else if (c.round >= h.wish.by || seasonOver(c)) {
      happy(c, W.broken);
      word(c, false);
      say(c, tr(`${h.name}: „Du hattest mir ${POS_NAME[h.wish.pos]} versprochen.“`, `${h.name}: "You promised me ${POS_NAME[h.wish.pos]}."`));
      h.wish = null;
    }
  }
  const pts = h.backed ? lastPoints(c) : null;
  if (pts != null) {
    const B = COACH_TALK.back;
    h.backed.pts += pts;
    if (--h.backed.left <= 0) {
      if (h.backed.pts <= B.bad) {
        backing(c, B.hit);
        say(c, tr('Im Vereinsheim heißt es: „Und zu dem hat sich der Präsident auch noch bekannt.“', 'In the clubhouse they say: "And the president even stood up for him."'));
      } else if (h.backed.pts >= B.good) {
        backing(c, B.gain);
        say(c, tr('Im Vereinsheim heißt es: „Gut, dass der Präsident die Nerven behalten hat.“', 'In the clubhouse they say: "Good thing the president kept his nerve."'));
      }
      h.backed = null;
    }
  }
}

// Vertrag ausgelaufen: Der Trainer geht im Sommer.
export function nextSeason(c) {
  const h = c.hired;
  if (!deskOn(c, 'talk') || !h) return;
  h.wish = null;
  h.backed = null;
  if ((h.until ?? contractEnd(c)) >= c.season) return;
  releaseHired(c, 'expired');
  chronicle(c, tr(`Der Vertrag von ${h.name} als Trainer läuft aus.`, `${h.name}'s contract as manager runs out.`), 'trainer_weg', { [`h${h.id}`]: h.name });
  say(c, tr(`Der Vertrag von ${h.name} ist ausgelaufen. Die Trainerstelle ist frei.`, `${h.name}'s contract has run out. The manager post is vacant.`));
}
