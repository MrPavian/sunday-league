// pfade.mjs <Stand.json …>: Wo stehen in einem Spielstand Pool-Nummern? Sammelt alle ganzen Zahlen 200–24999 und Objektschlüssel nach Pfad.
import fs from 'node:fs';
const P = new Map();
const add = (path, v, key) => { const k = path + (key ? ' {Schlüssel}' : ''); const e = P.get(k) ?? { n: 0, v: new Set() }; e.n++; if (e.v.size < 400) e.v.add(v); P.set(k, e); };
const walk = (o, path) => {
  if (typeof o === 'number') { if (Number.isInteger(o) && o >= 200 && o < 25000) add(path, o); return; }
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { for (const x of o) walk(x, path + '[]'); return; }
  const ks = Object.keys(o); const num = ks.length && ks.every((k) => /^\d+$/.test(k));
  for (const k of ks) { if (num && +k >= 200 && +k < 25000) add(path, +k, true); walk(o[k], num ? path + '.#' : `${path}.${k}`); }
};
for (const f of process.argv.slice(2)) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); walk(j.career ?? j, ''); }
for (const [k, e] of [...P].sort((a, b) => b[1].v.size - a[1].v.size)) console.log(String(e.n).padStart(6), String(e.v.size).padStart(4), k, [...e.v].slice(0, 4).join(','));
