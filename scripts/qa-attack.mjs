// Balancing & Simulation QA, V4 (docs/BALANCING-QA-05-PROPOSAL.md): Wo versanden Angriffe? Nur Messung, ändert keinen Spielcode.
// Je Spiel zwei verschiedene Grundkader wie scripts/qa-regress.mjs (angehoben auf ein Niveau), KI-Trainer an.
// Je Mannschaft: Ballbesitzphasen (Wechsel der Mannschaft mit der letzten Berührung, wie sim/stats.js), Eintritte ins letzte Drittel und in den Strafraum (bzw. die
// vorderen 16,5 m in Tornähe auf Plätzen ohne Strafraum), Seitenwechsel (Pass über mehr als die halbe Platzbreite), Steilpässe,
// Flanken, Schüsse und Tore; dazu Zeit mit Ball im letzten Drittel.
//   node scripts/qa-attack.mjs run <Platz> <Niveau> <Spiele> <Start> [--zone=pull] [--shotcap=m] [--dur=s] > teil.json
//   node scripts/qa-attack.mjs sum a.json b.json …
import { readFileSync } from 'node:fs';
import { createRng } from '../src/core/rng.js';
import { TEAM_PRESETS } from '../src/data/teams.js';
import { generateTeam } from '../src/sim/generator.js';
import { SHOT_RANGE, ZONE_SHIFT } from '../src/sim/ai.js';
import { createMatch, stepMatch } from '../src/sim/match.js';
import { lifted } from '../src/sim/niveau.js';
import { PITCHES } from '../src/sim/pitch.js';
import { attackDir } from '../src/sim/players.js';
import { normalizeTactic, systemFormation } from '../src/sim/tactics.js';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const [mode, pitchId, nivArg, nArg, fromArg] = args;
const ZONE = process.argv.find((a) => a.startsWith('--zone='));
if (ZONE) Object.assign(ZONE_SHIFT, { on: true, pull: Number(ZONE.split('=')[1]) });
const CAP = process.argv.find((a) => a.startsWith('--shotcap='));
if (CAP) Object.assign(SHOT_RANGE, { on: true, cap: Number(CAP.split('=')[1]) });
// --dur=s: Spieldauer in Sekunden (Standard matchDuration des Platzes, Einstellung „kurz“).
const DUR = Number(process.argv.find((a) => a.startsWith('--dur='))?.split('=')[1]) || undefined;
const KEYS = ['poss', 'third', 'box', 'switch', 'through', 'cross', 'shots', 'goals', 'thirdSec', 'shotDist', 'shotsIn', 'wide', 'wideSec'];

if (mode === 'sum') {
  const parts = args.slice(1).map((f) => JSON.parse(readFileSync(f, 'utf8')));
  const rows = parts.flatMap((p) => p.rows);
  const mean = (k) => rows.reduce((s, r) => s + r[k], 0) / rows.length;
  const se = (k) => { const m = mean(k); return Math.sqrt(rows.reduce((s, r) => s + (r[k] - m) ** 2, 0) / (rows.length - 1) / rows.length); };
  const out = Object.fromEntries(KEYS.map((k) => [k, [+mean(k).toFixed(3), +se(k).toFixed(3)]]));
  const ratio = (a, b) => +(rows.reduce((s, r) => s + r[a], 0) / Math.max(1, rows.reduce((s, r) => s + r[b], 0))).toFixed(3);
  out.thirdPerPoss = ratio('third', 'poss'); out.boxPerThird = ratio('box', 'third'); out.shotsPerBox = ratio('shots', 'box'); out.shotsPerThird = ratio('shots', 'third'); out.goalsPerShot = ratio('goals', 'shots'); out.distPerShot = ratio('shotDist', 'shots'); out.inBoxShare = ratio('shotsIn', 'shots'); out.crossPerWide = ratio('cross', 'wide');
  console.log(JSON.stringify({ pitch: parts[0].pitch, niveau: parts[0].niveau, zone: parts[0].zone, cap: parts[0].cap, dur: parts[0].dur, teams: rows.length, ...out }));
  process.exit(0);
}

const pitch = PITCHES[pitchId], NIV = +nivArg || 1, N = +nArg || 20, from = +fromArg || 0;
const format = pitch.format ?? 5;
const BENCH = { 4: ['mid', 'fwd'], 5: ['def', 'mid', 'fwd'], 7: ['def', 'mid', 'fwd'], 9: ['gk', 'def', 'mid', 'fwd'], 11: ['gk', 'def', 'def', 'mid', 'mid', 'fwd', 'fwd'] };
const roles = [...systemFormation(format, normalizeTactic(TEAM_PRESETS[0].tactic, format).system).map((f) => f.role), ...(BENCH[format] ?? [])];
const box = pitch.penaltyBox ?? { depth: Math.min(16.5, pitch.halfLength * 0.35), halfWidth: pitch.halfWidth * 0.6 };
const rows = [];
for (let i = from; i < from + N; i++) {
  const kader = (k) => generateTeam(createRng(3000 + k), TEAM_PRESETS[0], roles).players.map((p) => lifted(p, NIV));
  const m = createMatch({ seed: 9000 + i, pitch, human: false, duration: DUR, teams: [{ ...TEAM_PRESETS[0], players: kader(i) }, { ...TEAM_PRESETS[1], players: kader(i + 50000) }] });
  const c = [0, 1].map(() => Object.fromEntries(KEYS.map((k) => [k, 0])));
  const teamOf = (id) => m.players.find((p) => p.id === id)?.team;
  let lastTeam = null, inThird = false, inBox = false, inWide = false;
  const dt = 1 / 60;
  while (m.phase !== 'ended') {
    stepMatch(m, undefined, dt);
    for (const e of m.events) {
      if (e.type === 'shot') {
        const sp = m.players.find((p) => p.id === e.playerId); if (!sp) continue;
        const dx = pitch.halfLength - sp.pos.x * attackDir(m, sp.team), dz = Math.abs(sp.pos.z);
        c[sp.team].shots++; c[sp.team].shotDist += Math.hypot(dx, dz);
        if (dx <= box.depth && dz <= box.halfWidth) c[sp.team].shotsIn++;
      }
      else if (e.type === 'goal') { if (!e.ownGoal) c[e.team].goals++; }
      else if (e.type === 'pass') {
        const t = teamOf(e.playerId); if (t == null) continue;
        if (e.through) c[t].through++;
        if (e.cross) c[t].cross++;
        if (e.from && e.to && Math.abs(e.to.z - e.from.z) > pitch.halfWidth) c[t].switch++;
      }
    }
    m.events.length = 0;
    // Ballbesitz wie sim/stats.js: die Mannschaft mit der letzten Berührung (m.lastTouchTeam).
    if (m.phase !== 'play') { inThird = inBox = inWide = false; continue; }
    const t = m.lastTouchTeam;
    if (t == null) continue;
    const s = attackDir(m, t), x = m.ball.pos.x * s;
    if (t !== lastTeam) { c[t].poss++; lastTeam = t; inThird = inBox = inWide = false; }
    // Flankenraum wie sim/ai.js aiDecide deepWide: außen (> 0,55 der halben Breite) und in Tornähe (< 0,55 der halben Länge).
    const wide = Math.abs(m.ball.pos.z) > pitch.halfWidth * 0.55 && pitch.halfLength - x < pitch.halfLength * 0.55;
    if (wide) c[t].wideSec += dt;
    if (wide && !inWide) c[t].wide++;
    inWide = wide;
    const third = x > pitch.halfLength / 3, inside = pitch.halfLength - x <= box.depth && Math.abs(m.ball.pos.z) <= box.halfWidth;
    if (third) c[t].thirdSec += dt;
    if (third && !inThird) c[t].third++;
    if (inside && !inBox) c[t].box++;
    inThird = third; inBox = inside;
  }
  for (const t of [0, 1]) rows.push({ i, t, ...c[t], thirdSec: +c[t].thirdSec.toFixed(1), wideSec: +c[t].wideSec.toFixed(1) });
}
console.log(JSON.stringify({ pitch: pitch.id, niveau: NIV, zone: ZONE_SHIFT.on ? ZONE_SHIFT.pull : null, cap: SHOT_RANGE.on ? SHOT_RANGE.cap : null, dur: DUR ?? null, rows }));
