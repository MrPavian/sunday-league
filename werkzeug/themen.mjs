// Titel aller Ereignisse, Anliegen, Runden und Ausbauten, damit neue Geschichten nichts doppeln. node themen.mjs <Repo>
const R = process.argv[2], im = (f) => import(`${R}/src/career/${f}`);
const { MATTERS } = await im('deskmatters.js'), ev = await im('events.js'), fac = await im('facilities.js'), co = await im('councils.js');
console.log('Anliegen:', Object.entries(MATTERS).map(([k, m]) => `${k}(${m.area},${m.from ?? 1}-${m.to ?? 12})`).join(' '));
console.log('Ereignisse:', Object.keys(ev).filter((k) => /EVENT/.test(k)), Object.values(ev.EVENTS ?? {}).map((e) => e.title).filter(Boolean).join(' | ').slice(0, 7000));
console.log('Ausbau:', Object.entries(fac.FACILITIES ?? fac).map(([k, f]) => f?.name ?? k).join(', ').slice(0, 1800)); console.log('Runden:', Object.keys(co));
