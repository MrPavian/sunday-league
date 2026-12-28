// Wie oft kommt welcher Ballkontakt vor? Nur Simulation, Zahlen je Spiel. node kontaktarten.mjs <Repo> <venue> <Seeds,…>
import { pathToFileURL } from 'node:url'; const [R, venue = 'grossfeld', seeds = '1'] = process.argv.slice(2), imp = (f) => import(pathToFileURL(`${R}/src/${f}`));
const { createMatch, stepMatch } = await imp('sim/match.js'), { PITCHES } = await imp('sim/pitch.js');
const C = {}, add = (k) => (C[k] = (C[k] ?? 0) + 1), S = seeds.split(',');
for (const s of S) {
  const m = createMatch({ seed: +s, pitch: PITCHES[venue], human: false, aiCoach: false, level: 8 }); m.events.length = 0; let prev = null;
  for (let i = 0; i < 60 * 1200 && m.phase !== 'end'; i++) {
    stepMatch(m, undefined, 1 / 60); const y = m.ball.pos.y, h = y < 0.25 ? 'flach' : y < 0.55 ? 'halbhoch' : y < 0.7 ? 'Oberschenkel' : y < 1.2 ? 'Hüfte/Brust' : 'Kopfhöhe';
    for (const e of m.events) {
      const p = m.players.find((q) => q.id === e.playerId); if (!p) continue;
      if (e.type === 'touch') { add(e.playerId === prev ? 'Führen' : `Annahme ${h}`); prev = e.playerId; }
      else if (e.type === 'pass' || e.type === 'shot') { add(`${e.type === 'pass' ? 'Pass' : 'Schuss'} ${e.acro ?? (p.headAnim > 0.2 ? 'Kopf' : `${h}${p.kickSurf === 'hacke' ? ' Hacke' : ''}`)}`); prev = null; }
      else if (['header', 'miscontrol', 'save', 'clear', 'throwin', 'deflect', 'block'].includes(e.type)) add(e.type);
    }
    m.events.length = 0;
  }
}
console.log(venue, S.length, 'Spiele:', Object.entries(C).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${(n / S.length).toFixed(1)}`).join(' · '));
