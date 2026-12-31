// Master-Test Teil 5: Wie viele Talente kommen je Saisonwechsel in die A-Jugend? Ohne erzwungene Ergebnisse, je Startwert 12 Saisons in der Schnellrechnung.
// node jugend.mjs <Startwert…>
const R = process.env.REPO; const K = await import(`${R}/src/career/career.js`), Y = await import(`${R}/src/career/youth.js`);
const pool = K.getPool().everyone();
for (const seed of process.argv.slice(2).map(Number)) for (const level of [1, 5, 9, 12]) {
  const zeile = [];
  for (let s = 1; s <= 15; s++) {
    const c = K.newCareer ? K.newCareer({ seed }) : K.createCareer({ seed }); c.season = s; c.level = level; c.strength ??= 4;
    const taken = K.takenIndices(c);
    const alle = pool.filter((p) => !taken.has(p.poolIndex) && K.niveauFits(c, p.poolIndex));
    const jung = alle.filter((p) => K.playerOf(c, p.poolIndex).age <= 18 && p.tier !== 'legende');
    zeile.push(jung.length);
  }
  console.log('Startwert', seed, 'Stufe', level, 'freie Talente bis 18 je Saison 1–15:', zeile.join(' '));
}
