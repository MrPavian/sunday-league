// Folgen über Jahre (PM-09, ROADMAP 90 b): Eine Entscheidung am Schreibtisch kommt Saisons später zurück und sagt dazu, woher sie kommt.
// Die Ketten selbst stehen in deskchains.js, jede Station ist ein Anliegen wie in deskmatters.js. Die Geschichten über Wochen
// (deskstories.js) und die Lebenswege (afterwards.js) behalten ihre eigenen Listen, darum geht in alten Ständen nichts verloren.
//  - Ursache vor Würfel: cause sagt, ob eine Kette gerade beginnen darf. Wer vorkommt, steht beim Beginn fest (cast).
//  - turn entscheidet, wenn es so weit ist: welche Station passt jetzt? null = noch warten, höchstens CHAINS.wait Saisons (dann late).
//  - over: Satz, wenn sich die Sache von selbst erledigt hat. Wer gestorben ist (farewell.js), beendet jede Kette.
//  - Höchstens eine Station je Woche, zusammen mit den Geschichten; alles andere rückt eine Woche weiter (desk.js roll).
//  - Neuer Verein: Ketten des Vereins enden still, was an deiner Person hängt (mine), geht mit (clubchange.js).
// Zustand: c.due = [{ id, s, r, ctx, from: [Saison, Antwort, gut?, Anliegen] }], s und r = frühestens in dieser Saison, ab dieser Woche.
// Schalter: DESK.chains, braucht das Vereinsgedächtnis (ANNALS.on). Alle Zahlen sind Spielwerte.
import { ANNALS } from './annals.js';
import { personId } from './cabinet.js';
import { desk, deskOn } from './desk.js';
import { MATTERS, rest } from './deskmatters.js';
import { lost } from './farewell.js';
import { tr } from '../core/i18n.js';

export const CHAINS = {
  start: 1.5, // so viele beginnen je Saison etwa
  open: 5, // so viele reifen höchstens gleichzeitig
  rest: 6, // so viele Saisons ruht eine Kette nach ihrem Ende
  wait: 2, // so viele Saisons wartet eine Station auf ihren Anlass
};
export const chainsOn = (c) => deskOn(c, 'chains') && ANNALS.on;
export const isChain = (id) => MATTERS[id]?.part === 'chains';
const open = (c) => (c.due ?? []).filter((e) => MATTERS[e.id]);
export const openChains = (c) => (chainsOn(c) ? open(c).map((e) => MATTERS[e.id].tale) : []);

// Die nächste Station in so vielen Saisons (auch halben). Die ersten und die letzten Wochen einer Saison bleiben frei.
export function after(c, id, seasons, ctx) {
  const n = Math.max(6, c.fixtures?.length ?? 10);
  const at = Math.min(c.round ?? 0, n - 1) + seasons * n;
  (c.due ??= []).push({ id, s: c.season + Math.floor(at / n), r: Math.max(1, Math.min(n - 3, Math.round(at % n))), ctx });
}
// Die Station, die jetzt wirklich passt (turn darf auf eine andere zeigen), oder null: noch warten.
function station(c, id, ctx, late) {
  const next = MATTERS[id].turn ? MATTERS[id].turn(c, ctx, late) : id;
  return !next || next === id ? next : station(c, next, ctx, late);
}
// Was diese Woche auf den Tisch kommt: { id, ctx, past } oder null.
export function nextChain(c, rng, say) {
  if (!chainsOn(c)) return null;
  const drop = (e) => c.due.splice(c.due.indexOf(e), 1);
  for (const e of open(c).sort((a, b) => a.s - b.s || a.r - b.r)) {
    if (c.season < e.s || (c.season === e.s && c.round < e.r)) continue;
    const m = MATTERS[e.id];
    const over = lost(c).some((d) => d.name === e.ctx.name) ? tr(`${e.ctx.name} ist nicht mehr da. „${m.tale}“ endet hier, und alle reden leiser.`, `${e.ctx.name} is no longer with us. "${m.tale}" ends here, and everyone speaks more quietly.`) : m.over?.(c, e.ctx);
    if (over) {
      drop(e);
      settled(c, m.tale);
      say(over);
      continue;
    }
    const late = c.season > e.s + CHAINS.wait || (c.season === e.s + CHAINS.wait && c.round >= e.r);
    const id = station(c, e.id, e.ctx, late);
    if (!id) continue;
    drop(e);
    return { id, ctx: e.ctx, past: e.from };
  }
  if (open(c).length >= CHAINS.open || !rng.chance(CHAINS.start / Math.max(6, c.fixtures?.length ?? 10))) return null;
  const level = c.level ?? 1;
  const pool = Object.entries(MATTERS).filter(([id, m]) => isChain(id) && !m.step && level >= (m.from ?? 1) && level <= (m.to ?? 12)
    && (c.season * 100) >= (desk(c).seen[id] ?? 0) && !open(c).some((e) => MATTERS[e.id].tale === m.tale) && (!m.cause || m.cause(c)));
  if (!pool.length) return null;
  const [id, m] = rng.pick(pool);
  const ctx = { ...m.needs(c, rng), s0: c.season };
  settled(c, m.tale); // ab dem ersten Tag, damit ein Vereinswechsel sie nicht gleich wieder beginnt
  return { id, ctx: { who: personId(c), ...ctx } };
}
const settled = (c, tale) => rest(c, Object.keys(MATTERS).find((id) => MATTERS[id].tale === tale && !MATTERS[id].step), CHAINS.rest);
// Nach einer Antwort (oder dem Liegenlassen): Die nächste Station weiß, woher sie kommt. Kommt keine mehr, ruht die Kette.
export function linked(c, it, good) {
  if (!isChain(it.id)) return;
  const { tale } = MATTERS[it.id];
  const next = open(c).filter((e) => MATTERS[e.id].tale === tale);
  for (const e of next) e.from = [c.season, it.choice ?? -1, good, it.id];
  if (!next.length) settled(c, tale);
}
// Vereinswechsel (clubchange.js): was an deiner Person hängt.
export const ownDue = (c) => open(c).filter((e) => MATTERS[e.id].mine);
