// E2E_BASE=… node schirme76.mjs <Repo> <größe,…>: Vereinsheim-Prüfung (screens) in den genannten Größen, parallel
const [repo, sizes] = process.argv.slice(2); const { launch } = await import(`file://${repo}/scripts/e2e/lib.mjs`); const { screens } = await import(`file://${repo}/scripts/e2e/ui/core.mjs`);
const b = await launch(); const r = await Promise.all(sizes.split(',').map((s) => screens(b, s))); console.log('Fehler', r.join()); await b.close();
