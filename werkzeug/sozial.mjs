// Je Messspiel: gleich zwischen b4 und b6? Und: steht ein Sozialarbeiter im Kader?
import fs from 'node:fs'; const N=process.argv[2], dir=N+'/regie/b6', I=(p)=>import(`file://${dir}/src/${p}`); await I('career/career.js');
const { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createRng } = await I('core/rng.js'), { systemFormation } = await I('sim/tactics.js'), { PITCHES } = await I('sim/pitch.js');
for (const [platz, teile] of [['grossfeld',2],['hinterhof',8]]) for (const [a,b] of [['trocken','trocken'],['nass+pass1+holp0.76923','nass']]) {
  const roles=[...systemFormation(PITCHES[platz].format ?? 5).map((f)=>f.role),'def','mid','fwd'], z={gleichOhne:0,gleichMit:0,andersOhne:0,andersMit:0};
  for (let t=0;t<teile;t++){ const f=`${N}/w/schnee/erg/b4/${platz}-nass/${a}-${t}.json`; if(!fs.existsSync(f)) continue; const x=JSON.parse(fs.readFileSync(f)), y=JSON.parse(fs.readFileSync(`${N}/w/schnee/erg/b6/${platz}-nass/${b}-${t}.json`));
    for (let k=0;k<30;k++){ const i=t*30+k, rng=createRng(610000+i*7919); const jobs=[0,1].flatMap((q)=>generateTeam(rng,TEAM_PRESETS[(i*3+q*5)%TEAM_PRESETS.length],roles).players.map((p)=>p.profession ?? p.job)); const s=jobs.includes('Sozialarbeiter'), g=JSON.stringify(x[k])===JSON.stringify(y[k]); z[(g?'gleich':'anders')+(s?'Mit':'Ohne')]++; } }
  console.log(platz,b,JSON.stringify(z)); }
