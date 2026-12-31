// Trainingsbeteiligung (ROADMAP „kleine Reste“, 11.10): Wer kommt unter der Woche wirklich? Gilt mit dem Schalter TURNOUT, bis zur Regionalliga;
// Profis (chat.js fulltime) sind immer da. Wer oft kommt, entwickelt sich schneller, wer fehlt, langsamer – gemessen am Schnitt der
// Mannschaft, damit der Zuwachs insgesamt gleich bleibt. Einmal je Woche kann der Trainer mit einem reden.
//
// Keine Zahl zur Beteiligung im Amateurfußball gefunden (gesucht 2026-12-31). HERGELEITET: dieselben Gründe wie bei den Absagen fürs Spiel
// (Beruf, Stimmung, Ärger, chat.js absenceChance × events.js absenceFactor), unter der Woche more-mal so oft (Spielwert), höchstens most.
// Spielwerte: grow und span (Wirkung auf die Entwicklung), least (ab so vielen Einheiten), talk (Gespräch).
import { createRng } from '../core/rng.js';
import { tr } from '../core/i18n.js';
import { absenceChance, fulltime } from './chat.js';
import { humanClub, playerOf } from './career.js';
import { absenceFactor } from './events.js';
import { isCoach, isPresident } from './personal.js';
import { plan } from './teamtraining.js';

export const TURNOUT = { on: false, more: 2, most: 0.85, grow: 0.5, span: [0.8, 1.2], least: 6, talk: { weeks: 4, less: 0.5, sulk: 0.25 } };

const rngFor = (c, idx, salt) => createRng((Math.imul(c.seed + idx * 7919, 263) + c.season * 577 + c.round * 131 + salt) >>> 0);
export const applies = (c) => TURNOUT.on && !fulltime(c);

// Wie wahrscheinlich fehlt er bei einer Einheit?
export function missChance(c, idx) {
  const eased = c.players[idx]?.trainTalk > 0 ? TURNOUT.talk.less : 1;
  return Math.min(TURNOUT.most, absenceChance(playerOf(c, idx).profession) * TURNOUT.more * absenceFactor(c, idx) * eased);
}

// Vor dem Spieltag: Wer war diese Woche da? Eigener Zufallsstrom je Spieler; Verletzte und Verreiste zählen nicht mit.
export function startWeek(c) {
  if (!applies(c)) return void delete c.turnout;
  const at = `${c.season}:${c.round}`;
  if (c.turnout?.at === at) return;
  const { days } = plan(c);
  let came = 0, of = 0;
  for (const idx of humanClub(c).squad) {
    const rec = c.players[idx];
    if (isCoach(c, idx) || rec.injuryWeeks > 0 || rec.awayWeeks > 0) continue;
    const rng = rngFor(c, idx, 71), miss = missChance(c, idx), t = (rec.train ??= { came: 0, of: 0 });
    let there = 0;
    for (let d = 0; d < days; d++) if (!rng.chance(miss)) there++;
    (t.came += there), (t.of += days), (came += there), of++;
    if (rec.trainTalk > 0) rec.trainTalk--;
  }
  c.turnout = { at, came: Math.round(came / days), of };
}

export const shareOf = (c, idx) => { const t = c.players[idx]?.train; return t?.of ? t.came / t.of : null; };
// Alle mit Zahlen, die Fleißigsten zuerst; wer erst wenige Einheiten hatte, steht in der Mitte (als wäre er bei einer da gewesen und hätte eine gefehlt).
const rank = (r) => (r.came + 1) / (r.of + 2);
export const ranking = (c) =>
  humanClub(c).squad.map((idx) => ({ idx, share: shareOf(c, idx), ...c.players[idx].train })).filter((r) => r.share != null).sort((a, b) => rank(b) - rank(a) || a.idx - b.idx);

// Faktor auf seinen Saisonzuwachs (career.js developPlayers), im Mittel der Mannschaft 1.
export function turnoutGrowth(c, idx) {
  const t = c.players[idx]?.train;
  if (!applies(c) || !(t?.of >= TURNOUT.least)) return 1;
  const all = ranking(c).filter((r) => r.of >= TURNOUT.least), mean = all.reduce((s, r) => s + r.share, 0) / all.length;
  return mean > 0 ? Math.max(TURNOUT.span[0], Math.min(TURNOUT.span[1], 1 + TURNOUT.grow * (t.came / t.of / mean - 1))) : 1;
}

// Gespräch unter vier Augen, einmal je Woche: Meist kommt er danach öfter, manche sind beleidigt (und sagen dann auch sonntags eher ab).
export const canTalk = (c, idx) => applies(c) && !!c.week && !!c.turnout && c.turnout.talked == null && !isPresident(c) && !(c.players[idx]?.trainTalk > 0);
export function talkTo(c, idx) {
  if (!canTalk(c, idx) || !humanClub(c).squad.includes(idx)) return null;
  const rec = c.players[idx], name = playerOf(c, idx).name.split(' ')[0], sulks = rngFor(c, idx, 72).chance(TURNOUT.talk.sulk);
  if (sulks) rec.grumpy = Math.max(rec.grumpy ?? 0, 2);
  else rec.trainTalk = TURNOUT.talk.weeks;
  c.turnout.talked = idx;
  return (c.turnout.reply = sulks
    ? tr(`${name} ist beleidigt: „Ich mach das hier in meiner Freizeit.“`, `${name} takes offence: "I do this in my spare time."`)
    : tr(`${name} nickt: „Hast recht. Ich komm wieder öfter.“`, `${name} nods: "Fair enough. I'll be there more often."`));
}

// Neue Saison (nach developPlayers): Die Zählung beginnt von vorn.
export function nextSeason(c) {
  for (const rec of Object.values(c.players)) if (rec.train) (delete rec.train, delete rec.trainTalk);
  delete c.turnout;
}
