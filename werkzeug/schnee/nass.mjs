// nass.mjs (wie schnee.mjs; Grundzustand je Variante: trocken | nass (Regen im Sommer) | tief (Regen im Dezember); Bausteine darauf: rutsch0 = Aufspringen wie trocken, pass<x> = Passgeber rechnet zum Anteil x mit trockenem Boden) <dir> <Platz> <Variante> <Teil>: 30 Spiele je Teil (Paarungen und Startwerte je Teil gleich über alle Varianten), Kennzahlen je Spiel als JSON.
// Variante = Teile mit +: ohne | roll<f> (rollDecel ×f) | auf<f> (bounce ×f) | holp<f> (bumpiness ×f) | kraft<f> (heavy) | tempo<f> (Lauftempo, falls Baum es kennt)
const [dir, platz, variante, teil] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`); await I('career/career.js');
const { createMatch, stepMatch, matchDuration } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createRng } = await I('core/rng.js'), { systemFormation } = await I('sim/tactics.js');
const { applyWeather } = await I('career/weather.js'), G = await I('sim/ground.js'); const lage = variante.split('+')[0], FELD = PITCHES[platz] ?? (await I('sim/pitch.js')).BUND_PITCHES[platz]; if (!FELD) throw new Error('Platz unbekannt');
const base = lage === 'trocken' ? FELD : applyWeather(FELD, { id: 'regen', windDir: 1, month: lage === 'tief' ? 12 : 6 }), format = base.format ?? 5, s = { ...base.surface }; let heavy = base.heavy ?? 1, extra = {};
for (const v of variante.split('+')) { const [, k, f] = v.match(/^([a-z]+)([\d.]*)$/), x = Number(f); if (k === 'rutsch') s.wet = s.deep = false; if (k === 'pass') s.passDecel = s.rollDecel + (FELD.surface.rollDecel - s.rollDecel) * x; if (k === 'roll') s.rollDecel *= x; if (k === 'dosis') s.passDecel = base.surface.rollDecel + (s.rollDecel - base.surface.rollDecel) * x; if (k === 'auf') s.bounce *= x; if (k === 'holp') s.bumpiness *= x; if (k === 'kraft') heavy = x; if (k === 'tempo') extra.slow = x; }
const pitch = { ...base, surface: s, heavy, ...extra }, roles = [...systemFormation(format).map((f) => f.role), 'def', 'mid', 'fwd'], out = [];
for (let i = +teil * 30; i < +teil * 30 + 30; i++) {
  const rng = createRng(610000 + i * 7919), teams = [0, 1].map((k) => generateTeam(rng, TEAM_PRESETS[(i * 3 + k * 5) % TEAM_PRESETS.length], roles));
  const m = createMatch({ seed: 620000 + i, pitch, teams, human: false, aiCoach: false }), z = { tore: 0, schuesse: 0, paesse: 0, an: 0, steil: 0, steilAn: 0, lang: 0, langAn: 0, verloren: 0, verlEigen: 0, schussNah: 0, abstand: 0, nachVerlust: 0, parade: 0, abseits: 0, ecken: 0, aus: 0, kopf: 0, kraft: 0 };
  let offen = null, letzter = null, wechsel = -99, wx = 0;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, 1 / 60);
    for (const e of m.events) {
      const team = e.playerId ? +e.playerId[0] : null;
      if (e.type === 'pass') { z.paesse++; if (e.through) z.steil++; if (e.lofted) z.lang++; offen = { team, e }; }
      if (e.type === 'touch' && e.playerId) { if (offen && e.playerId !== offen.e.playerId) { if (team === offen.team) { z.an++; if (offen.e.through) z.steilAn++; if (offen.e.lofted) z.langAn++; } offen = null; }
        if (letzter !== null && team !== letzter) { z.verloren++; wechsel = m.time; const p = m.players.find((q) => q.id === e.playerId); wx = p ? p.pos.x : 0; const eigen = p && Math.abs(wx) > pitch.halfLength / 3 && Math.sign(wx) === Math.sign(-(m.players.find((q) => q.team === letzter && q.position === 'gk')?.pos.x ?? 0)) * -1; if (eigen) z.verlEigen++; } letzter = team; }
      if (e.type === 'shot') { z.schuesse++; const p = m.players.find((q) => q.id === e.playerId); const d = Math.hypot(pitch.halfLength - Math.abs(p.pos.x), p.pos.z); z.abstand += d; if (d < 12) z.schussNah++; if (m.time - wechsel < 6) z.nachVerlust++; }
      if (e.type === 'save') z.parade++; if (e.type === 'offside') z.abseits++; if (e.type === 'out') z.aus++; if (e.type === 'header') z.kopf++;
    } m.events.length = 0;
  }
  z.tore = m.score[0] + m.score[1]; z.ecken = m.stats.teams[0].corners + m.stats.teams[1].corners; const f = m.players.filter((p) => p.position !== 'gk'); z.kraft = f.reduce((a, p) => a + (p.energy ?? p.stamina ?? 0), 0) / f.length;
  z.abstand = z.schuesse ? z.abstand / z.schuesse : 0; out.push(z);
}
console.log(JSON.stringify(out));
