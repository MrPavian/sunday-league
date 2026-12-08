// Kette: Woher kommt der Versatz? node kettediag.mjs <repo> --part=k --n=N [--set=…] → JSON
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? '', N = +(arg('n') ?? 40), PARTS = 4, part = +(arg('part') ?? 0);
for (const p of SET.split(';').filter(Boolean)) { const [lhs, val] = p.split('='); const [file, path] = lhs.split('#'); const mod = await import(`${R}/${file}`); const keys = path.split('.'); let o = mod; for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = JSON.parse(val); }
const { createMatch, matchDuration, stepMatch } = await import(`${R}/src/sim/match.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { attackDir } = await import(`${R}/src/sim/players.js`);
const S = { n: 0, all: 0, line: 0, lineN: 0, lag: 0, lagN: 0, out: 0, behindLag: 0, aheadLag: 0, sprintLag: 0, nOut1: 0 };
for (let i = part; i < N; i += PARTS) {
  const pitch = PITCHES.grossfeld;
  const m = createMatch({ seed: 901 + i, pitch, human: false, duration: matchDuration(pitch), aiCoach: false });
  let k = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0;
    if (m.phase !== 'play' || m.lastTouchTeam == null || k++ % 30) continue;
    const def = 1 - m.lastTouchTeam, s = attackDir(m, def);
    const ds = m.players.filter((p) => p.team === def && p.role === 'def');
    if (ds.length < 2 || m.ball.pos.x * s < -pitch.halfLength * 0.45) continue;
    const xs = ds.map((p) => p.pos.x * s);
    S.n++; S.all += Math.max(...xs) - Math.min(...xs);
    const inLine = ds.filter((p) => ['zone', 'mark'].includes(m.tactics?.[p.id]?.type));
    const out = ds.length - inLine.length; S.out += out; if (out >= 1) S.nOut1++;
    if (inLine.length >= 2) { const lx = inLine.map((p) => p.pos.x * s); S.line += Math.max(...lx) - Math.min(...lx); S.lineN++;
      for (const p of inLine) { const tx = m.tactics[p.id].x * s, d = p.pos.x * s - tx; S.lag += Math.abs(d); S.lagN++; if (d > 1) S.aheadLag++; if (d < -1) S.behindLag++; } }
  }
}
console.log(JSON.stringify(S));
