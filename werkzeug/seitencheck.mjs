// Gebaute Seite kurz prüfen: E2E_BASE=… node seitencheck.mjs <Repo> <Ordner>
const [repo, out] = process.argv.slice(2); const lib = await import(`file://${repo}/scripts/e2e/lib.mjs`); const b = await lib.launch();
await Promise.all(['land', 'port'].map(async (size) => { const p = await lib.page(b, size, { query: '?notitle&seed=7' }); await lib.newCareer(p);
  await lib.click(p, '[data-action="area"][data-value="club"]'); await p.waitForTimeout(400); await lib.click(p, '[data-action="tab"][data-value="leben"]'); await p.waitForTimeout(500);
  const souls = await p.evaluate(() => document.querySelector('[data-testid="souls"]')?.textContent.trim().slice(0, 200)); await p.screenshot({ path: `${out}/${size}.png` });
  console.log(size, souls, 'Fehler', p.errors.length, p.errors[0] ?? ''); }));
await b.close();
