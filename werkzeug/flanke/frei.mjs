// frei.mjs <dir> <out> <Start> <n> <Teil>: Freistöße nach Ort und was daraus wird (Großfeld)
import fs from 'node:fs'; const [dir, out, a, n, part] = process.argv.slice(2); if (fs.existsSync(out)) process.exit(0); const I = (p) => import(`file://${dir}/src/${p}`);
const src = fs.readFileSync(new URL('./kette.mjs', import.meta.url), 'utf8'), kopf = src.slice(src.indexOf('const { createRng }'), src.indexOf('for (let i = +a')); 
const AF = Object.getPrototypeOf(async function () {}).constructor;
const body = kopf + `
for (let i = +a + +part; i < +a + +n; i += 4) {
  const rng = createRng(510000 + i), pre = [0, 1].map(() => TEAM_PRESETS[Math.floor(rng.next() * TEAM_PRESETS.length)]), ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5))), st = [0, 1].map(() => ST[Math.floor(rng.next() * 7)]);
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: st[k] } })) });
  const R = []; let fouls = 0, sp = null;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) if (e.type === 'foul') fouls++;
    if (m.setPiece?.type === 'freekick' && m.setPiece !== sp?.ref) { const s = attackDir(m, m.setPiece.team); sp = { ref: m.setPiece, id: m.setPiece.takerId, x: +(H - m.ball.pos.x * s).toFixed(1), z: +Math.abs(m.ball.pos.z).toFixed(1), wall: !!m.wallIds, did: null }; R.push(sp); }
    if (sp && !sp.did) for (const e of m.events) if (e.playerId === sp.id && (e.type === 'pass' || e.type === 'shot')) sp.did = e.type === 'shot' ? 'S' : e.lofted ? (e.cross ? 'F' : 'L') : 'K';
    if (sp && !sp.did && m.time - sp.ref.time > 8) sp.did = 'D';
    m.events.length = 0;
  }
  G.push([fouls, R.map((r) => [r.x, r.z, r.did, r.wall])]);
}`;
await new AF('I', 'a', 'n', 'part', body.replace('G = [];', 'G = globalThis.__G = [];'))(I, a, n, part);
fs.writeFileSync(out, JSON.stringify(globalThis.__G));
