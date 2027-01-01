// Runde am Moderatorentisch (ROADMAP 80, Nutzerwunsch 2027-01-01): In den Ligen mit Fernsehen (data/media.js tv) steht ein Sender am Spielfeldrand. Vor
// besonderen Spielen reden ein Moderator und zwei Experten über die Partie, nach dem Abpfiff einer mit dem Experten und einem Spieler der eigenen
// Mannschaft – statt des Reporters an der Linie. Gesagt wird nur, was die Zahlen hergeben. Nur Darstellung, ohne three.js und DOM wie interview.js.
// Echt: eine feste Presenter-Position für Gespräche vor dem Spiel, in der Halbzeit und danach, kein Tisch auf dem Rasen (DFL, Durchführungsbestimmungen
// zu den Medienrichtlinien 2026/27, Link in der ROADMAP, Punkt 80).
import { tr } from '../core/i18n.js';
import { ASK_STAR, ASK_VERDICT, GOODBYE, KICKOFF, OUTLOOK, STAR, VERDICT, WELCOME } from '../data/tvtalk.js';
import { footballMinute, minute90 } from '../sim/minute.js';
import { conversation, fill, INTERVIEW, kitOf, mediumFor, MOOD_OF, outcome, pick, pickGuest, reel } from './interview.js';
import { variation } from './reactions.js';

// from – ab dieser Liga, share – Anteil gewöhnlicher Spiele mit Tisch nach dem Abpfiff (besondere immer), out – Tisch so weit hinter der Seitenlinie (m),
// back – die Leute dahinter, step – Abstand zweier Leute, free – so viel Platz zu den Seiten; xg/much/deep/saves/ball – ab diesen Werten ein Thema:
// Abstand der erwarteten Tore, derselbe für „verdient“, Paraden, Ballbesitz (%). Spielwerte.
export const TABLE = { from: 10, share: 1 / 3, out: 0.95, back: 0.62, step: 0.94, free: 1.9, xg: 0.5, clear: 0.4, saves: 6, ball: 60 };
const FRAME = { w: 3.3, d: 7.6, back: 2.4, min: 0.15 }; // Ausschnitt wie beim Interview
const LOOK = 0.55, AHEAD = 1.1; // So weit dreht man sich zum Sprecher (Anteil), so weit vor sich schaut man sonst (m)

// Platz hinter der Gegengerade zwischen Bänken, Bildschirm und Leuten, nah an der Mitte. null = zu eng.
export function tableSpot(pitch, others) {
  if (pitch.format !== 11) return null;
  const z = -pitch.halfWidth - TABLE.out, near = others.filter((o) => Math.abs(o.z - z) < 1.6);
  for (let x = 0; x < pitch.halfLength * 0.6; x += 0.25) for (const s of x ? [1, -1] : [1]) if (near.every((o) => Math.abs(o.x - s * x) >= TABLE.free)) return { x: s * x, z };
  return null;
}

// Das Urteil des Experten: [Thema, Zahlen] – das Auffälligste zuerst.
export function verdict(m) {
  const [a, b] = m.score, d = Math.abs(a - b), w = a > b ? 0 : b > a ? 1 : null, xg = m.an?.teams.map((t) => t.xg) ?? [0, 0];
  const names = (t, more) => ({ t: m.teams[t].name, u: m.teams[1 - t].name, x: dec(xg[t]), y: dec(xg[1 - t]), ...more });
  const red = m.stats.teams.map((t) => t.red), last = m.stats.goals.at(-1);
  const poss = m.stats.teams.map((t) => t.possession), share = poss.map((p) => Math.round((p / (poss[0] + poss[1] || 1)) * 100)), much = share.findIndex((s) => s >= TABLE.ball);
  const wall = m.players.find((p) => p.role === 'gk' && m.stats.players[p.id]?.saves >= TABLE.saves && (w === null || w === p.team));
  if (w === null && m.shootout?.done) return ['elfer', {}];
  if (!!red[0] !== !!red[1]) return ['rot', names(red[0] ? 0 : 1)];
  if (d === 1 && last?.team === w && !last.ownGoal && minute90(m, last.time) >= INTERVIEW.late) return ['spaet', names(w, { min: footballMinute(m, last.time) })];
  if (w !== null && xg[1 - w] - xg[w] >= TABLE.xg) return ['glueck', names(w)];
  if (d >= INTERVIEW.hoch) return ['klar', names(w)];
  if (wall) return ['held', { p: wall.name, n: m.stats.players[wall.id].saves }];
  if (much >= 0 && much !== w) return ['ballbesitz', names(much, { n: share[much] })];
  if (w !== null && xg[w] - xg[1 - w] >= TABLE.clear) return ['verdient', names(w)];
  return [a + b ? 'eng' : 'torlos', {}];
}
const dec = (x) => x.toFixed(1).replace('.', tr(',', '.'));
const teamsOf = (m) => { const h = m.homeTeam ?? 0; return { h: m.teams[h].name, a: m.teams[1 - h].name, s: `${m.score[h]}:${m.score[1 - h]}` }; };

// Vor dem Spiel: facts aus career/preview.js { anlass, me, opp, pm, po, lagen: [[Thema, Zahlen], …], star: { p, t, n } | null }. Der erste Experte nimmt
// das Auffälligste, der zweite ein anderes Thema, wenn es eins gibt.
export function previewLines(m, facts) {
  const key = ['vorschau', m.seed ?? 1], v = { ...teamsOf(m), ...facts }, star = facts.star ? 'torjaeger' : 'keiner';
  const [one = ['offen', {}], ...rest] = facts.lagen, two = rest.length ? [pick(rest, ...key)] : [];
  const say = (by, list, data = {}) => ({ by, text: fill(pick(list, ...key, list[0]), { ...v, ...data }) });
  return [say(0, WELCOME[facts.anlass]), say(1, OUTLOOK[one[0]], one[1]), ...two.map((t) => say(2, OUTLOOK[t[0]], t[1])), say(0, ASK_STAR), say(2, STAR[star], facts.star ?? {}), say(0, KICKOFF)];
}

// Nach dem Spiel: Urteil des Experten, dann reden Moderator und Experte mit dem Gast.
export function reviewLines(m, guest) {
  const key = ['rueckblick', m.seed ?? 1, m.score.join(':')], [thema, zahlen] = verdict(m);
  const say = (by, list, data) => ({ by, text: fill(pick(list, ...key, list[0]), data) });
  const talk = conversation(m, guest, 'tv').map((l, i) => ({ by: l.gast ? 1 : i ? 2 : 0, text: l.text }));
  return [say(0, ASK_VERDICT, teamsOf(m)), say(2, VERDICT[thema], zahlen), ...talk, say(0, GOODBYE, {})];
}

// Steht heute ein Tisch am Rand? special – besonderes Spiel (career/preview.js).
export const tableToday = (m, level, special) => level >= TABLE.from && (!!special || variation('tisch', m.seed ?? 1) < TABLE.share);

// Dieselbe Form wie createInterview (interview.js), dazu table { x, z, name, color, mics }. facts – Runde vor dem Spiel, sonst danach. null = kein Platz, kein Gast.
export function createTable(m, { team = 0, others = [], level, cup = false, facts = null }) {
  const at = tableSpot(m.pitch, others), guest = facts ? null : pickGuest(m, team);
  if (!at || (!facts && !guest)) return null;
  const tv = mediumFor(m, level, { tv: true, cup }), host = pick(tv.hosts, 'moderator', m.seed ?? 1);
  const first = Math.floor(variation('experte', m.seed ?? 1) * tv.experts.length), expert = (i) => tv.experts[(first + i) % tv.experts.length];
  const place = (i) => ({ x: at.x + (i - 1) * TABLE.step, z: at.z - TABLE.back, yaw: 0, gesture: null, face: null });
  const spots = [0, 1, 2].map(place), man = (who, i) => Object.assign(spots[i], who, { kit: kitOf(tv) });
  const people = [man(host, 0), ...(guest ? [] : [man(expert(1), 1)]), man(expert(0), 2)];
  const out = spots[1], title = (who) => `${who.name} · ${tv.name}`;
  if (guest) out.face = MOOD_OF[outcome(m, team)] ?? null;
  const lines = facts ? previewLines(m, facts) : reviewLines(m, guest);
  const run = reel(lines, [title(host), guest ? guest.p.name : title(expert(1)), title(expert(0))]);
  let was = 0;
  return Object.assign(run, {
    people,
    guest: guest?.p.id ?? null,
    frame: { x: at.x, z: at.z - FRAME.back, w: FRAME.w, d: FRAME.d, min: FRAME.min },
    table: { ...at, name: tv.name, color: tv.suit[0], sign: tv.mic, mics: spots.map((s) => s.x - at.x) },
    // Alle schauen halb zu dem, der spricht, und der zu dem, der ihn gefragt hat; die Begrüßung und der Abschied gehen in die Kamera.
    stage(dt) {
      const by = run.by;
      if (by !== run.last) (was = run.last ?? 0), (run.last = by);
      spots.forEach((s, i) => {
        const at2 = i !== by ? spots[by] : was !== by ? spots[was] : null, to = at2 && at2 !== s ? Math.atan2(at2.x - s.x, AHEAD) * LOOK : 0;
        s.yaw += (to - s.yaw) * Math.min(1, dt * 5);
        s.gesture = i === by && !run.over ? 'reden' : 'tisch';
      });
    },
    of: (id) => (guest && id === guest.p.id ? out : null),
  });
}
