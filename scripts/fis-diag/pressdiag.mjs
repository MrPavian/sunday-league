// Diagnose: Warum bringt Druck keine Ballgewinne? node pressdiag.mjs <repo> [--n=60] [--set=…]
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 60), PARTS = 4, part = arg('part'), fmt = arg('fmt');
const SELF = new URL(import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const BINS = [1, 2, 4]; const binOf = (d) => (d < 1 ? '<1' : d < 2 ? '1–2' : d < 4 ? '2–4' : '≥4');
const BN = ['<1', '1–2', '2–4', '≥4'];

if (part == null) {
  console.log(`SET ${SET || '(keine)'}  je Format ${N} Spiele`);
  for (const [name] of FORMATS) {
    const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
      const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--fmt=${name}`], { env: { ...process.env, QA_SET: SET } });
      let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
    })));
    const S = {}; const add = (o, pre = '') => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'object') { S[k] ??= {}; for (const [k2, v2] of Object.entries(v)) S[k][k2] = (S[k][k2] ?? 0) + v2; } else S[k] = (S[k] ?? 0) + v; } };
    outs.forEach((o) => add(o));
    const g = S.games, pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) : '–');
    console.log(`\n=== ${name} (${g} Spiele) ===`);
    console.log('Gezielte Pässe von Feldspielern (ohne Flanken) nach Gegnerabstand beim Abspiel (Anteil · angekommen · beim Gegner):');
    console.log('  ' + BN.map((b) => `${b} m: ${pct(S.passN[b] ?? 0, S.passes)} % · ${pct(S.passOk[b] ?? 0, S.passN[b])} % · ${pct(S.passInt[b] ?? 0, S.passN[b])} %`).join(' | '));
    console.log('Gezielte Pässe nach Zahl der Gegner im Umkreis 3 m (Anteil · angekommen):');
    console.log('  ' + ['0', '1', '2', '3+'].map((c) => `${c}: ${pct(S.cntN[c] ?? 0, S.passes)} % · ${pct(S.cntOk[c] ?? 0, S.cntN[c])} %`).join(' | '));
    console.log('Annahmen nach Gegnerabstand (Anteil · verunglückt):');
    console.log('  ' + BN.map((b) => `${b} m: ${pct(S.recvN[b] ?? 0, S.recv)} % · ${pct(S.recvBad[b] ?? 0, S.recvN[b])} %`).join(' | '));
    const sp = S.spells, pr = S.pressed;
    console.log(`Ballführungen ${(sp / g).toFixed(1)} je Spiel; ein Gegner kam auf ≤ 2 m: ${pct(pr, sp)} %`);
    console.log('  Ende ohne Druck:  ' + Object.entries(S.endFree).map(([k, v]) => `${k} ${pct(v, sp - pr)} %`).join(' · '));
    console.log('  Ende mit Druck:   ' + Object.entries(S.endPress).map(([k, v]) => `${k} ${pct(v, pr)} %`).join(' · '));
    console.log(`  Zeit vom Druck (≤ 2 m) bis zum Abspiel: Mittel ${(S.relT / Math.max(1, S.relN)).toFixed(2)} s; < 0,25 s ${pct(S.relFast, S.relN)} %`);
    console.log(`Zweikampf je Spiel: Stochern ${(S.poke / g).toFixed(1)} (gewonnen ${pct(S.pokeWon, S.poke)} %), Grätsche ${(S.slide / g).toFixed(1)} (am Ball ${pct(S.slideWon, S.slide)} %), Ball abgenommen beim Führen ${(S.steal / g).toFixed(1)}`);
  }
  process.exit(0);
}

for (const p of SET.split(';').filter(Boolean)) {
  const [lhs, val] = p.split('='); const [file, path] = lhs.split('#');
  const mod = await import(`${R}/${file}`); const keys = path.split('.'); let o = mod;
  for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = JSON.parse(val);
}
const { createRng } = await import(`${R}/src/core/rng.js`);
const { TEAM_PRESETS } = await import(`${R}/src/data/teams.js`);
const { generateTeam } = await import(`${R}/src/sim/generator.js`);
const { createMatch, stepMatch } = await import(`${R}/src/sim/match.js`);
const { lifted } = await import(`${R}/src/sim/niveau.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const [, pitchId, niv] = FORMATS.find((f) => f[0] === fmt);
const S = { games: 0, cntN: {}, cntOk: {}, passes: 0, passN: {}, passOk: {}, passInt: {}, recv: 0, recvN: {}, recvBad: {}, spells: 0, pressed: 0, endFree: {}, endPress: {}, relT: 0, relN: 0, relFast: 0, poke: 0, pokeWon: 0, slide: 0, slideWon: 0, steal: 0 };
const inc = (o, k, v = 1) => (o[k] = (o[k] ?? 0) + v);
const crowd = (m, p) => { let n = 0; for (const o of m.players) if (o.team !== p.team && o.role !== 'gk' && o.state === 'normal' && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 3) n++; return n >= 3 ? '3+' : String(n); };
const near = (m, p) => { let d = Infinity; for (const o of m.players) if (o.team !== p.team && o.role !== 'gk' && o.state !== 'down') d = Math.min(d, Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z)); return d; };
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let pend = null; // offener Pass { kicker, team, bin }
  let spell = null; // { id, team, t0, tPress }
  const endSpell = (how) => {
    if (!spell) return;
    S.spells++;
    if (spell.tPress != null) { S.pressed++; inc(S.endPress, how); if (how === 'Pass') { const d = m.time - spell.tPress; S.relT += d; S.relN++; if (d < 0.25) S.relFast++; } }
    else inc(S.endFree, how);
    spell = null;
  };
  while (m.phase !== 'ended') {
    const prevLast = m.ball.lastTouch, prevTeam = m.lastTouchTeam;
    const carrierBefore = spell ? m.players.find((q) => q.id === spell.id) : null;
    const carrierNear = carrierBefore ? Math.hypot(carrierBefore.pos.x - m.ball.pos.x, carrierBefore.pos.z - m.ball.pos.z) < 1.5 : false;
    stepMatch(m, undefined, 1 / 60);
    let duelWon = false;
    for (const e of m.events) {
      const p = e.playerId ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'pass' && p) {
        // Nur gezielte Pässe von Feldspielern, ohne Flanken (Befreiungsschläge und Flanken haben eigene Quoten).
        if (p.role !== 'gk' && e.targetId != null && !e.cross) { const b = binOf(near(m, p)); const c = crowd(m, p); S.passes++; inc(S.passN, b); inc(S.cntN, c); pend = { kicker: p.id, team: p.team, b, c }; }
        else pend = null;
        if (spell && spell.id === p.id) endSpell('Pass');
      } else if (e.type === 'shot' && p) { if (spell && spell.id === p.id) endSpell('Schuss'); }
      else if (e.type === 'poke' && p) S.poke++;
      else if (e.type === 'poke_won' && p) { S.pokeWon++; duelWon = true; }
      else if (e.type === 'slide' && p) S.slide++;
      else if (e.type === 'tackle' && p) { S.slideWon++; duelWon = true; }
      else if (e.type === 'miscontrol' && p) { if (m._lastRecv && m._lastRecv.id === p.id && m.time - m._lastRecv.t < 0.5) inc(S.recvBad, m._lastRecv.b); }
      else if (e.type === 'touch' && p && prevLast !== p.id) {
        const b = binOf(near(m, p)); S.recv++; inc(S.recvN, b); m._lastRecv = { id: p.id, t: m.time, b };
      }
    }
    // Pass entschieden?
    if (pend && m.ball.lastTouch && m.ball.lastTouch !== pend.kicker) {
      if (m.lastTouchTeam === pend.team) { inc(S.passOk, pend.b); inc(S.cntOk, pend.c); } else inc(S.passInt, pend.b);
      pend = null;
    }
    // Ballführung: wer führt jetzt?
    const lt = m.ball.lastTouch;
    if (spell && lt !== spell.id) {
      const q = m.players.find((x) => x.id === lt);
      if (q && q.team !== spell.team) endSpell(duelWon ? 'Zweikampf verloren' : carrierNear ? 'Ball abgenommen' : 'Ball verloren (frei)');
      else endSpell(m.phase !== 'play' ? 'Unterbrechung' : 'sonst');
      if (q && q.team !== prevTeam && carrierNear && !duelWon) S.steal++;
    }
    if (m.phase !== 'play' && spell) endSpell('Unterbrechung');
    if (!spell && m.phase === 'play' && lt && m.ball.lastAction === 'dribble') {
      const q = m.players.find((x) => x.id === lt);
      if (q && q.role !== 'gk') spell = { id: q.id, team: q.team, t0: m.time, tPress: null };
    }
    if (spell && spell.tPress == null) { const q = m.players.find((x) => x.id === spell.id); if (q && near(m, q) <= 2) spell.tPress = m.time; }
    m.events.length = 0;
  }
  endSpell('Unterbrechung');
  S.games++;
}
console.log(JSON.stringify(S));
