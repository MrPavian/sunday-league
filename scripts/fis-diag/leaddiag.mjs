// Spielverhalten bei Führung (src/sim/leadplay.js LEAD). Diagnose, ändert keinen Spielcode:
//   node leaddiag.mjs [repo] [--n=300] [--fmt=grossfeld] [--set=…] [--flag=src/sim/comeback.js#COMEBACK]
// --flag: welcher Schalter je Lauf umgeschaltet wird (Standard src/sim/leadplay.js#LEAD); z. B. die Aufholjagd (comeback.js).
// --coach: mit KI-Trainer auf beiden Seiten, Persönlichkeit je Spiel zufällig (fester Seed 7000+i, in beiden Läufen gleich),
//          z. B. --coach --flag=src/sim/aicoach.js#CHASE. Zusätzliche Zeile: Aufholjagd-Befehle (aicoach.js CHASE) je Spiel.
// Jedes Spiel läuft zweimal mit gleichem Seed und gleichen Kadern (KI gegen KI, ausgewogen, ohne KI-Trainer): LEAD aus | LEAD an
// (--set setzt die Teilschalter, on wird je Lauf umgeschaltet). Bis zur Schwelle LEAD.from sind beide Läufe gleich, ab dort gepaart:
//   Spiele mit knapper Führung (1–max Tore) bei from · Spielzeit: Sieg / Remis / Niederlage des Führenden, Tore danach (Führender,
//   Zurückliegender), Schüsse danach, Ballbesitzanteil des Führenden danach (letzte Berührung, nur Spielphase).
//   Alle Spiele: Halbzeitführung S / U / N, Tore je Spiel, Anteil Tore in der 2. Hälfte.
// Echt (docs/BALANCING-QA-23-I4I5-SPIELVERLAUF.md, Bericht 02): Halbzeitführung 69–74 / 17–21 / 8–10 %, 2. Hälfte 53–56 % der Tore.
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const FLAG = arg('flag') ?? process.env.QA_FLAG ?? 'src/sim/leadplay.js#LEAD';
const COACH = process.argv.includes('--coach') || process.env.QA_COACH === '1';
const N = +(arg('n') ?? 300), PARTS = 4, part = arg('part'), only = arg('fmt');
const SELF = new URL(import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };

if (part == null) {
  console.log(`FLAG ${FLAG}  SET ${SET || '(keine)'}  je Format ${N} Spielpaare, Werte: aus | an | Differenz (±1,96 SE gepaart)`);
  for (const [name] of FORMATS.filter((f) => !only || f[0] === only)) {
    const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
      const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--fmt=${name}`], { env: { ...process.env, QA_SET: SET, QA_FLAG: FLAG, QA_COACH: COACH ? '1' : '' } });
      let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
    })));
    const G = outs.flat();
    const L = G.filter((g) => g.off.late);
    console.log(`== ${name}  (${G.length} Spiele, davon ${L.length} mit knapper Führung in der Schlussphase)`);
    const row = (label, set, f, dig = 2) => {
      const a = set.map((g) => f(g.off)).filter(Number.isFinite), b = set.map((g) => f(g.on)).filter(Number.isFinite);
      const d = set.map((g) => f(g.on) - f(g.off)).filter(Number.isFinite);
      const mean = (v) => v.reduce((s, x) => s + x, 0) / (v.length || 1);
      const mu = mean(d), se = Math.sqrt(d.reduce((s, x) => s + (x - mu) ** 2, 0) / Math.max(1, d.length - 1) / Math.max(1, d.length));
      const sig = Math.abs(mu) > 1.96 * se ? ' *' : '';
      console.log('  ' + label.padEnd(40) + mean(a).toFixed(dig).padStart(8) + mean(b).toFixed(dig).padStart(8) + ((mu >= 0 ? '+' : '') + mu.toFixed(dig)).padStart(8) + ` ±${(1.96 * se).toFixed(dig)}${sig}`);
    };
    console.log('  -- knappe Führung ab Schwelle');
    row('Führender gewinnt %', L, (r) => 100 * (r.res === 1), 1);
    row('Remis %', L, (r) => 100 * (r.res === 0), 1);
    row('Führender verliert %', L, (r) => 100 * (r.res === -1), 1);
    row('Tore Führender danach', L, (r) => r.gLead);
    row('Tore Zurückliegender danach', L, (r) => r.gTrail);
    row('Schüsse Führender danach', L, (r) => r.sLead);
    row('Schüsse Zurückliegender danach', L, (r) => r.sTrail);
    row('Ballbesitz Führender danach %', L, (r) => (r.pLead + r.pTrail ? (100 * r.pLead) / (r.pLead + r.pTrail) : NaN), 1);
    console.log('  -- alle Spiele');
    const H = G.filter((g) => g.off.ht !== 0);
    row('Halbzeitführung gewinnt %', H, (r) => (r.htRes == null ? NaN : 100 * (r.htRes === 1)), 1); // ohne Halbzeitführung im Lauf: nicht gezählt
    row('Halbzeitführung Remis %', H, (r) => (r.htRes == null ? NaN : 100 * (r.htRes === 0)), 1); // ohne Halbzeitführung im Lauf: nicht gezählt
    row('Halbzeitführung verliert %', H, (r) => (r.htRes == null ? NaN : 100 * (r.htRes === -1)), 1); // ohne Halbzeitführung im Lauf: nicht gezählt
    row('Tore je Spiel', G, (r) => r.goals);
    row('Tore 2. Hälfte %', G, (r) => (r.goals ? (100 * r.g2) / r.goals : NaN), 1);
    if (COACH) row('Aufholjagd-Befehle je Spiel', G, (r) => r.chase);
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
const { LEAD } = await import(`${R}/src/sim/leadplay.js`);
const { PERSONAS } = await import(`${R}/src/sim/aicoach.js`);
const SW = (await import(`${R}/${FLAG.split('#')[0]}`))[FLAG.split('#')[1]];
const [, pitchId, niv] = FORMATS.find((f) => f[0] === only);
const sign = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

function play(i, on) {
  SW.on = on;
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = (k) => generateTeam(createRng(5000 + 2 * i + k), TEAM_PRESETS[k], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 41000 + i, pitch, human: false, aiCoach: COACH,
    teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t.system, style: 'ausgewogen' } })) });
  if (COACH) { const pr = createRng(7000 + i), names = Object.keys(PERSONAS); m.coachPersona = [0, 1].map(() => names[Math.floor(pr.next() * names.length)]); }
  const r = { chase: 0, late: false, goals: 0, g2: 0, ht: 0, gLead: 0, gTrail: 0, sLead: 0, sTrail: 0, pLead: 0, pTrail: 0 };
  let leader = null, htDone = false;
  const teamOf = (id) => m.players.find((q) => q.id === id)?.team;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    if (!htDone && m.half === 2) { htDone = true; r.ht = sign(m.score[0] - m.score[1]); }
    if (leader == null && !r.checked && m.time >= LEAD.from * m.duration) {
      r.checked = true;
      const d = m.score[0] - m.score[1];
      if (Math.abs(d) >= 1 && Math.abs(d) <= LEAD.max) { r.late = true; leader = d > 0 ? 0 : 1; }
    }
    for (const e of m.events) {
      if (e.type === 'goal') { r.goals++; if (m.half === 2) r.g2++; if (leader != null) e.team === leader ? r.gLead++ : r.gTrail++; }
      if (e.type === 'ai_coach' && e.situation === 'CHASE') r.chase++;
      if (e.type === 'shot' && leader != null) teamOf(e.playerId) === leader ? r.sLead++ : r.sTrail++;
    }
    m.events.length = 0;
    if (leader != null && m.phase === 'play' && m.ball.lastTouch != null) teamOf(m.ball.lastTouch) === leader ? (r.pLead += 1 / 60) : (r.pTrail += 1 / 60);
  }
  const fin = m.score[0] - m.score[1];
  if (leader != null) r.res = sign(leader === 0 ? fin : -fin);
  if (r.ht) r.htRes = sign(r.ht * fin);
  delete r.checked;
  return r;
}

const out = [];
for (let i = +part; i < N; i += PARTS) out.push({ off: play(i, false), on: play(i, true) });
console.log(JSON.stringify(out));
