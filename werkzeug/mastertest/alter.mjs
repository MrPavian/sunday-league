// Master-Test Teil 5: Alter über die Jahre – freie Spieler, Gerüchte, Spielersuche, KI-Kader, eigener Kader. node alter.mjs <Stand.json…>
import fs from 'node:fs';
const R = process.env.REPO; const K = await import(`${R}/src/career/career.js`), T = await import(`${R}/src/career/transfers.js`);
const pool = K.getPool().everyone(); const S = (l) => { l.sort((a, b) => a - b); const q = (p) => l[Math.floor(p * (l.length - 1))]; return l.length ? `${l[0]}/${q(0.5)}/${l.at(-1)}` : '-'; };
for (const f of process.argv.slice(2)) {
  const c = ((x) => x.career ?? x)(JSON.parse(fs.readFileSync(f))); const age = (i) => K.playerOf(c, i).age;
  const taken = K.takenIndices(c);
  const frei = pool.filter((p) => !taken.has(p.poolIndex) && K.niveauFits(c, p.poolIndex)).map((p) => age(p.poolIndex));
  const ki = c.clubs.filter((x) => !x.human).flatMap((x) => x.squad.map(age)), ich = c.clubs.find((x) => x.human).squad.map(age);
  const g = c.week?.rumors?.map((r) => age(r.idx)) ?? [], s = T.freeAgents(c).map(age);
  console.log(`${f.split('/').pop()} Saison ${c.season}: jüngster/mittlerer/ältester  frei ${S(frei)}  KI-Vereine ${S(ki)}  ich ${S(ich)}  Gerüchte ${S(g)}  Suche ${S(s)}  frei bis 23: ${frei.filter((a) => a <= 23).length} von ${frei.length}, über 40: ${frei.filter((a) => a > 40).length}`);
}
