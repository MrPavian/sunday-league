// Geschickte Mitspieler und Nähe zum Ball 3 s nach dem Ballverlust: node jagd63.mjs <Repo> <Spielweise> <Seed>
import { pathToFileURL } from 'node:url';
const [R, style, seed] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { NEW_STYLES } = await imp('sim/newstyles.js'), { PITCHES } = await imp('sim/pitch.js'), { setStyle } = await imp('sim/plan.js'), { phaseOf } = await imp('sim/phases.js');
NEW_STYLES.on = true; const m = createMatch({ seed: +seed, pitch: PITCHES.grossfeld, human: false }); setStyle(m, 0, style); let n = 0, s = 0, near = 0, was = -1;
for (let i = 0; i < 60 * 480 && m.phase !== 'ended'; i++) { m.events.length = 0; stepMatch(m, undefined, 1 / 60); if (m.phase !== 'play' || phaseOf(m, 0) !== 'umschaltenGegen') continue; const st = m.log?.cur?.start, t = m.time - st; if (t < 3 || t > 3.05 || was === st) continue; was = st; n++;
  s += m.players.filter((p) => p.team === 0 && p.role !== 'gk' && (m.tactics[p.id]?.cp || m.tactics[p.id]?.trap)).length; near += m.players.filter((p) => p.team === 0 && p.role !== 'gk' && Math.hypot(p.pos.x - m.ball.pos.x, p.pos.z - m.ball.pos.z) < 8).length; }
console.log(style, seed, n, s, near);
