// fang.mjs <dir> <Platz> <n>: Fänge, Fausten, Abpraller, Flanken des Flügelteams je Spiel mit und ohne CONTACT (neue Startwerte)
import path from 'node:path'; const [dir, platz, n] = process.argv.slice(2), I = (p) => import(`file://${path.resolve(dir)}/src/${p}`);
const { createMatch, stepMatch } = await I('sim/match.js'), { PITCHES } = await I('sim/pitch.js'), { CONTACT } = await I('sim/contact.js');
for (const c of [false, true]) { CONTACT.on = c; const v = {};
  for (let i = 0; i < +n; i++) { const m = createMatch({ seed: 72000 + i, pitch: PITCHES[platz], human: false, aiCoach: false }); let h0 = null;
    while (m.phase !== 'ended') { stepMatch(m, undefined, 1 / 60); const h = m.ball.holder; if (h != null && h !== h0 && m.phase === 'play') v.halten = (v.halten ?? 0) + 1; h0 = h;
      for (const e of m.events) if (['catch', 'save', 'shot', 'goal', 'bump'].includes(e.type)) v[e.punch ? 'faust' : e.type] = (v[e.punch ? 'faust' : e.type] ?? 0) + 1; m.events.length = 0; } }
  console.log(platz, c ? 'an ' : 'aus', n, 'Spiele, je Spiel:', Object.entries(v).sort().map(([k, x]) => `${k} ${(x / n).toFixed(2)}`).join('  ')); }
