// Laufender Europapokal aus einem alten Spielstand (Töpfe aus) wird mit eingeschalteten Töpfen zu Ende gespielt, danach die nächste Saison. node topfalt.mjs <Repo>
const R = process.argv[2], im = (f) => import(`${R}/src/career/${f}`);
const { createCareer, humanClub } = await im('career.js'); const { startEuro, playSlot, euroTable, euroSeasonEnd } = await im('europa.js'); const { COEF } = await im('eurocoef.js');
const { moveTo } = await im('clubchange.js'); const { ensureLeagues } = await im('pyramid.js');
let bad = 0;
for (const kind of ['eu1', 'eu2', 'eu3']) for (const stop of [0, 1, 3, 9]) for (const size of [10, 20]) { COEF.on = false; const c = createCareer({ seed: 7 + stop, leagueSize: size }); moveTo(c, ensureLeagues(c)[12][2].id, 12);
  const qual = () => (c.euroQual = { season: c.season, kind, domestic: { eu1: [], eu2: [], eu3: [] } }); qual(); let cup = startEuro(c); for (let i = 0; i < stop && !cup.done; i++) playSlot(c, cup, cup.cursor);
  const d = JSON.parse(JSON.stringify(c)), find = (o) => Object.values(o.pokale ?? {}).find((x) => x?.lp) ?? o.euro; COEF.on = true; let e = find(d); const games = e.lp.days.length, slots = e.slots.length; let steps = 0;
  try { while (!e.done && steps++ < 40) playSlot(d, e, e.cursor); const t = euroTable(d, e); const ok = e.done && t.length === 36 && t.every((r) => r.p === games) && e.winner; if (!ok) bad++; const text = euroSeasonEnd(d, { pos: 3, level: 12, rows: t.map((r) => ({ club: { id: r.id } })) });
    d.season++; d.euroQual = { season: d.season, kind, domestic: { eu1: [], eu2: [], eu3: [] } }; const n = startEuro(d); if (!n || n.field.length !== 36) bad++; console.log(kind, 'Spiele gespielt', stop, 'Liga', size, ok ? 'ok' : 'FEHLER', `alt ${games} Spieltage/${slots} Termine, neu ${n.lp.days?.length ?? '–'}`, typeof text); } catch (err) { bad++; console.log(kind, stop, size, 'ABSTURZ', err.stack.split('\n').slice(0, 3).join(' ')); } }
console.log('Fehler', bad);
