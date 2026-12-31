// altlade.mjs <Ordner der neuen Version> <Ordner mit Ständen> <Kürzel>: lädt jeden Stand, prüft Erhalt und Zustand, spielt bis über zwei Saisonwechsel weiter (mit Speichern und Laden jede Woche).
import { readFileSync, existsSync } from 'node:fs';
const [dir, ein, name] = process.argv.slice(2), I = (p) => import(`file://${dir}/src/${p}`);
const C = await I('career/career.js'), { resolveEvent } = await I('career/events.js'), info = JSON.parse(readFileSync(`${ein}/${name}.info`)), aus = [];
const krank = (o, pfad = '', seen = new Set(), l = []) => { if (typeof o === 'number' && !Number.isFinite(o)) l.push(pfad); else if (o && typeof o === 'object' && !seen.has(o)) { seen.add(o); for (const [k, v] of Object.entries(o)) krank(v, `${pfad}.${k}`, seen, l); } return l; };
const zustand = (c) => {
  const f = []; const nan = krank(c); if (nan.length) f.push(`keine Zahl: ${nan.slice(0, 3)}`);
  const all = c.clubs.flatMap((x) => x.squad); if (new Set(all).size !== all.length) f.push('Spieler doppelt');
  for (const x of c.clubs) { if (x.squad.length < 5) f.push(`Kader ${x.name} ${x.squad.length}`); for (const i of x.squad) if (!C.playerOf(c, i)?.rating) f.push(`Spieler ${i} fehlt`); }
  return f;
};
for (const [wo, a] of Object.entries(info)) {
  const f = []; let c = null, saisons = 0;
  try {
    c = C.importCareer(readFileSync(`${ein}/${name}-${wo}.json`, 'utf8'));
    const h = C.humanClub(c); if (h.name !== a.name) f.push(`Name ${a.name} → ${h.name}`); if (h.squad.length !== a.squad) f.push(`Kader ${a.squad} → ${h.squad.length}`); if (a.cash != null && c.cash !== a.cash) f.push(`Kasse ${a.cash} → ${c.cash}`); if (c.round !== a.round || (c.season ?? 1) !== a.season) f.push('Spieltag verschoben');
    const p = C.table(c).map((r) => r.points ?? r.pts ?? null); if (a.punkte && JSON.stringify([...p].sort()) !== JSON.stringify([...a.punkte].sort())) f.push(`Tabelle ${a.punkte} → ${p}`);
    f.push(...zustand(c));
    for (let guard = 0; saisons < 2 && guard < 120; guard++) {
      if (C.seasonOver(c)) { C.nextSeason(c); saisons++; f.push(...zustand(c)); }
      else {
        if (!c.week) C.startWeek(c);
        const e = c.week?.event; if (e && e.choice === null) resolveEvent(c, guard % e.options.length);
        if (!c.week?.breakWeek) for (const x of C.currentFixtures(c)) { if (x.result) continue; const q = C.prepareMatch(c, x, { duration: 60 }); C.simulateSync(q); C.recordResult(c, x, q); }
        C.finishRound(c);
      }
      c = C.importCareer(C.exportCareer(c));
    }
    f.push(...zustand(c));
  } catch (err) { f.push('ABBRUCH ' + err.stack.split('\n').slice(0, 3).join(' | ')); }
  aus.push(`${name} ${wo.padEnd(8)} Saison ${a.season}/${a.round} → ${c?.season}/${c?.round} (${saisons} Wechsel) ${f.length ? 'FEHLER ' + [...new Set(f)].join('; ') : 'ok'}`);
}
console.log(aus.join('\n'));
