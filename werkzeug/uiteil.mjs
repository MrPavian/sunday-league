// Einzelne Oberflächenprüfungen: node uiteil.mjs <Server> <Repo> <Datei> <Funktion> <Größe,Größe>
const [base, repo, file, fn, sizes] = process.argv.slice(2);
process.env.E2E_BASE = base;
const lib = await import(`${repo}/scripts/e2e/lib.mjs`);
const mod = await import(`${repo}/scripts/e2e/ui/${file}.mjs`);
const b = await lib.launch();
let f = 0;
for (const s of sizes.split(',')) f += s === '-' ? await mod[fn](b) : await mod[fn](b, s, process.env.E2E_SHOTS);
await b.close();
console.log(fn, sizes, f ? `${f} FEHLER` : 'ok');
