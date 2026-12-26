// wo.mjs <dir> <n>: Kontakte ohne Ball – Abstand zum Ball, Rollen, Standard davor, Ziel/Laufrichtung, Dauer
import path from 'node:path'; const [dir, n] = process.argv.slice(2), I = (p) => import(`file://${path.resolve(dir)}/src/${p}`);
const { createRng } = await I('core/rng.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createMatch, stepMatch } = await I('sim/match.js'), { lifted } = await I('sim/niveau.js'), { PITCHES } = await I('sim/pitch.js'), { normalizeTactic, systemFormation } = await I('sim/tactics.js');
const pitch = PITCHES.grossfeld, t = normalizeTactic(TEAM_PRESETS[0].tactic, 11), roles = systemFormation(11, t.system).map((f) => f.role), R = [];
for (let i = 9000; i < 9000 + +n; i++) {
  const pre = [TEAM_PRESETS[i % 7], TEAM_PRESETS[(i + 3) % 7]], ks = [0, 1].map((k) => generateTeam(createRng(500000 + 2 * i + k), pre[k], roles).players.map((p) => lifted(p, 5)));
  const m = createMatch({ seed: 520000 + i, pitch, human: false, aiCoach: false, teams: [0, 1].map((k) => ({ ...pre[k], players: ks[k], tactic: { system: t.system, style: 'ausgewogen' } })) }), last = new Map(), on = new Map(); let spT = -9, spK = '';
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); m.events.length = 0; if (m.setPiece) { spT = m.setPiece.takenAt ?? m.time; spK = m.setPiece.type; } if (m.phase !== 'play' || (m.setPiece && !m.setPiece.taken)) continue;
    const P = m.players, b = m.ball; for (let x = 0; x < P.length; x++) for (let y = x + 1; y < P.length; y++) {
      const A = P[x], B = P[y]; if (A.role === 'gk' || B.role === 'gk') continue; const d = Math.hypot(B.pos.x - A.pos.x, B.pos.z - A.pos.z), k = A.id + '|' + B.id;
      if (d > 0.6) { const o = on.get(k); if (o && m.time - (last.get(k) ?? -9) > 0.7) { o.dur = last.get(k) - o.t0; on.delete(k); R.push(o); } continue; }
      if (!on.has(k)) { const db = Math.min(Math.hypot(A.pos.x - b.pos.x, A.pos.z - b.pos.z), Math.hypot(B.pos.x - b.pos.x, B.pos.z - b.pos.z)), va = Math.hypot(A.vel.x, A.vel.z), vb = Math.hypot(B.vel.x, B.vel.z); on.set(k, { t0: m.time, db, tm: +(A.team === B.team), r: [A.role, B.role].sort().join('-'), sp: m.time - spT < 6 ? spK : 'Spiel', cos: (A.vel.x * B.vel.x + A.vel.z * B.vel.z) / (va * vb || 1), va, vb, st: A.state === 'normal' && B.state === 'normal' ? 'n' : 'z' }); }
      last.set(k, m.time);
    }
  }
}
const pc = (f) => { const c = {}; for (const r of G) c[f(r)] = (c[f(r)] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(', '); }; let G;
for (const [nm, f] of [['Gegner', (r) => !r.tm], ['Mitspieler', (r) => r.tm]]) { G = R.filter(f); console.log(`${nm}: ${(G.length / n).toFixed(0)} je Spiel`); console.log('  Abstand zum Ball:', pc((r) => (r.db < 2.5 ? '0–2,5 m' : r.db < 8 ? '2,5–8' : r.db < 20 ? '8–20' : '20+'))); console.log('  nach:', pc((r) => r.sp)); console.log('  Rollen:', pc((r) => r.r)); console.log('  Laufrichtung:', pc((r) => (Math.min(r.va, r.vb) < 1 ? 'einer steht' : r.cos > 0.5 ? 'gleich' : r.cos < -0.5 ? 'entgegen' : 'quer'))); console.log('  Dauer:', pc((r) => (r.dur < 0.1 ? '<0,1 s' : r.dur < 0.5 ? '0,1–0,5' : r.dur < 1.5 ? '0,5–1,5' : '1,5+'))); }
