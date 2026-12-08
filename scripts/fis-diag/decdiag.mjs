// Entscheidungsqualität beim Pass – Diagnose (ändert keinen Spielcode): node decdiag.mjs <repo> [--n=30] [--set=…] [--fmt=grossfeld]
// Frage (Folgeauftrag 3): Wählt der Passgeber den Mitspieler mit dem höchsten Erwartungswert?
// Erwartungswert je Anspielstation = P(Pass kommt an) × Wert der Zone, in der der Mitspieler steht.
//  - P(Pass kommt an): 1 − passRisk (actions.js, Wettrennen Ball gegen Gegner) mit ALLEN Spielern, also volle Sicht. Modell.
//  - Wert der Zone: Anteil der Ballannahmen in dieser Zone, nach denen dieselbe Mannschaft binnen 10 s schießt.
//    Hergeleitet aus denselben Simulationsspielen (18 Zonen: 6 Längs- × 3 Querstreifen). Keine erfundenen Werte.
// Ausgewertet: flache Pässe der KI mit Ziel (keine Flanken, Ecken, Einwürfe, Torwart-Abwürfe aus der Hand zählen mit, wenn flach).
// Kandidaten: Mitspieler (nicht am Boden) 2–35 m entfernt. Kennzahlen: Treffer (beste Wahl), unter den besten 3, Reue (EV-Abstand).
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 30), PARTS = 4, part = arg('part'), only = arg('fmt');
const SELF = new URL(import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const ZX = 6, ZZ = 3, HORIZON = 10;

if (part == null) {
  console.log(`SET ${SET || '(keine)'}  je Format ${N} Spiele (ausgewogen gegen ausgewogen)`);
  const rows = [];
  for (const [name] of FORMATS.filter((f) => !only || f[0] === only)) {
    const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
      const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--fmt=${name}`], { env: { ...process.env, QA_SET: SET } });
      let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
    })));
    const zr = Array(ZX * ZZ).fill(0), zs = Array(ZX * ZZ).fill(0);
    const passes = [];
    for (const o of outs) { o.zr.forEach((v, i) => (zr[i] += v)); o.zs.forEach((v, i) => (zs[i] += v)); passes.push(...o.passes); }
    const V = zr.map((r, i) => (r ? zs[i] / r : 0));
    rows.push([name, evaluate(passes, V), V]);
  }
  const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + ' %' : '–');
  const line = (label, f) => console.log(label.padEnd(52) + rows.map(([, S]) => String(f(S)).padStart(12)).join(''));
  console.log(''.padEnd(52) + rows.map(([n]) => n.padStart(12)).join(''));
  for (const g of ['alle', 'vision+', 'vision-', 'vision oben', 'vision unten', 'spielmacher', 'gedrängt', 'frei']) {
    console.log(`-- ${g}`);
    line('  Pässe ausgewertet', (S) => S[g].n);
    line('  Kandidaten je Pass (Mittel)', (S) => (S[g].k / S[g].n).toFixed(1));
    line('  Treffer: beste Wahl', (S) => pct(S[g].hit, S[g].n));
    line('  Zufall wäre: beste Wahl', (S) => pct(S[g].rnd, S[g].n));
    line('  unter den besten 3', (S) => pct(S[g].top3, S[g].n));
    line('  Reue (EV beste − EV gewählt, ×100)', (S) => ((100 * S[g].regret) / S[g].n).toFixed(2));
    line('  EV gewählt (×100)', (S) => ((100 * S[g].ev) / S[g].n).toFixed(2));
  }
  console.log('Zonenwert (Schuss binnen 10 s, %), Längsstreifen eigenes Tor → gegnerisches, je Querstreifen Mitte/halb/außen:');
  for (const [n, , V] of rows) console.log('  ' + n.padEnd(10) + [0, 1, 2].map((zz) => [...Array(ZX)].map((_, zx) => (100 * V[zx * ZZ + zz]).toFixed(0).padStart(3)).join('')).join(' |'));
  process.exit(0);
}

function evaluate(passes, V) {
  const G = {};
  for (const g of ['alle', 'vision+', 'vision-', 'vision oben', 'vision unten', 'spielmacher', 'gedrängt', 'frei']) G[g] = { n: 0, k: 0, hit: 0, rnd: 0, top3: 0, regret: 0, ev: 0 };
  for (const p of passes) {
    const ev = p.c.map(([zone, ok]) => ok * V[zone]);
    const chosen = ev[p.ch];
    const best = Math.max(...ev);
    const rank = ev.filter((e) => e > chosen).length;
    const groups = ['alle', p.vis >= 0.5 ? 'vision+' : 'vision-', p.pressed ? 'gedrängt' : 'frei'];
    if (p.vis >= 0.56) groups.push('vision oben'); else if (p.vis < 0.42) groups.push('vision unten'); // oberes/unteres Viertel des Pools
    if (p.sm) groups.push('spielmacher');
    for (const g of groups) {
      const s = G[g];
      s.n++; s.k += ev.length; s.rnd += 1 / ev.length; s.ev += chosen; s.regret += best - chosen;
      if (rank === 0) s.hit++; if (rank < 3) s.top3++;
    }
  }
  return G;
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
const { attackDir: AD } = await import(`${R}/src/sim/players.js`);
const { passRisk } = await import(`${R}/src/sim/actions.js`);
const { hasProfile } = await import(`${R}/src/sim/profiles.js`);
const [, pitchId, niv] = FORMATS.find((f) => f[0] === only);
const zr = Array(ZX * ZZ).fill(0), zs = Array(ZX * ZZ).fill(0), passes = [];
const H = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const zoneOf = (m, team, pos) => {
  const x = Math.min(ZX - 1, Math.max(0, Math.floor(((pos.x * AD(m, team)) / m.pitch.halfLength + 1) / 2 * ZX)));
  const z = Math.min(ZZ - 1, Math.floor((Math.abs(pos.z) / m.pitch.halfWidth) * ZZ));
  return x * ZZ + z;
};
for (let i = +part; i < N; i += PARTS) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t.system, style: 'ausgewogen' } }] });
  let pend = null;
  const open = []; // offene Ballannahmen: { team, zone, t }
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      const p = e.playerId != null ? m.players.find((q) => q.id === e.playerId) : null;
      if (e.type === 'shot' && p) {
        for (const r of open) if (r.team === p.team && m.time - r.t <= HORIZON && !r.done) { zs[r.zone]++; r.done = true; }
      }
      if (e.type === 'pass') {
        pend = p && e.targetId ? { team: p.team } : null;
        if (p && e.targetId && !e.lofted && !e.cross && !e.longThrow && p.id !== m.controlledId) {
          const c = []; let ch = -1;
          for (const q of m.players) {
            if (q.team !== p.team || q === p || q.state === 'down') continue;
            const d = H(q.pos, p.pos);
            if (d < 2 || d > 35) continue;
            if (q.id === e.targetId) ch = c.length;
            const speed = Math.min(16, Math.max(5.5, 3.5 + d * 0.75));
            c.push([zoneOf(m, p.team, q.pos), 1 - passRisk(m, p, q.pos, speed)]);
          }
          const pressed = m.players.some((o) => o.team !== p.team && o.role !== 'gk' && o.state === 'normal' && H(o.pos, p.pos) < 2);
          if (ch >= 0 && c.length > 1) passes.push({ c, ch, vis: p.attrs?.vision ?? 0.5, sm: hasProfile(p, 'spielmacher'), pressed });
        }
      } else if (pend && (e.type === 'touch' || e.type === 'receive') && p) {
        if (p.team === pend.team) { const z = zoneOf(m, p.team, p.pos); zr[z]++; open.push({ team: p.team, zone: z, t: m.time }); }
        pend = null;
      }
    }
    m.events.length = 0;
    while (open.length && m.time - open[0].t > HORIZON) open.shift();
  }
}
console.log(JSON.stringify({ zr, zs, passes }));
