// Zusammenfassung zu kettediag.mjs (JSON-Zeilen von stdin): node kettesum.mjs < kette.jsonl
const S = {}; for (const l of (await import('node:fs')).readFileSync(0, 'utf8').trim().split('\n')) for (const [k, v] of Object.entries(JSON.parse(l))) S[k] = (S[k] ?? 0) + v;
console.log(`Versatz alle Verteidiger ${(S.all / S.n).toFixed(2)} m; nur Kette (zone/mark) ${(S.line / S.lineN).toFixed(2)} m`);
console.log(`Verteidiger außerhalb der Kette je Moment ${(S.out / S.n).toFixed(2)}, Momente mit mindestens einem ${(100 * S.nOut1 / S.n).toFixed(1)} %`);
console.log(`Abstand Kettenspieler zum Linienziel ${(S.lag / S.lagN).toFixed(2)} m; > 1 m davor ${(100 * S.aheadLag / S.lagN).toFixed(1)} %, > 1 m dahinter ${(100 * S.behindLag / S.lagN).toFixed(1)} %`);
