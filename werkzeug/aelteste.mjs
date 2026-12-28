// aelteste.mjs <dateien.jsonl…>: wie leben.mjs, dazu ein Kreis älterer Mitglieder (Alter zu Beginn 60 bis 82, Spielwert); wer stirbt, dessen Platz
// nimmt in der nächsten Saison jemand mit 60 bis 68 ein. Sperren wie ROADMAP 79 g.
import fs from 'node:fs';
const Q = [[40, 0.0013], [50, 0.0033], [60, 0.0093], [70, 0.023], [80, 0.058]];
const rate = (a) => { let i = 0; while (i < Q.length - 2 && a > Q[i + 1][0]) i++; const [a0, q0] = Q[i], [a1, q1] = Q[i + 1]; return Math.min(1, q0 * (q1 / q0) ** ((a - a0) / (a1 - a0))); };
let s = 777; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const Js = process.argv.slice(2).map((f) => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse));
for (const K of [0, 3, 5, 8, 12]) {
  let mit = 0, ohneSperre = 0, keine = 0, n = 0; const alter = [], zahl = {};
  for (const J of Js) for (let r = 0; r < 4000; r++, n++) {
    const tot = new Set(), extra = new Map(), alte = Array.from({ length: K }, () => 60 + rnd() * 22); let letzte = -99, c = 0;
    for (const z of J) {
      const kand = z.leute.map(([k, , a, seit]) => { if (a == null && !extra.has(k)) extra.set(k, 38 + rnd() * 29); return [k, a ?? extra.get(k) + z.season - (seit ?? z.season)]; }).filter(([k]) => !tot.has(k));
      const faelle = kand.filter(([, a]) => rnd() < rate(a)).map(([k, a]) => [k, a]);
      alte.forEach((a, i) => { if (rnd() < rate(a)) faelle.push([`alt${i}`, a]); });
      ohneSperre += faelle.length;
      if (faelle.length && z.season > 2 && z.season - letzte > 2) { const [k, a] = faelle[Math.floor(rnd() * faelle.length)]; letzte = z.season; mit++; c++; alter.push(a); if (typeof k === 'string' && k.startsWith('alt')) alte[+k.slice(3)] = 59 + rnd() * 8; else tot.add(k); }
      for (let i = 0; i < K; i++) alte[i] = alte[i] > 95 ? 60 + rnd() * 8 : alte[i] + 1;
    }
    if (!c) keine++; zahl[c] = (zahl[c] ?? 0) + 1;
  }
  alter.sort((a, b) => a - b); const p = (q) => Math.round(alter[Math.floor(q * (alter.length - 1))]);
  console.log(`${K} Ältere: ${(mit / n).toFixed(2)} Fälle in 20 Saisons (ohne Sperren ${(ohneSperre / n).toFixed(2)}) | ein Fall alle ${(20 / (mit / n)).toFixed(0)} Saisons | gar keiner ${(100 * keine / n).toFixed(0)} % | Alter 10/50/90 %: ${p(0.1)}/${p(0.5)}/${p(0.9)} | unter 45: ${(100 * alter.filter((a) => a < 45).length / alter.length).toFixed(0)} % | Verteilung ${JSON.stringify(zahl)}`);
}
