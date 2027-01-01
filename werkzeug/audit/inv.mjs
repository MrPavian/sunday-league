// Unmögliche Zustände suchen. inv.mjs <repo> <ids,> <von> <bis>
const R = process.argv[2]; const { createMatch, stepMatch } = await import(R + '/src/sim/match.js'); const { PITCHES } = await import(R + '/src/sim/pitch.js');
const C = {}, ex = {}; const hit = (k, t) => { C[k] = (C[k] ?? 0) + 1; (ex[k] ??= []).length < 3 && ex[k].push(t); };
let steps = 0, games = 0; const phases = {}, trans = {}; let maxStuck = 0, maxV = 0, maxA = 0; const dir = { n: 0, flips: 0 };
for (const id of process.argv[3].split(',')) for (let seed = +process.argv[4]; seed <= +process.argv[5]; seed++) {
  const P = PITCHES[id]; const m = createMatch({ seed, pitch: P, human: false, duration: 150, incidents: true }); games++;
  const n0 = m.players.length; let goals = [0, 0], ph = m.phase, since = 0, wall = 0; const pv = new Map(), pd = new Map(); let lastScore = [0, 0], wasPlay = true, endCount = 0, ht = 0;
  while (m.phase !== 'ended' && wall++ < 60 * 900) {
    const before = m.phase; const bp = { ...m.ball.pos }; stepMatch(m, undefined, 1 / 60); steps++;
    const tag = `${id}:${seed}@${m.time.toFixed(2)} ${m.phase}`;
    if (m.phase !== before) { const k = before + '→' + m.phase; trans[k] = (trans[k] ?? 0) + 1; since = 0; } else if (++since > maxStuck && m.phase !== 'play') maxStuck = since;
    if (since === 60 * 60 && m.phase !== 'play') hit('Phase steht über 60 s: ' + m.phase, tag);
    for (const e of m.events) { if (e.type === 'goal') goals[e.team]++; if (e.type === 'end') endCount++; if (e.type === 'halftime') ht++; }
    const b = m.ball; for (const v of [b.pos.x, b.pos.y, b.pos.z, b.vel.x, b.vel.y, b.vel.z]) if (!Number.isFinite(v)) { hit('Ball keine Zahl', tag); break; }
    if (b.pos.y < 0.1) hit('Ball unter dem Boden', tag);
    const jump = Math.hypot(b.pos.x - bp.x, b.pos.z - bp.z); if (m.phase === 'play' && before === 'play' && jump > 1.0) hit('Ball springt über 1 m', tag + ' ' + jump.toFixed(2) + ' ' + b.lastAction);
    const seen = new Set(); let gk = [0, 0];
    for (const p of m.players) {
      if (seen.has(p.id)) hit('Spieler doppelt', tag); seen.add(p.id); if (p.role === 'gk') gk[p.team]++;
      if (!Number.isFinite(p.pos.x + p.pos.z + p.vel.x + p.vel.z + p.stamina)) hit('Spieler keine Zahl', tag);
      if (p.stamina < 0 || p.stamina > 1.0001) hit('Kraft außerhalb 0–1', tag + ' ' + p.stamina);
      const v = Math.hypot(p.vel.x, p.vel.z); const o = pv.get(p.id);
      if (m.phase === 'play' && before === 'play' && o && p.state === 'normal' && o.st === 'normal') {
        if (v > maxV) maxV = v; const d = Math.hypot(p.pos.x - o.x, p.pos.z - o.z); if (d > 0.5) hit('Spieler springt über 0,5 m', tag + ' ' + d.toFixed(2) + ' ' + p.role);
        if (v > 11.5) hit('Spieler über 11,5 m/s', tag + ' ' + v.toFixed(1));
        if (v > 1.5) { const a = Math.atan2(p.vel.z, p.vel.x); const q = pd.get(p.id); if (q && m.time - q.t >= 0.5) { const da = Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))); dir.n++; if (da > 2.1 && q.da > 2.1) { dir.flips++; } pd.set(p.id, { a, t: m.time, da }); } else if (!q) pd.set(p.id, { a, t: m.time, da: 0 }); }
      }
      pv.set(p.id, { x: p.pos.x, z: p.pos.z, st: p.state });
    }
    if (m.phase === 'play') { if (gk[0] !== 1 || gk[1] !== 1) hit('kein oder zwei Torwarte', tag + ' ' + gk); if (m.players.length > n0) hit('zu viele Spieler', tag); if (b.holder && !m.players.some((p) => p.id === b.holder)) hit('Ballhalter nicht auf dem Platz', tag); if (b.lastTouch && ![...m.players, ...m.bench.flat(), ...m.sentOff].some((p) => p.id === b.lastTouch)) hit('letzter Ballkontakt unbekannt', tag); }
    for (const t of [0, 1]) { if (m.score[t] < lastScore[t]) hit('Tor wieder aberkannt (VAR)', tag); } lastScore = [...m.score];
    m.events.length = 0;
  }
  if (m.phase !== 'ended') hit('Spiel endet nicht', `${id}:${seed}`); if (endCount !== 1) hit('end-Ereignis nicht genau einmal', `${id}:${seed} ${endCount}`); if (ht !== 1) hit('halftime nicht genau einmal', `${id}:${seed} ${ht}`);
  if (goals[0] !== m.score[0] || goals[1] !== m.score[1]) hit('Tor-Ereignisse ≠ Spielstand', `${id}:${seed} ${goals} ${m.score}`);
  const st = m.stats.teams.map((t) => t.goals ?? null);
}
console.log(process.argv[3], 'Spiele', games, 'Schritte', steps, 'Höchsttempo', maxV.toFixed(1), 'längste Standphase s', (maxStuck / 60).toFixed(1), 'Hin-und-her-Wenden je 1000 Halbsekunden', (1000 * dir.flips / dir.n).toFixed(1)); console.log(' Übergänge', JSON.stringify(trans)); for (const k in C) console.log('  !', k, C[k], ex[k]);
