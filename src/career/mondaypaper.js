// Montagsausgabe (ROADMAP 80): Nach dem Spieltag liegt die Zeitung der eigenen Liga im Vereinsheim – Schlagzeile, Ligageschehen, Leserbrief, Kleinanzeigen.
// Alles wird aus dem Spielstand abgelesen, nichts gewürfelt oder gespeichert, und nichts davon wirkt auf das Spiel.
import { tr } from '../core/i18n.js';
import { paperOf } from '../data/media.js';
import { ADS, AROUND, LEAD, LETTERS, LETTERS_IF } from '../data/mondaypaper.js';
import { hashStr } from '../sim/ground.js';
import { clubById, humanClub, table } from './career.js';
import { isDerbyFixture } from './derby.js';

// high – ab so vielen Toren Abstand ein Kantersieg, many – ab so vielen Toren torreich, early – erst ab diesem Spieltag Tabellengeschichten,
// run – ab so vielen Siegen oder Niederlagen in Folge eine Serie (Spielwerte)
export const PAPER = { on: false, high: 4, many: 7, early: 3, around: 3, news: 3, ads: 2, run: 4 };

const fill = (text, v) => text.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const score = (a, b) => tr(`${a}:${b}`, `${a}-${b}`);
const turn = (list, n, ...key) => list[(hashStr(key.join('|')) + n) % list.length]; // fester Anfang je Saison, dann der Reihe nach
const tone = (c) => ((c.level ?? 1) >= 10 ? 'bund' : (c.level ?? 1) >= 8 ? 'klug' : 'lokal');

// Ein Spiel aus Sicht eines Vereins: eigene und fremde Tore.
const own = (c, round, me) => {
  const f = (c.fixtures[round] ?? []).find((x) => x.result && (x.home === me || x.away === me));
  if (!f) return null;
  const home = f.home === me, [a, b] = home ? [f.result.home, f.result.away] : [f.result.away, f.result.home];
  return { f, home, a, b, diff: a - b, opp: home ? f.away : f.home };
};
const kind = (c, g, run) => {
  if (!g) return 'frei';
  if (g.diff && isDerbyFixture(c, g.f)) return g.diff > 0 ? 'derbysieg' : 'derbypleite';
  if (Math.abs(run) >= PAPER.run && run % 2 === 0) return run > 0 ? 'serie' : 'krise';
  if (Math.abs(g.diff) >= PAPER.high) return g.diff > 0 ? 'hoch' : 'klatsche';
  return g.diff > 0 ? 'sieg' : g.diff < 0 ? 'niederlage' : 'remis';
};

// Was sonst in der Liga los war, das Wichtigste zuerst; je Spiel höchstens eine Meldung.
function around(c, round, before, now, me) {
  const pos = (rows, id) => rows.findIndex((r) => r.club.id === id) + 1;
  const name = (id) => clubById(c, id).name, out = [], used = new Set();
  const add = (key, v, f) => {
    if (out.length >= PAPER.around || used.has(f) || out.some((o) => o.key === key)) return;
    if (f) used.add(f);
    out.push({ key, text: fill(turn(AROUND[key], round, c.seed, c.season, key), v) });
  };
  const games = c.fixtures[round].filter((f) => f.result && f.home !== me && f.away !== me).map((f) => {
    const won = f.result.home >= f.result.away, [x, y] = won ? [f.result.home, f.result.away] : [f.result.away, f.result.home];
    return { f, x, y, n: x + y, a: won ? f.home : f.away, b: won ? f.away : f.home };
  });
  const v = (g) => ({ a: name(g.a), b: name(g.b), e: score(g.x, g.y), n: g.n });
  const old = round + 1 >= PAPER.early, third = now.length / 3;
  if (old && now[0].club.id !== me && now[0].club.id !== before[0].club.id) add('spitze', { a: now[0].club.name, b: before[0].club.name });
  const shock = old && games.find((g) => g.x > g.y && pos(before, g.b) <= third && pos(before, g.a) > now.length - third);
  if (shock) add('sensation', v(shock), shock.f);
  const big = [...games].sort((p, q) => q.x - q.y - (p.x - p.y))[0];
  if (big && big.x - big.y >= PAPER.high) add('kantersieg', v(big), big.f);
  const many = [...games].sort((p, q) => q.n - p.n)[0];
  if (many?.n >= PAPER.many) add('torreich', v(many), many.f);
  const last = now.at(-1).club;
  if (old && last.id !== me && last.id !== before.at(-1).club.id) add('keller', { a: last.name });
  const nil = games.find((g) => !g.n);
  if (nil) add('torlos', v(nil), nil.f);
  return out.map((o) => o.text);
}

// Die Ausgabe zum gerade gespielten Spieltag (c.round steht noch auf ihm).
export function mondayPaper(c) {
  const round = c.round, me = humanClub(c).id, now = table(c), place = now.findIndex((r) => r.club.id === me) + 1;
  const before = table({ ...c, fixtures: c.fixtures.slice(0, round) });
  const told = {}; // wie oft es diese Art Schlagzeile in der Saison schon gab
  let g, what, run = 0; // run – Siege (+) oder Niederlagen (−) in Folge
  for (let i = 0; i <= round; i++) {
    const d = Math.sign((g = own(c, i, me))?.diff ?? 0);
    run = d && d * run >= 0 ? run + d : d;
    what = kind(c, g, run);
    told[what] = (told[what] ?? -1) + 1;
  }
  if (g && place === 1 && round + 1 >= PAPER.early && before[0].club.id !== me) what = 'gipfel';
  const v = { w: humanClub(c).name, g: g ? clubById(c, g.opp).name : '', e: g ? score(g.a, g.b) : '', p: place, n: Math.abs(run) };
  const [title, text] = turn(LEAD[what][tone(c)], told[what] ?? round, c.seed, c.season, what).map((s) => fill(s, v));
  const x = { r: Math.sign(g?.diff ?? 0), diff: g?.diff ?? 0, place, size: now.length, home: !!g?.home, run };
  // Leserbriefe: zwei Wochen welche, die immer passen, dann zwei zum Spiel (zwei, weil Heim- und Auswärtsspiele sich abwechseln)
  const from = hashStr(`${c.seed}|${c.season}|brief`) + round;
  const fits = round & 2 && g ? LETTERS_IF.filter((l, i) => i % 2 === round % 2 && l.if(x)) : []; // die halbe Liste je Woche: nie zweimal hintereinander derselbe
  const letter = fits[(from >>> 2) % fits.length] ?? LETTERS[from % LETTERS.length];
  const talk = c.presse?.log?.[0];
  const next = (c.fixtures[round + 1] ?? []).filter((f) => !f.result), pos = (id) => now.findIndex((r) => r.club.id === id) + 1;
  const mine = next.find((f) => f.home === me || f.away === me);
  const top = next.filter((f) => f !== mine).sort((p, q) => pos(p.home) + pos(p.away) - pos(q.home) - pos(q.away))[0];
  const sheet = (f) => f && { home: clubById(c, f.home).name, away: clubById(c, f.away).name, places: [pos(f.home), pos(f.away)] };
  return {
    ...paperOf(c.level ?? 1),
    kind: what, title, text,
    around: around(c, round, before, now, me),
    talk: talk && talk.season === c.season && talk.round === round ? talk : null, // Schlagzeile aus der Presserunde dieser Woche (pressroom.js)
    news: (c.pendingNews ?? []).slice(0, PAPER.news).map(plainNews),
    letter: { text: letter.text, from: letter.from },
    ads: Array.from({ length: PAPER.ads }, (_, i) => turn(ADS, round * PAPER.ads + i, c.seed, c.season, 'anzeige')),
    next: { mine: sheet(mine), top: sheet(top) },
  };
}

// Meldungen beginnen in den Texten mit „Kreisblatt:“ – gezeigt wird das Blatt der eigenen Liga.
const HEAD = /^(Kreisblatt|District Gazette): /;
export const plainNews = (text) => text.replace(HEAD, '');
// Name des Blatts für Tisch im Vereinsheim und Sonderheft; ausgeschaltet null.
export const paperName = (c) => (PAPER.on ? paperOf(c.level ?? 1).name : null);
export const newsText = (c, text) => (PAPER.on && (c.level ?? 1) >= 8 ? text.replace(HEAD, `${paperOf(c.level).name}: `) : text);
