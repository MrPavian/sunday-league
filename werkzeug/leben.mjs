// leben.mjs <dateien.jsonl…>: Rechenlauf zu ROADMAP 79 g. Personenbestand echter Karrieren (longrun), darüber je 1000 ausgeloste Verläufe.
// Sterbewahrscheinlichkeit im Jahr: Destatis, Männer 2022/24 (ROADMAP 79 a), dazwischen und darunter/darüber logarithmisch fortgesetzt (hergeleitet).
import fs from 'node:fs';
const Q = [[40, 0.0013], [50, 0.0033], [60, 0.0093], [70, 0.023], [80, 0.058]];
export const rate = (a) => { let i = 0; while (i < Q.length - 2 && a > Q[i + 1][0]) i++; const [a0, q0] = Q[i], [a1, q1] = Q[i + 1]; return Math.min(1, q0 * (q1 / q0) ** ((a - a0) / (a1 - a0))); };
let s = 12345; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const FREI = 2, PAUSE = 2, R = 1000; // keine Fälle in den ersten zwei Saisons, danach mindestens zwei Saisons Abstand
const ges = { n: 0, erw: 0, roh: 0, mit: 0, keine: 0, art: {}, alter: [], je: {} };
for (const f of process.argv.slice(2)) {
  const J = fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse); let erw = 0, roh = 0, mit = 0, keine = 0;
  for (let r = 0; r < R; r++) {
    const tot = new Set(), totRoh = new Set(), extra = new Map(); let letzte = -99, n = 0;
    for (const z of J) for (const [k, art, alter, seit] of z.leute) {
      if (alter == null && !extra.has(k)) extra.set(k, 38 + rnd() * 29 - (z.season - (seit ?? z.season))*0); // Aushang: 38 bis 67 bei Antritt (staff.js)
      const a = alter ?? extra.get(k) + z.season - (seit ?? z.season), q = rate(a); if (r === 0) erw += q;
      if (!totRoh.has(k) && rnd() < q) { totRoh.add(k); roh++; }
      if (z.season > FREI && z.season - letzte > PAUSE && !tot.has(k) && rnd() < q) { tot.add(k); letzte = z.season; mit++; n++; ges.art[art] = (ges.art[art] ?? 0) + 1; ges.alter.push(a); ges.je[z.season] = (ges.je[z.season] ?? 0) + 1; }
    }
    if (!n) keine++;
  }
  console.log(f.split('/').pop(), `${J.length} Saisons`, `Leute am Ende ${J.at(-1).leute.length}`, `| Sterbetafel ${erw.toFixed(2)} je Karriere`, `| ausgelost ohne Sperren ${(roh / R).toFixed(2)}`, `| mit Sperren ${(mit / R).toFixed(2)}`, `| ohne einen Fall ${(100 * keine / R).toFixed(0)} %`);
  ges.n++; ges.mit += mit;
}
ges.alter.sort((x, y) => x - y); const p = (q) => Math.round(ges.alter[Math.floor(q * (ges.alter.length - 1))]);
console.log('Wer:', Object.entries(ges.art).map(([k, v]) => `${k} ${(100 * v / ges.mit).toFixed(0)} %`).join(', '), '| Alter 10/50/90 %:', p(0.1), p(0.5), p(0.9), '| unter 45:', (100 * ges.alter.filter((a) => a < 45).length / ges.alter.length).toFixed(0) + ' %');
console.log('Raten:', [30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80].map((a) => `${a}: ${(100 * rate(a)).toFixed(2)} %`).join(' · '));
