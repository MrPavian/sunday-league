// Wovon die Runde am Moderatorentisch vor dem Anpfiff redet (render/tvtable.js): der Anlass und was Tabelle, letzte Ergebnisse und Tore hergeben.
// Nur lesen, kein Zufall. Gewöhnliche Spiele haben keinen Anlass – dann gibt es keine Runde.
import { clubById, humanClub, playerOf, table } from './career.js';
import { isDerbyFixture } from './derby.js';
import { tr } from '../core/i18n.js';
import { recentResults } from './presse.js';

// top/low – so viele Plätze gelten als Spitze und Keller, warm – erst ab diesem Spieltag, run – ab so vielen Siegen/Niederlagen ein Thema, gap – so viele
// Plätze Abstand sind ein Gefälle, close – höchstens so viele Punkte Abstand sind eng, goals – ab so vielen Saisontoren nennt man einen Torjäger. Spielwerte.
export const PREVIEW = { top: 4, low: 5, warm: 5, run: 3, gap: 8, close: 3, goals: 4 };

const streak = (list) => { let n = 0; while (n < list.length && list[n] === list[0]) n++; return list[0] ? n * list[0] : 0; };

// Warum dieses Spiel etwas Besonderes ist; null = ist es nicht. cm – das laufende Karrierespiel (app/matchflow.js).
function occasion(c, cm, pm, po) {
  if (cm.relegation) return 'relegation';
  if (cm.pokal) return cm.prepared.euro ? 'europa' : cm.prepared.bund ? 'pokal' : null;
  const f = cm.fixture, n = c.clubs.length, round = c.round ?? 0;
  if (!f) return null;
  const last = round === c.fixtures.length - 1;
  if (isDerbyFixture(c, f)) return last ? 'derbyfinale' : 'derby';
  if (round === 0) return 'auftakt';
  if (last) return 'finale';
  if (round < PREVIEW.warm) return null;
  if (pm <= PREVIEW.top && po <= PREVIEW.top) return 'spitze';
  return round >= c.fixtures.length / 2 && pm > n - PREVIEW.low && po > n - PREVIEW.low ? 'keller' : null;
}

// Was es zu sagen gibt, das Auffälligste zuerst: [Thema aus tvtalk.js OUTLOOK, Zahlen].
function topics(c, rows, me, other, pm, po) {
  const out = [], two = [me, other], warm = (c.round ?? 0) >= PREVIEW.warm, row = (t) => rows.find((r) => r.club.id === t.id);
  const runs = two.map((t) => ({ t: t.name, n: streak(recentResults(c, 8, t.id)) })).filter((r) => Math.abs(r.n) >= PREVIEW.run).sort((x, y) => Math.abs(y.n) - Math.abs(x.n));
  if (runs[0]) out.push([runs[0].n > 0 ? 'lauf' : 'krise', { t: runs[0].t, n: Math.abs(runs[0].n) }]);
  if (warm && Math.abs(pm - po) >= PREVIEW.gap) out.push(['gefaelle', { t: (pm < po ? me : other).name }]);
  const f = c.fixtures.flat().find((x) => x.result && two.every((t) => t.id === x.home || t.id === x.away));
  if (f) {
    const { home: h, away: g } = f.result, won = two.find((t) => t.id === (h > g ? f.home : f.away));
    out.push(h === g ? ['hinremis', { s: `${h}:${g}` }] : ['hinspiel', { s: `${Math.max(h, g)}:${Math.min(h, g)}`, t: won.name }]);
  }
  if (!warm) return out;
  // Bester Angriff und beste Abwehr der Liga, nur wenn es kein anderer auch ist.
  const alone = (ok) => two.find((t) => rows.every((r) => r.club.id === t.id || ok(row(t), r)));
  const top = alone((x, r) => x.gf > r.gf), wall = alone((x, r) => x.ga < r.ga), d = Math.abs(row(me).pts - row(other).pts);
  if (top) out.push(['angriff', { t: top.name, n: row(top).gf }]);
  if (wall) out.push(['abwehr', { t: wall.name, n: row(wall).ga }]);
  if (d <= PREVIEW.close) out.push(['eng', { d: d === 0 ? tr('Kein Punkt trennt', 'No points') : d === 1 ? tr('Ein Punkt trennt', 'One point') : tr(`${d} Punkte trennen`, `${d} points`) }]);
  return out;
}

export function previewFacts(c, cm) {
  if (!c || !cm) return null;
  const me = humanClub(c), { home, away } = cm.prepared, f = cm.fixture, other = f ? clubById(c, f.home === me.id ? f.away : f.home) : home?.human ? away : home;
  if (!other) return null;
  const rows = table(c), place = (id) => rows.findIndex((r) => r.club.id === id) + 1, pm = place(me.id), po = place(other.id);
  const anlass = occasion(c, cm, pm, po);
  if (!anlass) return null;
  const lagen = pm && po ? topics(c, rows, me, other, pm, po) : [];
  const men = [me, other].flatMap((t) => (t.squad ?? []).map((i) => ({ i, t: t.name, n: c.players[i]?.goals ?? 0 }))).sort((a, b) => b.n - a.n), top = men[0];
  return { anlass, me: me.name, opp: other.name, pm, po, lagen, star: top?.n >= PREVIEW.goals ? { p: playerOf(c, top.i).name, t: top.t, n: top.n } : null };
}
