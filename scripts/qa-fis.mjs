// FIS 2.0 Messrahmen (docs/FIS-2.0-01-ARCHITEKTUR.md Abschnitt 8, Roadmap-Schritt 2): misst die Vergleichstests A–I des Masterprompts
// (docs/FIS-2.0-MASTERPROMPT.md Abschnitt 20) mit festen Seeds und festen Kadern und vergleicht mit einer gespeicherten Basis.
// Liest nur – ändert keinen Spielcode, zieht keinen Zufall aus dem Spiel (Beobachtung zwischen den Schritten).
//   node scripts/qa-fis.mjs                    alle Formate, alle Tests (ca. 23 min auf 4 Kernen)
//   node scripts/qa-fis.mjs --quick            ein Viertel der Spiele (Überblick, nicht für die Basis)
//   node scripts/qa-fis.mjs --formats=grossfeld,7er   nur diese Formate
//   node scripts/qa-fis.mjs --write-baseline   Basis neu schreiben (tests/fixtures/qa-fis-baseline.json) – nur mit Freigabe
//   node scripts/qa-fis.mjs --json=out.json    Ergebnis zusätzlich als Datei
//   node scripts/qa-fis.mjs --set="src/sim/intent.js#INTENT.on=true"   mit gesetzten Schaltern messen (mehrere mit ;)
//
// Tests (alle Spiele ohne KI-Trainer, damit Stil und Befehle nicht im Spiel umgestellt werden):
//   A Klasse      – zentraler Mittelfeldspieler von Mannschaft 0: Technik, Passen, Spielintelligenz −0,3 / ±0 / +0,3; Werte dieses Spielers
//                   (ohne Wechselbank auf beiden Seiten, damit er das ganze Spiel spielt)
//   B Taktik      – gleiche Kader, Mannschaft 0 spielt Stil X, Mannschaft 1 „ausgewogen“; Werte von Mannschaft 0
//   C Disziplin   – Befehl „kompakt“ für Mannschaft 0 gegen ohne Befehl: Formtreue (Abstand zum Aufgabenpunkt, Tiefe, Breite).
//                   Einen Disziplinwert je Spieler gibt es erst mit FIS-Schritt 6.4; bis dahin misst C, ob ein Formbefehl umgesetzt wird.
//   D Pressing    – Hohes Pressing gegen Kurzpass / gegen direktes Spiel, Kontrolle „ausgewogen“ gegen Kurzpass
//   E Stärke      – Mannschaft 0 auf Niveau n, Mannschaft 1 auf n + 3; Werte beider Mannschaften
//   F Umschalten  – aus den Kontrollspielen von B (ausgewogen gegen ausgewogen): Zeit bis Gegendruck, Rückgewinn < 5 s, Abschluss < 10 s
//   G Formate     – alles je Format (5er, 7er, 9er, Großfeld)
//   H Determinismus – je Format 2 Seeds zweimal und einmal ohne Analytics: gleiche Ereignisfolge (Prüfsumme)
//   I Rechenzeit  – ms je Spiel und µs je Schritt aus allen Spielen
//
// Herkunft der Werte: MEASURED (Ereignis gezählt), DERIVED (aus Positionen/Protokoll mit dokumentierter Schwelle), MODELED (Modell).
// Schwellen (Spielwerte, nicht gemessen): Gegendruck-Radius PRESS_R · halbe Länge (Großfeld 7,9 m), Rückgewinn 5 s, Konter 10 s,
// Kompaktheit alle 0,5 s im Spiel. PPDA-artig: Pässe des Gegners in seinen ersten zwei Dritteln je eigenem Ballgewinn in
// den vorderen zwei Dritteln (DERIVED, nicht identisch mit der Opta-Definition).
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { lifted } from '../src/sim/niveau.js';
import { PITCHES } from '../src/sim/pitch.js';
import { setOrder } from '../src/sim/plan.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';
import { AN } from '../src/sim/analytics.js';
import { attackDir } from '../src/sim/players.js';

// Schalter für einen Messlauf (gilt auch in den Arbeitsprozessen, über die Umgebung): --set="src/sim/intent.js#INTENT.on=true;…"
const setArg = process.argv.find((a) => a.startsWith('--set='))?.slice(6);
if (setArg) process.env.QA_SET = setArg;
const SET = process.env.QA_SET ?? '';
for (const part of SET.split(';').filter(Boolean)) {
  const [lhs, val] = part.split('=');
  const [file, path] = lhs.split('#');
  const mod = await import(new URL(`../${file}`, import.meta.url));
  const keys = path.split('.');
  let o = mod;
  for (const k of keys.slice(0, -1)) o = o[k];
  o[keys.at(-1)] = JSON.parse(val);
}

const SELF = new URL(import.meta.url).pathname;
const BASE = new URL('../tests/fixtures/qa-fis-baseline.json', import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const PRESS_R = 0.15, REGAIN = 5, COUNTER = 10, SAMPLE_STEPS = 30;
const A_KEYS = ['technique', 'passing', 'vision', 'anticipation', 'positioning'];
// Tests und Varianten: Spiele je Variante (volle Stufe).
const TESTS = {
  A: { n: 60, variants: ['minus', 'basis', 'plus'] },
  B: { n: 30, variants: ['ausgewogen', 'kurzpass', 'konter', 'pressing', 'mauern', 'fluegel'] },
  C: { n: 30, variants: ['ohne', 'kompakt'] },
  D: { n: 30, variants: ['kontrolle', 'press_kurz', 'press_direkt'] },
  E: { n: 40, variants: ['n_plus3'] },
};
const SEED0 = { A: 20000, B: 21000, C: 22000, D: 23000, E: 24000 };
const PARTS = 4;

// --- Ein Spiel aufsetzen ---
function setup(test, variant, pitchId, niv, i) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const tactic0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, tactic0.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = (k, n = niv) => generateTeam(createRng(3000 + k), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, n));
  const same = test === 'B' || test === 'C' || test === 'D';
  const a = kader(i), b = same ? kader(i) : test === 'E' ? kader(i + 50000, niv + 3) : kader(i + 50000);
  const style0 = test === 'B' ? variant : test === 'D' && variant !== 'kontrolle' ? 'pressing' : 'ausgewogen';
  const style1 = test === 'D' && variant !== 'press_direkt' ? 'kurzpass' : 'ausgewogen';
  const m = createMatch({ seed: SEED0[test] + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: a, tactic: { system: tactic0.system, style: style0 } }, { ...TEAM_PRESETS[1], players: b, tactic: { system: tactic0.system, style: style1 } }] });
  if (test === 'C' && variant === 'kompakt') setOrder(m, 0, 'shape', 'kompakt');
  if (test === 'D' && variant === 'press_direkt') setOrder(m, 1, 'build', 'direkt');
  let focus = null;
  if (test === 'A') {
    m.bench = [[], []]; // ohne Wechsel: der beobachtete Spieler bleibt auf dem Platz (beide Seiten gleich)
    focus = m.players.filter((p) => p.team === 0 && p.role === 'mid').sort((x, y) => Math.abs(x.formationEntry.z) - Math.abs(y.formationEntry.z) || x.formationEntry.x - y.formationEntry.x)[0]
      ?? m.players.find((p) => p.team === 0 && p.role !== 'gk');
    const d = variant === 'minus' ? -0.3 : variant === 'plus' ? 0.3 : 0;
    for (const k of A_KEYS) if (focus.attrs[k] != null) focus.attrs[k] = Math.max(0.05, focus.attrs[k] + d);
  }
  return { m, focus };
}

// --- Ein Spiel beobachten (nur lesen) ---
function play(m, focus, { hash = false } = {}) {
  const hl = m.pitch.halfLength, R = PRESS_R * hl;
  const comp = [0, 1].map(() => ({ n: 0, depth: 0, width: 0, nOff: 0, depthOff: 0, widthOff: 0, task: 0, nTask: 0 }));
  const trans = [0, 1].map(() => ({ n: 0, pressT: 0, pressN: 0 }));
  const windows = [];
  let seen = 0, steps = 0, h = 0x811c9dc5;
  const ev = [0, 1].map(() => ({ cross: 0, long: 0, through: 0 }));
  const t0 = performance.now();
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    steps++;
    for (const e of m.events) {
      if (hash) { const s = `${e.type}|${e.playerId ?? ''}|${e.team ?? ''}|${steps}`; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 0x01000193) >>> 0; }
      if (e.type === 'pass') {
        const p = m.players.find((q) => q.id === e.playerId);
        if (!p) continue;
        if (e.cross) ev[p.team].cross++;
        else if (e.lofted) ev[p.team].long++;
        if (e.through) ev[p.team].through++;
      }
    }
    m.events.length = 0;
    if (m.phase !== 'play') continue;
    // Kompaktheit und Formtreue (DERIVED), alle 0,5 s.
    if (steps % SAMPLE_STEPS === 0) {
      for (let t = 0; t < 2; t++) {
        const mine = m.players.filter((p) => p.team === t && p.role !== 'gk' && p.state === 'normal');
        if (mine.length < 2) continue;
        const s = attackDir(m, t);
        const xs = mine.map((p) => p.pos.x * s), zs = mine.map((p) => p.pos.z);
        const depth = Math.max(...xs) - Math.min(...xs), width = Math.max(...zs) - Math.min(...zs);
        const c = comp[t];
        if (m.lastTouchTeam === t) { c.nOff++; c.depthOff += depth; c.widthOff += width; } else { c.n++; c.depth += depth; c.width += width; }
        for (const p of mine) {
          const g = m.tactics?.[p.id];
          if (g && (g.type === 'zone' || g.type === 'mark' || g.type === 'cover')) { c.task += Math.hypot(g.x - p.pos.x, g.z - p.pos.z); c.nTask++; }
        }
      }
    }
    // Umschalten (DERIVED): neue Ballverluste aus dem Protokoll.
    const tos = m.log?.turnovers ?? [];
    for (; seen < tos.length; seen++) {
      const to = tos[seen];
      windows.push({ loser: 1 - to.to, t0: to.t, done: false });
      trans[1 - to.to].n++;
    }
    for (const w of windows) {
      if (w.done) continue;
      if (m.time - w.t0 > COUNTER) { w.done = true; continue; }
      const near = m.players.filter((p) => p.team === w.loser && p.role !== 'gk' && Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z) < R).length;
      if (near >= 3) { w.done = true; trans[w.loser].pressT += m.time - w.t0; trans[w.loser].pressN++; }
    }
  }
  const ms = performance.now() - t0;
  const log = m.log, an = m.an;
  const team = (t) => {
    const poss = log.poss.filter((p) => p.team === t);
    const myTo = log.turnovers.filter((x) => x.to === t);
    const lost = log.turnovers.filter((x) => x.to !== t);
    const regain = lost.filter((x) => log.turnovers.some((y) => y.to === t && y.t > x.t && y.t - x.t <= REGAIN)).length;
    const counter = myTo.filter((x) => log.shots.some((s) => s.team === t && s.t > x.t && s.t - x.t <= COUNTER)).length;
    const oppPasses = log.passes.filter((p) => p.team !== t && p.third !== 'att').length;
    const fwdWins = myTo.filter((x) => x.third !== 'def').length;
    const tt = an?.teams[t];
    const own = tt ? tt.third.reduce((s, x) => s + x, 0) : 0, all = an ? own + an.teams[1 - t].third.reduce((s, x) => s + x, 0) : 0;
    const c = comp[t], tr = trans[t];
    return {
      goals: m.score[t], xg: tt?.xg ?? 0, shots: tt?.shots ?? 0, pass: tt?.pass ?? 0,
      passPct: tt?.pass ? (100 * tt.passOk) / tt.pass : null, pressPct: tt?.pressPass ? (100 * tt.pressPassOk) / tt.pressPass : null,
      duelPct: tt && tt.duelWon + tt.duelLost ? (100 * tt.duelWon) / (tt.duelWon + tt.duelLost) : null,
      loose: tt?.loose ?? 0, lines: tt?.lines ?? 0,
      possPct: all ? (100 * own) / all : null, tilt: an && tt.third[2] + an.teams[1 - t].third[2] ? (100 * tt.third[2]) / (tt.third[2] + an.teams[1 - t].third[2]) : null,
      passPerPoss: poss.length ? poss.reduce((s, p) => s + p.passes, 0) / poss.length : null,
      highWins: myTo.filter((x) => x.third === 'att').length, ppda: fwdWins ? oppPasses / fwdWins : null,
      cross: ev[t].cross, long: ev[t].long, through: ev[t].through,
      depthDef: c.n ? c.depth / c.n : null, widthDef: c.n ? c.width / c.n : null, depthOff: c.nOff ? c.depthOff / c.nOff : null, widthOff: c.nOff ? c.widthOff / c.nOff : null,
      taskDist: c.nTask ? c.task / c.nTask : null,
      pressTime: tr.pressN ? tr.pressT / tr.pressN : null, pressShare: tr.n ? (100 * tr.pressN) / tr.n : null,
      regain5: lost.length ? (100 * regain) / lost.length : null, counter10: myTo.length ? (100 * counter) / myTo.length : null,
    };
  };
  const row = { teams: [team(0), team(1)], ms, steps, hash: hash ? h : null };
  if (focus) {
    const r = an?.players[focus.id] ?? {};
    const mine = log.passes.filter((p) => p.kicker === focus.id);
    row.focus = { pass: r.pass ?? 0, passPct: r.pass ? (100 * r.passOk) / r.pass : null, pressPct: r.pressPass ? (100 * r.pressPassOk) / r.pressPass : null,
      lines: r.lines ?? 0, packing: r.packing ?? 0, through: mine.filter((p) => p.through).length, duelLost: r.duelLost ?? 0, xa: r.xa ?? 0, loose: r.loose ?? 0 };
  }
  return row;
}

// --- Arbeiter ---
if (process.argv[2] === '--worker') {
  const [, , , test, variant, pitchId, niv, from, n] = process.argv;
  const rows = [];
  if (test === 'H') {
    for (let i = +from; i < +from + +n; i++) {
      const runs = [true, true, false].map((anOn) => { AN.on = anOn; const { m } = setup('B', 'ausgewogen', pitchId, +niv, 900 + i); const r = play(m, null, { hash: true }); return { hash: r.hash, score: r.teams.map((t) => t.goals) }; });
      AN.on = true;
      rows.push({ same: runs[0].hash === runs[1].hash && runs[0].score.join() === runs[1].score.join(), sameNoAn: runs[0].hash === runs[2].hash });
    }
  } else for (let i = +from; i < +from + +n; i++) { const { m, focus } = setup(test, variant, pitchId, +niv, i); rows.push(play(m, focus)); }
  process.stdout.write(JSON.stringify(rows));
  process.exit(0);
}

const run = (args) => new Promise((res, rej) => {
  const p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.on('close', (c) => (c === 0 ? res(out) : rej(new Error(`${args.join(' ')} → ${c}`))));
});
async function pool(jobs, k = PARTS) {
  const out = new Array(jobs.length); let next = 0;
  await Promise.all(Array.from({ length: k }, async () => { while (next < jobs.length) { const j = next++; out[j] = await run(jobs[j]); } }));
  return out;
}

// --- Statistik ---
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const sdOf = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const M = (a) => { const v = a.filter((x) => x != null && Number.isFinite(x)); return v.length ? [mean(v), v.length > 1 ? sdOf(v) / Math.sqrt(v.length) : null] : [null, null]; };
const agg = (objs) => (objs.length ? Object.fromEntries(Object.keys(objs[0]).map((k) => [k, M(objs.map((o) => o[k]))])) : {});
const diff = (a, b) => Object.fromEntries(Object.keys(a).filter((k) => a[k][0] != null && b[k]?.[0] != null).map((k) => [k, [a[k][0] - b[k][0], Math.sqrt((a[k][1] ?? 0) ** 2 + (b[k][1] ?? 0) ** 2)]]));

// Welche Kennzahlen je Test berichtet werden (Herkunft in Klammern in der Ausgabe).
const SHOW = {
  A: ['pass', 'passPct', 'pressPct', 'lines', 'packing', 'through', 'duelLost', 'xa', 'loose'],
  B: ['possPct', 'passPerPoss', 'passPct', 'tilt', 'highWins', 'ppda', 'cross', 'long', 'through', 'depthDef', 'widthDef', 'shots', 'xg', 'goals'],
  C: ['depthDef', 'widthDef', 'depthOff', 'widthOff', 'taskDist', 'passPct', 'goals'],
  D: ['highWins', 'ppda', 'pressShare', 'pressTime', 'goals', 'xg'],
  Dopp: ['passPct', 'pressPct', 'passPerPoss', 'goals', 'xg'],
  E: ['passPct', 'pressPct', 'duelPct', 'passPerPoss', 'loose', 'shots', 'xg', 'goals'],
  F: ['pressTime', 'pressShare', 'regain5', 'counter10'],
};
const SRC = { pass: 'M', shots: 'M', goals: 'M', cross: 'M', long: 'M', through: 'M', xg: 'Mo', xa: 'Mo', pressPct: 'Mo' };
const src = (k) => (SRC[k] === 'M' ? 'MEASURED' : SRC[k] === 'Mo' ? 'MODELED' : 'DERIVED');

// --- Ablauf ---
const QUICK = process.argv.includes('--quick');
const only = process.argv.find((a) => a.startsWith('--formats='))?.split('=')[1]?.split(',');
const formats = FORMATS.filter(([label]) => !only || only.includes(label));
const t0 = performance.now();
const result = { at: new Date().toISOString(), quick: QUICK, set: SET || null, formats: {} };
for (const [label, pitch, niv] of formats) {
  const jobs = [], keys = [];
  for (const [test, { n, variants }] of Object.entries(TESTS)) {
    const N = QUICK ? Math.max(4, Math.round(n / 4)) : n, per = Math.ceil(N / PARTS);
    for (const v of variants) for (let k = 0; k < PARTS; k++) { const from = k * per, cnt = Math.min(per, N - from); if (cnt > 0) { jobs.push([SELF, '--worker', test, v, pitch, String(niv), String(from), String(cnt)]); keys.push([test, v]); } }
  }
  jobs.push([SELF, '--worker', 'H', '-', pitch, String(niv), '0', '2']); keys.push(['H', '-']);
  const out = await pool(jobs);
  const rows = {};
  out.forEach((txt, j) => { const [t, v] = keys[j]; ((rows[t] ??= {})[v] ??= []).push(...JSON.parse(txt)); });
  const R = {};
  const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k]).map((k) => [k, o[k]]));
  R.A = Object.fromEntries(TESTS.A.variants.map((v) => [v, pick(agg(rows.A[v].map((r) => r.focus)), SHOW.A)]));
  R.A.effekt = diff(R.A.plus, R.A.minus);
  R.B = Object.fromEntries(TESTS.B.variants.map((v) => [v, pick(agg(rows.B[v].map((r) => r.teams[0])), SHOW.B)]));
  for (const v of TESTS.B.variants.slice(1)) R.B[`${v}−ausgewogen`] = diff(R.B[v], R.B.ausgewogen);
  R.C = Object.fromEntries(TESTS.C.variants.map((v) => [v, pick(agg(rows.C[v].map((r) => r.teams[0])), SHOW.C)]));
  R.C.effekt = diff(R.C.kompakt, R.C.ohne);
  R.D = {};
  for (const v of TESTS.D.variants) { R.D[v] = pick(agg(rows.D[v].map((r) => r.teams[0])), SHOW.D); R.D[`${v}.gegner`] = pick(agg(rows.D[v].map((r) => r.teams[1])), SHOW.Dopp); }
  R.E = { schwach: pick(agg(rows.E.n_plus3.map((r) => r.teams[0])), SHOW.E), stark: pick(agg(rows.E.n_plus3.map((r) => r.teams[1])), SHOW.E) };
  R.E.effekt = diff(R.E.stark, R.E.schwach);
  R.F = { beide: pick(agg(rows.B.ausgewogen.flatMap((r) => r.teams)), SHOW.F) };
  R.H = { gleich: rows.H['-'].every((r) => r.same), ohneAnalytics: rows.H['-'].every((r) => r.sameNoAn), spiele: rows.H['-'].length };
  const all = Object.entries(rows).filter(([t]) => t !== 'H').flatMap(([, vs]) => Object.values(vs).flat());
  R.I = { msMatch: M(all.map((r) => r.ms)), usStep: [(all.reduce((s, r) => s + r.ms, 0) / all.reduce((s, r) => s + r.steps, 0)) * 1000, null], spiele: all.length };
  result.formats[label] = R;
}
result.seconds = Math.round((performance.now() - t0) / 1000);

if (process.argv.includes('--write-baseline')) {
  if (QUICK) { console.error('Basis nur aus der vollen Stufe (ohne --quick).'); process.exit(1); }
  if (SET) { console.error('Basis nur ohne --set (Stand der Schalter im Code).'); process.exit(1); }
  writeFileSync(BASE, JSON.stringify(result, null, 1) + '\n');
  console.log(`Basis geschrieben: ${BASE} (${result.seconds} s)`);
}

// --- Ausgabe und Vergleich mit der Basis ---
const base = existsSync(BASE) && !process.argv.includes('--write-baseline') ? JSON.parse(readFileSync(BASE, 'utf8')) : null;
const fmt = (x, d = 2) => (x == null ? '–' : x.toFixed(d).replace('.', ','));
let warn = 0, hint = 0;
for (const [label, R] of Object.entries(result.formats)) {
  console.log(`\n=== ${label} ===`);
  for (const test of ['A', 'B', 'C', 'D', 'E', 'F']) {
    for (const [v, ms] of Object.entries(R[test])) {
      const parts = Object.entries(ms).map(([k, [x, se]]) => {
        const b = base?.formats?.[label]?.[test]?.[v]?.[k];
        let flag = '';
        if (b && b[0] != null && x != null && se != null && b[1] != null) {
          const z = (x - b[0]) / Math.sqrt(se * se + b[1] * b[1] || 1e-12);
          if (Math.abs(z) >= 3) { flag = ' !!'; warn++; } else if (Math.abs(z) >= 2) { flag = ' !'; hint++; }
        }
        return `${k}${src(k) === 'DERIVED' ? '' : src(k) === 'MODELED' ? '*' : '°'} ${fmt(x)}±${fmt(se)}${flag}`;
      });
      console.log(`${test} ${v.padEnd(22)} ${parts.join(' · ')}`);
    }
  }
  console.log(`H gleicher Seed gleiche Folge: ${R.H.gleich ? 'ja' : 'NEIN'} · ohne Analytics gleich: ${R.H.ohneAnalytics ? 'ja' : 'NEIN'} (${R.H.spiele} Seeds)`);
  const bi = base?.formats?.[label]?.I;
  console.log(`I ${fmt(R.I.msMatch[0], 0)} ms je Spiel, ${fmt(R.I.usStep[0], 1)} µs je Schritt (${R.I.spiele} Spiele)${bi ? ` – Basis ${fmt(bi.msMatch[0], 0)} ms (${fmt((100 * R.I.msMatch[0]) / bi.msMatch[0] - 100, 0)} %)` : ''}`);
  if (!R.H.gleich || !R.H.ohneAnalytics) warn++;
}
if (SET) console.log(`\nSchalter: ${SET}`);
console.log(`\nLegende: ° MEASURED, * MODELED, sonst DERIVED; ! ≥ 2, !! ≥ 3 Standardfehler zur Basis. ${base ? `${warn} Warnungen, ${hint} Hinweise.` : 'Keine Basis.'} (${result.seconds} s)`);
const jsonOut = process.argv.find((a) => a.startsWith('--json='))?.split('=')[1];
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(result, null, 1));
