// Wirken die Spielerprofile (src/sim/profiles.js)? Diagnose, ändert keinen Spielcode: node profdiag.mjs <repo> [--n=60] [--fmt=grossfeld] [--set=…]
// Folgeauftrag 3: identische Situationen, unterschiedliche Spieler. Jedes Spiel läuft zweimal mit gleichem Seed und gleichen Kadern:
//   mit  – Profile wie im Spiel
//   ohne – alle Profile leer (p._profiles = []), Werte und Eigenschaften unverändert
// Je Profil zählen die Spieler, die es im Lauf „mit“ tragen; verglichen wird DERSELBE Spieler in beiden Läufen (gepaart).
// Kennzahlen je 10 Spielminuten des Spielers (Feldspieler, nur Spielphase 'play'):
//   Ballbesitz s      – Sekunden mit dem Ball am Fuß (lastAction dribble, lastTouch er)
//   Ballkontakte      – Wechsel der letzten Berührung auf ihn (auch Direktpässe)
//   gesucht           – Pässe von Mitspielern mit ihm als Ziel
//   Pässe, Pass an %, unter Druck an %, Zweikämpfe am Boden (gewonnen/verloren), zweite Bälle, Schüsse, xG – aus der vorhandenen
//   Mitschrift src/sim/analytics.js (m.an.players, gleiche Definitionen wie qa-fis); Pässe je Kontakt
//   Tricks            – Trick-Ereignisse
//   Kraft 2. Hälfte   – mittlere Ausdauer in der zweiten Spielhälfte
//   am gegn. Ballführenden – Sekunden höchstens 3 m vom gegnerischen Ballführenden; Ballgewinn gegn. Hälfte – tackle/poke_won dort
// --drop=<profil>: im Lauf „ohne“ nur dieses Profil entfernen (für eine neue Schicht mit --set=…on=true)
// Kontrollgruppe „ohne Profil“: Spieler ohne Profil; ihre Änderung zeigt, was nur durch den anderen Spielverlauf entsteht.
import { spawn } from 'node:child_process';
const R = (await import('node:path')).resolve((process.argv[2]?.startsWith('--') ? undefined : process.argv[2]) ?? new URL('../..', import.meta.url).pathname);
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const SET = arg('set') ?? process.env.QA_SET ?? '';
const N = +(arg('n') ?? 60), PARTS = 4, part = arg('part'), only = arg('fmt'), DROP = arg('drop');
const SELF = new URL(import.meta.url).pathname;
const FORMATS = [['5er', 'ascheplatz', 1], ['7er', 'rasenplatz', 1], ['9er', 'sportplatz', 3], ['grossfeld', 'grossfeld', 5]];
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const PROFS = ['abgezockt', 'laufwunder', 'hitzkopf', 'abfang', 'wand', 'vollstrecker', 'presser', 'spielmacher', 'kaempfer', 'sprinter', 'ballmagnet', 'teamplayer', 'solist', 'nervoes', 'ruhepol', 'zweiteluft', '(ohne Profil)'];
const KEYS = ['sec', 'own', 'touches', 'sought', 'pass', 'passOk', 'pressPass', 'pressPassOk', 'duelWon', 'duelLost', 'loose', 'tricks', 'shots', 'xg', 'st2', 'st2n', 'near', 'winHigh', 'intc', 'fouls', 'cards'];

if (part == null) {
  console.log(`SET ${SET || '(keine)'}  je Format ${N} Spielpaare (ausgewogen gegen ausgewogen), Werte: mit | ohne | Differenz (±1,96 SE gepaart)`);
  for (const [name] of FORMATS.filter((f) => !only || f[0] === only)) {
    const outs = await Promise.all([...Array(PARTS)].map((_, k) => new Promise((res) => {
      const c = spawn('node', [SELF, R, `--n=${N}`, `--part=${k}`, `--fmt=${name}`, ...(DROP ? [`--drop=${DROP}`] : [])], { env: { ...process.env, QA_SET: SET } });
      let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => process.stderr.write(d)); c.on('close', () => res(JSON.parse(o)));
    })));
    const pairs = outs.flat();
    console.log(`== ${name}  (${pairs.length} Spielerpaare)`);
    for (const prof of PROFS) {
      const G = pairs.filter((x) => (prof === '(ohne Profil)' ? x.profs.length === 0 : x.profs.includes(prof)));
      if (!G.length) continue;
      console.log(`-- ${prof}  n=${G.length}`);
      const per10 = (s, k) => (s.sec > 0 ? (600 * s[k]) / s.sec : 0);
      const rows = [
        ['Ballbesitz s / 10 min', (s) => per10(s, 'own')],
        ['Ballkontakte / 10 min', (s) => per10(s, 'touches')],
        ['gesucht (Pässe auf ihn) / 10 min', (s) => per10(s, 'sought')],
        ['Pässe / 10 min', (s) => per10(s, 'pass')],
        ['Pässe je Kontakt', (s) => (s.touches ? s.pass / s.touches : NaN)],
        ['Pass an %', (s) => (s.pass ? (100 * s.passOk) / s.pass : NaN)],
        ['Pass unter Druck an %', (s) => (s.pressPass ? (100 * s.pressPassOk) / s.pressPass : NaN)],
        ['Zweikämpfe / 10 min', (s) => per10(s, 'duelWon') + per10(s, 'duelLost')],
        ['Zweikampf gewonnen %', (s) => (s.duelWon + s.duelLost ? (100 * s.duelWon) / (s.duelWon + s.duelLost) : NaN)],
        ['zweite Bälle / 10 min', (s) => per10(s, 'loose')],
        ['Tricks / 10 min', (s) => per10(s, 'tricks')],
        ['am gegn. Ballführenden s / 10 min', (s) => per10(s, 'near')],
        ['Ballgewinn gegn. Hälfte / 10 min', (s) => per10(s, 'winHigh')],
        ['Pass abgefangen / 10 min', (s) => per10(s, 'intc')],
        ['Fouls / 10 min', (s) => per10(s, 'fouls')],
        ['Karten / 10 min', (s) => per10(s, 'cards')],
        ['Schüsse / 10 min', (s) => per10(s, 'shots')],
        ['xG / 10 min ×100', (s) => 100 * per10(s, 'xg')],
        ['xG je Schuss ×100', (s) => (s.shots ? (100 * s.xg) / s.shots : NaN)],
        ['Kraft 2. Hälfte (Mittel)', (s) => (s.st2n ? s.st2 / s.st2n : NaN)],
      ];
      for (const [label, f] of rows) {
        // Verhältniskennzahlen über die Summe der Gruppe, Unsicherheit aus den gepaarten Differenzen je Spieler
        const sum = (w) => Object.fromEntries(KEYS.map((k) => [k, G.reduce((a, x) => a + x[w][k], 0)]));
        const a = f(sum('mit')), b = f(sum('ohne'));
        const d = G.map((x) => f(x.mit) - f(x.ohne)).filter(Number.isFinite);
        const mu = d.reduce((s, v) => s + v, 0) / (d.length || 1);
        const se = Math.sqrt(d.reduce((s, v) => s + (v - mu) ** 2, 0) / Math.max(1, d.length - 1) / Math.max(1, d.length));
        const sig = Math.abs(a - b) > 1.96 * se ? ' *' : '';
        console.log('  ' + label.padEnd(34) + a.toFixed(2).padStart(9) + b.toFixed(2).padStart(9) + ((a - b >= 0 ? '+' : '') + (a - b).toFixed(2)).padStart(9) + ` ±${(1.96 * se).toFixed(2)}${sig}`);
      }
    }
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
const { profilesOf } = await import(`${R}/src/sim/profiles.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const { attackDir } = await import(`${R}/src/sim/players.js`);
const [, pitchId, niv] = FORMATS.find((f) => f[0] === only);
const blank = () => Object.fromEntries(KEYS.map((k) => [k, 0]));

function play(i, off) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5;
  const t = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = (k) => generateTeam(createRng(5000 + 2 * i + k), TEAM_PRESETS[k], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 31000 + i, pitch, human: false, aiCoach: false,
    teams: [0, 1].map((k) => ({ ...TEAM_PRESETS[k], players: kader(k), tactic: { system: t.system, style: 'ausgewogen' } })) });
  const profs = {};
  for (const p of m.players) {
    profs[p.id] = [...profilesOf(p)];
    if (off) p._profiles = DROP ? profs[p.id].filter((id) => id !== DROP) : []; // profilesOf hat _profiles schon (beschreibbar) angelegt
  }
  const S = {}; for (const p of m.players) S[p.id] = blank();
  let owner = null, ownerAct = null; const half = m.duration / 2;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    const b = m.ball, play = m.phase === 'play';
    const cur = play && b.lastAction === 'dribble' && b.lastTouch != null ? b.lastTouch : null;
    const carrier = cur != null ? m.players.find((q) => q.id === cur) : null;
    for (const p of m.players) {
      const s = S[p.id] ??= blank();
      if (play && p.role !== 'gk') {
        s.sec += 1 / 60; if (m.time > half) { s.st2 += p.stamina; s.st2n++; }
        if (carrier && carrier.team !== p.team && Math.hypot(p.pos.x - carrier.pos.x, p.pos.z - carrier.pos.z) < 3) s.near += 1 / 60;
      }
    }
    if (cur != null && S[cur]) S[cur].own += 1 / 60;
    if (play && b.lastTouch != null && b.lastTouch !== owner && S[b.lastTouch]) {
      S[b.lastTouch].touches++;
      // Abgefangen: erster Kontakt nach einem Pass des Gegners
      const prev = owner != null ? m.players.find((q) => q.id === owner) : null, now = m.players.find((q) => q.id === b.lastTouch);
      if (prev && now && prev.team !== now.team && ownerAct === 'pass') S[b.lastTouch].intc++;
    }
    owner = b.lastTouch; ownerAct = b.lastAction;
    for (const e of m.events) {
      if (e.type === 'foul' && !e.offensive && S[e.playerId]) S[e.playerId].fouls++;
      if (e.type === 'card' && S[e.playerId]) S[e.playerId].cards++;
      if (e.type === 'pass' && e.targetId && S[e.targetId]) S[e.targetId].sought++;
      else if (e.type === 'trick' && S[e.playerId]) S[e.playerId].tricks++;
      else if ((e.type === 'tackle' || e.type === 'poke_won') && S[e.playerId]) { const q = m.players.find((r) => r.id === e.playerId); if (q && m.ball.pos.x * attackDir(m, q.team) > 0) S[e.playerId].winHigh++; }
    }
    m.events.length = 0;
  }
  for (const [id, r] of Object.entries(m.an?.players ?? {})) if (S[id]) for (const k of ['pass', 'passOk', 'pressPass', 'pressPassOk', 'duelWon', 'duelLost', 'loose', 'shots', 'xg']) S[id][k] = r[k];
  return { S, profs, role: Object.fromEntries(m.players.map((p) => [p.id, p.role])) };
}

const out = [];
for (let i = +part; i < N; i += PARTS) {
  const A = play(i, false), B = play(i, true);
  for (const id of Object.keys(A.S)) {
    if (!A.profs[id] || A.role[id] === 'gk' || !B.S[id] || A.S[id].sec < 60 || B.S[id].sec < 60) continue;
    out.push({ profs: A.profs[id], mit: A.S[id], ohne: B.S[id] });
  }
}
console.log(JSON.stringify(out));
