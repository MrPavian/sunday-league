// Bild eines Platzes mit Boden: node kunstbild.mjs <Server> <Repo> <Ausgabe> <Query>
const [base, repo, out, q] = process.argv.slice(2); process.env.E2E_BASE = base; const lib = await import(repo + '/scripts/e2e/lib.mjs'), b = await lib.launch();
const p = await lib.page(b, 'land', { query: `?notitle&debug&trainer&seed=4&${q}` }), err = []; p.on('pageerror', (e) => err.push(e.message)); await p.waitForTimeout(9000); await p.screenshot({ path: out }); console.log(out, err.join() || 'keine Seitenfehler'); await b.close();
