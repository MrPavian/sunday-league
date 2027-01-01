// eurotermine.mjs <Repo>: Terminplan in der echten 1. Liga – liegen Europapokal und andere Pokale am selben Abend?
import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.argv[2]}/src/career/${p}`));
const C = await at('career.js'), E = await at('europa.js'), K = await at('eurocoef.js'), P = await at('pokal.js');
for (const on of [false, true]) for (const kind of ['eu2', 'eu3']) { K.COEF.on = on;
  const c = C.createCareer({ seed: 11 }); c.level = 12; c.euroQual = { season: c.season, kind, domestic: { eu1: [], eu2: [], eu3: [] } };
  const slots = E.euroSlots(34, kind); console.log(on ? 'neu' : 'alt', kind, slots.map((s) => `${s.stage}${s.md ?? s.leg}:${s.week}${s.day}`).join(' ')); }
console.log(Object.keys(P).join(' '));
