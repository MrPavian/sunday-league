// Raumbesetzung und Laufwege (Folgeauftrag 4 Ist-Messung, Folgeauftrag 8 Validierung) (liest nur): Raumbesetzung, Freilaufen, Läufe, Kombinationen. „ausgewogen“ gegen „ausgewogen“, Kader/Seeds
// wie qa-fis B (Seeds 21000+i, Kader 3000+i). QA_SET wie qa-fis. Proben alle 0,5 s im eigenen Ballbesitz (Ballführender am Fuß):
//   frei      – Mitspieler (ohne TW) mit Passweg frei (kein Gegner < 1,5 m an der Linie), kein Gegner < 3 m, ≤ 25 m vom Ball
//   frei vorn – davon vor dem Ball (Richtung Tor)
//   Korridore – von 5 Längsstreifen (Flügel, Halbraum, Mitte, Halbraum, Flügel) in der gegnerischen Hälfte besetzt (≥ 1 Feldspieler)
//   Klumpen   – Paare eigener Feldspieler (ohne Ballführer) < 5 m voneinander
//   Tiefe     – eigene Feldspieler hinter der gegnerischen Abwehrkette ± 2 m (auf Linienhöhe oder dahinter)
// Je Spiel und Mannschaft: Läufe (Taktik 'run' neu gesetzt), Hinterlaufen (Außenverteidiger überholt den ballführenden Flügelspieler
// außen), Kombis (combo-Ereignisse), Dritter Mann (A→B, B spielt in ≤ 2 s auf C, C lief bei Bs Annahme ≥ 4 m/s Richtung Tor),
// Anspiele im Halbraum des Angriffsdrittels (Anteil flacher Pässe mit Ziel dort).
// node spacediag.mjs <format> <n> [from]   (R=<repo> für einen anderen Stand)
const R = process.env.R ?? new URL('../..', import.meta.url).pathname.replace(/\/$/, ''); // anderes Repository: R=<pfad>
const SET = process.env.QA_SET ?? '';
for (const part of SET.split(';').filter(Boolean)) {
  const [lhs, val] = part.split('='); const [file, path] = lhs.split('#');
  const mod = await import(`${R}/${file}`); const keys = path.split('.'); let o = mod;
  for (const k of keys.slice(0, -1)) o = o[k]; o[keys.at(-1)] = JSON.parse(val);
}
const [fmt, N, FROM = '0'] = process.argv.slice(2);
const { createRng } = await import(`${R}/src/core/rng.js`);
const { TEAM_PRESETS } = await import(`${R}/src/data/teams.js`);
const { generateTeam } = await import(`${R}/src/sim/generator.js`);
const { createMatch, stepMatch } = await import(`${R}/src/sim/match.js`);
const { lifted } = await import(`${R}/src/sim/niveau.js`);
const { PITCHES } = await import(`${R}/src/sim/pitch.js`);
const { normalizeTactic, systemFormation } = await import(`${R}/src/sim/tactics.js`);
const { attackDir, distToSegment } = await import(`${R}/src/sim/players.js`);
// laneBlocker wie src/sim/offball.js (Stand Folgeauftrag 4), eingebettet, damit der Ausgangsstand ohne offball.js gemessen werden kann.
function laneBlocker(o, from, to, w, distToSegment, near = 2) {
  if (distToSegment(o.pos, from, to) >= w) return Infinity;
  const ox = o.pos.x - from.x, oz = o.pos.z - from.z, od = Math.hypot(ox, oz);
  if (od < near) {
    const tx = to.x - from.x, tz = to.z - from.z, td = Math.hypot(tx, tz) || 1;
    if (od > 0 && (ox * tx + oz * tz) / (od * td) < Math.cos(Math.PI * 35 / 180)) return Infinity;
  }
  return distToSegment(o.pos, from, to);
}
const FORMATS = { '5er': ['ascheplatz', 1], '7er': ['rasenplatz', 1], '9er': ['sportplatz', 3], grossfeld: ['grossfeld', 5] };
const BENCH = { 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const [pitchId, niv] = FORMATS[fmt];
const A = { vorBall: 0, oppVor: 0, dS: 0, dFree: 0, dAhead: 0, goals: 0, xg: 0, shots: 0, samples: 0, free: 0, freeAhead: 0, lanes: 0, clump: 0, deep: 0, runs: 0, overlap: 0, thirdMan: 0, passFlat: 0, passHalf: 0, combo: {} };
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (let i = +FROM; i < +FROM + +N; i++) {
  const pitch = PITCHES[pitchId], format = pitch.format ?? 5, hl = pitch.halfLength, hw = pitch.halfWidth;
  const t0 = normalizeTactic(TEAM_PRESETS[0].tactic, format);
  const roles = [...systemFormation(format, t0.system).map((f) => f.role), ...(BENCH[format] ?? [])];
  const kader = () => generateTeam(createRng(3000 + i), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, niv));
  const m = createMatch({ seed: 21000 + i, pitch, human: false, aiCoach: false,
    teams: [{ ...TEAM_PRESETS[0], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }, { ...TEAM_PRESETS[1], players: kader(), tactic: { system: t0.system, style: 'ausgewogen' } }] });
  let steps = 0; const runPrev = {}; const passes = []; let ovl = {};
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60); steps++;
    for (const e of m.events) {
      if (e.type === 'combo') A.combo[e.kind] = (A.combo[e.kind] ?? 0) + 1;
      if (e.type === 'pass' && !e.lofted) {
        const p = m.players.find((q) => q.id === e.playerId), t = m.players.find((q) => q.id === e.targetId);
        if (p && t) {
          A.passFlat++;
          const s = attackDir(m, p.team), ax = t.pos.x * s, az = Math.abs(t.pos.z) / hw;
          if (ax > hl / 3 && az > 0.2 && az < 0.6) A.passHalf++;
          passes.push({ t: m.time, from: p.id, to: t.id, team: p.team });
          // Dritter Mann: vorheriger Pass auf p ≤ 2 s, Ziel t lief bei der Annahme von p schon nach vorn
          const prev = passes.findLast((x) => x.to === p.id && x.team === p.team && m.time - x.t <= 2 && x.from !== t.id);
          if (prev && prev.runners?.includes(t.id)) A.thirdMan++;
        }
      }
    }
    m.events.length = 0;
    // Bei der Annahme eines Passes: wer lief gerade nach vorn?
    const last = passes[passes.length - 1];
    if (last && !last.runners && m.ball.lastTouch === last.to) {
      const s = attackDir(m, last.team);
      last.runners = m.players.filter((q) => q.team === last.team && q.id !== last.to && q.vel.x * s > 4).map((q) => q.id);
    }
    for (const p of m.players) {
      const t = m.tactics[p.id];
      const isRun = t?.type === 'run';
      if (isRun && !runPrev[p.id]) A.runs++;
      runPrev[p.id] = isRun;
    }
    if (m.phase === 'ended') break;
    if (m.phase !== 'play' || steps % 30) continue;
    const c = m.ball.lastTouch != null ? m.players.find((q) => q.id === m.ball.lastTouch) : null;
    if (!c || m.ball.lastAction !== 'dribble' || d2(c.pos, m.ball.pos) > 1.5) continue;
    const s = attackDir(m, c.team), mates = m.players.filter((q) => q.team === c.team && q !== c && q.role !== 'gk' && q.state === 'normal');
    const opps = m.players.filter((q) => q.team !== c.team && q.state === 'normal');
    A.samples++;
    A.vorBall += mates.filter((q) => (q.pos.x - c.pos.x) * s > 0).length; A.oppVor += opps.filter((o) => o.role !== 'gk' && (o.pos.x - c.pos.x) * s > 0).length;
    const dec = c.decideTimer <= 0.4; if (dec) A.dS++;
    for (const q of mates) {
      if (d2(q.pos, c.pos) > 25) continue;
      if (opps.some((o) => d2(o.pos, q.pos) < 3 || (o.role !== 'gk' && laneBlocker(o, c.pos, q.pos, 1.5, distToSegment) < 1.5))) continue;
      A.free++; if ((q.pos.x - c.pos.x) * s > 0) A.freeAhead++;
      if (dec) { A.dFree++; if ((q.pos.x - c.pos.x) * s > 0) A.dAhead++; }
    }
    const lanes = new Set();
    for (const q of [...mates, c]) if (q.pos.x * s > 0) { const l = (q.pos.z / hw + 1) / 2; lanes.add(Math.min(4, Math.max(0, Math.floor(l * 5)))); }
    A.lanes += lanes.size;
    for (let a = 0; a < mates.length; a++) for (let b = a + 1; b < mates.length; b++) if (d2(mates[a].pos, mates[b].pos) < 5) A.clump++;
    const defs = opps.filter((o) => o.role !== 'gk'); if (defs.length) {
      const line = Math.max(...defs.map((o) => o.pos.x * s));
      A.deep += mates.filter((q) => q.pos.x * s >= line - 2).length;
    }
    // Hinterlaufen: Außenverteidiger außen auf Höhe oder vor dem ballführenden Flügelspieler, gleiche Seite, im Lauf nach vorn
    if (Math.abs(c.pos.z) > hw * 0.4 && c.role !== 'def') for (const q of mates) if (q.role === 'def' && Math.sign(q.pos.z) === Math.sign(c.pos.z) && Math.abs(q.pos.z) >= Math.abs(c.pos.z) && (q.pos.x - c.pos.x) * s > -1 && q.vel.x * s > 3) { const k = `${i}:${q.id}`; if (!ovl[k] || m.time - ovl[k] > 5) A.overlap++; ovl[k] = m.time; }
  }
  A.goals += m.score[0] + m.score[1]; for (const t of [0, 1]) { A.xg += m.an?.teams[t]?.xg ?? 0; A.shots += m.an?.teams[t]?.shots ?? 0; }
}
const g = +N * 2; // Mannschaftsspiele
const f = (x, d = 2) => x.toFixed(d);
console.log(`${fmt} ${N} Spiele ${SET || '(Stand)'}: ${A.samples} Proben am Ball`);
console.log(`  frei anspielbar (≤25 m)       ${f(A.free / A.samples)}   davon vorn ${f(A.freeAhead / A.samples)}`);
console.log(`  im Entscheidungsmoment (Bedenkzeit ≤ 0,4 s, ${A.dS} Proben): frei ${f(A.dFree / A.dS)} · vorn ${f(A.dAhead / A.dS)}`);
console.log(`  vor dem Ball: eigene ${f(A.vorBall / A.samples)} · Gegner ${f(A.oppVor / A.samples)}`);
console.log(`  Korridore besetzt (von 5)     ${f(A.lanes / A.samples)}`);
console.log(`  Klumpen-Paare (< 5 m)         ${f(A.clump / A.samples)}`);
console.log(`  auf/hinter der Kette          ${f(A.deep / A.samples)}`);
console.log(`  Läufe ('run') je Team/Spiel   ${f(A.runs / g, 1)}`);
console.log(`  Hinterlaufen je Team/Spiel    ${f(A.overlap / g, 1)}`);
console.log(`  Dritter Mann je Team/Spiel    ${f(A.thirdMan / g, 2)}`);
console.log(`  Kombis je Team/Spiel          ${Object.entries(A.combo).map(([k, v]) => `${k} ${f(v / g)}`).join(' · ')}`);
console.log(`  Tore je Spiel ${f(A.goals / +N)} · xG je Spiel ${f(A.xg / +N)} · Schüsse je Spiel ${f(A.shots / +N, 1)}`);
console.log(`  flache Pässe in Halbraum/Angriffsdrittel ${f((100 * A.passHalf) / A.passFlat, 1)} %  (${f(A.passFlat / g, 1)} flache Pässe je Team/Spiel)`);
