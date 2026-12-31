// Wo laufen zwei Spiele auseinander? Vergleicht den Zustand nach jedem Anstoß mit und ohne Zurücktraben. node anstoss_diff.mjs <Repo> <Platz> <seed,…>
import { pathToFileURL } from 'node:url';
const [repo, venue, seeds] = process.argv.slice(2), at = (p) => import(pathToFileURL(`${repo}/src/${p}`));
const { createMatch, stepMatch } = await at('sim/match.js'), { PITCHES } = await at('sim/pitch.js'), { LINEUP } = await at('sim/lineup.js');
const flat = (o, pre = '', out = {}, d = 0) => { for (const k in o) { const v = o[k]; if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || v == null) out[pre + k] = v; else if (typeof v === 'object' && d < 3) flat(v, `${pre}${k}.`, out, d + 1); } return out; };
for (const seed of seeds.split(',')) {
  const runs = [];
  for (const on of [false, true]) { LINEUP.goal = on; const m = createMatch({ seed: +seed, pitch: PITCHES[venue], human: false }), snaps = [], goals = []; let n = 0, was = null;
    while (m.phase !== 'ended' && n++ < 180000) { stepMatch(m, undefined, 1 / 60); if (m.phase === 'play' && was === 'setpiece' && m.setPiece?.type === 'kickoff') snaps.push({ time: m.time, score: m.score.join(':'), p: m.players.map((p) => flat({ ...p, ai: null })), m: flat({ ...m, players: null, events: null, setPiece: null, pitch: null, teams: null }) }); was = m.phase; for (const e of m.events) if (e.type === 'goal') goals.push(m.time.toFixed(1)); m.events.length = 0; }
    runs.push({ snaps, goals, score: m.score.join(':'), end: m.time }); }
  const [a, b] = runs; console.log(`\n${seed}: ${a.score} → ${b.score}; Tore ${a.goals} | ${b.goals}`);
  for (let i = 0; i < Math.min(a.snaps.length, b.snaps.length); i++) { const x = a.snaps[i], y = b.snaps[i], c = {}; x.p.forEach((p, j) => { for (const k in p) if (y.p[j] && p[k] !== y.p[j][k] && !(typeof p[k] === 'number' && Math.abs(p[k] - y.p[j][k]) < 1e-6)) (c[k] ??= []).push(`${p[k]?.toFixed?.(2) ?? p[k]}→${y.p[j][k]?.toFixed?.(2) ?? y.p[j][k]}`); });
    const g = Object.keys(x.m).filter((k) => x.m[k] !== y.m[k] && !(typeof x.m[k] === 'number' && Math.abs(x.m[k] - y.m[k]) < 1e-6)).map((k) => `${k} ${x.m[k]}→${y.m[k]}`);
    if (Object.keys(c).length + g.length) { console.log(` Anstoß ${i} bei ${x.time.toFixed(1)}/${y.time.toFixed(1)} (${x.score}/${y.score})\n  Spiel: ${g.join(', ').slice(0, 500)}\n  Spieler: ${Object.entries(c).map(([k, v]) => `${k}×${v.length} ${v[0]}`).join(', ').slice(0, 900)}`); if (process.argv[5] !== 'alle') break; } }
}
