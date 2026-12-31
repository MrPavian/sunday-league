// spur.mjs <dir> <out> <Teil von 4> <n> <Start>: Laufwege 1 Hz wie in sk/laden.py, sieben Spielweisen reihum gegeneinander (Aufbau wie pr/spiel.mjs). SET="datei#Pfad=Wert;…"
import fs from 'node:fs'; const [dir, out, part, n, a = '0'] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
for (const s of (process.env.SET ?? '').split(';').filter(Boolean)) { const [, f, path, v] = s.match(/^(.+)#(.+?)=(.*)$/), mod = await I(f), ks = path.split('.'); let o = mod; for (const k of ks.slice(0, -1)) o = o[k]; if (!(ks.at(-1) in o)) throw new Error('gibt es nicht: ' + s); o[ks.at(-1)] = JSON.parse(v); }
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { attackDir } = await I('sim/players.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js');
const ST = ['ausgewogen', 'offensiv', 'konter', 'fluegel', 'kurzpass', 'pressing', 'mauern'], BENCH = ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'], PL = PITCHES.grossfeld, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = [...systemFormation(11, t.system).map((f) => f.role), ...BENCH], G = [], r2 = (x) => Math.round(x * 100) / 100;
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(810000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(800000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), S0 = i % 7, S1 = (S0 + 1 + (Math.floor(i / 7) % 6)) % 7;
  const m = createMatch({ seed: 820000 + i, pitch: PL, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: ST[k ? S1 : S0] } })) });
  const S = []; let cur = null, tent = null, step = 0, half = m.half;
  while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); step++; m.events.length = 0; const k = m.lastTouchTeam, now = m.time;
    if (m.half !== half || m.phase !== 'play' || k == null) { half = m.half; cur = tent = null; continue; }
    if (!cur) (cur = { att: k, stil: ST[k ? S0 : S1], r: [] }), S.push(cur), (step = 0); else if (k !== cur.att) { tent ??= now; if (now - tent >= 0.7) { cur = { att: k, stil: ST[k ? S0 : S1], r: [] }; S.push(cur); tent = null; step = 0; } } else tent = null;
    if (step % 60 === 0) { const s = attackDir(m, cur.att), L = (q) => m.players.filter((p) => p.team === q && p.role !== 'gk').map((p) => [p.id, r2(p.pos.x * s), r2(p.pos.z * s), 1]); cur.r.push([r2(now), r2(m.ball.pos.x * s), r2(m.ball.pos.z * s), L(cur.att), L(1 - cur.att)]); } }
  G.push({ teams: ['A', 'B'], halb: PL.halfLength, S: S.filter((x) => x.r.length > 3) });
}
fs.writeFileSync(out, JSON.stringify(G));
