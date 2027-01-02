// Das Präsidium mit Gesichtern (PM-07, ROADMAP 90 b): Vize, Kasse und Jugendleitung haben einen Wunsch für den Verein und eine Art, damit
// umzugehen. Geht sie ein Anliegen auf dem Schreibtisch etwas an, sagen sie vorher, was sie davon halten. Überstimmen kostet kein Geld und
// keinen Abend, aber Treue. Wer zu oft überstimmt wird, legt das Amt nieder; wer dir vertraut, nimmt dir einmal im Monat ein Anliegen ab,
// auf Wunsch oder wenn es liegen bleibt, und zwar so, wie er es für richtig hält. Was eine Antwort im Schnitt bewirkt, steht in deskviews.js (scripts/haltungen.mjs).
// Schalter: DESK.cabinet. Alle Zahlen sind Spielwerte.
//
// Zustand: c.assembly.offices.<vize|kasse|jugend> = { kind, name, since, until, who: 'o7', age, wants, manner, loyal, last, warned, helped }
//   last = [Titel des Anliegens, 1 gefolgt | -1 überstimmt], helped = Woche der letzten Hilfe. c.assembly.gone = wer im Streit ging.
import { tr } from '../core/i18n.js';
import { createRng } from '../core/rng.js';
import { HAIR_COLORS, SKIN_TONES } from '../data/names.js';
import { hairIndex, skinIndex } from '../data/origins.js';
import { assembly, OFFICES, officeIds, officeOf } from './assembly.js';
import { deskOn, nowOf, optionsOf, settle } from './desk.js';
import { backing, MATTERS } from './deskmatters.js';
import { VIEWS } from './deskviews.js';
import { playerOf } from './career.js';
import { annal } from './sagas.js';

export const CABINET = {
  start: 55, // Treue beim Amtsantritt
  calm: 0.02, // jede Woche geht so viel Abstand zur Mitte verloren: Streit verraucht, Dank auch
  speaks: 3, // so weit müssen die Antworten auseinanderliegen, damit jemand etwas sagt (halbe Schritte, deskviews.js)
  heard: 4, // gefolgt
  warn: 32, // darunter wird gemurrt …
  leave: 25, // … und darunter geht jemand
  quit: -3, // Rückhalt, wenn jemand im Streit geht
  friend: 75, // ab hier nimmt jemand dir etwas ab …
  rest: 4, // … und danach so viele Wochen nichts
  oldest: 72, // danach tritt niemand mehr an
  gone: 4, // so viele Namen bleiben in Erinnerung
};
export const WANTS = {
  jugend: { dim: 'J', name: tr('die Jugend fördern', 'to put youth first') },
  geld: { dim: 'G', name: tr('das Geld zusammenhalten', 'to keep the money together') },
  erfolg: { dim: 'E', name: tr('Erfolg sehen', 'to see success') },
  gemeinschaft: { dim: 'W', name: tr('dass alle zusammenhalten', 'everyone to stick together') },
  tradition: { dim: 'T', name: tr('dass der Verein sich treu bleibt', 'the club to stay true to itself') },
};
// hurt: was Überstimmen kostet
export const MANNERS = {
  still: { hurt: 4, name: tr('still', 'quiet') },
  direkt: { hurt: 4, name: tr('direkt', 'blunt') },
  beleidigt: { hurt: 7, name: tr('schnell beleidigt', 'easily offended') },
  diplomatisch: { hurt: 2, name: tr('diplomatisch', 'diplomatic') },
};
// Wofür ein Amt steht, zusätzlich zum eigenen Wunsch.
const DUTY = { vize: { T: 0.7, W: 0.5 }, kasse: { G: 1 }, jugend: { J: 1 } };
const WHY = {
  G: [tr('schont die Kasse', 'easy on the till'), tr('zu teuer', 'too expensive')],
  J: [tr('gut für die Kinder', 'good for the kids'), tr('die Kinder kommen zu kurz', 'the kids lose out')],
  E: [tr('hilft der Mannschaft', 'helps the team'), tr('schadet der Mannschaft', 'hurts the team')],
  W: [tr('das hält alle zusammen', 'keeps everyone together'), tr('das gibt böses Blut', 'causes bad blood')],
  T: [tr('so gehört sich das', 'the proper way'), tr('das verzeihen die Mitglieder nicht', 'the members will not forgive that')],
};
const LESS = [tr('das kleinere Übel', 'the lesser evil'), tr('da wäre mehr drin', 'could do better')];
const MUTE = [tr('nickt', 'nods'), tr('schaut zu Boden', 'looks at the floor')];

export const cabinetOn = (c) => deskOn(c, 'cabinet') && deskOn(c, 'assembly');
// Wunsch und Art hängen fest am Namen: Wer schon vor dieser Regel im Amt war, bekommt sie beim ersten Blick.
const nameRng = (c, name) => createRng([...name].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, c.seed ?? 0));
export function nature(c, name) {
  const rng = nameRng(c, name);
  return { wants: rng.pick(Object.keys(WANTS)), manner: rng.pick(Object.keys(MANNERS)) };
}
// Gesicht zum Namen, wie bei den Trainern (president.js); die Haare werden mit dem Amt grauer.
export function lookOf(c, o) {
  if (o.idx != null && playerOf(c, o.idx)?.look) return playerOf(c, o.idx).look; // kennt man vom Platz (known.js)
  const rng = nameRng(c, `${o.name}!`);
  const age = (o.age ?? 50) + Math.max(0, c.season - (o.since ?? c.season));
  return { skin: SKIN_TONES[skinIndex(rng, o.origin ?? 'de')], bald: rng.chance(0.25), beard: rng.chance(0.3), hair: HAIR_COLORS[hairIndex(rng, o.origin ?? 'de', age)] };
}
export const personId = (c) => `o${(c.faces = (c.faces ?? 0) + 1)}`;
export function memberOf(c, id) {
  const o = cabinetOn(c) ? officeOf(c, id) : null;
  if (o && !o.wants) Object.assign(o, nature(c, o.name), { who: personId(c), loyal: CABINET.start });
  return o;
}
export const cabinet = (c) => officeIds(c).map((id) => ({ id, o: memberOf(c, id) })).filter((m) => m.o);
export const firstName = (o) => o.name.split(' ')[0];
export const loyalWord = (v) => (v >= CABINET.friend ? tr('eng', 'close') : v >= 60 ? tr('gut', 'good') : v >= 42 ? tr('abwartend', 'reserved') : v >= CABINET.warn ? tr('verstimmt', 'sour') : tr('kurz vor dem Absprung', 'about to walk out'));

// --- Haltung ----------------------------------------------------------------------------------------------------------
const parse = (s) => Object.fromEntries(s.split(' ').filter(Boolean).map((x) => [x[0], Number(x.slice(1))]));
export function weightsOf(id, wants) {
  const w = { ...DUTY[id] };
  const { dim } = WANTS[wants];
  w[dim] = (w[dim] ?? 0) + 1;
  return w;
}
// Was jemand mit diesem Amt und Wunsch zu den Antworten eines Anliegens sagt: je Antwort { s: 1 dafür | -1 dagegen | 0, why }, oder null,
// wenn es ihn nichts angeht.
export function stance(id, wants, matter) {
  const views = VIEWS[matter]?.map(parse);
  if (!views) return null;
  const w = weightsOf(id, wants);
  const sum = views.map((v) => Object.entries(w).reduce((s, [k, g]) => s + g * (v[k] ?? 0), 0));
  const [lo, hi] = [Math.min(...sum), Math.max(...sum)];
  if (hi - lo < CABINET.speaks) return null;
  return views.map((v, i) => {
    const s = sum[i] >= hi - (hi - lo) * 0.25 ? 1 : sum[i] <= lo + (hi - lo) * 0.25 ? -1 : 0;
    if (!s) return { s, sum: sum[i] };
    // Der Grund: worin sich diese Antwort am stärksten vom Schnitt unterscheidet.
    const [k, d] = Object.entries(w).map(([key, g]) => [key, g * ((v[key] ?? 0) - views.reduce((a, x) => a + (x[key] ?? 0), 0) / views.length)]).sort((a, b) => b[1] * s - a[1] * s)[0];
    const has = v[k] ?? 0;
    return { s, sum: sum[i], why: s > 0 ? (has < 0 ? LESS[0] : WHY[k][0]) : has >= 0 ? LESS[1] : WHY[k][1], dim: k, d };
  });
}
// Alle, die zu diesem Anliegen etwas zu sagen haben.
export const voices = (c, it) => cabinet(c).map((m) => ({ ...m, says: stance(m.id, m.o.wants, it.id) })).filter((m) => m.says);
// Für die Oberfläche: was unter einer Antwort steht.
export const remarks = (c, it, choice) => voices(c, it).filter((m) => m.says[choice]?.s).map((m) => {
  const { s, why } = m.says[choice];
  return { s, id: m.id, text: m.o.manner === 'still' ? `${firstName(m.o)} ${MUTE[s > 0 ? 0 : 1]}` : `${firstName(m.o)} ${s > 0 ? tr('dafür', 'in favour') : tr('dagegen', 'against')}: ${why}` };
});

const shift = (o, d) => (o.loyal = Math.max(0, Math.min(100, o.loyal + d)));
// Nach einer Entscheidung (desk.js settle).
export function react(c, it, except = null) {
  for (const { id, o, says } of voices(c, it)) {
    const s = id === except ? 0 : says[it.choice].s;
    if (!s) continue;
    shift(o, s > 0 ? CABINET.heard : -MANNERS[o.manner].hurt);
    o.last = [MATTERS[it.id].title, s];
  }
}
// Wer dir vertraut und zu diesem Anliegen eine Meinung hat, würde es dir abnehmen. Geschichten bleiben bei dir.
export function friendFor(c, it) {
  if (!cabinetOn(c) || it.choice !== null || MATTERS[it.id].tale) return null;
  return voices(c, it).filter((m) => m.o.loyal >= CABINET.friend && nowOf(c) - (m.o.helped ?? -999) >= CABINET.rest).sort((a, b) => b.o.loyal - a.o.loyal)[0] ?? null;
}
// Er erledigt es, ohne Abend und nach eigenem Kopf. Liefert den Text oder null.
export function helper(c, i, it) {
  const friend = friendFor(c, it);
  const pick = friend && optionsOf(c, it).filter((o) => !o.off).sort((a, b) => friend.says[b.i].sum - friend.says[a.i].sum)[0];
  const text = pick && settle(c, i, pick.i, { free: true, by: friend.id });
  if (!text) return null;
  friend.o.helped = nowOf(c);
  it.by = friend.o.name;
  return tr(`${friend.o.name} hat sich darum gekümmert: „${MATTERS[it.id].title}“, ${pick.label}. ${text}`, `${friend.o.name} took care of it: "${MATTERS[it.id].title}", ${pick.label}. ${text}`);
}

// --- Kommen und Gehen -------------------------------------------------------------------------------------------------
const FAREWELL = {
  still: (n) => tr(`${n} legt das Amt nieder. Der Schlüssel liegt im Briefkasten, ohne Zettel.`, `${n} resigns. The key is in the letterbox, with no note.`),
  direkt: (n) => tr(`${n} legt das Amt nieder: „Ihr braucht niemanden, der nur abnickt.“`, `${n} resigns: "You do not need someone who only nods things through."`),
  beleidigt: (n) => tr(`${n} legt das Amt nieder und nimmt die Kaffeemaschine mit. Sie war privat.`, `${n} resigns and takes the coffee machine along. It was private property.`),
  diplomatisch: (n) => tr(`${n} legt das Amt nieder, aus persönlichen Gründen. Alle kennen die Gründe.`, `${n} resigns for personal reasons. Everyone knows the reasons.`),
};
export const remember = (c, id, o, why) => (assembly(c).gone = [...(assembly(c).gone ?? []), { id, who: o.who, name: o.name, age: o.age + c.season - o.since, origin: o.origin, wants: o.wants, manner: o.manner, ...(o.idx != null && { idx: o.idx }), why, season: c.season }].slice(-CABINET.gone));
const say = (c, text) => c.week?.chat?.push({ from: null, text, time: 'Mo 09:50' });

// Kandidatur der bisherigen Amtsinhaber: Wer noch will und darf, tritt wieder an (assembly.js candidates).
export function incumbent(c, id) {
  const o = c.assembly?.offices?.[id];
  if (!cabinetOn(c) || !o?.wants || o.until >= c.season) return null;
  return o.loyal >= CABINET.warn && o.age + c.season - o.since <= CABINET.oldest ? o : null;
}

// --- Hooks (hooks.js) -------------------------------------------------------------------------------------------------
export function startWeek(c) {
  for (const { id, o } of cabinet(c)) {
    if (o.loyal < CABINET.leave) {
      remember(c, id, o, 'ruecktritt');
      delete c.assembly.offices[id];
      backing(c, CABINET.quit);
      const text = FAREWELL[o.manner](`${o.name} (${OFFICES[id].name})`);
      say(c, text);
      annal(c, text, 'ruecktritt', { [o.who]: o.name });
      continue;
    }
    if (o.loyal < CABINET.warn && !o.warned) {
      o.warned = true;
      say(c, tr(`${o.name} (${OFFICES[id].name}) grüßt nur noch mit dem Kinn. Noch ein paar Mal überstimmt, und das Amt ist frei.`, `${o.name} (${OFFICES[id].name}) now only nods hello. Overrule them a few more times and the post is vacant.`));
    } else if (o.loyal >= CABINET.warn + 8) o.warned = false;
    shift(o, (50 - o.loyal) * CABINET.calm);
  }
}
