// Balancing & Simulation QA, Phase 8: baut die Datendateien des Statistik-Berichts (Artefakt „Balancing-QA Statistik“) aus den
// Messdateien der Schritte A1 bis Phase 7. Nur Auswertung.
//   node scripts/qa-stats.mjs <Messordner>   → <Messordner>/stats/*.json ({rows, meta})
// Eingaben: qa/base-*, qa/lv3-*, qa/lv4-* (scripts/qa-league.mjs, Kleinfeld und 9er), qa4/on-* (Großfeld nach Korrektur B1),
// ref/*.csv (football-data.co.uk), a2/fit5.json, a2/fit8.json, tac/sum_*.json, ext/sum_*.json, car/devcheck.json, car/*.jsonl.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
const S = process.argv[2], OUT = `${S}/stats`;
mkdirSync(OUT, { recursive: true });
const CODE = readFileSync(new URL(import.meta.url), 'utf8');
const lines = (f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const files = (dir, pre) => readdirSync(`${S}/${dir}`).filter((f) => f.startsWith(pre) && f.endsWith('.jsonl')).map((f) => `${S}/${dir}/${f}`);
const r3 = (x) => Math.round(x * 1000) / 1000;
const save = (name, rows, input) => writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ rows, meta: [{ label: 'build-stats.mjs', value: CODE, type: 'code', lang: 'javascript' }, { label: 'Input', value: input }] }));

// --- Spiele und Tabellen der Engine ---
function load(dir, pre, skipFirst) {
  const m = [], s = [];
  for (const f of files(dir, pre)) {
    const all = lines(f), first = Math.min(...all.filter((o) => o.k === 'm').map((o) => o.season));
    for (const o of all) { if (skipFirst && o.season === first) continue; if (o.k === 'm') m.push(o); else if (o.k === 's') s.push(o); }
  }
  return { m, s };
}
const base = load('qa', 'base-', false), l3 = load('qa', 'lv3-', true), l4 = load('qa', 'lv4-', true), big = load('qa4', 'on-', true);
const groups = {
  '4er': base.m.filter((o) => o.fmt === 4), '5er': base.m.filter((o) => o.fmt === 5), '7er': [...l3.m, ...l4.m].filter((o) => o.fmt === 7),
  '9er': [...l4.m, ...big.m].filter((o) => o.fmt === 9), '11er': big.m.filter((o) => o.fmt === 11),
};
// --- Echte Ligen ---
const ref = [];
const refTables = [];
for (const f of readdirSync(`${S}/ref`).filter((x) => x.endsWith('.csv'))) {
  const [head, ...rows] = readFileSync(`${S}/ref/${f}`, 'latin1').split(/\r?\n/).filter(Boolean);
  const h = head.split(','), ix = (k) => h.indexOf(k);
  const pts = {};
  for (const line of rows) {
    const c = line.split(',');
    const hg = +c[ix('FTHG')], ag = +c[ix('FTAG')];
    if (!Number.isFinite(hg) || !Number.isFinite(ag) || c[ix('FTHG')] === '') continue;
    ref.push({ score: [hg, ag] });
    const H = c[ix('HomeTeam')], A = c[ix('AwayTeam')];
    pts[H] ??= { p: 0, n: 0 }; pts[A] ??= { p: 0, n: 0 };
    pts[H].p += hg > ag ? 3 : hg === ag ? 1 : 0; pts[A].p += ag > hg ? 3 : hg === ag ? 1 : 0; pts[H].n++; pts[A].n++;
  }
  refTables.push(Object.values(pts).map((x) => x.p / x.n));
}
groups['echt'] = ref;

const q = (a, p) => { const s = [...a].sort((x, y) => x - y); const i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo); };
const goalRows = [], statRows = [];
for (const [g, ms] of Object.entries(groups)) {
  const t = ms.map((o) => o.score[0] + o.score[1]), n = t.length, mu = t.reduce((a, b) => a + b, 0) / n;
  for (let k = 0; k <= 8; k++) goalRows.push({ format: g, goals: k === 8 ? '8+' : String(k), share: r3((100 * t.filter((x) => (k === 8 ? x >= 8 : x === k)).length) / n) });
  const pct = (f) => r3((100 * ms.filter(f).length) / n);
  statRows.push({ format: g, n, mean: r3(mu), median: q(t, 0.5), sd: r3(Math.sqrt(t.reduce((a, b) => a + (b - mu) ** 2, 0) / (n - 1))), p10: q(t, 0.1), p90: q(t, 0.9), p99: q(t, 0.99), max: Math.max(...t),
    nil: pct((o) => o.score[0] + o.score[1] === 0), home: pct((o) => o.score[0] > o.score[1]), draw: pct((o) => o.score[0] === o.score[1]), away: pct((o) => o.score[0] < o.score[1]),
    homeGoals: r3(ms.reduce((a, o) => a + o.score[0], 0) / n), awayGoals: r3(ms.reduce((a, o) => a + o.score[1], 0) / n) });
}
save('goals', goalRows, 'qa-league Messdateien (Kleinfeld, 9er vor B1; 11er nach B1), football-data.co.uk D1/D2/E0/E3/EC 2022/23–2024/25');
save('matchstats', statRows, 'wie goals');

// --- Tabellen: Punkte je Spiel, Meister, Letzter, Stärke gegen Platz ---
const tgroups = { 'Liga 1–2 (4er/5er)': base.s, 'Liga 3 (7er)': l3.s, 'Liga 4 (9er)': l4.s, 'Liga 5–9 (Großfeld)': big.s };
const tableRows = [], strRows = [];
const corr = (x, y) => { const mx = x.reduce((a, b) => a + b, 0) / x.length, my = y.reduce((a, b) => a + b, 0) / y.length; let sxy = 0, sx = 0, sy = 0; x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sx += (v - mx) ** 2; sy += (y[i] - my) ** 2; }); return sxy / Math.sqrt(sx * sy); };
for (const [g, ss] of Object.entries(tgroups)) {
  const champ = [], last = [], sds = [], xs = [], ys = [];
  for (const s of ss) {
    const ppg = s.rows.map((r) => r.pts / Math.max(1, r.w + r.d + r.l)), mu = ppg.reduce((a, b) => a + b, 0) / ppg.length;
    champ.push(Math.max(...ppg)); last.push(Math.min(...ppg)); sds.push(Math.sqrt(ppg.reduce((a, b) => a + (b - mu) ** 2, 0) / ppg.length));
    const ms = s.rows.reduce((a, r) => a + r.str, 0) / s.rows.length;
    for (const r of s.rows) { const rel = r.str - ms, p = (r.pos - 1) / (s.rows.length - 1); xs.push(rel); ys.push(p); strRows.push({ group: g, strRel: r3(rel), pos: r.pos, posRel: r3(p), human: r.hum }); }
  }
  const m = (a) => r3(a.reduce((x, y) => x + y, 0) / a.length);
  tableRows.push({ group: g, tables: ss.length, champPpg: m(champ), lastPpg: m(last), sdPpg: m(sds), rStrengthPos: r3(corr(xs, ys)) });
}
{
  const m = (a) => r3(a.reduce((x, y) => x + y, 0) / a.length);
  tableRows.push({ group: 'echt (5 Ligen, 15 Saisons)', tables: refTables.length, champPpg: m(refTables.map((t) => Math.max(...t))), lastPpg: m(refTables.map((t) => Math.min(...t))), sdPpg: m(refTables.map((t) => { const mu = t.reduce((a, b) => a + b, 0) / t.length; return Math.sqrt(t.reduce((a, b) => a + (b - mu) ** 2, 0) / t.length); })), rStrengthPos: null });
}
save('tables', tableRows, 'qa-league Saisonzeilen; football-data.co.uk (Punkte je Spiel aus den Ergebnissen nachgerechnet)');
save('strength', strRows, 'qa-league Saisonzeilen (Stärke = Schnitt der besten n rating, Platz)');

// --- Spielerwerte (A2 Teil 2) ---
const f5 = JSON.parse(readFileSync(`${S}/a2/fit5.json`, 'utf8')), f8 = JSON.parse(readFileSync(`${S}/a2/fit8.json`, 'utf8'));
const NAMES = { pace: 'Tempo', stamina: 'Ausdauer', technique: 'Technik', passing: 'Passen', shooting: 'Abschluss', tackling: 'Zweikampf', heading: 'Kopfball', strength: 'Körper', keeping: 'Torwartspiel' };
const ROLE = { gk: 'Tor', def: 'Abwehr', mid: 'Mittelfeld', fwd: 'Sturm' };
save('attrs', Object.keys(f5.coef).map((k) => { const [a, r] = k.split('@'); return { attr: NAMES[a], role: ROLE[r], key: k, niveau5: f5.coef[k][0], se5: f5.coef[k][1], niveau8: f8.coef[k][0], se8: f8.coef[k][1] }; }), 'scripts/qa-attr-exp.mjs reg, Großfeld, 2 × 2 000 Spiele');

// --- Taktik (Phase 4) ---
const tac = [];
for (const [f, label] of [['ascheplatz_1', '5er'], ['rasenplatz_1', '7er'], ['grossfeld_5', 'Großfeld']]) {
  const o = JSON.parse(readFileSync(`${S}/tac/sum_${f}.json`, 'utf8'));
  for (const [a, [e, se]] of Object.entries(o.approaches)) tac.push({ format: label, approach: a, effect: e, se, underdog: o.underdog[a]?.[0] ?? null, underdogSe: o.underdog[a]?.[1] ?? null });
}
save('tactics', tac, 'scripts/qa-tactics.mjs sum, 3 × 3 600 Spiele');

// --- Extremfälle (Phase 6) ---
const ext = [];
for (const [f, label] of [['ascheplatz_1', '5er'], ['grossfeld_5', 'Großfeld']]) {
  const o = JSON.parse(readFileSync(`${S}/ext/sum_${f}.json`, 'utf8'));
  for (const [c, r] of Object.entries(o.cases)) ext.push({ pitch: label, case: c, gd: r.gd, se: r.se, w: r.w, d: r.d, l: r.l, margin4: r.margin4, maxGf: r.maxGf });
}
save('extremes', ext, 'scripts/qa-extreme.mjs sum, 2 × 4 480 Spiele');

// --- Entwicklung (Phase 7) ---
const dev = JSON.parse(readFileSync(`${S}/car/devcheck.json`, 'utf8')), devRows = [];
for (const [st, v] of Object.entries(dev)) for (const [band, r] of Object.entries(v)) if (band !== 'talent') devRows.push({ league: st.replace('Stufe ', 'Liga '), band, n: r.n, mean: r.mean, big: r3(100 * r.big), stuck: r3(100 * r.stuck) });
save('development', devRows, 'scripts/development-check.mjs 60, LEVELS=1,5,8 (Zuwachs der Stärke über 8 Saisons)');

// --- Verletzungen (Phase 7) ---
const inj = [];
for (const [pre, label] of [['l1_', 'Liga 1'], ['l5_', 'ab Liga 5'], ['l9_', 'Liga 5–9']]) {
  const ss = readdirSync(`${S}/car`).filter((f) => f.startsWith(pre)).flatMap((f) => lines(`${S}/car/${f}`)).filter((o) => o.k === 's');
  const first = {}; for (const s of ss) first[s.seed] = Math.min(first[s.seed] ?? 1e9, s.season);
  const use = ss.filter((s) => pre === 'l1_' || s.season > first[s.seed]);
  const list = use.flatMap((s) => s.injuries), apps = use.reduce((a, s) => a + s.squad.reduce((b, p) => b + p.apps, 0), 0), wk = list.map((x) => x[1]).filter((x) => x != null);
  inj.push({ group: label, seasons: use.length, injuries: list.length, perApp: r3(list.length / apps), weeks: r3(wk.reduce((a, b) => a + b, 0) / wk.length), long: r3((100 * wk.filter((x) => x >= 5).length) / wk.length) });
}
save('injuries', inj, 'scripts/qa-career.mjs (Verein ohne Eingriffe), neue Verletzungen je Einsatz');
console.log('ok', readdirSync(OUT).join(' '));
