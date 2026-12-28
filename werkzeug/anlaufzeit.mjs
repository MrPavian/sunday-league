// Standards: Wie lange steht der Schütze schon am Ball, wann ist der Schuss absehbar? node anlaufzeit.mjs <Repo> <venue> <seeds a-b> [Level]
import { pathToFileURL } from 'node:url';
const [R, venue, seeds = '1-4', level = '9'] = process.argv.slice(2), I = (f) => import(pathToFileURL(`${R}/src/${f}`)), [a, b] = seeds.split('-').map(Number);
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), out = {}, t0 = Date.now();
for (let seed = a; seed <= b; seed++) {
  const m = createMatch({ seed, pitch: PITCHES[venue], human: false, aiCoach: false, level: +level });
  let S = null;
  for (let n = 0; m.phase !== 'ended' && n < 90000 && Date.now() - t0 < 55000; n++) {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0;
    const sp = m.setPiece;
    if (sp && !sp.taken && (!S || S.sp !== sp)) S = { sp, n, pend: 0, far: 0, free: 0, act: m.players.find((q) => q.id === sp.takerId)?.setPieceAction };
    if (!S) continue;
    const p = m.players.find((q) => q.id === S.sp.takerId);
    if (sp === S.sp && !sp.taken) {
      if (m.phase !== 'setpiece' && !S.play) S.play = n;
      S.far = Math.max(S.far, Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z)); S.d = Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z); S.v = Math.hypot(p.vel.x, p.vel.z);
      if (p.pending) S.pend ||= n; else S.pend = 0;
    } else { if (S.sp.taken) (out[`${S.sp.type} ${S.act ?? '-'}`] ??= []).push({ all: (n - S.n) / 60, play: (n - (S.play ?? n)) / 60, lead: S.pend ? (n - S.pend) / 60 : 0, far: S.far, d: S.d, v: S.v, hold: m.ball.holder }); S = null; }
  }
}
const pc = (x, w) => [...x].sort((p, q) => p - q)[Math.min(x.length - 1, Math.floor(x.length * w))]?.toFixed(2);
console.log(`${venue} Seeds ${seeds} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
for (const [k, L] of Object.entries(out)) console.log(`  ${k.padEnd(19)} ${String(L.length).padStart(3)}× · Pfiff bis Schuss 5/50/95 % ${pc(L.map((x) => x.all), 0.05)}/${pc(L.map((x) => x.all), 0.5)}/${pc(L.map((x) => x.all), 0.95)} s · davon laufendes Spiel ${pc(L.map((x) => x.play), 0.05)}/${pc(L.map((x) => x.play), 0.5)}/${pc(L.map((x) => x.play), 0.95)} · Schuss absehbar vorher ${pc(L.map((x) => x.lead), 0.05)}/${pc(L.map((x) => x.lead), 0.5)}/${pc(L.map((x) => x.lead), 0.95)} s · Abstand zum Ball höchstens ${pc(L.map((x) => x.far), 0.5)}/${pc(L.map((x) => x.far), 0.95)} m, beim Schuss ${pc(L.map((x) => x.d), 0.5)} m · Tempo ${pc(L.map((x) => x.v), 0.5)}/${pc(L.map((x) => x.v), 0.95)} m/s`);
