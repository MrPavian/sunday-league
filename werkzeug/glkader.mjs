const [dir]=process.argv.slice(2), I=(p)=>import(`file://${dir}/src/${p}`); await I('career/career.js');
const { TEAM_PRESETS } = await I('data/teams.js'), { generateTeam } = await I('sim/generator.js'), { createRng } = await I('core/rng.js'), { systemFormation } = await I('sim/tactics.js');
const roles=[...systemFormation(11).map((f)=>f.role),'def','mid','fwd']; const rng=createRng(610000);
for (const k of [0,1]) { const t = generateTeam(rng, TEAM_PRESETS[(k*5)%TEAM_PRESETS.length], roles); for (const p of t.players) console.log(p.name, p.age, p.job, JSON.stringify(p.attrs), JSON.stringify(p.traits ?? null)); }
