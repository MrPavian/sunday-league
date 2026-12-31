// speichern.mjs <Ordner> <Startwert> <Saisons>: gleiche Karriere zweimal – einmal ohne Speichern, einmal mit Speichern und Laden nach JEDEM Schritt. Beide müssen gleich enden.
const [dir, seed, sais] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`);
const C = await I('career/career.js'), { resolveEvent } = await I('career/events.js');
const flach = (o, p = '', r = {}) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) flach(v, `${p}.${k}`, r); else r[p] = o; return r; };
function lauf(speichern) {
  const spur = []; let c = C.createCareer({ seed: +seed, coach: { first: 'Uwe', last: 'Brandt', age: 38, relation: 'verheiratet', profession: 'Elektriker', style: 'libero', children: [] } });
  const S = (wo) => { if (speichern) c = C.importCareer(C.exportCareer(c)); else c = C.migrateCareer(c); spur.push([wo, JSON.stringify(c)]); };
  S('neu');
  for (let s = 0; s < +sais;) {
    if (C.seasonOver(c)) { C.nextSeason(c); s++; S(`Saison ${c.season}`); continue; }
    const t = `${c.season}/${c.round}`, e = c.week?.event;
    if (e && e.choice === null) { resolveEvent(c, c.round % e.options.length); S(`${t} Ereignis ${e.id}`); }
    (c.week?.rumors ?? []).forEach((r, i) => { if (r.status === 'open' && C.humanClub(c).squad.length < C.maxSquad(c)) { C.scoutRumor(c, i); C.recruit(c, i); } }); S(`${t} Gerüchte`);
    if (!c.week?.breakWeek) for (let i = 0; i < C.currentFixtures(c).length; i++) { const x = C.currentFixtures(c)[i], q = C.prepareMatch(c, x, { duration: 60 }); C.simulateSync(q); C.recordResult(c, x, q); S(`${t} Spiel ${i}`); }
    C.finishRound(c); S(`${t} Woche`);
  }
  return spur;
}
const a = lauf(false), b = lauf(true); let n = 0;
for (let i = 0; i < Math.max(a.length, b.length) && n < 1; i++) if (a[i]?.[1] !== b[i]?.[1]) {
  const x = flach(JSON.parse(a[i][1])), y = flach(JSON.parse(b[i][1])), k = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter((q) => x[q] !== y[q]);
  if (!k.length) continue; n++; console.log(`Startwert ${seed}: erste Abweichung bei „${a[i][0]}“ / „${b[i][0]}“, ${k.length} Felder:`, k.slice(0, 8).map((q) => `${q}: ${x[q]} / ${y[q]}`).join('; '));
}
console.log(`Startwert ${seed}: ${a.length} Schritte, ${n ? 'ABWEICHUNG' : 'gleich'}, Größe ${Math.round(a.at(-1)[1].length / 1024)} KB`);
