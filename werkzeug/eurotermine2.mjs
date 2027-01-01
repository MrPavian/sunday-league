import { pathToFileURL } from 'node:url';
const at = (p) => import(pathToFileURL(`${process.argv[2]}/src/career/${p}`));
const P = await at('pokal.js');
for (const k of P.POKAL_KINDS) { const o = P.POKALE[k]; console.log(k, JSON.stringify(Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'function'))).slice(0, 300)); }
