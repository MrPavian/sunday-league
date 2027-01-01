// Interview nach dem Spiel (ROADMAP 80, Nutzerwunsch 2027-01-01): Nach dem Handschlag fragt ein Reporter an der Seitenlinie einen Spieler der
// eigenen Mannschaft, erst danach kommt das Kreisblatt (main.js; Tippen: weiter, Knopf oder Esc: gleich zur Zeitung). Nur Darstellung, ohne
// three.js und DOM: Die Simulation steht nach dem Abpfiff still. Gleiche Kamera, nur ein naher Ausschnitt (CameraRig.frame), mit Schnitt.
import { tr } from '../core/i18n.js';
import { ABOUT_GUEST, ABOUT_RESULT, BY_TRAIT } from '../data/interviews.js';
import { hasTrait } from '../data/traits.js';
import { footballMinute, minute90 } from '../sim/minute.js';
import { shootoutScore } from '../sim/shootout.js';
import { variation } from './reactions.js';

// gap – Abstand der beiden (m), line – so weit stehen sie im Feld (m), room – so viel Platz soll um sie herum frei sein (m),
// rest/rate – Lesezeit je Satz: Grundzeit (s) und Zeichen je Sekunde, late – Siegtor ab dieser Spielminute ist ein spätes, saves – ab so vielen
// Paraden ein Thema, hoch – ab diesem Abstand ein klares Ergebnis. Spielwerte.
export const INTERVIEW = { on: false, gap: 0.85, line: 1.5, room: 4, rest: 1.2, rate: 18, late: 80, saves: 5, hoch: 3 };

// Ausschnitt um die beiden: Breite und Tiefe (m), so weit liegt seine Mitte hinter ihnen (1 m Höhe = 2,75 m Platztiefe), nächster Zoom.
const FRAME = { w: 3.4, d: 7.2, back: 2.7, min: 0.15 };
const TURN = { reporter: 0.6, gast: -0.4 }; // halb zueinander, halb zur Kamera (rad)

const pick = (list, ...key) => list[Math.floor(variation(...key) * list.length) % list.length];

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

const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

// Das Gespräch: [{ gast: spricht der Gast?, text }], Frage und Antwort zum Ergebnis, dann zu ihm selbst.
export function conversation(m, { p, topic: [name, , data] }) {
  const v = { e: `${m.score[p.team]}:${m.score[1 - p.team]}`, ...data }, key = [m.seed ?? 1, m.score.join(':'), p.id];
  const round = (list, tag, own) => {
    const [q, ...a] = pick(list, tag, 'frage', ...key);
    return [{ gast: false, text: fill(q, v) }, { gast: true, text: fill(own ?? pick(a, tag, 'antwort', ...key), v) }];
  };
  const trait = name === 'weiter' && Object.keys(BY_TRAIT).find((id) => hasTrait(p, id));
  return [...round(ABOUT_RESULT[outcome(m, p.team)], 'ergebnis'), ...round(ABOUT_GUEST[name], name, trait ? BY_TRAIT[trait] : null)];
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

// Anzug im Profifußball, sonst die Jacke des Kreisblatts.
export const reporterKit = (pro) => ({ shirt: pro ? 0x2c3a63 : 0x8a6a45, shorts: pro ? 0x2c3a63 : 0x2b2f36, socks: 0x1c1c1c, trousers: true });

// Läuft nach dem Handschlag. others – wo alle anderen gerade zu sehen sind, pro – Fernsehen statt Kreisblatt. null = keiner kann reden.
export function createInterview(m, { team, others = [], pro = false }) {
  const guest = pickGuest(m, team);
  if (!guest) return null;
  const { p } = guest, lines = conversation(m, guest), at = interviewSpot(m.pitch, others);
  const reporter = { x: at.x - INTERVIEW.gap / 2, z: at.z, yaw: TURN.reporter }, place = { x: at.x + INTERVIEW.gap / 2, z: at.z, yaw: TURN.gast };
  const names = [pro ? tr('Reporter', 'Reporter') : tr('Kreisblatt', 'The Gazette'), p.name], out = { ...place, gesture: null, face: null };
  const mood = { hoch: 'happy', sieg: 'happy', punktsieg: 'happy', niederlage: 'sad', klatsche: 'sad', punktpech: 'sad' }[outcome(m, team)] ?? null;
  let i = 0, t = 0;
  const now = { who: '', text: '' };
  const go = (k) => {
    (i = k), (t = 0);
    const l = lines[i];
    if (l) (now.who = names[+l.gast]), (now.text = l.text);
  };
  go(0);
  return {
    reporter, now,
    guest: p.id,
    frame: { x: at.x, z: at.z - FRAME.back, w: FRAME.w, d: FRAME.d, min: FRAME.min },
    get over() { return i >= lines.length; },
    get guestTalks() { return !!lines[Math.min(i, lines.length - 1)].gast; },
    update(dt) {
      if (i < lines.length && (t += dt) >= readTime(lines[i].text)) go(i + 1);
    },
    skip(all) { go(all ? lines.length : i + 1); },
    // Wo der Gast steht und was er tut; null = ein anderer Spieler.
    of(id) {
      if (id !== p.id) return null;
      (out.gesture = i < lines.length && lines[i].gast ? 'reden' : 'zuhoeren'), (out.face = mood);
      return out;
    },
  };
}
