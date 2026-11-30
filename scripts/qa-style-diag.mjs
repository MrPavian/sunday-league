// Balancing & Simulation QA, V2 (docs/BALANCING-QA-05-PROPOSAL.md, Problem I16): Welcher Stilwert macht eine Spielweise auf dem
// Kleinfeld überlegen? Nur Messung, ändert keinen Spielcode (STYLES wird nur in diesem Prozess verändert und zurückgesetzt).
// Aufbau: Grundkader wie scripts/qa-tactics.mjs (angehoben auf ein Niveau), beide Mannschaften aus demselben Kader, gleiches System,
// KI-Trainer aus. Testmannschaft spielt den Stil <Stil>, der Gegner „ausgewogen“. Varianten: voll (Stil wie im Spiel), kontrolle
// (beide ausgewogen), ohne_<Wert> (ein Stilwert auf den Wert von „ausgewogen“ gesetzt). Gleicher Kader und Seed in allen Varianten,
// Seiten im Wechsel – Vergleich gepaart mit „voll“.
//   node scripts/qa-style-diag.mjs run <Platz> <Niveau> <Stil> <Kader> <Start> [--variants=a,b] [--free=Radius] > teil.json
//   node scripts/qa-style-diag.mjs sum a.json b.json …
import { readFileSync } from 'node:fs';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createChanceLog, feedChances } from '../src/sim/chances.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { lifted } from '../src/sim/niveau.js';
import { PITCHES } from '../src/sim/pitch.js';
import { STYLES, normalizeTactic, systemFormation } from '../src/sim/tactics.js';
import { LONG_FREE } from '../src/sim/ai.js';

const KEYS = ['gd', 'gf', 'ga', 'xgf', 'xga', 'shf', 'sha', 'pos'];
const [mode, pitchId, nivArg, styleArg, nArg, fromArg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));

if (mode === 'sum') {
  const files = process.argv.slice(3).filter((a) => !a.startsWith('--'));
  const rows = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')).rows);
  const meta = JSON.parse(readFileSync(files[0], 'utf8'));
  const full = new Map(rows.filter((r) => r.v === 'voll').map((r) => [`${r.i}:${r.side}`, r]));
  const out = {};
  for (const v of [...new Set(rows.map((r) => r.v))]) {
    const rs = rows.filter((r) => r.v === v);
    const res = {};
    for (const k of KEYS) {
      const mu = rs.reduce((s, r) => s + r[k], 0) / rs.length;
      const d = rs.map((r) => r[k] - full.get(`${r.i}:${r.side}`)?.[k]).filter(Number.isFinite);
      const dm = d.reduce((s, x) => s + x, 0) / d.length, sd = Math.sqrt(d.reduce((s, x) => s + (x - dm) ** 2, 0) / Math.max(1, d.length - 1));
      const sdv = Math.sqrt(rs.reduce((s, r) => s + (r[k] - mu) ** 2, 0) / Math.max(1, rs.length - 1));
      res[k] = [+mu.toFixed(3), +(sdv / Math.sqrt(rs.length)).toFixed(3), +dm.toFixed(3), +(sd / Math.sqrt(d.length)).toFixed(3)]; // Mittel, SE, Unterschied zu „voll“ (gepaart), SE
    }
    out[v] = { n: rs.length, ...res };
  }
  console.log(JSON.stringify({ pitch: meta.pitch, niveau: meta.niveau, style: meta.style, variants: out }));
  process.exit(0);
}
if (mode !== 'run') throw new Error('Modus: run | sum');

const pitch = PITCHES[pitchId ?? 'ascheplatz'];
const NIV = +nivArg || 1, STYLE = styleArg ?? 'mauern', N = +nArg || 20, from = +fromArg || 0;
if (!STYLES[STYLE]) throw new Error(`Stil unbekannt: ${STYLE}`);
const format = pitch.format ?? 5;
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const system = normalizeTactic(TEAM_PRESETS[0].tactic, format).system;
const roles = [...systemFormation(format, system).map((f) => f.role), ...(BENCH[format] ?? [])];
const ORIG = { ...STYLES[STYLE] }, BASE = STYLES.ausgewogen;
const diff = Object.keys(ORIG).filter((k) => k !== 'label' && k !== 'desc' && ORIG[k] !== (BASE[k] ?? (typeof ORIG[k] === 'boolean' ? false : 0)));
const VARIANTS = { voll: {}, kontrolle: null, ...Object.fromEntries(diff.map((k) => [`ohne_${k}`, { [k]: BASE[k] ?? (typeof ORIG[k] === 'boolean' ? false : 0) }])) };
const FREE = process.argv.find((a) => a.startsWith('--free='))?.split('=')[1]; // V2: Radius für LONG_FREE (0 = aus)
if (FREE != null) Object.assign(LONG_FREE, { on: +FREE > 0, radius: +FREE });
const ONLY = process.argv.find((a) => a.startsWith('--variants='))?.split('=')[1].split(',');

const rows = [];
for (let i = from; i < from + N; i++) {
  const base = generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, NIV));
  for (const [v, patch] of Object.entries(VARIANTS)) {
    if (ONLY && !ONLY.includes(v)) continue;
    for (const k of Object.keys(STYLES[STYLE])) delete STYLES[STYLE][k];
    Object.assign(STYLES[STYLE], ORIG, patch ?? {});
    const myStyle = patch === null ? 'ausgewogen' : STYLE;
    for (const side of [0, 1]) {
      const team = (t, style) => ({ ...TEAM_PRESETS[t], tactic: { system, style, orders: {} }, players: base });
      const me = team(side, myStyle), opp = team(1 - side, 'ausgewogen');
      const m = createMatch({ seed: 9000 + i, pitch, human: false, aiCoach: false, teams: side === 0 ? [me, opp] : [opp, me] });
      const log = createChanceLog(m);
      while (m.phase !== 'ended') {
        stepMatch(m, undefined, 1 / 60);
        feedChances(log, m, m.events);
        m.events.length = 0;
      }
      const st = m.stats.teams;
      rows.push({ v, i, side, gd: m.score[side] - m.score[1 - side], gf: m.score[side], ga: m.score[1 - side],
        xgf: +log.xg[side].toFixed(3), xga: +log.xg[1 - side].toFixed(3),
        shf: log.shots.filter((s) => s.team === side).length, sha: log.shots.filter((s) => s.team !== side).length,
        pos: +((100 * st[side].possession) / Math.max(1e-9, st[0].possession + st[1].possession)).toFixed(1) });
    }
  }
}
for (const k of Object.keys(STYLES[STYLE])) delete STYLES[STYLE][k];
Object.assign(STYLES[STYLE], ORIG);
console.log(JSON.stringify({ pitch: pitch.id, niveau: NIV, style: STYLE, diff, n: rows.length, rows }));
