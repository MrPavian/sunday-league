// Ausgänge für Entscheidungen: Jede Antwort würfelt aus mehreren möglichen
// Folgen – vom Happy End bis zum Knall. Gewichte dürfen vom Kontext abhängen
// (Stimmung, Eigenschaften, Kadergröße); `if` schließt einen Ausgang ganz aus.
import { rememberNewClub } from './memory.js';
import { hasTrait } from '../data/traits.js';
import { statusFor } from './spielbericht.js';
import { humanClub, joinSquad, MIN_SQUAD, playerOf, releasePlayer } from './career.js';
import { noteDeparture } from './transfers.js';
import { noteTransfer } from './rivals.js';
import { book } from './finances.js';
import { contractOf, isPro, transferFee } from './contracts.js';
import { tr } from '../core/i18n.js';

// outcome([{ w, if, run }]) → effect(c, ctx, rng) für eine Event-Option.
// Gewicht eines Ausgangs, 0 heißt: kommt gerade nicht vor.
export const weightOf = (o, c, ctx) => (o.if && !o.if(c, ctx) ? 0 : Math.max(0, typeof o.w === 'function' ? o.w(c, ctx) : o.w ?? 1));
export function outcome(list) {
  const run = (c, ctx, rng) => {
    const entries = list.map((o) => ({ o, w: weightOf(o, c, ctx) })).filter((e) => e.w > 0);
    if (!entries.length) return list[list.length - 1].run(c, ctx, rng);
    let r = rng.next() * entries.reduce((s, e) => s + e.w, 0);
    const hit = entries.find((e) => (r -= e.w) < 0) ?? entries[entries.length - 1];
    return hit.o.run(c, ctx, rng);
  };
  run.odds = list; // für das Beraterteam (experts.js)
  return run;
}

export const first = (c, idx) => playerOf(c, idx).name.split(' ')[0];
export const canLose = (c, n = 1) => humanClub(c).squad.length - n >= MIN_SQUAD;
export const trait = (c, idx, t) => hasTrait(playerOf(c, idx), t);
export const inSquad = (c, idx) => humanClub(c).squad.includes(idx);

// Spieler geht (oder fliegt). Klappt nur, wenn danach noch genug Leute da sind.
export function leaveTeam(c, idx) {
  return inSquad(c, idx) && canLose(c) && releasePlayer(c, idx);
}

// Der Albtraum: Er wechselt ausgerechnet zum Derby-Rivalen.
export function joinRival(c, idx, rivalId) {
  const rival = c.clubs.find((x) => x.id === rivalId);
  // Profiligen: Wer unter Vertrag steht, geht nur gegen Ablöse (contracts.js) – sonst wäre das Abwerben ein Gratiswechsel.
  const fee = isPro(c) && contractOf(c, idx) ? transferFee(c, idx, c.level) : 0;
  if (!rival || !leaveTeam(c, idx)) return false;
  if (fee) book(c, tr(`Ablöse von ${rival.name}`, `Transfer fee from ${rival.name}`), fee);
  rival.squad.push(idx);
  rememberNewClub(c, idx, rivalId);
  c.players[idx] = { apps: 0, goals: 0, assists: 0, gradeSum: 0, graded: 0, injuryWeeks: 0 };
  noteDeparture(c, idx, rival); // Transfermarkt: Meldung im Kreisblatt und im Dorf (transfers.js)
  noteTransfer(c, idx, rivalId); // Rivalitäten (rivals.js)
  return true;
}

export const sitOut = (c, idx, status = 'no') => {
  if (c.week?.availability[idx] !== undefined) c.week.availability[idx] = statusFor(c, status); // Stufe ≥ 4: 'late' → 'no'
};

export { joinSquad };
