// Regressionsprüfung der Simulation (docs/BALANCING-QA-10-REGRESSION.md): misst mit festen Seeds und festen Kadern wichtige
// Kennzahlen vieler Spiele und vergleicht sie mit einer gespeicherten Basis. Meldet auffällige Abweichungen, blockiert nichts
// (Rückgabe 0; --strict: 1 bei Warnung). Ändert keinen Spielcode.
//   node scripts/qa-regress.mjs                  Schnellstufe (3 Formate, je 320 Spiele, ca. 5 min auf 4 Kernen)
//   node scripts/qa-regress.mjs --full           dazu Taktik, Extremfälle, Spielertypen (scripts/qa-tactics/-extreme/-attr-exp)
//   node scripts/qa-regress.mjs --write-baseline Basis neu schreiben (tests/fixtures/qa-baseline.json) – nur mit Freigabe
//   node scripts/qa-regress.mjs --json=out.json  Bericht zusätzlich als Datei
// Je Spiel zwei verschiedene Grundkader (generateTeam aus TEAM_PRESETS, angehoben auf das Niveau, sim/niveau.js lifted), Heim =
// Mannschaft 0 (mit zufälligem Stärkeunterschied ±0,1). Schwellen: Hinweis ab 2, Warnung ab 3 Standardfehlern Abstand zur Basis; dazu feste Plausibilitätsgrenzen.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam, ratePlayer } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { MIND_SET } from '../src/sim/mind.js';
import { lifted } from '../src/sim/niveau.js';
import { PITCHES } from '../src/sim/pitch.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

const SELF = new URL(import.meta.url).pathname;
const BASE = new URL('../tests/fixtures/qa-baseline.json', import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['grossfeld', 'grossfeld', 5]];
const N = 320, PARTS = 4, DSPAN = 0.1;
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
// Feste Plausibilitätsgrenzen (Spielwerte, Orientierung an echten Ligen, docs/BALANCING-QA-10-REGRESSION.md Abschnitt 2).
const LIMITS = { 'grossfeld.goals': [1.2, 3.5], 'grossfeld.draw': [null, 40], 'grossfeld.r': [0.2, 0.6] };

// --- Arbeiter: ein Teil der Spiele eines Formats ---
if (process.argv[2] === '--worker') {
  const [, , , pitchId, niv, from, n] = process.argv;
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const roles = [...systemFormation(format, normalizeTactic(TEAM_PRESETS[0].tactic, format).system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const rows = [];
  for (let i = +from; i < +from + +n; i++) {
    const kader = (k) => generateTeam(createRng(3000 + k), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, +niv));
    // Stärkeunterschied wie in echten Ligen: Mannschaft 0 ±DSPAN auf alle Werte außer Spielintelligenz (wie scripts/qa-tactics.mjs).
    const d = createRng(55000 + i).range(-DSPAN, DSPAN);
    const a = kader(i).map((p) => { const q = { ...p, attrs: Object.fromEntries(Object.entries(p.attrs).map(([k, v]) => [k, MIND_SET.has(k) ? v : Math.max(0.05, v + d)])) }; q.rating = ratePlayer(q, Infinity); return q; }), b = kader(i + 50000);
    const t0 = performance.now();
    const m = createMatch({ seed: 9000 + i, pitch, human: false, teams: [{ ...TEAM_PRESETS[0], players: a }, { ...TEAM_PRESETS[1], players: b }] });
    const xi = [0, 1].map((t) => { const ps = m.players.filter((p) => p.team === t); return ps.reduce((s, p) => s + (p.rating ?? 0), 0) / ps.length; });
    let steps = 0;
    while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); m.events.length = 0; steps++; }
    const st = m.stats.teams, an = m.an?.teams;
    rows.push({ s: [...m.score], d: xi[0] - xi[1], sh: st[0].shots + st[1].shots, fo: st[0].fouls + st[1].fouls, y: st[0].yellow + st[1].yellow, r: st[0].red + st[1].red,
      pass: an ? an[0].pass + an[1].pass : 0, ok: an ? an[0].passOk + an[1].passOk : 0, ms: performance.now() - t0, steps });
  }
  process.stdout.write(JSON.stringify(rows));
  process.exit(0);
}

const run = (args) => new Promise((res, rej) => {
  const p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.on('close', (c) => (c === 0 ? res(out) : rej(new Error(`${args.join(' ')} → ${c}`))));
});
async function pool(jobs, k = PARTS) { // höchstens k Prozesse zugleich
  const out = new Array(jobs.length); let next = 0;
  await Promise.all(Array.from({ length: k }, async () => { while (next < jobs.length) { const j = next++; out[j] = await run(jobs[j]); } }));
  return out;
}

// --- Kennzahlen mit Standardfehler ---
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sdOf = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const M = (a) => [mean(a), sdOf(a) / Math.sqrt(a.length)];
const P = (a) => { const p = mean(a.map((x) => (x ? 1 : 0))); return [100 * p, 100 * Math.sqrt((p * (1 - p)) / a.length)]; };
function corr(x, y) { const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0; x.forEach((v, i) => { a += (v - mx) * (y[i] - my); b += (v - mx) ** 2; c += (y[i] - my) ** 2; }); const r = a / Math.sqrt(b * c); return [r, (1 - r * r) / Math.sqrt(x.length - 3)]; }
function metrics(rows) {
  const g = rows.map((r) => r.s[0] + r.s[1]);
  return {
    goals: M(g), nil: P(g.map((x) => x === 0)), five: P(g.map((x) => x >= 5)),
    home: P(rows.map((r) => r.s[0] > r.s[1])), draw: P(rows.map((r) => r.s[0] === r.s[1])), away: P(rows.map((r) => r.s[0] < r.s[1])),
    homeGoals: M(rows.map((r) => r.s[0] - r.s[1])), r: corr(rows.map((r) => r.d), rows.map((r) => r.s[0] - r.s[1])),
    shots: M(rows.map((r) => r.sh)), passes: M(rows.map((r) => r.pass)), passPct: (() => { const n = rows.reduce((a, r) => a + r.pass, 0), p = rows.reduce((a, r) => a + r.ok, 0) / Math.max(1, n); return [100 * p, 100 * Math.sqrt((p * (1 - p)) / Math.max(1, n))]; })(),
    fouls: M(rows.map((r) => r.fo)), yellow: M(rows.map((r) => r.y)), red: M(rows.map((r) => r.r)),
    dist: [0, 1, 2, 3, 4, 5, 6].map((k) => g.filter((x) => (k === 6 ? x >= 6 : x === k)).length),
    usPerStep: [rows.reduce((s, r) => s + r.ms, 0) / rows.reduce((s, r) => s + r.steps, 0) * 1000, null],
  };
}
// χ²-Abstand der Torverteilung zur Basis (Anteile der Basis als Erwartung); p über Wilson–Hilferty genähert.
function chi2(obs, base) {
  const n = obs.reduce((a, b) => a + b, 0), nb = base.reduce((a, b) => a + b, 0);
  let x = 0, df = -1;
  base.forEach((b, i) => { const e = (b / nb) * n; if (e >= 1) { x += (obs[i] - e) ** 2 / e; df++; } });
  const z = (Math.cbrt(x / df) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df));
  return { x, df, p: 0.5 * erfc(z / Math.SQRT2) };
}
function erfc(x) { const t = 1 / (1 + 0.5 * Math.abs(x)); const r = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? r : 2 - r; }

// --- Vollstufe: vorhandene Messskripte mit kleinen Spielzahlen ---
async function full() {
  const dir = mkdtempSync(join(tmpdir(), 'qa-regress-'));
  try {
    const out = {};
    const script = (s) => new URL(`./${s}`, import.meta.url).pathname;
    for (const [label, pitch, niv] of FORMATS) {
      const parts = await pool([0, 300, 600, 900].map((from) => [script('qa-tactics.mjs'), 'run', pitch, String(niv), '300', String(from)]));
      const files = parts.map((txt, i) => { const f = join(dir, `tac-${label}-${i}.json`); writeFileSync(f, txt); return f; });
      const sum = JSON.parse(execFileSync(process.execPath, [script('qa-tactics.mjs'), 'sum', ...files], { encoding: 'utf8' }));
      const best = Object.entries(sum.approaches).sort((a, b) => b[1][0] - a[1][0])[0][0];
      // Dominanz (I16): schlägt jede andere Spielweise UND liegt mit mindestens 3 Standardfehlern vorn (sonst bei 1 200 Spielen Zufall).
      const beatsAll = Object.entries(sum.matrix[best]).every(([o, c]) => o === best || (c && c[0] > 0)) && sum.approaches[best][0] >= 3 * sum.approaches[best][1];
      out[`taktik.${label}`] = { best, effect: sum.approaches[best], beatsAll };
    }
    {
      const parts = await pool([0, 40].map((from) => [script('qa-attr-exp.mjs'), 'types', 'grossfeld', '5', '40', String(from)]));
      const files = parts.map((txt, i) => { const f = join(dir, `types-${i}.json`); writeFileSync(f, txt); return f; });
      const sum = JSON.parse(execFileSync(process.execPath, [script('qa-attr-exp.mjs'), 'sum', ...files], { encoding: 'utf8' }));
      out['typen.grossfeld'] = Object.fromEntries(Object.entries(sum.types).map(([t, r]) => [t, [r.gd, r.se]]));
    }
    for (const [label, pitch, niv] of [FORMATS[0], FORMATS[2]]) {
      const parts = await pool([0, 20, 40, 60].map((from) => [script('qa-extreme.mjs'), 'run', pitch, String(niv), '20', String(from), 'gleich,drei_niveaus_hoeher,unterzahl_ab_anpfiff,fitness_60']));
      const files = parts.map((txt, i) => { const f = join(dir, `ext-${label}-${i}.json`); writeFileSync(f, txt); return f; });
      const sum = JSON.parse(execFileSync(process.execPath, [script('qa-extreme.mjs'), 'sum', ...files], { encoding: 'utf8' }));
      out[`extrem.${label}`] = Object.fromEntries(Object.entries(sum.cases).map(([c, r]) => [c, [r.gd, r.se]]));
    }
    return out;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

// --- Ablauf ---
const t0 = performance.now();
const FULL = process.argv.includes('--full');
const result = { at: new Date().toISOString(), n: N, formats: {}, full: null };
for (const [label, pitch, niv] of FORMATS) {
  const per = N / PARTS;
  const parts = await pool(Array.from({ length: PARTS }, (_, k) => [SELF, '--worker', pitch, String(niv), String(k * per), String(per)]));
  result.formats[label] = metrics(parts.flatMap((t) => JSON.parse(t)));
}
if (FULL) result.full = await full();
result.seconds = Math.round((performance.now() - t0) / 1000);

if (process.argv.includes('--write-baseline')) {
  writeFileSync(BASE, JSON.stringify(result, null, 1) + '\n');
  console.log(`Basis geschrieben: ${BASE} (${result.seconds} s)`);
  process.exit(0);
}

// --- Vergleich ---
const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : null;
const lines = [], worst = { warn: 0, hint: 0 };
const fmt = (x, d = 2) => (x == null ? '–' : x.toFixed(d).replace('.', ','));
function flag(name, [v, se], b) {
  let level = 'ok', z = null, note = '';
  if (b && se != null && b[1] != null) { z = (v - b[0]) / Math.sqrt(se * se + b[1] * b[1] || 1e-12); if (Math.abs(z) >= 3) level = 'WARNUNG'; else if (Math.abs(z) >= 2) level = 'Hinweis'; }
  if (b && se == null && b[0]) { const rel = v / b[0] - 1; if (rel > 0.25) { level = 'WARNUNG'; note = ` (+${Math.round(rel * 100)} % Laufzeit)`; } }
  const lim = LIMITS[name];
  if (lim && ((lim[0] != null && v < lim[0]) || (lim[1] != null && v > lim[1]))) { level = 'WARNUNG'; note += ` (außerhalb ${lim[0] ?? '–'} … ${lim[1] ?? '–'})`; }
  if (level === 'WARNUNG') worst.warn++; else if (level === 'Hinweis') worst.hint++;
  lines.push(`${level.padEnd(8)} ${name.padEnd(22)} ${fmt(v)}${se != null ? ' ± ' + fmt(se) : ''}   Basis ${b ? fmt(b[0]) : '–'}${z != null ? `   z ${fmt(z, 1)}` : ''}${note}`);
}
for (const [label, m] of Object.entries(result.formats)) {
  const b = base?.formats?.[label];
  for (const k of ['goals', 'nil', 'five', 'home', 'draw', 'away', 'homeGoals', 'r', 'shots', 'passes', 'passPct', 'fouls', 'yellow', 'red', 'usPerStep']) flag(`${label}.${k}`, m[k], b?.[k]);
  if (b?.dist) { const c = chi2(m.dist, b.dist); const level = c.p < 0.001 ? 'WARNUNG' : c.p < 0.01 ? 'Hinweis' : 'ok'; if (level === 'WARNUNG') worst.warn++; else if (level === 'Hinweis') worst.hint++; lines.push(`${level.padEnd(8)} ${(label + '.torverteilung').padEnd(22)} χ² ${fmt(c.x, 1)} (df ${c.df}), p ${c.p.toExponential(1)}`); }
}
if (result.full) {
  for (const [k, v] of Object.entries(result.full)) {
    if (k.startsWith('taktik.')) { const level = v.beatsAll ? 'WARNUNG' : 'ok'; if (v.beatsAll) worst.warn++; lines.push(`${level.padEnd(8)} ${k.padEnd(22)} beste ${v.best} ${fmt(v.effect[0])} ± ${fmt(v.effect[1])}${v.beatsAll ? ' – schlägt alle anderen (I16)' : ''}`); }
    else for (const [c, val] of Object.entries(v)) {
      flag(`${k}.${c}`, val, base?.full?.[k]?.[c]);
      if (k.startsWith('typen.') && Math.abs(val[0]) > 0.4) { worst.warn++; lines.push(`WARNUNG  ${k}.${c} über ±0,4`); }
      if (c.startsWith('unterzahl') && Math.abs(val[0]) < 2 * val[1]) { worst.warn++; lines.push(`WARNUNG  ${k}.${c} ohne messbare Wirkung (I17)`); }
    }
  }
}
console.log(`Regressionsprüfung ${FULL ? 'voll' : 'schnell'} – ${N} Spiele je Format, ${result.seconds} s${base ? '' : ' – keine Basis vorhanden'}`);
for (const l of lines) console.log(l);
console.log(`\n${worst.warn} Warnung(en), ${worst.hint} Hinweis(e). Meldungen sind Prüfaufträge, keine Fehler; siehe docs/BALANCING-QA-10-REGRESSION.md.`);
const jsonOut = process.argv.find((a) => a.startsWith('--json='))?.split('=')[1];
if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ result, lines, worst }, null, 1));
process.exit(process.argv.includes('--strict') && worst.warn ? 1 : 0);
