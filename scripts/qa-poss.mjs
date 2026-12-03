// FIS 2.0 Diagnose (nach Schritt 6, Nutzerauftrag 2026-12-03 „Messung“): Woran endet ein Ballbesitz?
// Liest nur – ändert keinen Spielcode, zieht keinen Zufall aus dem Spiel (Beobachtung zwischen den Schritten, wie qa-fis).
//   node scripts/qa-poss.mjs                    alle Formate, je 60 Spiele ausgewogen gegen ausgewogen (Kader wie qa-fis Test B)
//   node scripts/qa-poss.mjs --n=20 --formats=grossfeld
//   node scripts/qa-poss.mjs --set="src/sim/perception.js#PERCEPTION.on=true"   mit gesetzten Schaltern
//
// Ballbesitz = Eintrag in m.log.poss (matchlog.js: Wechsel zählt erst nach 0,7 s, Standard nach Pfiff). Ende eines Besitzes von
// Mannschaft T = Beginn des nächsten. Ursache (DERIVED, Reihenfolge der Prüfung):
//   Tor          – Besitz endete mit Tor
//   Abschluss    – letzte Aktion von T war ein Schuss (gehalten, daneben, geblockt)
//   Abseits / Foul / Aus – neuer Besitz durch Pfiff; Aus nach letzter Berührung von T (aufgeteilt nach letzter Aktion von T)
//   Torwart      – Torwart des Gegners fängt/hält
//   Pass abgefangen – Gegner berührt einen Pass von T zuerst (aufgeteilt nach Passart)
//   Zweikampf    – Tackling/Ballstochern des Gegners
//   Annahme      – Ball frei nach verpatzter Annahme von T (< 1,5 s)
//   Ball frei    – sonst frei gewordener Ball, nach letzter eigener Aktion: Pass unterwegs (abgefälscht, Streuung), Annahme < 1 s
//                  (ohne Fehler-Ereignis), beim Führen (> 1 s nach Annahme)
// Je Spiel gezählt, Mittel ± Standardfehler über die Spiele.
import { spawn } from 'node:child_process';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { lifted } from '../src/sim/niveau.js';
import { PITCHES } from '../src/sim/pitch.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';
import { dist2d } from '../src/core/math.js';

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
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const SEED0 = 21000, PARTS = 4;
const CAUSES = ['Tor', 'Abschluss', 'Abseits', 'Foul', 'Aus', 'Torwart', 'Pass abgefangen', 'Zweikampf', 'Annahme', 'Ball frei', 'sonst'];
const KINDS = ['flach', 'steil', 'hoch', 'Flanke', 'ohne Ziel'];

function setup(pitchId, niv, i) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const tactic0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, tactic0.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  return createMatch({ seed: SEED0 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: tactic0.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: tactic0.system, style: 'ausgewogen' } }] });
}

const kindOf = (e) => (e.targetId == null ? 'ohne Ziel' : e.cross ? 'Flanke' : e.through ? 'steil' : e.lofted ? 'hoch' : 'flach');
const nearestOpp = (m, team, pos) => { let d = Infinity; for (const o of m.players) if (o.team !== team && o.role !== 'gk') d = Math.min(d, dist2d(o.pos, pos)); return d; };

function play(m) {
  const acts = []; // { t, team, what: 'pass'|'shot'|'miscontrol'|'out'|'foul'|'offside', kind, press, cover, len }
  const passes = KINDS.map(() => [0, 0]);
  const ends = Object.fromEntries(CAUSES.map((c) => [c, 0]));
  const sub = {}; // Unterteilung: 'Aus|flach' usw.
  const lens = { 0: 0, 1: 0, 2: 0, '3+': 0 };
  const icept = { n: 0, press: 0, cover: 0, len: 0 };
  const allPass = { n: 0, press: 0, cover: 0, len: 0 };
  let done = 0, nPoss = 0, dur = 0;
  const kinds = []; // Passart in der Reihenfolge von m.log.passes (beide je Pass-Ereignis mit Spieler)
  const classify = (P, next) => {
    const T = P.team, before = acts.filter((a) => a.t >= P.start && a.t <= next.start + 1e-9);
    const mine = before.filter((a) => a.team === T && (a.what === 'pass' || a.what === 'shot'));
    const last = mine.at(-1);
    let c = 'sonst', k = null;
    if (P.goal) c = 'Tor';
    else if (last?.what === 'shot') c = 'Abschluss';
    else if (next.how === 'restart') {
      const stop = before.filter((a) => a.what === 'offside' || a.what === 'foul' || a.what === 'out').at(-1);
      c = !stop ? 'sonst' : stop.what === 'offside' ? 'Abseits' : stop.what === 'foul' ? 'Foul' : 'Aus';
      if (c === 'Aus') k = last && stop.t - last.t < 3 ? last.kind : 'Lauf/Abpraller';
    } else if (next.how === 'keeper') { c = 'Torwart'; k = last?.kind ?? null; }
    else if (next.how === 'intercept') { c = 'Pass abgefangen'; k = last?.kind ?? null; if (last) { icept.n++; icept.press += Math.min(last.press, 20); icept.cover += Math.min(last.cover, 20); icept.len += last.len; } }
    else if (next.how === 'tackle') c = 'Zweikampf';
    else if (next.how === 'loose') {
      const mc = before.filter((a) => a.team === T && a.what === 'miscontrol' && next.start - a.t < 1.5).length;
      c = mc ? 'Annahme' : 'Ball frei';
      const any = before.filter((a) => a.team === T && (a.what === 'pass' || a.what === 'shot' || a.what === 'touch') && a.t <= next.start + 1e-9).at(-1);
      if (!mc) k = !any ? 'ohne eigene Aktion' : any.what === 'pass' ? 'Pass ' + any.kind + ' unterwegs' : any.what === 'touch' ? (next.start - any.t < 1 ? 'Annahme < 1 s' : 'beim Führen') : 'nach Schuss';
    }
    ends[c]++;
    if (k) sub[`${c}|${k}`] = (sub[`${c}|${k}`] ?? 0) + 1;
    const n = P.passes; lens[n >= 3 ? '3+' : n]++;
    nPoss++; dur += next.start - P.start;
  };
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      const p = e.playerId ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'pass' && p) {
        const tgt = e.targetId ? m.players.find((q) => q.id === e.targetId) : null;
        const a = { t: m.time, team: p.team, what: 'pass', kind: kindOf(e), press: nearestOpp(m, p.team, p.pos), cover: tgt ? nearestOpp(m, p.team, tgt.pos) : 20, len: tgt ? dist2d(p.pos, tgt.pos) : 0 };
        acts.push(a); kinds.push(a.kind);
        allPass.n++; allPass.press += Math.min(a.press, 20); allPass.cover += Math.min(a.cover, 20); allPass.len += a.len;
      } else if (e.type === 'shot' && p) acts.push({ t: m.time, team: p.team, what: 'shot' });
      else if (e.type === 'touch' && p) acts.push({ t: m.time, team: p.team, what: 'touch' });
      else if (e.type === 'miscontrol' && p) acts.push({ t: m.time, team: p.team, what: 'miscontrol' });
      else if (e.type === 'foul' && p) acts.push({ t: m.time, team: p.team, what: 'foul' });
      else if (e.type === 'offside') acts.push({ t: m.time, team: e.team, what: 'offside' });
      else if (e.type === 'out') acts.push({ t: m.time, team: m.lastTouchTeam, what: 'out' });
    }
    m.events.length = 0;
    const L = m.log?.poss;
    while (L && done < L.length - 1) { classify(L[done], L[done + 1]); done++; }
  }
  // Passquote je Art (MEASURED: m.log.passes.done)
  m.log.passes.forEach((ps, j) => {
    if (ps.done == null) return;
    const i = KINDS.indexOf(kinds[j]);
    passes[i][0]++; if (ps.done) passes[i][1]++;
  });
  return { nPoss, dur, ends, sub, lens, icept, allPass, passes };
}

if (process.argv[2] === '--worker') {
  const [, , , pitchId, niv, from, n] = process.argv;
  const rows = [];
  for (let i = +from; i < +from + +n; i++) rows.push(play(setup(pitchId, +niv, i)));
  process.stdout.write(JSON.stringify(rows));
  process.exit(0);
}

const run = (args) => new Promise((res, rej) => {
  const p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.on('close', (c) => (c === 0 ? res(out) : rej(new Error(`${args.join(' ')} → ${c}`))));
});
const N = +(process.argv.find((a) => a.startsWith('--n='))?.slice(4) ?? 60);
const only = process.argv.find((a) => a.startsWith('--formats='))?.split('=')[1]?.split(',');
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const se = (a) => { const mu = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - mu) ** 2, 0) / Math.max(1, a.length - 1) / a.length); };
const f1 = (x) => x.toFixed(1).replace('.', ',');
for (const [label, pitch, niv] of FORMATS.filter(([l]) => !only || only.includes(l))) {
  const per = Math.ceil(N / PARTS), jobs = [];
  for (let k = 0; k < PARTS; k++) { const from = k * per, cnt = Math.min(per, N - from); if (cnt > 0) jobs.push(run([SELF, '--worker', pitch, String(niv), String(from), String(cnt)])); }
  const rows = (await Promise.all(jobs)).flatMap((t) => JSON.parse(t));
  console.log(`\n=== ${label} (${rows.length} Spiele, ${f1(mean(rows.map((r) => r.nPoss)))} Ballbesitze je Spiel, Ø ${f1(mean(rows.map((r) => r.dur / r.nPoss)))} s) ===`);
  console.log('Ende des Ballbesitzes (Anteil aller Besitze, % ± SE):');
  for (const c of CAUSES) {
    const v = rows.map((r) => (100 * r.ends[c]) / r.nPoss);
    if (mean(v) < 0.05) continue;
    const subs = [...new Set(rows.flatMap((r) => Object.keys(r.sub)))].filter((k) => k.startsWith(c + '|')).map((k) => [k.split('|')[1], mean(rows.map((r) => (100 * (r.sub[k] ?? 0)) / r.nPoss))]).sort((a, b) => b[1] - a[1]);
    console.log(`  ${c.padEnd(16)} ${f1(mean(v)).padStart(5)} ± ${f1(se(v))}${subs.length ? '   davon ' + subs.map(([k, x]) => `${k} ${f1(x)}`).join(' · ') : ''}`);
  }
  console.log('Pässe je Besitz (Anteil %): ' + ['0', '1', '2', '3+'].map((k) => `${k}: ${f1(mean(rows.map((r) => (100 * r.lens[k]) / r.nPoss)))}`).join(' · '));
  const sum = (f) => rows.reduce((s, r) => s + f(r), 0);
  const ic = (k) => sum((r) => r.icept[k]) / sum((r) => r.icept.n), ap = (k) => sum((r) => r.allPass[k]) / sum((r) => r.allPass.n);
  console.log(`Abgefangene Pässe – Gegner am Passgeber ${f1(ic('press'))} m (alle Pässe ${f1(ap('press'))}), am Ziel ${f1(ic('cover'))} m (alle ${f1(ap('cover'))}), Länge ${f1(ic('len'))} m (alle ${f1(ap('len'))}); Abstände bei 20 m gekappt`);
  console.log('Pässe nach Art (Anteil · angekommen): ' + KINDS.map((k, i) => { const n = sum((r) => r.passes[i][0]), ok = sum((r) => r.passes[i][1]), all = sum((r) => r.passes.reduce((s, x) => s + x[0], 0)); return `${k} ${f1((100 * n) / all)} % · ${n ? f1((100 * ok) / n) : '–'} %`; }).join(' | '));
}
if (SET) console.log(`\nSchalter: ${SET}`);
