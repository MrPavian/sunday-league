// Interview nach dem Spiel (ROADMAP 80, Nutzerwunsch 2027-01-01): Nach dem Handschlag fragt ein Reporter an der Seitenlinie einen Spieler der
// eigenen Mannschaft, erst danach kommt die Zeitung (main.js; Tippen: weiter, Knopf oder Esc: gleich zur Zeitung). Nur Darstellung, ohne
// three.js und DOM: Die Simulation steht nach dem Abpfiff still. Gleiche Kamera, nur ein naher Ausschnitt (CameraRig.frame), mit Schnitt.
// Wer fragt, hängt von der Liga ab (data/media.js). Die Runde am Moderatorentisch steht in tvtable.js.
import { ABOUT_GUEST, ABOUT_RESULT, BY_TONE, BY_TRAIT } from '../data/interviews.js';
import { MEDIA } from '../data/media.js';
import { hasTrait } from '../data/traits.js';
import { footballMinute, minute90 } from '../sim/minute.js';
import { shootoutScore } from '../sim/shootout.js';
import { variation } from './reactions.js';

// gap – Abstand der beiden (m), line – so weit stehen sie im Feld (m), room – so viel Platz soll um sie herum frei sein (m),
// rest/rate – Lesezeit je Satz: Grundzeit (s) und Zeichen je Sekunde, late – Siegtor ab dieser Spielminute ist ein spätes, saves – ab so vielen
// Paraden ein Thema, hoch – ab diesem Abstand ein klares Ergebnis, tone – Anteil der
// Gespräche mit einer Frage in der Art des Mediums. Spielwerte.
export const INTERVIEW = { on: true, gap: 0.85, line: 1.5, room: 4, rest: 1.2, rate: 18, late: 80, saves: 5, hoch: 3, tone: 0.6 };

// Ausschnitt um die beiden: Breite und Tiefe (m), so weit liegt seine Mitte hinter ihnen (1 m Höhe = 2,75 m Platztiefe), nächster Zoom.
const FRAME = { w: 3.4, d: 7.2, back: 2.7, min: 0.15 };
const TURN = { reporter: 0.6, gast: -0.4 }; // halb zueinander, halb zur Kamera (rad)

export const pick = (list, ...key) => list[Math.floor(variation(...key) * list.length) % list.length];

// Ausgang aus Sicht einer Mannschaft: Schlüssel in ABOUT_RESULT.
export function outcome(m, team) {
  const d = m.score[team] - m.score[1 - team];
  if (d === 0 && m.shootout?.done) {
    const so = shootoutScore(m.shootout);
    return so[team] > so[1 - team] ? 'punktsieg' : 'punktpech';
  }
  if (d === 0) return m.score[team] ? 'remis' : 'torlos';
  return d >= INTERVIEW.hoch ? 'hoch' : d > 0 ? 'sieg' : d > -INTERVIEW.hoch ? 'niederlage' : 'klatsche';
}

// Worüber man mit einem Spieler reden kann: [Thema, Gewicht, Zahlen]. Das Auffälligste steht vorn.
function topics(m, p, team) {
  const s = m.stats.players[p.id], out = [], lost = ['niederlage', 'klatsche', 'punktpech'].includes(outcome(m, team));
  const mine = m.stats.goals.filter((g) => g.scorerId === p.id && !g.ownGoal), last = mine.at(-1), min = last && footballMinute(m, last.time);
  if (mine.length > 2) out.push(['dreier', 20, { n: mine.length }]);
  else if (last && !lost) {
    const decisive = m.score[team] - m.score[1 - team] <= 1 && m.stats.goals.at(-1) === last && minute90(m, last.time) >= INTERVIEW.late;
    out.push(decisive ? ['spaet', 12, { min }] : mine.length === 2 ? ['doppel', 6, {}] : [last.via === 'header' ? 'kopf' : 'tor', 3, { min }]);
  } else if (last) out.push(['trost', 2, { min }]);
  if (p.role === 'gk' && s?.saves >= INTERVIEW.saves) out.push(['paraden', 4, { n: s.saves }]);
  else if (p.role === 'gk' && m.score[1 - team] === 0) out.push(['zunull', 3, {}]);
  if (s?.assists && !last && !lost) out.push(['vorlage', 2, {}]);
  if (p.captain) out.push(['kapitaen', lost ? 3 : 1, {}]);
  out.push(['weiter', 0.15, {}]);
  return out;
}

// Wer zum Reporter geht: ausgelost unter denen, die etwas zu erzählen haben, das Auffälligste am ehesten (fest aus dem Spiel, kein Spielzufall).
// Nicht: Verletzte und Vom-Platz-Gestellte.
export function pickGuest(m, team) {
  const men = m.players.filter((p) => p.team === team && p.state === 'normal' && !p.injury && !p.mustLeave);
  const all = men.map((p) => ({ p, topic: topics(m, p, team)[0] })), sum = all.reduce((a, g) => a + g.topic[1], 0);
  let r = variation('gast', m.seed ?? 1, m.score.join(':')) * sum;
  return all.find((g) => (r -= g.topic[1]) <= 0) ?? all[0] ?? null;
}

export const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

// Das Gespräch: [{ gast: spricht der Gast?, text }], Frage und Antwort zum Ergebnis, dann zu ihm selbst.
// tone – Art des Mediums zu fragen: In gut der Hälfte der Fälle kommt die erste Frage aus seinem eigenen Vorrat.
export function conversation(m, { p, topic: [name, , data] }, tone = null) {
  const v = { e: `${m.score[p.team]}:${m.score[1 - p.team]}`, ...data }, key = [m.seed ?? 1, m.score.join(':'), p.id];
  const round = (list, tag, own) => {
    const [q, ...a] = pick(list, tag, 'frage', ...key);
    return [{ gast: false, text: fill(q, v) }, { gast: true, text: fill(own ?? pick(a, tag, 'antwort', ...key), v) }];
  };
  const result = outcome(m, p.team), own = BY_TONE[tone]?.[result];
  const trait = name === 'weiter' && Object.keys(BY_TRAIT).find((id) => hasTrait(p, id));
  return [...round(own && variation('ton', ...key) < INTERVIEW.tone ? own : ABOUT_RESULT[result], 'ergebnis'), ...round(ABOUT_GUEST[name], name, trait ? BY_TRAIT[trait] : null)];
}

// Platz an der Gegengerade, möglichst weit weg von allen anderen und nah an der Mitte. others: [{ x, z }].
export function interviewSpot(pitch, others) {
  const z = -pitch.halfWidth + INTERVIEW.line, far = pitch.halfLength * 0.6;
  let best = null;
  for (let x = -far; x <= far; x += 0.5) {
    const near = Math.min(INTERVIEW.room, ...others.map((o) => Math.hypot(o.x - x, (o.z - z) * (o.z > z ? 0.5 : 1)))); // davor steht man weiter im Bild
    const score = near - 0.02 * Math.abs(x);
    if (!best || score > best.score) best = { x, z, score };
  }
  return best;
}

export const readTime = (text) => INTERVIEW.rest + text.length / INTERVIEW.rate;

// Wer kommt: ausgelost unter den Medien der Liga (fest aus dem Spiel). tv – nur Sender mit Moderatorentisch, cup – Bundespokal: meist der Bundesfunk.
export function mediumFor(m, level, { tv = false, cup = false } = {}) {
  const all = MEDIA.filter((o) => level >= o.from && level <= o.to && (!tv || o.tv)), w = (o) => (cup && o.cup) || o.w;
  let r = variation('medium', m.seed ?? 1, level) * all.reduce((a, o) => a + w(o), 0);
  return all.find((o) => (r -= w(o)) <= 0) ?? all[0];
}
export const kitOf = (o) => ({ shirt: o.suit[0], shorts: o.suit[1], socks: 0x1c1c1c, trousers: true, jacket: true });
export const MOOD_OF = { hoch: 'happy', sieg: 'happy', punktsieg: 'happy', niederlage: 'sad', klatsche: 'sad', punktpech: 'sad' };

// Satz für Satz: weiter nach der Lesezeit oder beim Tippen. lines [{ by, text }], names – wer spricht, je by.
export function reel(lines, names) {
  let i = 0, t = 0;
  const now = { who: '', text: '' };
  const go = (k) => {
    (i = k), (t = 0);
    const l = lines[i];
    if (l) (now.who = names[l.by]), (now.text = l.text);
  };
  go(0);
  return {
    now,
    said: { name: names[1], text: lines.filter((l) => l.by === 1).at(-1)?.text }, // der letzte Satz des Gastes, für die Zeitung (ui/EndScreen.js)
    get over() { return i >= lines.length; },
    get by() { return lines[Math.min(i, lines.length - 1)].by; },
    update(dt) {
      if (i < lines.length && (t += dt) >= readTime(lines[i].text)) go(i + 1);
    },
    skip(all) { go(all ? lines.length : i + 1); },
  };
}

// Läuft nach dem Handschlag. others – wo alle anderen gerade zu sehen sind, level – Liga (1 … 12). null = keiner kann reden.
// people – die Leute vom Medium { name, look, kit, x, z, yaw, gesture, mic: 0 am eigenen Mund, 1 beim Gast }, stage(dt) bewegt sie.
export function createInterview(m, { team, others = [], level = 1, cup = false }) {
  const guest = pickGuest(m, team);
  if (!guest) return null;
  const { p } = guest, medium = mediumFor(m, level, { cup }), who = pick(medium.people, 'reporter', m.seed ?? 1), at = interviewSpot(m.pitch, others);
  const reporter = { ...who, kit: kitOf(medium), x: at.x - INTERVIEW.gap / 2, z: at.z, yaw: TURN.reporter, gesture: 'mikro', mic: 0, color: medium.mic };
  const out = { x: at.x + INTERVIEW.gap / 2, z: at.z, yaw: TURN.gast, gesture: null, face: MOOD_OF[outcome(m, team)] ?? null };
  const lines = conversation(m, guest, medium.tone).map((l) => ({ by: +l.gast, text: l.text }));
  const run = reel(lines, [`${who.name} · ${medium.name}`, p.name]);
  return Object.assign(run, {
    reporter,
    people: [reporter],
    guest: p.id,
    frame: { x: at.x, z: at.z - FRAME.back, w: FRAME.w, d: FRAME.d, min: FRAME.min },
    stage(dt) { reporter.mic += (run.by - reporter.mic) * Math.min(1, dt * 6); },
    // Wo der Gast steht und was er tut; null = ein anderer Spieler.
    of(id) {
      if (id !== p.id) return null;
      out.gesture = !run.over && run.by ? 'reden' : 'zuhoeren';
      return out;
    },
  });
}
