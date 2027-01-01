import { readFileSync } from 'node:fs';
const [, , repo, ...files] = process.argv; const base = repo + '/src/career/';
const C = await import(base + 'career.js'), F = await import(base + 'facilities.js'), L = await import(base + 'license.js');
for (const f of files) { const c = C.migrateCareer(JSON.parse(readFileSync(f, 'utf8'))); C.startWeek?.(c);
  const open = Object.keys(F.FACILITIES).filter((id) => !F.isBuilt(c, id)).map((id) => { let why = ''; try { why = F.buildBlock(c, id) ?? 'ja'; } catch (e) { why = e.message; } return `${id} ${Math.round(F.buildCost(c, id))} ${typeof why === 'string' ? why : JSON.stringify(why)}`; });
  console.log(f.split('/').pop(), 'Liga', c.level, 'Kasse', Math.round(c.cash)); console.log('  offen:', open.join(' | ').slice(0, 1500)); console.log('  Zulassung:', L.licenseNeeds(c, c.level + 1).map((x) => `${x.id} ${x.ok}`).join(', ')); }
