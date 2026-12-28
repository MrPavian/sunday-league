const dir = process.argv[2]; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const C = await import(`file://${dir}/src/career/career.js`), E = await import(`file://${dir}/src/career/events.js`), I = await import(`file://${dir}/src/core/i18n.js`), H = await import(`file://${dir}/src/career/health.js`);
const c = C.createCareer({ seed: 5 });
for (const role of ['platzwart', null]) { const ctx = { name: 'Horst Beispiel', role }; const def = H.HEALTH_EVENTS.herz; const e = { id: 'herz', ctx, text: def.text(c, ctx), options: def.options.map((o) => (typeof o.label === 'function' ? o.label(c, ctx) : o.label)) };
  for (const l of ['de', 'en']) { I.setLang(l); console.log(l, role, '|', E.eventView(c, e).options[0]); } I.setLang('de'); }
